import { useRef, useState, type ChangeEvent, type FormEvent } from "react";
import { FileText, LoaderCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { contarPalavras } from "@/lib/curriculo/normalizar";
import { ErroArquivo, arquivoParaTexto } from "@/lib/curriculo/pdf";
import { LIMITES } from "@/lib/curriculo/perguntas";

const MIN_PALAVRAS = 20;
const MAX_CARACTERES = LIMITES.curriculo;

export function EntradaCurriculo({ valorInicial = "", onEnviar }: { valorInicial?: string; onEnviar: (texto: string) => void }) {
  const [texto, setTexto] = useState(valorInicial);
  const [erro, setErro] = useState("");
  const [lendo, setLendo] = useState(false);
  const [arquivoLido, setArquivoLido] = useState("");
  const inputArquivo = useRef<HTMLInputElement>(null);

  async function aoEscolherArquivo(e: ChangeEvent<HTMLInputElement>) {
    const arquivo = e.target.files?.[0];
    e.target.value = ""; // permite escolher o mesmo arquivo de novo
    if (!arquivo) return;
    setLendo(true);
    setErro("");
    try {
      const lido = await arquivoParaTexto(arquivo);
      setTexto(lido);
      setArquivoLido(`${arquivo.name} lido (${contarPalavras(lido)} palavras). Confira o texto e clique em "Enviar currículo".`);
    } catch (err) {
      setErro(err instanceof ErroArquivo ? err.message : "Não consegui ler esse arquivo. Cole o texto do currículo.");
    } finally {
      setLendo(false);
    }
  }

  function enviar(e: FormEvent) {
    e.preventDefault();
    if (contarPalavras(texto) < MIN_PALAVRAS) {
      setErro(`O texto está curto demais (mínimo de ${MIN_PALAVRAS} palavras). Cole o currículo completo para uma análise útil.`);
      return;
    }
    onEnviar(texto.trim());
  }

  return (
    <form onSubmit={enviar} noValidate className="grid gap-3">
      <div className="flex items-baseline justify-between gap-3">
        <Label htmlFor="curriculo" className="font-mono text-[11px] font-normal tracking-wide text-[#b9a6e6]">
          Texto do seu currículo
        </Label>
        <span className="font-mono text-[11px] text-muted-foreground/70">
          {texto.length.toLocaleString("pt-BR")}/{MAX_CARACTERES.toLocaleString("pt-BR")}
        </span>
      </div>
      <Textarea
        id="curriculo"
        value={texto}
        maxLength={MAX_CARACTERES}
        onChange={(e) => {
          setTexto(e.target.value);
          setErro("");
          setArquivoLido("");
        }}
        aria-invalid={!!erro}
        aria-describedby={erro ? "curriculo-erro" : "curriculo-dica"}
        placeholder="Cole aqui o texto do currículo: contato, resumo, formação, projetos, experiência, habilidades..."
        // "text-ink!": o Textarea do site usa "text-base", que no tema da MINT vira COR (--base, roxo-escuro)
        // em vez de tamanho de fonte, deixando o texto ilegível. O "!" garante a cor clara sem alterar o componente.
        className="field-sizing-content min-h-40 max-h-[28rem] text-ink! leading-relaxed"
      />
      {erro ? (
        <p id="curriculo-erro" role="alert" className="text-xs text-destructive">
          {erro}
        </p>
      ) : (
        <p id="curriculo-dica" className="font-mono text-[11px] text-muted-foreground/80">
          {arquivoLido ? <span className="text-cyan">{arquivoLido}</span> : "Cole o texto ou envie um PDF: a leitura acontece no seu navegador. Nada é enviado nem salvo."}
        </p>
      )}
      <div className="flex flex-col gap-3 sm:flex-row sm:justify-end">
        <input ref={inputArquivo} type="file" accept=".pdf,.txt,application/pdf,text/plain" onChange={aoEscolherArquivo} className="sr-only" tabIndex={-1} aria-hidden />
        <Button type="button" variant="outline" disabled={lendo} onClick={() => inputArquivo.current?.click()}>
          {lendo ? <LoaderCircle className="animate-spin" /> : <FileText />}
          {lendo ? "Lendo arquivo…" : "Enviar PDF ou TXT"}
        </Button>
        <Button type="submit" disabled={lendo}>
          Enviar currículo
        </Button>
      </div>
    </form>
  );
}
