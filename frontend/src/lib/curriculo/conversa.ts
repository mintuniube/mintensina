/**
 * Conversa da assistente: transforma um `Resultado` em mensagens de chat e em texto de relatório.
 * Também TS puro (sem React), para ser testável. "**texto**" indica negrito.
 */
import { trechosEmTexto, type Trecho } from "./perguntas";
import type { NivelVaga, Resultado } from "./tipos";

export interface Mensagem {
  id: number;
  autor: "assistente" | "estudante";
  texto: string;
  /** Lista de tópicos exibida abaixo do texto. */
  itens?: string[];
  /** Modelos de frase (exibidos em destaque, com "___" para preencher). */
  exemplos?: string[];
}

export type NovaMensagem = Omit<Mensagem, "id">;

const FAIXA: Record<Resultado["faixa"], string> = {
  alta: "Seu currículo já está bem alinhado a essa vaga.",
  media: "Você está no caminho certo e há pontos claros para fortalecer.",
  baixa: "Ainda há bastante a fortalecer, mas dá para chegar lá com ajustes objetivos.",
};

const NIVEL: Record<NivelVaga, string> = { estagio: "estágio", junior: "júnior", pleno: "pleno", senior: "sênior" };

export function mensagensDoResultado(r: Resultado): NovaMensagem[] {
  const msgs: NovaMensagem[] = [];

  const nivel = r.nivelVaga ? ` É uma vaga de nível ${NIVEL[r.nivelVaga]}.` : "";
  msgs.push({
    autor: "assistente",
    texto:
      r.totalRequisitos > 0
        ? `Terminei a análise. Seu currículo tem **${r.score}%** de aderência a essa vaga. ${FAIXA[r.faixa]}${nivel}`
        : `Terminei a análise. Como não encontrei requisitos na vaga, a nota de **${r.score}%** mede só a **estrutura do seu currículo** (contato, seções, verbos de ação, números), não a aderência à vaga.${nivel}`,
  });

  // Sem requisitos, a primeira mensagem já explica a situação: não repete o aviso sobre a vaga.
  const avisos = r.totalRequisitos > 0 ? r.avisos : r.avisos.filter((a) => !a.includes("descrição da vaga"));
  if (avisos.length) msgs.push({ autor: "assistente", texto: "Antes de seguir, um aviso:", itens: avisos });

  if (r.pontosFortes.length) {
    msgs.push({ autor: "assistente", texto: "**O que já está funcionando**", itens: r.pontosFortes });
  }

  if (r.faltandoObrigatorios.length) {
    msgs.push({
      autor: "assistente",
      texto: "**O que a vaga pede e ainda não aparece no seu currículo**",
      itens: r.faltandoObrigatorios.map((s) => (s.trilha ? `${s.titulo} (trilha ${s.trilha.titulo} na MINT)` : s.titulo)),
    });
  } else if (r.totalRequisitos > 0) {
    msgs.push({ autor: "assistente", texto: "Você cobre todos os requisitos obrigatórios que consegui identificar. Muito bom!" });
  }

  if (r.faltandoDesejaveis.length) {
    msgs.push({
      autor: "assistente",
      texto: "**Diferenciais da vaga que você ainda não mostra** (não são obrigatórios, mas contam pontos)",
      itens: r.faltandoDesejaveis.map((s) => s.titulo),
    });
  }

  if (r.semEvidencia.length) {
    msgs.push({
      autor: "assistente",
      texto: "**Você lista, mas não mostra onde usou.** Conte em qual projeto, disciplina ou experiência isso apareceu:",
      itens: r.semEvidencia.map((s) => s.titulo),
    });
  }

  if (r.grafia.length) {
    msgs.push({
      autor: "assistente",
      texto: "**Use o mesmo termo da vaga**",
      itens: r.grafia.map((s) => s.texto),
    });
  }

  if (r.sugestoesEstrutura.length) {
    msgs.push({
      autor: "assistente",
      texto: "**Estrutura do currículo**",
      itens: r.sugestoesEstrutura.map((s) => s.texto),
    });
  }

  msgs.push({
    autor: "assistente",
    texto: "**Meu plano em até 3 passos, em ordem de prioridade**",
    itens: r.plano,
  });

  return msgs;
}

/** Modelos de frase para o que falta e para o que está só listado (resposta ao chip "Como escrevo isso?"). */
export function exemplosDoResultado(r: Resultado): string[] {
  return [...r.faltandoObrigatorios, ...r.semEvidencia, ...r.faltandoDesejaveis]
    .map((s) => s.exemplo)
    .filter((e): e is string => !!e)
    .slice(0, 6);
}

/** Relatório em texto simples, para copiar e colar em notas. */
export function relatorioEmTexto(r: Resultado, trechos: Trecho[] = []): string {
  const tira = (t: string) => t.replace(/\*\*/g, "");
  const secao = (titulo: string, itens: string[]) => (itens.length ? `\n${titulo}\n${itens.map((i) => `- ${tira(i)}`).join("\n")}\n` : "");
  return [
    `TRIAGEM DE CURRÍCULO (MINT)`,
    r.totalRequisitos > 0 ? `Aderência à vaga: ${r.score}%` : `Estrutura do currículo: ${r.score}% (a vaga não tinha requisitos reconhecíveis)`,
    r.nivelVaga ? `Nível da vaga: ${NIVEL[r.nivelVaga]}` : "",
    secao("O QUE JÁ FUNCIONA", r.pontosFortes),
    secao("FALTA (OBRIGATÓRIOS DA VAGA)", r.faltandoObrigatorios.map((s) => s.titulo)),
    secao("FALTA (DIFERENCIAIS)", r.faltandoDesejaveis.map((s) => s.titulo)),
    secao("LISTADO SEM EVIDÊNCIA DE USO", r.semEvidencia.map((s) => s.titulo)),
    secao("USE O MESMO TERMO DA VAGA", r.grafia.map((s) => s.texto)),
    secao("ESTRUTURA", r.sugestoesEstrutura.map((s) => s.texto)),
    secao("PLANO DE AÇÃO", r.plano.map((p, i) => `${i + 1}. ${p}`)),
    secao("MODELOS DE FRASE", exemplosDoResultado(r)),
    trechos.length ? `\nTRECHOS PARA O SEU CURRÍCULO\n${trechosEmTexto(trechos)}\n` : "",
  ]
    .filter(Boolean)
    .join("\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}
