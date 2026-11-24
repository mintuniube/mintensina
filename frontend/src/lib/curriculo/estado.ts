/**
 * Estado da conversa da assistente (reducer puro). Sem timers nem DOM: o efeito colateral de
 * "analisar" fica no hook `useConversa`, que dispara `concluir` com o resultado.
 */
import { contarPalavras } from "./normalizar";
import { exemplosDoResultado, mensagensDoResultado, type Mensagem, type NovaMensagem } from "./conversa";
import type { Resultado } from "./tipos";

/** Quando a vaga veio de um link: de onde e qual vaga foi lida. */
export interface OrigemVaga {
  fonte: string;
  titulo: string;
  empresa?: string;
}

export type Etapa = "curriculo" | "vaga" | "analisando" | "resultado";

export interface Estado {
  nome: string;
  etapa: Etapa;
  mensagens: Mensagem[];
  curriculo: string;
  vaga: string;
  resultado?: Resultado;
}

export type Acao =
  | { tipo: "enviar-curriculo"; texto: string }
  | { tipo: "enviar-vaga"; texto: string; origem?: OrigemVaga }
  | { tipo: "concluir"; resultado: Resultado }
  | { tipo: "como-escrever" }
  | { tipo: "outra-vaga" }
  | { tipo: "atualizar-curriculo" }
  | { tipo: "recomecar" };

function anexar(estado: Estado, novas: NovaMensagem[]): Mensagem[] {
  let id = estado.mensagens.length ? estado.mensagens[estado.mensagens.length - 1].id : 0;
  return [...estado.mensagens, ...novas.map((m) => ({ ...m, id: ++id }))];
}

export function estadoInicial(nome: string): Estado {
  const base: Estado = { nome, etapa: "curriculo", mensagens: [], curriculo: "", vaga: "" };
  return {
    ...base,
    mensagens: anexar(base, [
      {
        autor: "assistente",
        texto: `Oi! Eu sou a **${nome}**, assistente de carreira da MINT. Vou comparar o seu currículo com uma vaga e mostrar o que fortalecer para ele chegar melhor lá.`,
      },
      { autor: "assistente", texto: "Para começar, **cole o texto do seu currículo** (ou envie um PDF) abaixo." },
    ]),
  };
}

export function reducer(estado: Estado, acao: Acao): Estado {
  switch (acao.tipo) {
    case "enviar-curriculo":
      return {
        ...estado,
        curriculo: acao.texto,
        etapa: "vaga",
        mensagens: anexar(estado, [
          { autor: "estudante", texto: `Enviei meu currículo (${contarPalavras(acao.texto)} palavras).` },
          {
            autor: "assistente",
            texto:
              "Recebi! Agora me mande a vaga que você quer disputar: **cole o link** (Gupy, Vagas.com.br ou InfoJobs) **ou o texto completo** da descrição.",
          },
        ]),
      };

    case "enviar-vaga":
      return {
        ...estado,
        vaga: acao.texto,
        etapa: "analisando",
        resultado: undefined,
        mensagens: anexar(
          estado,
          acao.origem
            ? [
                { autor: "estudante", texto: `Enviei o link de uma vaga (${acao.origem.fonte}).` },
                {
                  autor: "assistente",
                  texto: `Li a vaga **${acao.origem.titulo}**${acao.origem.empresa ? ` (${acao.origem.empresa})` : ""} no site ${acao.origem.fonte}. Vou comparar com o seu currículo.`,
                },
              ]
            : [{ autor: "estudante", texto: `Colei a descrição da vaga (${contarPalavras(acao.texto)} palavras).` }],
        ),
      };

    case "concluir":
      return {
        ...estado,
        etapa: "resultado",
        resultado: acao.resultado,
        mensagens: anexar(estado, mensagensDoResultado(acao.resultado)),
      };

    case "como-escrever": {
      const exemplos = estado.resultado ? exemplosDoResultado(estado.resultado) : [];
      return {
        ...estado,
        mensagens: anexar(estado, [
          { autor: "estudante", texto: "Como escrevo isso?" },
          exemplos.length
            ? {
                autor: "assistente",
                texto: "Use estes modelos como ponto de partida. Troque cada **___** por um fato real seu: se não aconteceu, não escreva.",
                exemplos,
              }
            : { autor: "assistente", texto: "Pelo que vi, você não precisa de frases novas para essa vaga. Revise o plano acima." },
        ]),
      };
    }

    case "outra-vaga":
      return {
        ...estado,
        etapa: "vaga",
        vaga: "",
        resultado: undefined,
        mensagens: anexar(estado, [
          { autor: "estudante", texto: "Quero analisar outra vaga." },
          { autor: "assistente", texto: "Claro! Mantive o seu currículo. **Cole o link ou o texto da nova vaga**." },
        ]),
      };

    case "atualizar-curriculo":
      return {
        ...estado,
        etapa: "curriculo",
        resultado: undefined,
        mensagens: anexar(estado, [
          { autor: "estudante", texto: "Quero atualizar o currículo." },
          { autor: "assistente", texto: "Sem problema. **Cole a nova versão do currículo** (deixei a anterior no campo para você editar)." },
        ]),
      };

    case "recomecar":
      return estadoInicial(estado.nome);
  }
}
