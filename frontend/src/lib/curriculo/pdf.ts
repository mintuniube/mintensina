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

/**
 * Junta os pedaços de texto de uma página em linhas legíveis.
 * Uma quebra simples por linha; linha em branco só onde o PDF tem um espaço vertical maior
 * (entre seções e blocos), para o texto ficar parecido com o currículo original.
 */
export function montarTexto(itens: ItemDeTexto[]): string {
  const linhas: { texto: string; y?: number }[] = [];
  let atual = "";
  let yAtual: number | undefined;
  const fechar = () => {
    if (atual.trim()) linhas.push({ texto: atual.replace(/\s+/g, " ").trim(), y: yAtual });
    atual = "";
    yAtual = undefined;
  };
  for (const item of itens) {
    const mudouDeLinha = yAtual !== undefined && item.y !== undefined && Math.abs(item.y - yAtual) > 2;
    if (mudouDeLinha) fechar();
    if (item.str) {
      if (yAtual === undefined) yAtual = item.y;
      atual += item.str;
    }
    if (item.hasEOL) fechar();
  }
  fechar();

  // Distância "normal" entre linhas = altura de uma linha comum (percentil baixo dos saltos verticais,
  // não a mediana: em currículo há muitos blocos curtos e a mediana sairia alta demais).
  // Salto 60% maior que isso (entre seções e blocos) vira linha em branco.
  const saltos = linhas
    .slice(1)
    .map((l, i) => (l.y !== undefined && linhas[i].y !== undefined ? Math.abs(linhas[i].y! - l.y) : undefined))
    .filter((s): s is number => s !== undefined && s > 0)
    .sort((a, b) => a - b);
  const normal = saltos.length ? saltos[Math.floor(saltos.length * 0.15)] : undefined;

  const maisLonga = Math.max(0, ...linhas.map((l) => l.texto.length));
  /** Frase quebrada pela largura da página: linha de cima quase na largura máxima, sem pontuação final,
   *  e a de baixo começa com minúscula e não é e-mail/link. */
  const continua = (anterior: string, linha: string) =>
    anterior.length >= 45 &&
    anterior.length >= maisLonga * 0.7 &&
    !/[.!?:;]$/.test(anterior) &&
    /^[a-zà-ÿ]/.test(linha) &&
    !/@|^https?:|^www\./.test(linha) &&
    !/^\S+\.[a-z]{2,}(\/|\s|$)/.test(linha); // começa com domínio (github.com/..., site.com.br)

  let texto = "";
  linhas.forEach((l, i) => {
    const anterior = linhas[i - 1];
    const salto = anterior?.y !== undefined && l.y !== undefined ? Math.abs(anterior.y - l.y) : 0;
    const novoBloco = !!normal && salto > normal * 1.6;
    if (i === 0) texto = l.texto;
    else if (novoBloco) texto += `\n\n${l.texto}`;
    else if (continua(anterior.texto, l.texto)) texto += ` ${l.texto}`;
    else texto += `\n${l.texto}`;
  });
  return texto.trim();
}

async function textoDoPdf(arquivo: File): Promise<string> {
  // "?worker&url" faz o Vite empacotar o worker como arquivo .js. Com "?url" ele sairia como .mjs, e o nginx
  // (mime.types da imagem 1.27) não mapeia .mjs: serviria como application/octet-stream e o navegador recusaria.
  const [pdfjs, worker] = await Promise.all([import("pdfjs-dist"), import("pdfjs-dist/build/pdf.worker.min.mjs?worker&url")]);
  pdfjs.GlobalWorkerOptions.workerSrc = worker.default;

  const tarefa = pdfjs.getDocument({ data: new Uint8Array(await arquivo.arrayBuffer()) });
  const paginas: string[] = [];
  try {
    // Dentro do try: se o PDF falhar ao abrir (senha, arquivo corrompido), o worker também é encerrado.
    const pdf = await tarefa.promise;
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
