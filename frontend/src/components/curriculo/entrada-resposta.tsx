import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { apenasDigitos, validarResposta, type Pergunta } from "@/lib/curriculo/perguntas";

/** Classe de cor: o Input do site usa "text-base", que no tema da MINT vira cor escura (ver MERGE.md). */
const LEGIVEL = "text-ink!";

const DICA: Record<Pergunta["resposta"]["tipo"], string> = {
  opcoes: "Escolha uma opção",
  numero: "Só números",
  mes: "Mês e ano",
  texto: "Resposta curta",
  link: "Link",
};

/**
 * Campo de resposta das perguntas de complemento. Muda conforme o tipo da pergunta:
 * botões, teclado numérico (só dígitos), seletor de mês/ano, texto curto ou link, sempre com limite.
 */
export function EntradaResposta({
  pergunta,
  onResponder,
  onPular,
}: {
  pergunta: Pergunta;
  onResponder: (valor: string, rotulo: string) => void;
  onPular: () => void;
}) {
  const [valor, setValor] = useState("");
  const [erro, setErro] = useState("");
  const r = pergunta.resposta;
  const id = `resposta-${pergunta.id}`;

  function enviar(bruto: string) {
    const v = validarResposta(r, bruto);
    if (!v.ok) {
      setErro(v.erro);
      return;
    }
    onResponder(v.valor, v.rotulo);
  }

  function aoEnviar(e: FormEvent) {
    e.preventDefault();
    enviar(valor);
  }

  const anoAtual = new Date().getFullYear();
  const contador = (r.tipo === "texto" || r.tipo === "link") && (
    <span className={valor.length >= r.max ? "text-brand-strong" : undefined}>
      {valor.length}/{r.max}
    </span>
  );

  return (
    <form onSubmit={aoEnviar} noValidate className="grid gap-3">
      <div className="flex items-baseline justify-between gap-3 font-mono text-[11px] tracking-wide text-[#b9a6e6]">
        <Label htmlFor={id} className="font-mono text-[11px] font-normal text-[#b9a6e6]">
          {DICA[r.tipo]}
          {r.tipo === "numero" && ` (${r.unidade}, de ${r.min} a ${r.max.toLocaleString("pt-BR")})`}
        </Label>
        {contador}
      </div>

      {r.tipo === "opcoes" ? (
        <div className="flex flex-wrap gap-2" role="group" aria-label="Opções de resposta">
          {r.opcoes.map((o) => (
            <Button key={o.valor} type="button" variant="outline" size="sm" onClick={() => enviar(o.valor)}>
              {o.rotulo}
            </Button>
          ))}
        </div>
      ) : (
        <div className="flex items-center gap-3">
          <Input
            id={id}
            autoFocus
            value={valor}
            aria-invalid={!!erro}
            aria-describedby={erro ? `${id}-erro` : undefined}
            onChange={(e) => {
              setValor(r.tipo === "numero" ? apenasDigitos(e.target.value) : e.target.value);
              setErro("");
            }}
            className={LEGIVEL}
            {...(r.tipo === "numero" && {
              type: "text",
              inputMode: "numeric" as const,
              pattern: "[0-9]*",
              maxLength: String(r.max).length,
              placeholder: `ex.: ${Math.min(40, r.max)}`,
            })}
            {...(r.tipo === "mes" && {
              type: "month",
              min: `${anoAtual - 10}-01`,
              max: `${anoAtual + 8}-12`,
              placeholder: "mm/aaaa",
            })}
            {...(r.tipo === "texto" && { type: "text", maxLength: r.max, placeholder: r.placeholder, enterKeyHint: "send" as const })}
            {...(r.tipo === "link" && {
              type: "url",
              inputMode: "url" as const,
              maxLength: r.max,
              placeholder: r.placeholder,
              autoCapitalize: "none",
              autoCorrect: "off",
            })}
          />
          {r.tipo === "numero" && <span className="shrink-0 text-sm text-muted-foreground">{r.unidade}</span>}
        </div>
      )}

      {erro && (
        <p id={`${id}-erro`} role="alert" className="text-xs text-destructive">
          {erro}
        </p>
      )}

      <div className="flex flex-col gap-3 sm:flex-row sm:justify-end">
        <Button type="button" variant="ghost" onClick={onPular}>
          Pular
        </Button>
        {r.tipo !== "opcoes" && <Button type="submit">Responder</Button>}
      </div>
    </form>
  );
}
