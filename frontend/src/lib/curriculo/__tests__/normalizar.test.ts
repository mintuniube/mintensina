import { describe, expect, it } from "vitest";
import { contarPalavras, contemTermo, normalizar } from "../normalizar";

describe("normalizar", () => {
  it("remove acentos e passa para minúsculas", () => {
    expect(normalizar("Formação ACADÊMICA – Ciência")).toBe("formacao academica – ciencia");
  });
  it("padroniza espaços e quebras de linha", () => {
    expect(normalizar("a \t b\r\nc")).toBe("a b\nc");
  });
});

describe("contemTermo", () => {
  it("reconhece termos com símbolos", () => {
    expect(contemTermo("experiencia com c++, java e c#", "c++")).toBe(true);
    expect(contemTermo("experiencia com c++, java e c#", "c#")).toBe(true);
    expect(contemTermo("conhecimento em .net core", ".net")).toBe(true);
    expect(contemTermo("pipeline de ci/cd", "ci/cd")).toBe(true);
  });
  it("respeita fronteira de palavra", () => {
    expect(contemTermo("java e javascript", "java")).toBe(true);
    expect(contemTermo("so javascript", "java")).toBe(false);
    expect(contemTermo("banco mysql", "sql")).toBe(false);
    expect(contemTermo("banco sql server", "sql")).toBe(true);
    expect(contemTermo("pyth", "python")).toBe(false);
  });
  it("não confunde js com node.js", () => {
    expect(contemTermo("backend em node.js", "js")).toBe(false);
    expect(contemTermo("frontend em js", "js")).toBe(true);
  });
  it("aceita plural simples", () => {
    expect(contemTermo("consumo de apis", "api")).toBe(true);
    expect(contemTermo("testes automatizados", "teste")).toBe(true);
  });
  it("termo seguido de ponto final ainda casa", () => {
    expect(contemTermo("domino python.", "python")).toBe(true);
  });
});

describe("contarPalavras", () => {
  it("conta palavras e ignora texto vazio", () => {
    expect(contarPalavras("  um dois   três ")).toBe(3);
    expect(contarPalavras("   ")).toBe(0);
  });
});
