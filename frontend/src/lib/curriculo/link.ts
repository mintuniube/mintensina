/**
 * Vaga por link: detecta se o que a estudante colou é um link e pede ao servidor da MINT para ler a vaga.
 * Só o LINK é enviado (rota POST /api/vagas/extrair). O currículo nunca sai do navegador.
 */

export const SITES_DE_VAGA_SUPORTADOS = ["Gupy", "Vagas.com.br", "InfoJobs"];

export interface VagaPorLink {
  fonte: string;
  titulo: string;
  empresa?: string;
  texto: string;
}

/** Um único "token" com cara de endereço: https://..., www... ou dominio.tld/caminho. */
export function pareceLink(texto: string): boolean {
  const t = texto.trim();
  if (!t || /\s/.test(t)) return false;
  return /^https?:\/\//i.test(t) || /^www\./i.test(t) || /^[a-z0-9-]+(\.[a-z0-9-]+)+\.?[a-z]{2,}(\/|$)/i.test(t);
}

/** Domínio exibido para a estudante ("ambev.gupy.io"). */
export function dominioDoLink(texto: string): string {
  try {
    const t = texto.trim();
    return new URL(/^https?:\/\//i.test(t) ? t : `https://${t}`).hostname.replace(/^www\./, "");
  } catch {
    return texto.trim();
  }
}

const BASE_URL = (import.meta.env.VITE_API_URL || "/api").replace(/\/$/, "");

export class ErroLink extends Error {
  constructor(
    message: string,
    /** Nome do site quando ele bloqueia leitura por terceiros (LinkedIn, Indeed, Glassdoor). */
    public siteBloqueado?: string,
  ) {
    super(message);
  }
}

export async function buscarVagaPorLink(url: string): Promise<VagaPorLink> {
  let resposta: Response;
  try {
    resposta = await fetch(`${BASE_URL}/vagas/extrair`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ url: url.trim() }),
    });
  } catch {
    throw new ErroLink("Não consegui falar com o servidor da MINT agora. Cole o texto da vaga.");
  }
  const dados = await resposta.json().catch(() => ({}));
  if (!resposta.ok) {
    throw new ErroLink(
      typeof dados.error === "string" ? dados.error : "Não consegui ler essa vaga. Cole o texto da vaga.",
      dados.codigo === "site-bloqueado" && typeof dados.site === "string" ? dados.site : undefined,
    );
  }
  if (typeof dados.texto !== "string" || typeof dados.fonte !== "string" || typeof dados.titulo !== "string") {
    throw new ErroLink("Não consegui ler essa vaga. Cole o texto da vaga.");
  }
  return dados as VagaPorLink;
}
