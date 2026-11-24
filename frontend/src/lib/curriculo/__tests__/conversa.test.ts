import { describe, expect, it } from "vitest";
import { analisar } from "../analise";
import { exemplosDoResultado, mensagensDoResultado, relatorioEmTexto } from "../conversa";
import { CV_ADERENTE, CV_POUCO_ADERENTE, VAGA_DADOS } from "./fixtures";

describe("mensagensDoResultado", () => {
  it("começa com o score e termina com o plano", () => {
    const m = mensagensDoResultado(analisar(CV_POUCO_ADERENTE, VAGA_DADOS));
    expect(m[0].texto).toMatch(/\d+%/);
    expect(m[0].texto).toMatch(/estágio/);
    expect(m.at(-1)?.texto).toMatch(/plano/i);
    expect(m.at(-1)?.itens?.length).toBeGreaterThan(0);
    expect(m.every((x) => x.autor === "assistente")).toBe(true);
  });
  it("lista o que falta quando há obrigatórios ausentes", () => {
    const m = mensagensDoResultado(analisar(CV_POUCO_ADERENTE, VAGA_DADOS));
    const faltando = m.find((x) => x.texto.includes("ainda não aparece"));
    expect(faltando?.itens?.join(" ")).toMatch(/SQL \(trilha Data Science na MINT\)/);
  });
  it("elogia quando tudo obrigatório está coberto", () => {
    const m = mensagensDoResultado(analisar(CV_ADERENTE, "Requisitos:\n- SQL e Excel\n- Python"));
    expect(m.map((x) => x.texto).join(" ")).toMatch(/cobre todos os requisitos/);
  });
  it("sem requisitos na vaga, deixa claro que a nota mede só a estrutura", () => {
    const r = analisar(CV_ADERENTE, "Buscamos pessoa dedicada para integrar nossa equipe.");
    const m = mensagensDoResultado(r);
    expect(m[0].texto).toMatch(/mede só a \*\*estrutura do seu currículo\*\*/);
    expect(m[0].texto).not.toMatch(/aderência a essa vaga/);
    expect(JSON.stringify(m)).not.toMatch(/Não reconheci habilidades na descrição da vaga/);
    expect(relatorioEmTexto(r)).toMatch(/^.*\nEstrutura do currículo: \d+%/);
  });
  it("nunca usa tom de reprovação", () => {
    const m = mensagensDoResultado(analisar(CV_POUCO_ADERENTE, VAGA_DADOS));
    const tudo = JSON.stringify(m).toLowerCase();
    expect(tudo).not.toMatch(/reprovad|não serve|nao serve|eliminad/);
  });
});

describe("exemplosDoResultado / relatorioEmTexto", () => {
  it("traz modelos de frase com lacunas", () => {
    const ex = exemplosDoResultado(analisar(CV_POUCO_ADERENTE, VAGA_DADOS));
    expect(ex.length).toBeGreaterThan(0);
    expect(ex.length).toBeLessThanOrEqual(6);
    expect(ex[0]).toContain("___");
  });
  it("gera relatório em texto simples, sem marcação de negrito", () => {
    const txt = relatorioEmTexto(analisar(CV_POUCO_ADERENTE, VAGA_DADOS));
    expect(txt).toContain("Aderência à vaga:");
    expect(txt).toContain("PLANO DE AÇÃO");
    expect(txt).not.toContain("**");
  });
});
