/**
 * Leitura de currículo em PDF/TXT, 100% no navegador (pdf.js). O arquivo nunca é enviado a servidor.
 * O pdf.js é carregado sob demanda (import dinâmico) para não pesar o carregamento inicial da página.
 */

export const TAMANHO_MAXIMO_BYTES = 5 * 1024 * 1024;

export class ErroArquivo extends Error {}

interface ItemDeTexto {
  str: string;
  hasEOL?: boolean;
  /** Posição vertical (transform[5]); usada para quebrar linha quando o PDF não marca o fim da linha. */
  y?: number;
}

/** Junta os pedaços de texto de uma página em linhas legíveis. */
export function montarTexto(itens: ItemDeTexto[]): string {
  let texto = "";
  let ultimoY: number | undefined;
  for (const item of itens) {
    if (ultimoY !== undefined && item.y !== undefined && Math.abs(item.y - ultimoY) > 2 && !texto.endsWith("\n")) {
      texto += "\n";
    }
    texto += item.str;
    if (item.hasEOL) texto += "\n";
    if (item.y !== undefined) ultimoY = item.y;
  }
  return texto.replace(/[ \t]+\n/g, "\n").replace(/\n{3,}/g, "\n\n").trim();
}

async function textoDoPdf(arquivo: File): Promise<string> {
  // "?worker&url" faz o Vite empacotar o worker como arquivo .js. Com "?url" ele sairia como .mjs, e o nginx
  // (mime.types da imagem 1.27) não mapeia .mjs: serviria como application/octet-stream e o navegador recusaria.
  const [pdfjs, worker] = await Promise.all([import("pdfjs-dist"), import("pdfjs-dist/build/pdf.worker.min.mjs?worker&url")]);
  pdfjs.GlobalWorkerOptions.workerSrc = worker.default;

  const tarefa = pdfjs.getDocument({ data: new Uint8Array(await arquivo.arrayBuffer()) });
  const pdf = await tarefa.promise;
  const paginas: string[] = [];
  try {
    for (let i = 1; i <= pdf.numPages; i++) {
      const pagina = await pdf.getPage(i);
      const conteudo = await pagina.getTextContent();
      const itens = conteudo.items.flatMap((it) =>
        "str" in it ? [{ str: it.str, hasEOL: it.hasEOL, y: it.transform[5] as number }] : [],
      );
      paginas.push(montarTexto(itens));
    }
  } finally {
    await tarefa.destroy();
  }
  return paginas.join("\n\n").trim();
}

/** Extrai o texto de um arquivo .pdf ou .txt. Lança `ErroArquivo` com mensagem pronta para exibir. */
export async function arquivoParaTexto(arquivo: File): Promise<string> {
  const nome = arquivo.name.toLowerCase();
  const ehPdf = arquivo.type === "application/pdf" || nome.endsWith(".pdf");
  const ehTxt = arquivo.type === "text/plain" || nome.endsWith(".txt");

  if (!ehPdf && !ehTxt) throw new ErroArquivo("Envie um arquivo PDF ou TXT, ou cole o texto do currículo.");
  if (arquivo.size > TAMANHO_MAXIMO_BYTES) throw new ErroArquivo("O arquivo é maior que 5 MB. Cole o texto do currículo.");

  let texto: string;
  try {
    texto = ehPdf ? await textoDoPdf(arquivo) : (await arquivo.text()).trim();
  } catch {
    throw new ErroArquivo("Não consegui ler esse arquivo. Cole o texto do currículo.");
  }
  if (!texto) {
    throw new ErroArquivo("Esse PDF parece ser uma imagem (escaneado), então não tem texto para ler. Cole o texto do currículo.");
  }
  return texto;
}
