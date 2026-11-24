/**
 * Estado da conversa da assistente (reducer puro). Sem timers nem DOM: o efeito colateral de
 * "analisar" fica no hook `useConversa`, que dispara `concluir` com o resultado.
 */
import { contarPalavras } from "./normalizar";
import { analisarVaga } from "./vaga";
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
  /** Vaga colada até agora, quando a Mayara pediu mais informação (os próximos trechos são somados a ela). */
  vagaParcial?: string;
  resultado?: Resultado;
}

/** Como a vaga chegou: texto novo, mais um trecho pedido pela Mayara, ou "analisar assim mesmo". */
export type ModoVaga = "novo" | "complemento" | "assim-mesmo";

/**
 * Decide o próximo passo ao receber um trecho de vaga: soma ao que já havia e diz se dá para analisar.
 * Sem nenhum requisito reconhecido, a Mayara pergunta antes de analisar.
 */
export function proximoPassoDaVaga(vagaParcial: string | undefined, trecho: string) {
  const completo = vagaParcial ? `${vagaParcial}\n\n${trecho}` : trecho;
  return { completo, modo: (vagaParcial ? "complemento" : "novo") as ModoVaga, temRequisitos: analisarVaga(completo).requisitos.length > 0 };
}

export type Acao =
  | { tipo: "enviar-curriculo"; texto: string }
  | { tipo: "enviar-vaga"; texto: string; origem?: OrigemVaga; modo?: ModoVaga }
  | { tipo: "pedir-mais-vaga"; texto: string; origem?: OrigemVaga; modo: ModoVaga }
  | { tipo: "site-bloqueado"; site: string }
  | { tipo: "concluir"; resultado: Resultado }
  | { tipo: "como-escrever" }
  | { tipo: "outra-vaga" }
  | { tipo: "atualizar-curriculo" }
  | { tipo: "recomecar" };

function anexar(estado: Estado, novas: NovaMensagem[]): Mensagem[] {
  let id = estado.mensagens.length ? estado.mensagens[estado.mensagens.length - 1].id : 0;
  return [...estado.mensagens, ...novas.map((m) => ({ ...m, id: ++id }))];
}

function mensagensDaVaga(texto: string, origem: OrigemVaga | undefined, modo: ModoVaga | undefined): NovaMensagem[] {
  if (origem) {
    return [
      { autor: "estudante", texto: `Enviei o link de uma vaga (${origem.fonte}).` },
      {
        autor: "assistente",
        texto: `Li a vaga **${origem.titulo}**${origem.empresa ? ` (${origem.empresa})` : ""} no site ${origem.fonte}.`,
      },
    ];
  }
  if (modo === "assim-mesmo") return [{ autor: "estudante", texto: "Pode analisar assim mesmo." }];
  if (modo === "complemento") return [{ autor: "estudante", texto: "Colei mais uma parte da vaga." }];
  return [{ autor: "estudante", texto: `Colei a descrição da vaga (${contarPalavras(texto)} palavras).` }];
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

    case "enviar-vaga": {
      const novas = mensagensDaVaga(acao.texto, acao.origem, acao.modo);
      if (acao.origem) novas[novas.length - 1].texto += " Vou comparar com o seu currículo.";
      return {
        ...estado,
        vaga: acao.texto,
        vagaParcial: undefined,
        etapa: "analisando",
        resultado: undefined,
        mensagens: anexar(estado, novas),
      };
    }

    case "pedir-mais-vaga": {
      const jaPerguntou = acao.modo === "complemento";
      return {
        ...estado,
        etapa: "vaga",
        vagaParcial: acao.texto,
        mensagens: anexar(estado, [
          ...mensagensDaVaga(acao.texto, acao.origem, acao.modo),
          {
            autor: "assistente",
            texto: jaPerguntou
              ? "Ainda não encontrei requisitos que eu reconheça. Se houver outra parte da vaga com o que ela pede, cole aqui. Se não houver, clique em **Analisar assim mesmo**."
              : "Não encontrei nessa descrição **o que a vaga pede** (tecnologias, ferramentas, idiomas, formação). Se tiver uma parte de **requisitos ou qualificações** que ficou de fora, cole aqui embaixo. Se a vaga não tiver isso, clique em **Analisar assim mesmo** e eu olho a estrutura do seu currículo.",
          },
        ]),
      };
    }

    case "site-bloqueado":
      return {
        ...estado,
        mensagens: anexar(estado, [
          { autor: "estudante", texto: `Enviei o link de uma vaga (${acao.site}).` },
          {
            autor: "assistente",
            texto: `Esse site (**${acao.site}**) bloqueia a visualização por terceiros, então não consigo abrir a vaga por aqui. Por favor, **cole a descrição da vaga** no campo abaixo.`,
          },
        ]),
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
        vagaParcial: undefined,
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
        vagaParcial: undefined,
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
