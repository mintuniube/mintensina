import { describe, expect, it } from "vitest";
import {
  ErroVaga,
  buscarVagaPorLink,
  classificarSite,
  decodificarEntidades,
  extrairVagaDoHtml,
  htmlParaTexto,
  normalizarLink,
} from "../src/lib/vaga-por-link";

/** Página no formato da Gupy: JSON-LD inteiro escapado em entidades HTML. */
function paginaGupy(descricaoHtml: string, titulo = "Estágio em Dados ") {
  const json = JSON.stringify({
    "@context": "http://schema.org",
    "@type": "JobPosting",
    title: titulo,
    description: descricaoHtml,
    hiringOrganization: { "@type": "Organization", name: "Empresa Exemplo" },
  });
  const escapado = json.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  return `<html><head><script type="application/ld+json">${escapado}</script></head><body>...</body></html>`;
}

/** Página no formato comum (Vagas.com.br/InfoJobs): JSON-LD puro, às vezes dentro de @graph. */
function paginaComum(dado: unknown) {
  return `<html><head><script type="application/ld+json">{"@type":"WebSite","name":"x"}</script>
  <script type="application/ld+json">${JSON.stringify(dado)}</script></head></html>`;
}

const DESCRICAO =
  "<h2>Descrição da vaga</h2><p>Apoiar o time de dados.</p><h2>Requisitos e qualificações</h2><ul><li>SQL</li><li>Excel avan&ccedil;ado</li><li>Power BI</li></ul><h2>Diferenciais</h2><ul><li>Python</li></ul>";

function resposta(status: number, corpo = "", headers: Record<string, string> = {}) {
  return new Response(status >= 300 && status < 400 ? null : corpo, { status, headers });
}

describe("normalizarLink", () => {
  it("aceita link sem protocolo e troca http por https", () => {
    expect(normalizarLink("ambev.gupy.io/jobs/123").toString()).toBe("https://ambev.gupy.io/jobs/123");
    expect(normalizarLink("http://www.vagas.com.br/vagas/v1/x").protocol).toBe("https:");
  });
  it("recusa texto que não é link, outros protocolos, usuário/senha e porta", () => {
    expect(() => normalizarLink("Estágio em dados com SQL")).toThrow(ErroVaga);
    expect(() => normalizarLink("javascript:alert(1)")).toThrow(/https/);
    expect(() => normalizarLink("file:///etc/passwd")).toThrow(ErroVaga);
    expect(() => normalizarLink("https://user:pw@ambev.gupy.io/jobs/1")).toThrow(ErroVaga);
    expect(() => normalizarLink("https://ambev.gupy.io:8080/jobs/1")).toThrow(ErroVaga);
  });
});

describe("classificarSite", () => {
  const tipo = (u: string) => classificarSite(new URL(u)).tipo;
  it("reconhece os sites suportados, inclusive subdomínios", () => {
    expect(tipo("https://ambev.gupy.io/jobs/1")).toBe("suportado");
    expect(tipo("https://www.vagas.com.br/vagas/v1/x")).toBe("suportado");
    expect(tipo("https://www.infojobs.com.br/vaga-de-x__1.aspx")).toBe("suportado");
  });
  it("reconhece os que bloqueiam leitura", () => {
    expect(tipo("https://www.linkedin.com/jobs/view/1")).toBe("bloqueado");
    expect(tipo("https://br.indeed.com/viewjob?jk=1")).toBe("bloqueado");
    expect(tipo("https://www.glassdoor.com.br/job-listing/x")).toBe("bloqueado");
  });
  it("não se deixa enganar por domínios parecidos", () => {
    expect(tipo("https://evil-gupy.io/jobs/1")).toBe("desconhecido");
    expect(tipo("https://gupy.io.evil.com/jobs/1")).toBe("desconhecido");
    expect(tipo("https://localhost/admin")).toBe("desconhecido");
    expect(tipo("https://169.254.169.254/latest")).toBe("desconhecido");
  });
});

describe("htmlParaTexto / decodificarEntidades", () => {
  it("decodifica entidades nomeadas e numéricas", () => {
    expect(decodificarEntidades("Avan&ccedil;ado &amp; r&aacute;pido &#233; &#x2014;")).toBe("Avançado & rápido é —");
  });
  it("transforma títulos e listas em linhas", () => {
    expect(htmlParaTexto(DESCRICAO)).toBe(
      "Descrição da vaga\n\nApoiar o time de dados.\n\nRequisitos e qualificações\n\n- SQL\n- Excel avançado\n- Power BI\n\nDiferenciais\n\n- Python",
    );
  });
  it("separa marcadores e frases coladas de descrições em texto corrido", () => {
    expect(htmlParaTexto("<p>Analista de Dados.Principais responsabilidades• Criar painéis em Power BI.• Escrever SQL.</p>")).toBe(
      "Analista de Dados.\nPrincipais responsabilidades\n- Criar painéis em Power BI.\n- Escrever SQL.",
    );
  });
  it("não quebra domínios nem siglas", () => {
    expect(htmlParaTexto("<p>Vagas.com.br e Node.js na S.A.</p>")).toBe("Vagas.com.br e Node.js na S.A.");
  });
  it("ignora scripts e estilos", () => {
    expect(htmlParaTexto("<style>a{}</style><p>Olá</p><script>x()</script>")).toBe("Olá");
  });
});

