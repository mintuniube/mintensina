import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

const MIN_CARACTERES = 150;
const MAX_CARACTERES = 20000;

export function EntradaVaga({ onEnviar }: { onEnviar: (texto: string) => void }) {
  const [texto, setTexto] = useState("");
  const [erro, setErro] = useState("");

  function enviar(e: FormEvent) {
    e.preventDefault();
    if (texto.trim().length < MIN_CARACTERES) {
      setErro("A descrição está curta. Cole a vaga inteira (título, requisitos, atividades e diferenciais) para eu conseguir comparar.");
      return;
    }
    onEnviar(texto.trim());
  }

  return (
    <form onSubmit={enviar} noValidate className="grid gap-3">
      <Label htmlFor="vaga" className="font-mono text-[11px] font-normal tracking-wide text-[#b9a6e6]">
        Descrição da vaga
      </Label>
      <Textarea
        id="vaga"
        value={texto}
        maxLength={MAX_CARACTERES}
        onChange={(e) => {
          setTexto(e.target.value);
          setErro("");
        }}
        aria-invalid={!!erro}
        aria-describedby={erro ? "vaga-erro" : "vaga-dica"}
        placeholder="Cole aqui a vaga: título, requisitos, atividades e diferenciais."
        // "text-ink!": o Textarea do site usa "text-base", que no tema da MINT vira COR (--base, roxo-escuro)
        // em vez de tamanho de fonte, deixando o texto ilegível. O "!" garante a cor clara sem alterar o componente.
        className="field-sizing-content min-h-40 max-h-[28rem] text-ink! leading-relaxed"
      />
      {erro ? (
        <p id="vaga-erro" role="alert" className="text-xs text-destructive">
          {erro}
        </p>
      ) : (
        <p id="vaga-dica" className="font-mono text-[11px] text-muted-foreground/80">
          Dica: copie do LinkedIn, Gupy, Vagas.com ou do e-mail da empresa. Quanto mais completo, melhor.
        </p>
      )}
      <Button type="submit" className="w-full sm:w-auto sm:justify-self-end">
        Analisar currículo
      </Button>
    </form>
  );
}
