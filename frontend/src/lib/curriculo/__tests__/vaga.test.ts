import { describe, expect, it } from "vitest";
import { analisarVaga } from "../vaga";
import { VAGA_DADOS, VAGA_FRONT } from "./fixtures";

const peso = (v: ReturnType<typeof analisarVaga>, id: string) => v.requisitos.find((r) => r.skill.id === id)?.peso;

describe("analisarVaga", () => {
  it("separa obrigatórios de desejáveis pela seção", () => {
    const v = analisarVaga(VAGA_DADOS);
    expect(peso(v, "sql")).toBe("obrigatorio");
    expect(peso(v, "excel")).toBe("obrigatorio");
    expect(peso(v, "power-bi")).toBe("obrigatorio");
    expect(peso(v, "comunicacao")).toBe("obrigatorio");
    expect(peso(v, "equipe")).toBe("obrigatorio");
    expect(peso(v, "ingles")).toBe("obrigatorio");
    expect(peso(v, "python")).toBe("desejavel");
    expect(peso(v, "pandas")).toBe("desejavel");
    expect(peso(v, "etl")).toBe("desejavel");
    expect(peso(v, "agil")).toBe("desejavel");
  });
  it("ignora habilidades citadas em benefícios", () => {
    const v = analisarVaga(VAGA_DADOS);
    expect(peso(v, "aws")).toBeUndefined();
    expect(peso(v, "kubernetes")).toBeUndefined();
  });
  it("detecta o nível da vaga", () => {
    expect(analisarVaga(VAGA_DADOS).nivel).toBe("estagio");
    expect(analisarVaga(VAGA_FRONT).nivel).toBe("junior");
    expect(analisarVaga("Vaga para pessoa desenvolvedora pleno").nivel).toBe("pleno");
    expect(analisarVaga("Vaga qualquer com Python").nivel).toBeUndefined();
  });
  it("marca como desejável quando a própria linha diz que é diferencial", () => {
    const v = analisarVaga(VAGA_FRONT);
    expect(peso(v, "react")).toBe("obrigatorio");
    expect(peso(v, "git")).toBe("obrigatorio");
    expect(peso(v, "api")).toBe("obrigatorio");
    expect(peso(v, "typescript")).toBe("desejavel");
    expect(peso(v, "tailwind")).toBe("desejavel");
    expect(peso(v, "testes")).toBe("desejavel");
  });
  it("sem pista de seção, vale obrigatório", () => {
    expect(peso(analisarVaga("Precisamos de alguém que saiba Python."), "python")).toBe("obrigatorio");
  });
  it("obrigatório vence desejável quando o termo aparece nos dois lugares", () => {
    const v = analisarVaga("Diferenciais:\n- SQL\n\nRequisitos:\n- SQL e Excel");
    expect(peso(v, "sql")).toBe("obrigatorio");
  });
  it("lê habilidades na mesma linha do cabeçalho", () => {
    const v = analisarVaga("Assistente administrativo.\n\nRequisitos: Excel e inglês.\nDiferenciais: Power BI");
    expect(peso(v, "excel")).toBe("obrigatorio");
    expect(peso(v, "ingles")).toBe("obrigatorio");
    expect(peso(v, "power-bi")).toBe("desejavel");
  });
  it("palavra que só começa como cabeçalho não muda a seção ('Localizar' não é 'Local')", () => {
    const v = analisarVaga("Requisitos\nLocalizar e corrigir bugs\nPython, SQL e Git");
    expect(peso(v, "python")).toBe("obrigatorio");
    expect(peso(v, "sql")).toBe("obrigatorio");
  });
  it("guarda a grafia usada na vaga", () => {
    const v = analisarVaga("Requisitos:\n- Power BI");
    expect(v.requisitos[0].termoNaVaga).toBe("power bi");
  });
  it("texto vazio não quebra", () => {
    expect(analisarVaga("").requisitos).toEqual([]);
  });
});
