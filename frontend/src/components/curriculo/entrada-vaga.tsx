import { useState, type FormEvent } from "react";
import { Link2, LoaderCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import type { OrigemVaga } from "@/lib/curriculo/estado";
import { ErroLink, SITES_DE_VAGA_SUPORTADOS, buscarVagaPorLink, dominioDoLink, pareceLink } from "@/lib/curriculo/link";
import { LIMITES } from "@/lib/curriculo/perguntas";

/** Mínimo só para evitar envio vazio; se faltar informação, a Mayara pergunta no chat. */
const MIN_CARACTERES = 30;
const MAX_CARACTERES = LIMITES.vaga;

export function EntradaVaga({
  onEnviar,
  onSiteBloqueado,
  complemento = false,
  onAnalisarAssimMesmo,
}: {
  onEnviar: (texto: string, origem?: OrigemVaga) => void;
  /** Site que bloqueia leitura por terceiros: a Mayara avisa no chat e o campo é limpo para colar o texto. */
  onSiteBloqueado: (site: string) => void;
  /** A Mayara pediu mais informação: o que for colado é somado à vaga anterior. */
  complemento?: boolean;
  onAnalisarAssimMesmo?: () => void;
}) {
  const [texto, setTexto] = useState("");
  const [erro, setErro] = useState("");
  const [buscando, setBuscando] = useState(false);
  const ehLink = pareceLink(texto);

  async function enviar(e: FormEvent) {
    e.preventDefault();
    if (ehLink) {
      setBuscando(true);
      setErro("");
      try {
        const vaga = await buscarVagaPorLink(texto);
        onEnviar(vaga.texto, { fonte: vaga.fonte, titulo: vaga.titulo, empresa: vaga.empresa });
        // Se a Mayara pedir mais informação, o campo continua na tela: limpa o link para colar o complemento.
        setTexto("");
      } catch (err) {
        if (err instanceof ErroLink && err.siteBloqueado) {
          setTexto("");
          onSiteBloqueado(err.siteBloqueado);
        } else {
          setErro(err instanceof ErroLink ? err.message : "Não consegui ler essa vaga. Cole o texto da vaga.");
        }
      } finally {
        setBuscando(false);
      }
      return;
    }
    if (texto.trim().length < MIN_CARACTERES) {
      setErro("O texto está curto demais. Cole o link da vaga ou a descrição (título, requisitos, atividades e diferenciais).");
      return;
    }
    onEnviar(texto.trim());
    setTexto("");
  }

  return (
    <form onSubmit={enviar} noValidate className="grid gap-3">
      <div className="flex items-baseline justify-between gap-3">
        <Label htmlFor="vaga" className="font-mono text-[11px] font-normal tracking-wide text-[#b9a6e6]">
          {complemento ? "Mais uma parte da vaga (requisitos ou qualificações)" : "Link ou texto da vaga"}
        </Label>
        {!ehLink && (
          <span className="font-mono text-[11px] text-muted-foreground/70">
            {texto.length.toLocaleString("pt-BR")}/{MAX_CARACTERES.toLocaleString("pt-BR")}
          </span>
        )}
      </div>
      <Textarea
        id="vaga"
        value={texto}
        maxLength={MAX_CARACTERES}
        disabled={buscando}
        onChange={(e) => {
          setTexto(e.target.value);
          setErro("");
        }}
        aria-invalid={!!erro}
        aria-describedby={erro ? "vaga-erro" : "vaga-dica"}
        placeholder={
          complemento
            ? "Cole aqui a parte da vaga com o que ela pede: requisitos, qualificações, conhecimentos..."
            : `Cole o link da vaga (${SITES_DE_VAGA_SUPORTADOS.join(", ")}) ou o texto completo: título, requisitos, atividades e diferenciais.`
        }
        // "text-ink!": o Textarea do site usa "text-base", que no tema da MINT vira COR (--base, roxo-escuro)
        // em vez de tamanho de fonte, deixando o texto ilegível. O "!" garante a cor clara sem alterar o componente.
        className={ehLink ? "min-h-0 h-14 resize-none text-ink!" : "field-sizing-content min-h-40 max-h-[28rem] text-ink! leading-relaxed"}
      />
      {erro ? (
        <p id="vaga-erro" role="alert" className="text-xs leading-relaxed text-destructive">
          {erro}
        </p>
      ) : (
        <p id="vaga-dica" className="font-mono text-[11px] leading-relaxed text-muted-foreground/80">
          {ehLink ? (
            <span className="text-cyan">
              Link detectado ({dominioDoLink(texto)}). Vou buscar a vaga para você. Só o link é consultado; seu currículo continua no navegador.
            </span>
          ) : (
            `Leio links da ${SITES_DE_VAGA_SUPORTADOS.join(", ")}. LinkedIn, Indeed e Glassdoor bloqueiam a leitura: nesses, copie o texto da vaga.`
          )}
        </p>
      )}
      <div className="flex flex-col gap-3 sm:flex-row sm:justify-end">
        {complemento && onAnalisarAssimMesmo && (
          <Button type="button" variant="outline" disabled={buscando} onClick={onAnalisarAssimMesmo}>
            Analisar assim mesmo
          </Button>
        )}
        <Button type="submit" disabled={buscando}>
          {buscando ? <LoaderCircle className="animate-spin" /> : ehLink ? <Link2 /> : null}
          {buscando ? "Lendo a vaga…" : ehLink ? "Buscar vaga e analisar" : complemento ? "Enviar" : "Analisar currículo"}
        </Button>
      </div>
    </form>
  );
}