describe("extrairVagaDoHtml", () => {
  it("lê a vaga da Gupy (JSON-LD escapado)", () => {
    const v = extrairVagaDoHtml(paginaGupy(DESCRICAO));
    expect(v?.titulo).toBe("Estágio em Dados");
    expect(v?.empresa).toBe("Empresa Exemplo");
    expect(v?.descricao).toContain("- Excel avançado");
    expect(v?.descricao).toContain("Requisitos e qualificações");
  });
  it("lê JSON-LD comum, inclusive dentro de @graph", () => {
    const v = extrairVagaDoHtml(paginaComum({ "@graph": [{ "@type": "Organization" }, { "@type": "JobPosting", title: "Analista", description: "<p>SQL e Excel</p>", hiringOrganization: "ACME" }] }));
    expect(v).toEqual({ titulo: "Analista", empresa: "ACME", descricao: "SQL e Excel" });
  });
  it("descrição com HTML de verdade não é decodificada duas vezes ('&lt; 2 anos' não some)", () => {
    const v = extrairVagaDoHtml(paginaComum({ "@type": "JobPosting", title: "Dev", description: "<p>Experiência &lt; 2 anos com SQL</p><ul><li>Python</li></ul>" }));
    expect(v?.descricao).toBe("Experiência < 2 anos com SQL\n\n- Python");
  });
  it("devolve undefined quando a página não tem JobPosting", () => {
    expect(extrairVagaDoHtml("<html><body>Lista de vagas</body></html>")).toBeUndefined();
    expect(extrairVagaDoHtml(paginaComum({ "@type": "WebPage" }))).toBeUndefined();
  });
});

describe("buscarVagaPorLink", () => {
  it("busca e devolve título + descrição prontos para análise", async () => {
    const pedidos: string[] = [];
    const v = await buscarVagaPorLink("ambev.gupy.io/jobs/1", async (url) => {
      pedidos.push(url);
      return resposta(200, paginaGupy(DESCRICAO));
    });
    expect(pedidos).toEqual(["https://ambev.gupy.io/jobs/1"]);
    expect(v.fonte).toBe("Gupy");
    expect(v.texto.startsWith("Estágio em Dados\n\nDescrição da vaga")).toBe(true);
  });
  it("explica quando o site bloqueia leitura, sem fazer nenhum pedido", async () => {
    let chamou = false;
    await expect(
      buscarVagaPorLink("https://www.linkedin.com/jobs/view/1", async () => {
        chamou = true;
        return resposta(200);
      }),
    ).rejects.toMatchObject({ codigo: "site-bloqueado", site: "LinkedIn", message: expect.stringMatching(/bloqueia a visualização por terceiros/) });
    expect(chamou).toBe(false);
  });
  it("recusa site fora da lista, sem fazer nenhum pedido", async () => {
    let chamou = false;
    await expect(
      buscarVagaPorLink("https://exemplo.com/vaga", async () => {
        chamou = true;
        return resposta(200);
      }),
    ).rejects.toThrow(/Gupy, Vagas.com.br, InfoJobs/);
    expect(chamou).toBe(false);
  });
  it("segue redirecionamento dentro dos sites permitidos", async () => {
    const v = await buscarVagaPorLink("https://ambev.gupy.io/jobs/1", async (url) =>
      url.endsWith("/1") ? resposta(301, "", { location: "/jobs/2" }) : resposta(200, paginaGupy(DESCRICAO)),
    );
    expect(v.titulo).toBe("Estágio em Dados");
  });
  it("bloqueia redirecionamento para fora da lista (proteção contra SSRF)", async () => {
    const pedidos: string[] = [];
    await expect(
      buscarVagaPorLink("https://ambev.gupy.io/jobs/1", async (url) => {
        pedidos.push(url);
        return resposta(302, "", { location: "https://169.254.169.254/latest/meta-data" });
      }),
    ).rejects.toThrow(ErroVaga);
    expect(pedidos).toEqual(["https://ambev.gupy.io/jobs/1"]);
  });
  it("vaga encerrada (404) tem mensagem própria", async () => {
    await expect(buscarVagaPorLink("https://ambev.gupy.io/jobs/1", async () => resposta(404))).rejects.toThrow(/encerrada/);
  });
  it("falha de rede vira mensagem amigável", async () => {
    await expect(
      buscarVagaPorLink("https://ambev.gupy.io/jobs/1", async () => {
        throw new TypeError("fetch failed");
      }),
    ).rejects.toMatchObject({ status: 502 });
  });
  it("página sem descrição de vaga (ex.: lista de vagas) tem mensagem própria", async () => {
    await expect(
      buscarVagaPorLink("https://www.vagas.com.br/vagas-de-dados", async () => resposta(200, "<html>lista</html>")),
    ).rejects.toThrow(/lista de vagas/);
  });
  it("respeita o charset da página (ISO-8859-1)", async () => {
    const html = paginaComum({ "@type": "JobPosting", title: "Vaga", description: "<p>Inglês intermediário e Excel avançado para relatórios</p>" });
    const corpo = new Uint8Array([...html].map((c) => c.charCodeAt(0) & 0xff)); // codifica em latin-1
    const v = await buscarVagaPorLink("https://ambev.gupy.io/jobs/1", async () =>
      new Response(corpo, { status: 200, headers: { "content-type": "text/html; charset=ISO-8859-1" } }),
    );
    expect(v.texto).toContain("Inglês intermediário e Excel avançado");
  });
  it("recusa página grande demais", async () => {
    const grande = "x".repeat(3 * 1024 * 1024 + 10);
    await expect(buscarVagaPorLink("https://ambev.gupy.io/jobs/1", async () => resposta(200, grande))).rejects.toThrow(/grande demais/);
  });
});
