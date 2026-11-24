import { describe, expect, it } from "vitest";
import { analisar } from "../analise";
import { CV_ADERENTE, CV_FRONT, CV_POUCO_ADERENTE, CV_SO_LISTA, VAGA_DADOS, VAGA_FRONT } from "./fixtures";

describe("analisar", () => {
  it("currículo aderente pontua bem mais que o pouco aderente", () => {
    const bom = analisar(CV_ADERENTE, VAGA_DADOS);
    const fraco = analisar(CV_POUCO_ADERENTE, VAGA_DADOS);
    expect(bom.score).toBeGreaterThanOrEqual(80);
    expect(bom.faixa).toBe("alta");
    expect(fraco.score).toBeLessThan(35);
    expect(fraco.faixa).toBe("baixa");
    expect(bom.score).toBeGreaterThan(fraco.score + 40);
  });
  it("aponta o que falta e liga à trilha existente no site", () => {
    const r = analisar(CV_POUCO_ADERENTE, VAGA_DADOS);
    const sql = r.faltandoObrigatorios.find((s) => s.titulo === "SQL");
    expect(sql).toBeDefined();
    expect(sql?.trilha).toEqual({ slug: "data-science", titulo: "Data Science", href: "/trilhas/data-science" });
    expect(sql?.exemplo).toContain("SQL");
    expect(r.faltandoDesejaveis.map((s) => s.titulo)).toContain("Python");
  });
  it("não cobra habilidade sem trilha vinculada com link", () => {
    const r = analisar(CV_POUCO_ADERENTE, VAGA_DADOS);
    const excel = r.faltandoObrigatorios.find((s) => s.titulo === "Excel");
    expect(excel?.trilha).toBeUndefined();
  });
  it("sinaliza habilidade só listada, sem evidência de uso", () => {
    const r = analisar(CV_SO_LISTA, VAGA_DADOS);
    expect(r.semEvidencia.map((s) => s.titulo)).toEqual(expect.arrayContaining(["SQL", "Excel"]));
  });
  it('sugere usar o mesmo termo da vaga ("PowerBI" x "Power BI")', () => {
    const r = analisar(CV_SO_LISTA, VAGA_DADOS);
    const g = r.grafia.find((s) => s.titulo === "Power BI");
    expect(g?.texto).toContain("power bi");
    expect(g?.texto).toContain("powerbi");
  });
  it("não sugere trocar termo por singular/plural nem por sinônimo", () => {
    const r = analisar(CV_ADERENTE, VAGA_DADOS); // vaga: "dashboards" e "metodologias ágeis"; currículo: "dashboard" e "Scrum"
    expect(r.grafia).toEqual([]);
  });
  it("funciona também para uma vaga de front-end", () => {
    const r = analisar(CV_FRONT, VAGA_FRONT);
    expect(r.nivelVaga).toBe("junior");
    expect(r.faltandoObrigatorios).toEqual([]);
    expect(r.presentes.map((p) => p.skill.id)).toEqual(expect.arrayContaining(["react", "git", "api", "typescript"]));
    expect(r.faltandoDesejaveis.map((s) => s.titulo)).toEqual(expect.arrayContaining(["Tailwind CSS"]));
  });
  it("plano tem no máximo 3 ações e prioriza obrigatórios faltantes", () => {
    const r = analisar(CV_POUCO_ADERENTE, VAGA_DADOS);
    expect(r.plano.length).toBeGreaterThan(0);
    expect(r.plano.length).toBeLessThanOrEqual(3);
    expect(r.plano[0]).toMatch(/SQL/);
  });
  it("score fica entre 0 e 100 e é inteiro", () => {
    for (const [cv, vaga] of [[CV_ADERENTE, VAGA_DADOS], [CV_POUCO_ADERENTE, VAGA_FRONT], ["", ""]] as const) {
      const { score } = analisar(cv, vaga);
      expect(Number.isInteger(score)).toBe(true);
      expect(score).toBeGreaterThanOrEqual(0);
      expect(score).toBeLessThanOrEqual(100);
    }
  });
  it("avisa quando a vaga não tem requisitos reconhecidos", () => {
    const r = analisar(CV_ADERENTE, "Buscamos pessoa dedicada para integrar nossa equipe.");
    expect(r.totalRequisitos).toBe(0);
    expect(r.avisos.join(" ")).toMatch(/vaga/i);
  });
  it("avisa quando o currículo é curto demais", () => {
    expect(analisar("oi", VAGA_DADOS).avisos.join(" ")).toMatch(/curto/i);
  });
  it("checklist marca itens estruturais", () => {
    const r = analisar(CV_ADERENTE, VAGA_DADOS);
    expect(r.checklist.find((i) => i.id === "contato")?.ok).toBe(true);
    expect(r.checklist.find((i) => i.id === "metricas")?.ok).toBe(true);
    const fraco = analisar(CV_POUCO_ADERENTE, VAGA_DADOS);
    expect(fraco.checklist.find((i) => i.id === "presenca-online")?.ok).toBe(false);
    expect(fraco.sugestoesEstrutura.length).toBeGreaterThan(0);
  });
});
