import { Fragment } from "react";
import { cn } from "@/lib/utils";
import type { Mensagem } from "@/lib/curriculo/conversa";

/** Renderiza "**negrito**" sem usar dangerouslySetInnerHTML. */
export function Rich({ texto }: { texto: string }) {
  return (
    <>
      {texto.split(/(\*\*[^*]+\*\*)/g).map((parte, i) =>
        parte.startsWith("**") && parte.endsWith("**") ? (
          <strong key={i} className="font-semibold text-paper">
            {parte.slice(2, -2)}
          </strong>
        ) : (
          <Fragment key={i}>{parte}</Fragment>
        ),
      )}
    </>
  );
}

export function Avatar({ nome, className }: { nome: string; className?: string }) {
  return (
    <span
      aria-hidden
      className={cn("grid size-9 shrink-0 place-items-center bg-brand font-display text-base font-bold text-white", className)}
    >
      {nome.charAt(0).toUpperCase()}
    </span>
  );
}

export function BolhaMensagem({ mensagem, nomeAssistente }: { mensagem: Mensagem; nomeAssistente: string }) {
  const minha = mensagem.autor === "estudante";
  return (
    <div className={cn("flex gap-3", minha && "flex-row-reverse")}>
      {!minha && <Avatar nome={nomeAssistente} className="mt-0.5" />}
      <div
        className={cn(
          "max-w-[85%] border px-4 py-3 text-[15px] leading-relaxed",
          minha ? "border-brand/50 bg-brand/15 text-paper" : "border-border bg-surface-2 text-[#cfc3ea]",
        )}
      >
        <p>
          <Rich texto={mensagem.texto} />
        </p>
        {mensagem.itens && (
          <ul className="mt-3 space-y-2">
            {mensagem.itens.map((item, i) => (
              <li key={i} className="flex gap-2">
                <span aria-hidden className="mt-2 size-1.5 shrink-0 bg-cyan" />
                <span>
                  <Rich texto={item} />
                </span>
              </li>
            ))}
          </ul>
        )}
        {mensagem.exemplos && (
          <ul className="mt-3 space-y-2">
            {mensagem.exemplos.map((ex, i) => (
              <li key={i} className="border-l-2 border-cyan bg-deep/60 px-3 py-2 font-mono text-[13px] leading-relaxed text-paper">
                <Rich texto={ex} />
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}

export function Digitando({ nomeAssistente }: { nomeAssistente: string }) {
  return (
    <div className="flex gap-3" role="status" aria-label={`${nomeAssistente} está analisando`}>
      <Avatar nome={nomeAssistente} className="mt-0.5" />
      <div className="flex items-center gap-1.5 border border-border bg-surface-2 px-4 py-4">
        {[0, 1, 2].map((i) => (
          <span key={i} className="size-2 animate-pulse-dot bg-cyan" style={{ animationDelay: `${i * 200}ms` }} />
        ))}
        <span className="sr-only">Analisando…</span>
      </div>
    </div>
  );
}
