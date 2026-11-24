/**
 * Leitura de vaga a partir do link (Gupy, Vagas.com.br, InfoJobs).
 *
 * Como funciona: baixa a página da vaga e lê os dados estruturados schema.org `JobPosting` (JSON-LD),
 * que esses sites publicam para o Google. É estável e não depende do layout da página.
 *
 * Segurança (SSRF): só abre links de domínios da lista `SITES_SUPORTADOS`, só HTTPS na porta padrão,
 * revalida cada redirecionamento, limita tempo e tamanho da resposta. Nunca abrir URL arbitrária aqui.
 *
 * Privacidade: só o LINK da vaga chega ao servidor. O currículo continua só no navegador.
 */

export interface Site {
  nome: string;
  dominios: string[];
}

/** Sites testados que publicam `JobPosting`. Para adicionar um site: teste um link real e inclua aqui. */
export const SITES_SUPORTADOS: Site[] = [
  { nome: "Gupy", dominios: ["gupy.io"] },
  { nome: "Vagas.com.br", dominios: ["vagas.com.br"] },
  { nome: "InfoJobs", dominios: ["infojobs.com.br"] },
];

/** Sites que bloqueiam leitura automática (testado em 24/11/2026). A estudante deve colar o texto. */
export const SITES_BLOQUEADOS: Site[] = [
  { nome: "LinkedIn", dominios: ["linkedin.com", "lnkd.in"] },
  { nome: "Indeed", dominios: ["indeed.com", "indeed.com.br"] },
  { nome: "Glassdoor", dominios: ["glassdoor.com", "glassdoor.com.br"] },
];

const TEMPO_LIMITE_MS = 10_000;
const TAMANHO_MAXIMO_BYTES = 3 * 1024 * 1024;
const MAX_REDIRECIONAMENTOS = 3;
const MAX_CARACTERES_TEXTO = 20_000;
const USER_AGENT = "MINT-Curriculo/1.0 (+https://github.com/mintuniube)";

export class ErroVaga extends Error {
  constructor(
    public status: number,
    message: string,
    /** "site-bloqueado": o site impede leitura por terceiros (o frontend avisa no chat). */
    public codigo?: "site-bloqueado",
    public site?: string,
  ) {
    super(message);
  }
}

const COLE_O_TEXTO = "Abra a vaga, copie o texto da descrição e cole aqui.";
const NOMES_SUPORTADOS = SITES_SUPORTADOS.map((s) => s.nome).join(", ");

export interface VagaLida {
  fonte: string;
  titulo: string;
  empresa?: string;
  /** Título + descrição em texto simples, pronto para a análise. */
  texto: string;
}

// ---------- Link ----------

/** Aceita "https://...", "http://..." (vira https) e links sem protocolo ("ambev.gupy.io/jobs/1"). */
export function normalizarLink(bruto: string): URL {
  const texto = bruto.trim();
  if (!texto || /\s/.test(texto)) throw new ErroVaga(400, "Isso não parece um link. Cole só o endereço da vaga.");
  let url: URL;
  try {
    url = new URL(/^[a-z][a-z0-9+.-]*:/i.test(texto) ? texto : `https://${texto}`);
  } catch {
    throw new ErroVaga(400, "Isso não parece um link válido. Confira o endereço da vaga.");
  }
  if (url.protocol === "http:") url.protocol = "https:";
  if (url.protocol !== "https:") throw new ErroVaga(400, "Use um link que comece com https://.");
  if (url.username || url.password || url.port) throw new ErroVaga(400, "Esse link tem um formato que não aceito. Cole o link direto da vaga.");
  return url;
}

function pertence(host: string, site: Site): boolean {
  const h = host.toLowerCase().replace(/\.$/, "");
  return site.dominios.some((d) => h === d || h.endsWith(`.${d}`));
}

export function classificarSite(url: URL): { tipo: "suportado" | "bloqueado" | "desconhecido"; site?: Site } {
  const suportado = SITES_SUPORTADOS.find((s) => pertence(url.hostname, s));
  if (suportado) return { tipo: "suportado", site: suportado };
  const bloqueado = SITES_BLOQUEADOS.find((s) => pertence(url.hostname, s));
  if (bloqueado) return { tipo: "bloqueado", site: bloqueado };
  return { tipo: "desconhecido" };
}

// ---------- HTML → texto ----------

