import { describe, expect, it } from "vitest";
import { analisar } from "../analise";
import { apenasDigitos, curriculoComTrechos, gerarPerguntas, trechosEmTexto, validarResposta, type Pergunta } from "../perguntas";
import { CV_POUCO_ADERENTE, CV_SO_LISTA, VAGA_DADOS } from "./fixtures";

const HOJE = new Date(2026, 10, 24);

describe("validarResposta", () => {
  it("número: aceita só inteiros dentro do intervalo", () => {
    const t = { tipo: "numero", min: 1, max: 2000, unidade: "horas" } as const;
    expect(validarResposta(t, "40")).toEqual({ ok: true, valor: "40", rotulo: "40 horas" });
    expect(validarResposta(t, "0").ok).toBe(false);
    expect(validarResposta(t, "2001").ok).toBe(false);
    expect(validarResposta(t, "").ok).toBe(false);
  });
  it("apenasDigitos remove tudo que não é número enquanto digita", () => {
    expect(apenasDigitos("1a2.3 h")).toBe("123");
  });
  it("mês: aceita o formato do seletor e o digitado, dentro de um intervalo razoável", () => {
    const t = { tipo: "mes" } as const;
    expect(validarResposta(t, "2027-12", HOJE)).toEqual({ ok: true, valor: "12/2027", rotulo: "12/2027" });
    expect(validarResposta(t, "6/2027", HOJE)).toMatchObject({ ok: true, valor: "06/2027" });
    expect(validarResposta(t, "13/2027", HOJE).ok).toBe(false);
    expect(validarResposta(t, "2040-01", HOJE).ok).toBe(false);
    expect(validarResposta(t, "dezembro", HOJE).ok).toBe(false);
  });
  it("texto: respeita o limite de caracteres", () => {
    const t = { tipo: "texto", max: 10, placeholder: "" } as const;
    expect(validarResposta(t, "organizar").ok).toBe(true);
    expect(validarResposta(t, "organizar dados").ok).toBe(false);
    expect(validarResposta(t, "a").ok).toBe(false);
  });
  it("link: aceita com ou sem https e recusa texto solto", () => {
    const t = { tipo: "link", max: 200, placeholder: "" } as const;
    expect(validarResposta(t, "linkedin.com/in/juliana")).toMatchObject({ ok: true, valor: "https://linkedin.com/in/juliana" });
    expect(validarResposta(t, "meu linkedin").ok).toBe(false);
  });
  it("opções: só aceita as opções da pergunta", () => {
    const t = { tipo: "opcoes", opcoes: [{ valor: "sim", rotulo: "Sim" }] } as const;
    expect(validarResposta(t, "sim")).toEqual({ ok: true, valor: "sim", rotulo: "Sim" });
    expect(validarResposta(t, "talvez").ok).toBe(false);
  });
});

describe("gerarPerguntas", () => {
  it("pergunta pelo que faltou, em ordem de prioridade, com tipos de campo adequados", () => {
    const fila = gerarPerguntas(analisar(CV_POUCO_ADERENTE, VAGA_DADOS));
    const ids = fila.map((p) => p.id);
    expect(ids[0]).toMatch(/^usou-/);
    expect(ids).toContain("nivel-ingles");
    expect(ids).toContain("link");
    expect(fila.length).toBeLessThanOrEqual(7);
    expect(fila.find((p) => p.id === "nivel-ingles")?.resposta.tipo).toBe("opcoes");
  });
  it("sem lacunas, não há perguntas", () => {
    const r = analisar(CV_SO_LISTA, VAGA_DADOS);
    const semLacunas = { ...r, faltandoObrigatorios: [], faltandoDesejaveis: [], checklist: r.checklist.map((i) => ({ ...i, ok: true })) };
    expect(gerarPerguntas(semLacunas)).toEqual([]);
  });
});

/** Responde uma pergunta e devolve o que ela gerou. */
function responder(p: Pergunta, valor: string) {
  const v = validarResposta(p.resposta, valor, HOJE);
  if (!v.ok) throw new Error(v.erro);
  return p.aoResponder(v.valor);
}

describe("respostas viram trechos de currículo", () => {
  const fila = gerarPerguntas(analisar(CV_POUCO_ADERENTE, VAGA_DADOS));
  const usou = fila[0];

  it("'em um curso' pergunta as horas (número) e gera trecho de curso", () => {
    const { proximas } = responder(usou, "curso");
    expect(proximas?.[0].resposta.tipo).toBe("numero");
    expect(responder(proximas![0], "40").trechos?.[0]).toMatchObject({ secao: "CURSOS", texto: expect.stringContaining("40 horas") });
  });
  it("'em um projeto' pede uma frase curta e gera item de projeto", () => {
    const { proximas } = responder(usou, "projeto");
    expect(proximas?.[0].resposta).toMatchObject({ tipo: "texto", max: 160 });
    const t = responder(proximas![0], "Organizar os dados de vendas").trechos![0];
    expect(t.secao).toBe("PROJETOS");
    expect(t.texto).toMatch(/^- Utilizei .+ para organizar os dados de vendas\.$/);
  });
  it("'ainda não' não gera trecho", () => {
    expect(responder(usou, "nao")).toEqual({});
  });
  it("habilidade comportamental: o trecho traz a palavra-chave e passa a contar na reanálise", () => {
    const r = analisar(CV_POUCO_ADERENTE, VAGA_DADOS);
    const p = gerarPerguntas(r).find((x) => x.id === "situacao-comunicacao")!;
    const t = responder(p, "Apresentei o projeto final para a turma").trechos![0];
    expect(t.texto).toBe("- Comunicação: apresentei o projeto final para a turma.");
    const depois = analisar(curriculoComTrechos(CV_POUCO_ADERENTE, [t]), VAGA_DADOS);
    expect(depois.faltandoObrigatorios.map((s) => s.titulo)).not.toContain("Comunicação");
  });
  it("formação: curso (texto) e depois conclusão (mês)", () => {
    const r = analisar("Maria. Experiência em atendimento ao público em loja de roupas e organização de estoque e caixa por dois anos seguidos.", VAGA_DADOS);
    const formacao = gerarPerguntas(r).find((p) => p.id === "curso")!;
    const { proximas } = responder(formacao, "Sistemas de Informação");
    expect(proximas?.[0].resposta.tipo).toBe("mes");
    expect(responder(proximas![0], "2027-12").trechos?.[0].texto).toBe("Sistemas de Informação, UNIUBE. Conclusão: 12/2027");
  });
});

describe("trechos no currículo", () => {
  const trechos = [
    { secao: "CURSOS", texto: "- SQL (curso, 40 horas)" },
    { secao: "CONTATO", texto: "https://linkedin.com/in/juliana" },
    { secao: "IDIOMAS", texto: "Inglês: intermediário" },
  ] as const;
  it("agrupa por seção em ordem de currículo", () => {
    expect(trechosEmTexto([...trechos])).toBe(
      "CONTATO\nhttps://linkedin.com/in/juliana\n\nCURSOS\n- SQL (curso, 40 horas)\n\nIDIOMAS\nInglês: intermediário",
    );
  });
  it("reanalisar com os trechos melhora o score", () => {
    const antes = analisar(CV_POUCO_ADERENTE, VAGA_DADOS).score;
    const depois = analisar(curriculoComTrechos(CV_POUCO_ADERENTE, [...trechos]), VAGA_DADOS).score;
    expect(depois).toBeGreaterThan(antes);
  });
});
