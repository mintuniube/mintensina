import { Router, type Request } from "express";
import { z } from "zod";
import { HttpError } from "../middleware/errors";
import { ErroVaga, buscarVagaPorLink } from "../lib/vaga-por-link";

export const vagasRouter = Router();

const schema = z.object({ url: z.string().trim().min(4).max(2000) });

/** Limite simples por IP (em memória): evita que a rota vire um "robô de leitura" de terceiros. */
const JANELA_MS = 5 * 60 * 1000;
const MAX_POR_JANELA = 15;
const consultas = new Map<string, number[]>();

function dentroDoLimite(req: Request): boolean {
  const chave = req.ip ?? "desconhecido";
  const agora = Date.now();
  const recentes = (consultas.get(chave) ?? []).filter((t) => agora - t < JANELA_MS);
  if (recentes.length >= MAX_POR_JANELA) {
    consultas.set(chave, recentes);
    return false;
  }
  recentes.push(agora);
  consultas.set(chave, recentes);
  if (consultas.size > 5000) {
    // Não deixa o mapa crescer sem limite, mas só descarta quem já saiu da janela (limpar tudo zeraria o limite de todos).
    for (const [ip, tempos] of consultas) {
      if (tempos.every((t) => agora - t >= JANELA_MS)) consultas.delete(ip);
    }
  }
  return true;
}

/**
 * POST /api/vagas/extrair  { url }  →  { fonte, titulo, empresa?, texto }
 * Lê a vaga a partir do link. Não recebe nem guarda currículo.
 */
vagasRouter.post("/extrair", async (req, res) => {
  const { url } = schema.parse(req.body);
  if (!dentroDoLimite(req)) {
    throw new HttpError(429, "Muitas consultas seguidas. Espere alguns minutos ou cole o texto da vaga.");
  }
  try {
    res.json(await buscarVagaPorLink(url));
  } catch (err) {
    if (err instanceof ErroVaga && err.codigo) {
      // Resposta direta (e não via HttpError) para levar o código junto, sem alterar o errorHandler do site.
      res.status(err.status).json({ error: err.message, codigo: err.codigo, site: err.site });
      return;
    }
    if (err instanceof ErroVaga) throw new HttpError(err.status, err.message);
    throw err;
  }
});
