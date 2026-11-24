import { describe, expect, it } from "vitest";
import { analisar } from "../analise";
import { estadoInicial, proximoPassoDaVaga, reducer, type Estado } from "../estado";
import { CV_ADERENTE, CV_POUCO_ADERENTE, VAGA_DADOS } from "./fixtures";

/** Conversa até o resultado, com o currículo pouco aderente (gera perguntas). */
function ateResultado(): Estado {
  let e = reducer(estadoInicial("Mayara"), { tipo: "enviar-curriculo", texto: CV_POUCO_ADERENTE });
  e = reducer(e, { tipo: "enviar-vaga", texto: VAGA_DADOS });
  return reducer(e, { tipo: "concluir", resultado: analisar(e.curriculo, e.vaga) });
}

describe("reducer da conversa", () => {
  it("começa pedindo o currículo, com o nome da assistente", () => {
    const e = estadoInicial("Mayara");
    expect(e.etapa).toBe("curriculo");
    const tudo = e.mensagens.map((m) => m.texto).join(" ");
    expect(tudo).toContain("Mayara");
    expect(tudo).toMatch(/currículo/);
  });

  it("segue o fluxo currículo → vaga → analisando → resultado", () => {
    let e = estadoInicial("Mayara");
    e = reducer(e, { tipo: "enviar-curriculo", texto: CV_ADERENTE });
    expect(e.etapa).toBe("vaga");
    e = reducer(e, { tipo: "enviar-vaga", texto: VAGA_DADOS });
    expect(e.etapa).toBe("analisando");
    e = reducer(e, { tipo: "concluir", resultado: analisar(e.curriculo, e.vaga) });
    expect(e.etapa).toBe("resultado");
    expect(e.resultado?.score).toBeGreaterThan(0);
  });

  it("ids das mensagens são únicos e crescentes", () => {
    let e = estadoInicial("Mayara");
    e = reducer(e, { tipo: "enviar-curriculo", texto: CV_ADERENTE });
    e = reducer(e, { tipo: "enviar-vaga", texto: VAGA_DADOS });
    e = reducer(e, { tipo: "concluir", resultado: analisar(e.curriculo, e.vaga) });
    const ids = e.mensagens.map((m) => m.id);
    expect(new Set(ids).size).toBe(ids.length);
    expect([...ids].sort((a, b) => a - b)).toEqual(ids);
  });

  it("não guarda o texto do currículo nas mensagens do chat", () => {
    const e = reducer(estadoInicial("Mayara"), { tipo: "enviar-curriculo", texto: CV_ADERENTE });
    expect(JSON.stringify(e.mensagens)).not.toContain("mariasouza");
  });

  it('"outra vaga" mantém o currículo e limpa o resultado', () => {
    let e = estadoInicial("Mayara");
    e = reducer(e, { tipo: "enviar-curriculo", texto: CV_ADERENTE });
    e = reducer(e, { tipo: "enviar-vaga", texto: VAGA_DADOS });
    e = reducer(e, { tipo: "concluir", resultado: analisar(e.curriculo, e.vaga) });
    e = reducer(e, { tipo: "outra-vaga" });
    expect(e.etapa).toBe("vaga");
    expect(e.curriculo).toBe(CV_ADERENTE);
    expect(e.resultado).toBeUndefined();
  });

  it('"atualizar currículo" volta para a etapa do currículo', () => {
    let e = reducer(estadoInicial("Mayara"), { tipo: "enviar-curriculo", texto: CV_ADERENTE });
    e = reducer(e, { tipo: "atualizar-curriculo" });
    expect(e.etapa).toBe("curriculo");
  });

  it('"como escrever" responde com modelos de frase', () => {
    let e = reducer(estadoInicial("Mayara"), { tipo: "enviar-curriculo", texto: "Estudante de TI com python" });
    e = reducer(e, { tipo: "enviar-vaga", texto: VAGA_DADOS });
    e = reducer(e, { tipo: "concluir", resultado: analisar(e.curriculo, e.vaga) });
    e = reducer(e, { tipo: "como-escrever" });
    expect(e.mensagens.at(-1)?.exemplos?.length).toBeGreaterThan(0);
  });

  it("vaga vinda de link mostra de onde veio e qual vaga foi lida", () => {
    let e = reducer(estadoInicial("Mayara"), { tipo: "enviar-curriculo", texto: CV_ADERENTE });
    e = reducer(e, { tipo: "enviar-vaga", texto: VAGA_DADOS, origem: { fonte: "Gupy", titulo: "Estágio em Dados", empresa: "ACME" } });
    const ultimas = e.mensagens.slice(-2).map((m) => m.texto);
    expect(ultimas[0]).toContain("Gupy");
    expect(ultimas[1]).toContain("Estágio em Dados");
    expect(ultimas[1]).toContain("ACME");
    expect(e.vaga).toBe(VAGA_DADOS);
  });

  it("site bloqueado: a Mayara avisa no chat e continua esperando a vaga", () => {
    let e = reducer(estadoInicial("Mayara"), { tipo: "enviar-curriculo", texto: CV_ADERENTE });
    e = reducer(e, { tipo: "site-bloqueado", site: "LinkedIn" });
    expect(e.etapa).toBe("vaga");
    const ultima = e.mensagens.at(-1)!;
    expect(ultima.autor).toBe("assistente");
    expect(ultima.texto).toMatch(/LinkedIn.*bloqueia a visualização por terceiros/);
    expect(ultima.texto).toMatch(/cole a descrição da vaga/);
  });

  it("proximoPassoDaVaga: soma os trechos e diz se já dá para analisar", () => {
    const semRequisitos = "Assistente administrativo. Atendimento ao público e rotinas do escritório, de segunda a sexta.";
    expect(proximoPassoDaVaga(undefined, semRequisitos)).toMatchObject({ modo: "novo", temRequisitos: false });
    const depois = proximoPassoDaVaga(semRequisitos, "Requisitos: Excel e inglês.");
    expect(depois.modo).toBe("complemento");
    expect(depois.temRequisitos).toBe(true);
    expect(depois.completo).toContain(semRequisitos);
    expect(depois.completo).toContain("Excel");
  });

  it("vaga sem requisitos: a Mayara pergunta, guarda o trecho e espera mais", () => {
    let e = reducer(estadoInicial("Mayara"), { tipo: "enviar-curriculo", texto: CV_ADERENTE });
    e = reducer(e, { tipo: "pedir-mais-vaga", texto: "Assistente administrativo.", modo: "novo" });
    expect(e.etapa).toBe("vaga");
    expect(e.vagaParcial).toBe("Assistente administrativo.");
    expect(e.mensagens.at(-1)?.texto).toMatch(/requisitos ou qualificações/);
    e = reducer(e, { tipo: "pedir-mais-vaga", texto: "Assistente administrativo.\n\nHorário comercial.", modo: "complemento" });
    expect(e.mensagens.at(-2)?.texto).toBe("Colei mais uma parte da vaga.");
    expect(e.mensagens.at(-1)?.texto).toMatch(/Ainda não encontrei/);
    e = reducer(e, { tipo: "enviar-vaga", texto: e.vagaParcial!, modo: "assim-mesmo" });
    expect(e.etapa).toBe("analisando");
    expect(e.vagaParcial).toBeUndefined();
    expect(e.mensagens.at(-1)?.texto).toBe("Pode analisar assim mesmo.");
  });

  it("perguntas de complemento: pergunta, encadeia, pula e termina com trechos", () => {
    let e = reducer(ateResultado(), { tipo: "iniciar-perguntas" });
    expect(e.etapa).toBe("perguntas");
    expect(e.mensagens.at(-1)?.texto).toBe(e.perguntas[0].texto);
    // 1ª pergunta (habilidade): "em um curso" → encadeia a pergunta das horas
    e = reducer(e, { tipo: "responder", valor: "curso", rotulo: "Sim, em um curso" });
    expect(e.perguntas[0].resposta.tipo).toBe("numero");
    e = reducer(e, { tipo: "responder", valor: "40", rotulo: "40 horas" });
    expect(e.trechos.at(-1)?.texto).toContain("40 horas");
    // pula todas as demais
    while (e.etapa === "perguntas") e = reducer(e, { tipo: "pular" });
    expect(e.etapa).toBe("resultado");
    expect(e.mensagens.at(-1)?.exemplos?.some((x) => x.includes("40 horas"))).toBe(true);
  });

  it("aplicar trechos reanalisa e mostra a evolução da nota", () => {
    let e = reducer(ateResultado(), { tipo: "iniciar-perguntas" });
    e = reducer(e, { tipo: "responder", valor: "curso", rotulo: "Sim, em um curso" });
    e = reducer(e, { tipo: "responder", valor: "40", rotulo: "40 horas" });
    while (e.etapa === "perguntas") e = reducer(e, { tipo: "pular" });
    const antes = e.resultado!.score;
    e = reducer(e, { tipo: "aplicar-trechos" });
    expect(e.etapa).toBe("analisando");
    expect(e.trechos).toEqual([]);
    expect(e.curriculo).toContain("40 horas");
    e = reducer(e, { tipo: "concluir", resultado: analisar(e.curriculo, e.vaga) });
    const evolucao = e.mensagens.find((m) => m.texto.includes("subiu de") || m.texto.includes("ficou em"));
    expect(evolucao?.texto).toContain(`${antes}%`);
    expect(e.scoreAnterior).toBeUndefined();
  });

  it("sem lacunas, não inicia perguntas", () => {
    const e0 = ateResultado();
    const semLacunas = { ...e0, resultado: { ...e0.resultado!, faltandoObrigatorios: [], faltandoDesejaveis: [], checklist: e0.resultado!.checklist.map((i) => ({ ...i, ok: true })) } };
    const e = reducer(semLacunas, { tipo: "iniciar-perguntas" });
    expect(e.etapa).toBe("resultado");
    expect(e.mensagens.at(-1)?.texto).toMatch(/não falta nada/);
  });

  it("recomeçar zera tudo", () => {
    let e = reducer(estadoInicial("Mayara"), { tipo: "enviar-curriculo", texto: CV_ADERENTE });
    e = reducer(e, { tipo: "recomecar" });
    expect(e).toEqual(estadoInicial("Mayara"));
  });
});
