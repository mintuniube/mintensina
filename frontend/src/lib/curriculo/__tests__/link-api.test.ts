import { afterEach, describe, expect, it, vi } from "vitest";
import { ErroLink, buscarVagaPorLink } from "../link";

function respostaFake(status: number, corpo: string) {
  return vi.fn().mockResolvedValue(new Response(corpo, { status, headers: { "content-type": "application/json" } }));
}

describe("buscarVagaPorLink (cliente)", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("devolve a vaga quando a API responde no formato esperado", async () => {
    vi.stubGlobal("fetch", respostaFake(200, JSON.stringify({ fonte: "Gupy", titulo: "Estágio", texto: "Estágio\n\nSQL" })));
    await expect(buscarVagaPorLink("ambev.gupy.io/jobs/1")).resolves.toMatchObject({ fonte: "Gupy", texto: "Estágio\n\nSQL" });
  });
  it("resposta 200 fora do formato (ex.: página HTML de fallback) vira erro amigável, sem quebrar a página", async () => {
    vi.stubGlobal("fetch", respostaFake(200, "<!doctype html><html>index</html>"));
    await expect(buscarVagaPorLink("ambev.gupy.io/jobs/1")).rejects.toThrow(ErroLink);
  });
  it("site bloqueado traz o nome do site", async () => {
    vi.stubGlobal("fetch", respostaFake(422, JSON.stringify({ error: "x", codigo: "site-bloqueado", site: "LinkedIn" })));
    await expect(buscarVagaPorLink("linkedin.com/jobs/view/1")).rejects.toMatchObject({ siteBloqueado: "LinkedIn" });
  });
  it("servidor fora do ar vira mensagem para colar o texto", async () => {
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new TypeError("Failed to fetch")));
    await expect(buscarVagaPorLink("ambev.gupy.io/jobs/1")).rejects.toThrow(/Cole o texto/);
  });
});
