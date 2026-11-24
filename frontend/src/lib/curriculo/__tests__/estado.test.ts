import { describe, expect, it } from "vitest";
import { analisar } from "../analise";
import { estadoInicial, reducer } from "../estado";
import { CV_ADERENTE, VAGA_DADOS } from "./fixtures";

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

  it("recomeçar zera tudo", () => {
    let e = reducer(estadoInicial("Mayara"), { tipo: "enviar-curriculo", texto: CV_ADERENTE });
    e = reducer(e, { tipo: "recomecar" });
    expect(e).toEqual(estadoInicial("Mayara"));
  });
});
