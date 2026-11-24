import { useCallback, useEffect, useReducer, useRef } from "react";
import { analisar } from "@/lib/curriculo/analise";
import { estadoInicial, reducer, type OrigemVaga } from "@/lib/curriculo/estado";

/** Pausa curta antes do resultado, só para dar ritmo de conversa. */
const ATRASO_ANALISE_MS = 600;

export function useConversa(nomeAssistente: string) {
  const [estado, dispatch] = useReducer(reducer, nomeAssistente, estadoInicial);
  const timer = useRef<number | undefined>(undefined);
  const curriculo = useRef(estado.curriculo);
  curriculo.current = estado.curriculo;

  useEffect(() => () => window.clearTimeout(timer.current), []);

  const enviarCurriculo = useCallback((texto: string) => dispatch({ tipo: "enviar-curriculo", texto }), []);

  const enviarVaga = useCallback((texto: string, origem?: OrigemVaga) => {
    dispatch({ tipo: "enviar-vaga", texto, origem });
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => {
      dispatch({ tipo: "concluir", resultado: analisar(curriculo.current, texto) });
    }, ATRASO_ANALISE_MS);
  }, []);

  const recomecar = useCallback(() => {
    window.clearTimeout(timer.current);
    dispatch({ tipo: "recomecar" });
  }, []);

  return {
    estado,
    enviarCurriculo,
    enviarVaga,
    recomecar,
    comoEscrever: useCallback(() => dispatch({ tipo: "como-escrever" }), []),
    outraVaga: useCallback(() => dispatch({ tipo: "outra-vaga" }), []),
    atualizarCurriculo: useCallback(() => dispatch({ tipo: "atualizar-curriculo" }), []),
  };
}

export type Conversa = ReturnType<typeof useConversa>;
