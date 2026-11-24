import { describe, expect, it } from "vitest";
import { analisarCurriculo } from "../curriculo";
import { CV_ADERENTE, CV_POUCO_ADERENTE, CV_SO_LISTA } from "./fixtures";

const skill = (cv: ReturnType<typeof analisarCurriculo>, id: string) => cv.skills.find((s) => s.skill.id === id);

describe("analisarCurriculo", () => {
  it("detecta as seções do currículo", () => {
    const cv = analisarCurriculo(CV_ADERENTE);
    expect(cv.secoes).toEqual({
      resumo: true, formacao: true, experiencia: true, projetos: true, habilidades: true, idiomas: true, cursos: true,
    });
  });
  it("detecta seções com conteúdo na mesma linha", () => {
    const cv = analisarCurriculo(CV_POUCO_ADERENTE);
    expect(cv.secoes.resumo).toBe(true);
    expect(cv.secoes.habilidades).toBe(true);
    expect(cv.secoes.formacao).toBe(true);
    expect(cv.secoes.experiencia).toBe(true);
    expect(cv.secoes.projetos).toBe(false);
  });
  it("detecta contato", () => {
    expect(analisarCurriculo(CV_ADERENTE).contato).toEqual({
      email: true, telefone: true, linkedin: true, github: true, portfolio: false,
    });
    const pouco = analisarCurriculo(CV_POUCO_ADERENTE).contato;
    expect(pouco.email).toBe(false);
    expect(pouco.linkedin).toBe(false);
  });
  it("não confunde datas com telefone", () => {
    expect(analisarCurriculo("Formação 2020 2024 2026").contato.telefone).toBe(false);
  });
  it("distingue habilidade com evidência de habilidade só listada", () => {
    const cv = analisarCurriculo(CV_SO_LISTA);
    expect(skill(cv, "sql")).toMatchObject({ emHabilidades: true, comEvidencia: false });
    const ok = analisarCurriculo(CV_ADERENTE);
    expect(skill(ok, "sql")).toMatchObject({ emHabilidades: true, comEvidencia: true });
  });
  it("conta verbos de ação e métricas nas descrições", () => {
    const cv = analisarCurriculo(CV_ADERENTE);
    expect(cv.linhasDescricao).toBeGreaterThanOrEqual(7);
    expect(cv.linhasComVerbo).toBeGreaterThanOrEqual(6);
    expect(cv.linhasComMetrica).toBeGreaterThanOrEqual(3);
  });
  it("reconhece verbos no passado com mudança de grafia (entreguei, apliquei, publiquei)", () => {
    const cv = analisarCurriculo("PROJETOS\n- Entreguei 3 dashboards para a loja\n- Apliquei testes automatizados no app\n- Publiquei um app na loja de aplicativos");
    expect(cv.linhasComVerbo).toBe(3);
  });
  it("guarda as grafias encontradas", () => {
    expect(skill(analisarCurriculo(CV_SO_LISTA), "power-bi")?.termosEncontrados).toEqual(["powerbi"]);
  });
  it("sem nenhuma seção, não cobra evidência", () => {
    const cv = analisarCurriculo("Estudante com conhecimento em Python, SQL e Git, buscando estágio em tecnologia.");
    expect(skill(cv, "python")?.comEvidencia).toBe(true);
  });
  it("texto muito curto é marcado como vazio", () => {
    expect(analisarCurriculo("oi").vazio).toBe(true);
  });
});