const ENTIDADES: Record<string, string> = {
  amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " ",
  aacute: "á", eacute: "é", iacute: "í", oacute: "ó", uacute: "ú",
  Aacute: "Á", Eacute: "É", Iacute: "Í", Oacute: "Ó", Uacute: "Ú",
  agrave: "à", Agrave: "À", acirc: "â", ecirc: "ê", ocirc: "ô", Acirc: "Â", Ecirc: "Ê", Ocirc: "Ô",
  atilde: "ã", otilde: "õ", Atilde: "Ã", Otilde: "Õ", ccedil: "ç", Ccedil: "Ç", uuml: "ü", Uuml: "Ü",
  ordm: "º", ordf: "ª", ndash: "–", mdash: "—", hellip: "…", bull: "•", middot: "·",
  laquo: "«", raquo: "»", ldquo: "“", rdquo: "”", lsquo: "‘", rsquo: "’", copy: "©", reg: "®", trade: "™", euro: "€",
};

export function decodificarEntidades(texto: string): string {
  return texto.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (inteira, nome: string) => {
    if (nome[0] === "#") {
      const n = nome[1].toLowerCase() === "x" ? parseInt(nome.slice(2), 16) : parseInt(nome.slice(1), 10);
      return Number.isFinite(n) && n > 0 && n <= 0x10ffff ? String.fromCodePoint(n) : inteira;
    }
    return ENTIDADES[nome] ?? inteira;
  });
}

/** Converte a descrição em HTML para texto com uma ideia por linha (títulos e itens de lista viram linhas). */
export function htmlParaTexto(html: string): string {
  return decodificarEntidades(
    html
      .replace(/<(script|style)[\s\S]*?<\/\1>/gi, " ")
      .replace(/<li[^>]*>/gi, "\n- ")
      .replace(/<br\s*\/?>/gi, "\n")
      .replace(/<\/li>/gi, "")
      .replace(/<\/(p|div|h[1-6]|ul|ol|tr|section)>/gi, "\n")
      .replace(/<(h[1-6]|p|div|ul|ol|tr|section)[^>]*>/gi, "\n")
      .replace(/<[^>]+>/g, " "),
  )
    .replace(/[ \t ]+/g, " ")
    // Descrições em texto corrido (Vagas.com.br): "•" no meio da linha vira item, e "dados.Principais" ganha quebra.
    .replace(/\s*[•▪●◦]\s*/g, "\n- ")
    .replace(/([a-zà-ÿ)])\.([A-ZÀ-Ý])/g, "$1.\n$2")
    .split("\n")
    .map((l) => l.trim())
    .filter((l, i, arr) => l !== "" || (i > 0 && arr[i - 1] !== ""))
    .join("\n")
    .replace(/^-\s*$/gm, "")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

// ---------- JSON-LD ----------

interface JobPosting {
  "@type"?: string | string[];
  title?: string;
  description?: string;
  hiringOrganization?: { name?: string } | string;
}

function ehJobPosting(x: unknown): x is JobPosting {
  if (!x || typeof x !== "object") return false;
  const tipo = (x as JobPosting)["@type"];
  return tipo === "JobPosting" || (Array.isArray(tipo) && tipo.includes("JobPosting"));
}

function procurarJobPosting(dado: unknown): JobPosting | undefined {
  if (Array.isArray(dado)) {
    for (const item of dado) {
      const achado = procurarJobPosting(item);
      if (achado) return achado;
    }
    return undefined;
  }
  if (ehJobPosting(dado)) return dado;
  if (dado && typeof dado === "object" && "@graph" in dado) return procurarJobPosting((dado as { "@graph": unknown })["@graph"]);
  return undefined;
}

