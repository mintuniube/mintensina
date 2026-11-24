import { useCallback, useEffect, useReducer, useRef } from "react";
import { analisar } from "@/lib/curriculo/analise";
import { estadoInicial, proximoPassoDaVaga, reducer, type ModoVaga, type OrigemVaga } from "@/lib/curriculo/estado";
import { curriculoComTrechos } from "@/lib/curriculo/perguntas";

/** Pausa curta antes do resultado, só para dar ritmo de conversa. */
const ATRASO_ANALISE_MS = 600;

export function useConversa(nomeAssistente: string) {
  const [estado, dispatch] = useReducer(reducer, nomeAssistente, estadoInicial);
  const timer = useRef<number | undefined>(undefined);
  const curriculo = useRef(estado.curriculo);
  curriculo.current = estado.curriculo;
  const vagaParcial = useRef(estado.vagaParcial);
  vagaParcial.current = estado.vagaParcial;
  const vaga = useRef(estado.vaga);
  vaga.current = estado.vaga;
  const trechos = useRef(estado.trechos);
  trechos.current = estado.trechos;

  useEffect(() => () => window.clearTimeout(timer.current), []);

  const enviarCurriculo = useCallback((texto: string) => dispatch({ tipo: "enviar-curriculo", texto }), []);

  const analisarVaga = useCallback((texto: string, origem: OrigemVaga | undefined, modo: ModoVaga) => {
    dispatch({ tipo: "enviar-vaga", texto, origem, modo });
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => {
      dispatch({ tipo: "concluir", resultado: analisar(curriculo.current, texto) });
    }, ATRASO_ANALISE_MS);
  }, []);

  /** Recebe um trecho de vaga. Se ainda não há requisitos reconhecíveis, a Mayara pergunta em vez de analisar. */
  const enviarVaga = useCallback(
    (texto: string, origem?: OrigemVaga) => {
      const { completo, modo, temRequisitos } = proximoPassoDaVaga(vagaParcial.current, texto);
      if (!temRequisitos) {
        dispatch({ tipo: "pedir-mais-vaga", texto: completo, origem, modo });
        return;
      }
      analisarVaga(completo, origem, modo);
    },
    [analisarVaga],
  );

  /** Soma os trechos das perguntas ao currículo e reanalisa a mesma vaga. */
  const aplicarTrechos = useCallback(() => {
    const novoCurriculo = curriculoComTrechos(curriculo.current, trechos.current);
    dispatch({ tipo: "aplicar-trechos" });
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => {
      dispatch({ tipo: "concluir", resultado: analisar(novoCurriculo, vaga.current) });
    }, ATRASO_ANALISE_MS);
  }, []);

  const analisarAssimMesmo = useCallback(() => {
    if (vagaParcial.current) analisarVaga(vagaParcial.current, undefined, "assim-mesmo");
  }, [analisarVaga]);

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
    siteBloqueado: useCallback((site: string) => dispatch({ tipo: "site-bloqueado", site }), []),
    analisarAssimMesmo,
    aplicarTrechos,
    iniciarPerguntas: useCallback(() => dispatch({ tipo: "iniciar-perguntas" }), []),
    responder: useCallback((valor: string, rotulo: string) => dispatch({ tipo: "responder", valor, rotulo }), []),
    pular: useCallback(() => dispatch({ tipo: "pular" }), []),
    atualizarCurriculo: useCallback(() => dispatch({ tipo: "atualizar-curriculo" }), []),
  };
}

export type Conversa = ReturnType<typeof useConversa>;
