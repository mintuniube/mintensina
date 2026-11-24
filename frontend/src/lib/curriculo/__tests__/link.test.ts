import { describe, expect, it } from "vitest";
import { dominioDoLink, pareceLink } from "../link";

describe("pareceLink", () => {
  it("reconhece links com e sem protocolo", () => {
    expect(pareceLink("https://ambev.gupy.io/jobs/12703998")).toBe(true);
    expect(pareceLink("  www.vagas.com.br/vagas/v1/analista  ")).toBe(true);
    expect(pareceLink("ambev.gupy.io/jobs/1")).toBe(true);
    expect(pareceLink("linkedin.com/jobs/view/1")).toBe(true);
  });
  it("não confunde texto de vaga com link", () => {
    expect(pareceLink("Estágio em Análise de Dados\n\nRequisitos: SQL")).toBe(false);
    expect(pareceLink("Requisitos:")).toBe(false);
    expect(pareceLink("Node.js")).toBe(false);
    expect(pareceLink("")).toBe(false);
  });
});

describe("dominioDoLink", () => {
  it("mostra só o domínio", () => {
    expect(dominioDoLink("https://www.vagas.com.br/vagas/v1/x")).toBe("vagas.com.br");
    expect(dominioDoLink("ambev.gupy.io/jobs/1")).toBe("ambev.gupy.io");
  });
});
