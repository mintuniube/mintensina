import { useState } from "react";
import { Link } from "react-router-dom";
import { Check, Copy, TriangleAlert } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { relatorioEmTexto } from "@/lib/curriculo/conversa";
import type { Trecho } from "@/lib/curriculo/perguntas";
import type { Resultado, Trilha } from "@/lib/curriculo/tipos";

const FAIXA = { alta: "Muito bem alinhado", media: "No caminho certo", baixa: "Há bastante a fortalecer" } as const;

function trilhasSugeridas(r: Resultado): Trilha[] {
  const vistas = new Map<string, Trilha>();
  for (const s of [...r.faltandoObrigatorios, ...r.faltandoDesejaveis]) {
    if (s.trilha && !vistas.has(s.trilha.slug)) vistas.set(s.trilha.slug, s.trilha);
  }
  return [...vistas.values()];
}

export function Relatorio({ resultado: r, trechos = [] }: { resultado: Resultado; trechos?: Trecho[] }) {
  const [copia, setCopia] = useState<"idle" | "ok" | "erro">("idle");
  const trilhas = trilhasSugeridas(r);

  async function copiar() {
    try {
      await navigator.clipboard.writeText(relatorioEmTexto(r, trechos));
      setCopia("ok");
    } catch {
      setCopia("erro");
    }
    window.setTimeout(() => setCopia("idle"), 2500);
  }

  return (
    <aside id="relatorio" aria-label="Relatório da análise" className="scroll-mt-24 border border-brand/25 bg-surface p-5 md:p-6">
      <p className="eyebrow">Relatório</p>

      <div className="mt-5">
        <p className="font-display text-6xl leading-none font-bold">
          <span className="text-gradient">{r.score}</span>
          <span className="text-2xl text-muted-foreground">%</span>
        </p>
        <p className="mt-2 text-sm font-medium text-[#cfc3ea]">
          {r.totalRequisitos > 0 ? FAIXA[r.faixa] : "Nota da estrutura do currículo (a vaga não tinha requisitos reconhecíveis)"}
        </p>
        <Progress
          value={r.score}
          className="mt-4"
          aria-label={r.totalRequisitos > 0 ? `Aderência à vaga: ${r.score}%` : `Estrutura do currículo: ${r.score}%`}
        />
      </div>

      {r.totalRequisitos > 0 && (
        <section className="mt-8">
          <h3 className="font-mono text-[11px] tracking-wide text-[#b9a6e6]">REQUISITOS DA VAGA ({r.totalRequisitos})</h3>
          <div className="mt-3 flex flex-wrap gap-2">
            {r.presentes.map((p) => (
              <Badge key={p.skill.id} variant="signal" title={p.peso === "obrigatorio" ? "Obrigatório" : "Diferencial"}>
                <Check className="size-3" aria-hidden /> {p.skill.nome}
              </Badge>
            ))}
            {r.faltandoObrigatorios.map((s) => (
              <Badge key={s.titulo} variant="brand" title="Obrigatório, ainda não aparece">
                {s.titulo}
              </Badge>
            ))}
            {r.faltandoDesejaveis.map((s) => (
              <Badge key={s.titulo} variant="outline" className="border-ink/25 text-[#b9a6e6]" title="Diferencial, ainda não aparece">
                {s.titulo}
              </Badge>
            ))}
          </div>
          <p className="mt-3 font-mono text-[11px] text-muted-foreground/80">
            Ciano: já aparece · Magenta: obrigatório que falta · Cinza: diferencial que falta
          </p>
        </section>
      )}

      <section className="mt-8">
        <h3 className="font-mono text-[11px] tracking-wide text-[#b9a6e6]">CHECKLIST DO CURRÍCULO</h3>
        <ul className="mt-3 space-y-2">
          {r.checklist.map((item) => (
            <li key={item.id} className="flex items-start gap-2 text-sm">
              {item.ok ? (
                <Check className="mt-0.5 size-4 shrink-0 text-cyan" aria-label="ok" />
              ) : (
                <TriangleAlert className="mt-0.5 size-4 shrink-0 text-brand-strong" aria-label="atenção" />
              )}
              <span className={item.ok ? "text-[#cfc3ea]" : "text-paper"}>{item.titulo}</span>
            </li>
          ))}
        </ul>
      </section>

      {trechos.length > 0 && (
        <section className="mt-8">
          <h3 className="font-mono text-[11px] tracking-wide text-[#b9a6e6]">TRECHOS PARA O SEU CURRÍCULO</h3>
          <ul className="mt-3 space-y-2">
            {trechos.map((t, i) => (
              <li key={i} className="border-l-2 border-cyan bg-deep/60 px-3 py-2 text-sm leading-relaxed text-paper">
                <span className="block font-mono text-[10px] tracking-wide text-cyan">{t.secao}</span>
                {t.texto}
              </li>
            ))}
          </ul>
        </section>
      )}

      {trilhas.length > 0 && (
        <section className="mt-8">
          <h3 className="font-mono text-[11px] tracking-wide text-[#b9a6e6]">TRILHAS DA MINT PARA ESTUDAR</h3>
          <ul className="mt-3 space-y-2">
            {trilhas.map((t) => (
              <li key={t.slug}>
                <Link to={t.href} className="group inline-flex items-center gap-1 text-sm font-medium text-cyan hover:text-brand-strong">
                  {t.titulo}
                  <span className="transition-transform group-hover:translate-x-1">→</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      <Button variant="outline" size="sm" className="mt-8 w-full" onClick={copiar}>
        <Copy />
        {copia === "ok" ? "Relatório copiado!" : copia === "erro" ? "Não consegui copiar" : "Copiar relatório"}
      </Button>
      <p className="mt-4 font-mono text-[11px] leading-relaxed text-muted-foreground/70">
        Análise automática por regras. É um guia para você ajustar o currículo, não uma avaliação definitiva.
      </p>
    </aside>
  );
}

export function ComoFunciona() {
  const passos = [
    ["01", "Cole seu currículo", "O texto fica só no seu navegador."],
    ["02", "Mande a vaga", "Cole o link (Gupy, Vagas.com.br, InfoJobs) ou o texto completo."],
    ["03", "Receba o diagnóstico", "O que combina, o que falta e como escrever cada ajuste."],
  ];
  return (
    <aside aria-label="Como funciona" className="border border-brand/25 bg-surface p-5 md:p-6">
      <p className="eyebrow">Como funciona</p>
      <ol className="mt-5 space-y-5">
        {passos.map(([n, titulo, texto]) => (
          <li key={n} className="flex gap-4">
            <span className="font-mono text-sm text-brand-strong">{n}</span>
            <span>
              <span className="block font-display text-lg leading-tight font-bold">{titulo}</span>
              <span className="mt-1 block text-sm text-[#cfc3ea]">{texto}</span>
            </span>
          </li>
        ))}
      </ol>
      <p className="mt-6 border-t border-border pt-5 text-sm leading-relaxed text-muted-foreground">
        A triagem imita o que sistemas de recrutamento (ATS) fazem: procura no currículo as palavras-chave e a estrutura que a vaga espera.
        Não usa inteligência artificial. Seu currículo não sai do seu navegador; se você mandar o link da vaga, só o link é consultado.
      </p>
    </aside>
  );
}
