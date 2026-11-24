import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { contarPalavras } from "@/lib/curriculo/normalizar";

const MIN_PALAVRAS = 20;
const MAX_CARACTERES = 20000;

export function EntradaCurriculo({ valorInicial = "", onEnviar }: { valorInicial?: string; onEnviar: (texto: string) => void }) {
  const [texto, setTexto] = useState(valorInicial);
  const [erro, setErro] = useState("");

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
      <Label htmlFor="curriculo" className="font-mono text-[11px] font-normal tracking-wide text-[#b9a6e6]">
        Texto do seu currículo
      </Label>
      <Textarea
        id="curriculo"
        value={texto}
        maxLength={MAX_CARACTERES}
        onChange={(e) => {
          setTexto(e.target.value);
          setErro("");
        }}
        aria-invalid={!!erro}
        aria-describedby={erro ? "curriculo-erro" : "curriculo-dica"}
        placeholder="Cole aqui o texto do currículo: contato, resumo, formação, projetos, experiência, habilidades..."
        className="min-h-40"
      />
      {erro ? (
        <p id="curriculo-erro" role="alert" className="text-xs text-destructive">
          {erro}
        </p>
      ) : (
        <p id="curriculo-dica" className="font-mono text-[11px] text-muted-foreground/80">
          Fica só no seu navegador. Nada é enviado nem salvo.
        </p>
      )}
      <Button type="submit" className="w-full sm:w-auto sm:justify-self-end">
        Enviar currículo
      </Button>
    </form>
  );
}
