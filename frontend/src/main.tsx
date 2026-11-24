import { StrictMode, lazy, Suspense } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import "./index.css";

/*
 * Ponto de entrada do módulo isolado. No site institucional, este arquivo NÃO é copiado:
 * a rota /curriculo é registrada no main.tsx do site (ver MERGE.md).
 */
const CurriculoPage = lazy(() => import("@/pages/curriculo"));

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <BrowserRouter>
      <header className="fixed inset-x-0 top-0 z-40 border-b border-border bg-deep/90 backdrop-blur">
        <div className="container-mint flex h-16 items-center">
          <span className="font-display text-2xl font-bold tracking-wide">
            M<span className="text-brand">I</span>NT
          </span>
          <span className="ml-3 font-mono text-[11px] uppercase tracking-[0.22em] text-cyan">Triagem de currículo</span>
        </div>
      </header>
      <main className="pt-16">
        <Suspense fallback={<div className="min-h-[70vh]" />}>
          <Routes>
            <Route path="/" element={<Navigate to="/curriculo" replace />} />
            <Route path="curriculo" element={<CurriculoPage />} />
            {/* No módulo isolado as trilhas não existem; no site, esta rota vem do próprio site. */}
            <Route
              path="trilhas/:slug"
              element={<p className="container-mint py-16 text-muted-foreground">Esta trilha existe no site da MINT. Aqui, no módulo isolado, o link é só ilustrativo.</p>}
            />
          </Routes>
        </Suspense>
      </main>
    </BrowserRouter>
  </StrictMode>,
);