/** Extrai a vaga dos blocos JSON-LD da página. Aceita JSON escapado em entidades HTML (caso da Gupy). */
export function extrairVagaDoHtml(html: string): { titulo: string; empresa?: string; descricao: string } | undefined {
  const blocos = html.matchAll(/<script[^>]*type=["']?application\/ld\+json["']?[^>]*>([\s\S]*?)<\/script>/gi);
  for (const [, bruto] of blocos) {
    for (const candidato of [bruto.trim(), decodificarEntidades(bruto.trim())]) {
      let dado: unknown;
      try {
        dado = JSON.parse(candidato);
      } catch {
        continue;
      }
      const vaga = procurarJobPosting(dado);
      if (!vaga?.description) break;
      const org = vaga.hiringOrganization;
      return {
        titulo: htmlParaTexto(vaga.title ?? "").replace(/\s+/g, " ").trim() || "Vaga",
        empresa: typeof org === "string" ? org : org?.name?.trim() || undefined,
        // A descrição costuma vir com HTML escapado dentro do JSON ("&lt;p&gt;"): decodifica antes de limpar.
        // Se ela já tem tags de verdade, não decodifica de novo: um "&lt;" de texto ("&lt; 2 anos") viraria tag e sumiria.
        descricao: htmlParaTexto(/<\/?[a-z][^>]*>/i.test(vaga.description) ? vaga.description : decodificarEntidades(vaga.description)),
      };
    }
  }
  return undefined;
}

// ---------- Busca ----------

type Buscador = (url: string, init: RequestInit) => Promise<Response>;

async function lerComLimite(resposta: Response): Promise<string> {
  const declarado = Number(resposta.headers.get("content-length") ?? 0);
  if (declarado > TAMANHO_MAXIMO_BYTES) throw new ErroVaga(422, `A página da vaga é grande demais para ler. ${COLE_O_TEXTO}`);
  if (!resposta.body) return "";
  const leitor = resposta.body.getReader();
  const pedacos: Uint8Array[] = [];
  let total = 0;
  for (;;) {
    const { done, value } = await leitor.read();
    if (done) break;
    total += value.byteLength;
    if (total > TAMANHO_MAXIMO_BYTES) {
      await leitor.cancel();
      throw new ErroVaga(422, `A página da vaga é grande demais para ler. ${COLE_O_TEXTO}`);
    }
    pedacos.push(value);
  }
  const charset = /charset=["']?([\w-]+)/i.exec(resposta.headers.get("content-type") ?? "")?.[1];
  let decodificador: TextDecoder;
  try {
    decodificador = new TextDecoder(charset || "utf-8");
  } catch {
    decodificador = new TextDecoder("utf-8"); // charset desconhecido
  }
  return decodificador.decode(Buffer.concat(pedacos));
}

/** Busca e lê a vaga. `buscador` é injetável para testes (padrão: fetch nativo do Node 22). */
export async function buscarVagaPorLink(bruto: string, buscador: Buscador = fetch): Promise<VagaLida> {
  let url = normalizarLink(bruto);

  for (let salto = 0; ; salto++) {
    const { tipo, site } = classificarSite(url);
    if (tipo === "bloqueado") {
      throw new ErroVaga(
        422,
        `Esse site (${site!.nome}) bloqueia a visualização por terceiros. Por favor, cole a descrição da vaga.`,
        "site-bloqueado",
        site!.nome,
      );
    }
    if (tipo === "desconhecido") {
      throw new ErroVaga(422, `Ainda não sei ler vagas desse site. Por enquanto leio links de: ${NOMES_SUPORTADOS}. ${COLE_O_TEXTO}`);
    }

    let resposta: Response;
    try {
      resposta = await buscador(url.toString(), {
        redirect: "manual",
        signal: AbortSignal.timeout(TEMPO_LIMITE_MS),
        headers: { "user-agent": USER_AGENT, accept: "text/html,application/xhtml+xml" },
      });
    } catch {
      throw new ErroVaga(502, `Não consegui abrir esse link agora (o site pode estar lento ou fora do ar). ${COLE_O_TEXTO}`);
    }

    if (resposta.status >= 300 && resposta.status < 400) {
      const destino = resposta.headers.get("location");
      if (!destino || salto >= MAX_REDIRECIONAMENTOS) {
        throw new ErroVaga(502, `Esse link redireciona demais e não consegui chegar à vaga. ${COLE_O_TEXTO}`);
      }
      url = normalizarLink(new URL(destino, url).toString()); // revalida domínio no próximo laço
      continue;
    }
    if (resposta.status === 404 || resposta.status === 410) {
      throw new ErroVaga(422, "Não encontrei essa vaga. Ela pode ter sido encerrada ou o link está incompleto.");
    }
    if (!resposta.ok) {
      throw new ErroVaga(502, `O site da vaga não deixou eu ler a página agora. ${COLE_O_TEXTO}`);
    }

    const html = await lerComLimite(resposta);
    const vaga = extrairVagaDoHtml(html);
    if (!vaga || vaga.descricao.length < 50) {
      throw new ErroVaga(
        422,
        `Não encontrei a descrição da vaga nessa página. Confira se o link abre uma vaga (e não uma lista de vagas), ou ${COLE_O_TEXTO.charAt(0).toLowerCase()}${COLE_O_TEXTO.slice(1)}`,
      );
    }
    return {
      fonte: site!.nome,
      titulo: vaga.titulo,
      empresa: vaga.empresa,
      texto: `${vaga.titulo}\n\n${vaga.descricao}`.slice(0, MAX_CARACTERES_TEXTO),
    };
  }
}
