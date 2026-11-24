import { describe, expect, it } from "vitest";
import { ErroArquivo, arquivoParaTexto, montarTexto } from "../pdf";

describe("montarTexto", () => {
  it("quebra linha quando o fim da linha é marcado", () => {
    expect(montarTexto([{ str: "Maria", hasEOL: true }, { str: "Souza" }])).toBe("Maria\nSouza");
  });
  it("quebra linha quando a posição vertical muda", () => {
    expect(
      montarTexto([
        { str: "HABILIDADES", y: 700 },
        { str: "SQL, Excel", y: 680 },
        { str: " e Git", y: 680 },
      ]),
    ).toBe("HABILIDADES\nSQL, Excel e Git");
  });
  it("limpa espaços no fim das linhas e excesso de linhas em branco", () => {
    expect(montarTexto([{ str: "a  ", hasEOL: true }, { str: "", hasEOL: true }, { str: "", hasEOL: true }, { str: "b" }])).toBe("a\n\nb");
  });
});

describe("arquivoParaTexto", () => {
  it("lê arquivo .txt", async () => {
    const f = new File(["  Currículo de teste  "], "cv.txt", { type: "text/plain" });
    expect(await arquivoParaTexto(f)).toBe("Currículo de teste");
  });
  it("recusa formato não suportado", async () => {
    await expect(arquivoParaTexto(new File(["x"], "cv.docx"))).rejects.toThrow(ErroArquivo);
  });
  it("recusa arquivo grande demais", async () => {
    const f = new File([new Uint8Array(5 * 1024 * 1024 + 1)], "cv.pdf", { type: "application/pdf" });
    await expect(arquivoParaTexto(f)).rejects.toThrow(/5 MB/);
  });
  it("avisa quando o arquivo de texto está vazio", async () => {
    await expect(arquivoParaTexto(new File([" "], "cv.txt", { type: "text/plain" }))).rejects.toThrow(/imagem/);
  });
});
