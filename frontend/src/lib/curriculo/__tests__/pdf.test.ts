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
  it("não duplica quebras quando o PDF marca fim de linha e muda de posição ao mesmo tempo", () => {
    expect(montarTexto([{ str: "a  ", hasEOL: true, y: 700 }, { str: "", hasEOL: true, y: 700 }, { str: "b", y: 686 }])).toBe("a\nb");
  });
  it("põe linha em branco só onde há espaço vertical maior (entre seções)", () => {
    const itens = [
      { str: "Juliana Ferreira", y: 800, hasEOL: true },
      { str: "juliana@email.com", y: 786, hasEOL: true },
      { str: "RESUMO", y: 750, hasEOL: true },
      { str: "Estudante de SI.", y: 736, hasEOL: true },
      { str: "Gosto de dados.", y: 722, hasEOL: true },
    ];
    expect(montarTexto(itens)).toBe("Juliana Ferreira\njuliana@email.com\n\nRESUMO\nEstudante de SI.\nGosto de dados.");
  });
  it("junta frase quebrada pela largura da página", () => {
    const itens = [
      { str: "Desenvolvi um dashboard em PowerBI com as vendas dos últimos 12 meses, reduzindo em 30% o", y: 500, hasEOL: true },
      { str: "tempo que a dona levava para fechar o mês.", y: 486, hasEOL: true },
      { str: "Organizei e limpei as planilhas de Excel da loja.", y: 472, hasEOL: true },
    ];
    expect(montarTexto(itens)).toBe(
      "Desenvolvi um dashboard em PowerBI com as vendas dos últimos 12 meses, reduzindo em 30% o tempo que a dona levava para fechar o mês.\nOrganizei e limpei as planilhas de Excel da loja.",
    );
  });
  it("não gruda e-mail nem linha curta na linha de cima", () => {
    const itens = [
      { str: "Juliana Ferreira", y: 800, hasEOL: true },
      { str: "juliana@email.com | (34) 99999-0000", y: 786, hasEOL: true },
      { str: "github.com/juliana", y: 772, hasEOL: true },
    ];
    expect(montarTexto(itens).split("\n")).toHaveLength(3);
  });
  it("funciona com as posições reais de um currículo gerado pelo Chrome", () => {
    // y extraídos de exemplos-teste/curriculo-exemplo-juliana.pdf
    const itens = [
      { str: "Juliana Ferreira", y: 766.9, hasEOL: true },
      { str: "Estudante de Sistemas de Informação", y: 745.9, hasEOL: true },
      { str: "juliana.exemplo@email.com | (34) 99999-0000", y: 723.4, hasEOL: true },
      { str: "RESUMO", y: 694.2, hasEOL: true },
      { str: "Estudante do 5º período de SI na UNIUBE.", y: 665.7, hasEOL: true },
      { str: "Gosto de transformar planilhas em informação.", y: 650.7, hasEOL: true },
      { str: "FORMAÇÃO", y: 621.4, hasEOL: true },
    ];
    const linhas = montarTexto(itens).split("\n");
    expect(linhas[linhas.indexOf("RESUMO") - 1]).toBe("");
    expect(linhas[linhas.indexOf("FORMAÇÃO") - 1]).toBe("");
    expect(linhas[linhas.indexOf("Gosto de transformar planilhas em informação.") - 1]).not.toBe("");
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
