import { useEffect, useRef } from "react";
import { Button } from "@/components/ui/button";
import { Avatar, BolhaMensagem, Digitando } from "./mensagem";
import { EntradaCurriculo } from "./entrada-curriculo";
import { EntradaResposta } from "./entrada-resposta";
import { EntradaVaga } from "./entrada-vaga";
import type { Conversa } from "./use-conversa";

/** Nome da assistente (confirmado pelo grupo). Trocar aqui muda o chat inteiro. */
export const ASSISTENTE_NOME = "Mayara";

export function Chat({ conversa }: { conversa: Conversa }) {
  const { estado } = conversa;
  const lista = useRef<HTMLDivElement>(null);

  // Rola até a última mensagem sempre que a conversa avança.
  useEffect(() => {
    lista.current?.scrollTo({ top: lista.current.scrollHeight, behavior: "smooth" });
  }, [estado.mensagens.length, estado.etapa]);

  return (
    <section aria-label={`Conversa com ${ASSISTENTE_NOME}`} className="flex flex-col border border-brand/25 bg-surface">
      <header className="flex items-center gap-3 border-b border-border px-5 py-4">
        <Avatar nome={ASSISTENTE_NOME} className="size-10 text-lg" />
        <div>
          <p className="font-display text-lg leading-none font-bold">{ASSISTENTE_NOME}</p>
          <p className="mt-1 font-mono text-[11px] text-cyan">Assistente de carreira · automática, por regras</p>
        </div>
      </header>

      <div
        ref={lista}
        role="log"
        aria-live="polite"
        aria-label="Mensagens"
        tabIndex={0}
        className="max-h-[56vh] min-h-[280px] space-y-4 overflow-y-auto px-5 py-5"
      >
        {estado.mensagens.map((m) => (
          <BolhaMensagem key={m.id} mensagem={m} nomeAssistente={ASSISTENTE_NOME} />
        ))}
        {estado.etapa === "analisando" && <Digitando nomeAssistente={ASSISTENTE_NOME} />}
      </div>

      <div className="border-t border-border px-5 py-5">
        {estado.etapa === "curriculo" && <EntradaCurriculo key={estado.curriculo} valorInicial={estado.curriculo} onEnviar={conversa.enviarCurriculo} />}
        {estado.etapa === "vaga" && (
          <EntradaVaga
            onEnviar={conversa.enviarVaga}
            onSiteBloqueado={conversa.siteBloqueado}
            complemento={!!estado.vagaParcial}
            onAnalisarAssimMesmo={conversa.analisarAssimMesmo}
          />
        )}
        {estado.etapa === "analisando" && <p className="font-mono text-xs text-muted-foreground">Analisando seu currículo…</p>}
        {estado.etapa === "perguntas" && estado.perguntas[0] && (
          <EntradaResposta
            key={`${estado.perguntas[0].id}-${estado.mensagens.length}`}
            pergunta={estado.perguntas[0]}
            onResponder={conversa.responder}
            onPular={conversa.pular}
          />
        )}
        {estado.etapa === "resultado" && (
          <div className="flex flex-wrap gap-2" role="group" aria-label="Respostas rápidas">
            {estado.trechos.length > 0 ? (
              <Button size="sm" onClick={conversa.aplicarTrechos}>
                Atualizar meu currículo com isso
              </Button>
            ) : (
              <Button size="sm" onClick={conversa.iniciarPerguntas}>
                Me ajude a completar
              </Button>
            )}
            <Button variant="outline" size="sm" onClick={conversa.comoEscrever}>
              Como escrevo isso?
            </Button>
            <Button
              variant="outline"
              size="sm"
              className="lg:hidden"
              onClick={() => document.getElementById("relatorio")?.scrollIntoView({ behavior: "smooth" })}
            >
              Ver relatório completo
            </Button>
            <Button variant="outline" size="sm" onClick={conversa.outraVaga}>
              Analisar outra vaga
            </Button>
            <Button variant="outline" size="sm" onClick={conversa.atualizarCurriculo}>
              Atualizar currículo
            </Button>
            <Button variant="ghost" size="sm" onClick={conversa.recomecar}>
              Recomeçar
            </Button>
          </div>
        )}
      </div>
    </section>
  );
}
