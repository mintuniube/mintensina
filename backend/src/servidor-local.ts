/**
 * Servidor MÍNIMO para rodar a feature isolada (fora do site). NÃO é copiado no merge:
 * no site, a rota é registrada no app.ts dele (ver MERGE.md).
 */
import express from "express";
import { errorHandler } from "./middleware/errors";
import { vagasRouter } from "./routes/vagas";

const PORTA = Number(process.env.PORT ?? 3333);
const app = express();

app.set("trust proxy", 1);
app.use(express.json({ limit: "100kb" }));
app.get("/api/health", (_req, res) => {
  res.json({ status: "ok" });
});
app.use("/api/vagas", vagasRouter);
app.use((_req, res) => {
  res.status(404).json({ error: "Rota não encontrada." });
});
app.use(errorHandler);

app.listen(PORTA, () => console.log(`API da triagem de currículo em http://localhost:${PORTA}`));
