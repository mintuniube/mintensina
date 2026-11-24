/**
 * Textos de orientação da assistente. Tom: acolhedor e profissional; sempre "o que fortalecer",
 * nunca "você não serve". "**texto**" é negrito e "___" é lacuna para a estudante preencher.
 */
import { trilhaPorSlug } from "./dicionario";
import type { Categoria, ItemChecklist, Requisito, Skill, Sugestao } from "./tipos";

const MODELOS: Record<Categoria, (nome: string) => string> = {
  linguagem: (n) => `Desenvolvi ___ em **${n}** para ___, resultando em ___.`,
  framework: (n) => `Construí ___ com **${n}**, entregando ___ (telas, rotas ou componentes).`,
  ferramenta: (n) => `Utilizei **${n}** para ___, o que ajudou a ___.`,
  dados: (n) => `Analisei ___ com **${n}** para responder ___ e apresentei ___ à equipe.`,
  "nuvem-devops": (n) => `Configurei ___ com **${n}**, automatizando ___.`,
  metodologia: (n) => `Atuei com **${n}** em ___, participando de ___ e entregando ___.`,
  "soft-skill": (n) => `Exemplo de **${n}**: em ___ (situação), eu ___ (ação), e o resultado foi ___.`,
  idioma: (n) => `**${n}**: nível ___ (básico, intermediário ou avançado), usado em ___ (leitura técnica, reuniões, cursos).`,
};

export function modeloDeFrase(skill: Skill): string {
  return MODELOS[skill.categoria](skill.nome);
}

export function sugerirParaFaltante(req: Requisito): Sugestao {
  const { skill, peso } = req;
  const pede = peso === "obrigatorio" ? "pede" : "valoriza";
  const trilha = skill.trilha ? trilhaPorSlug(skill.trilha) : undefined;
  const base =
    skill.categoria === "soft-skill"
      ? `A vaga ${pede} **${skill.nome}**. Mostre isso com um fato: uma situação real (projeto, trabalho, faculdade) em que você agiu dessa forma.`
      : `A vaga ${pede} **${skill.nome}**. Se você já usou (em aula, projeto, estágio ou curso), traga isso para o currículo. Se ainda não usou, vale começar a estudar.`;
  return {
    tipo: "faltando",
    skillId: skill.id,
    titulo: skill.nome,
    texto: trilha ? `${base} A trilha **${trilha.titulo}** da MINT é um bom ponto de partida.` : base,
    exemplo: modeloDeFrase(skill),
    trilha,
  };
}

export function sugerirSemEvidencia(skill: Skill): Sugestao {
  return {
    tipo: "evidencia",
    skillId: skill.id,
    titulo: skill.nome,
    texto: `Você lista **${skill.nome}**, mas não mostra onde usou. Quem lê o currículo (e os sistemas de triagem) valoriza evidência: cite o projeto, a disciplina ou a experiência em que isso apareceu.`,
    exemplo: modeloDeFrase(skill),
  };
}

export function sugerirGrafia(skill: Skill, termoVaga: string, termosCurriculo: string[]): Sugestao {
  return {
    tipo: "grafia",
    titulo: skill.nome,
    texto: `A vaga escreve "${termoVaga}" e seu currículo usa "${termosCurriculo[0]}". Sistemas de triagem comparam o texto literalmente: use o mesmo termo da vaga (pode manter os dois, ex.: "${termoVaga} / ${termosCurriculo[0]}").`,
  };
}

export function sugerirEstrutura(item: ItemChecklist): Sugestao {
  return { tipo: "estrutura", titulo: item.titulo, texto: item.dica };
}

function lista(nomes: string[]): string {
  if (nomes.length <= 1) return nomes[0] ?? "";
  return `${nomes.slice(0, -1).join(", ")} e ${nomes[nomes.length - 1]}`;
}

export interface EntradaPlano {
  faltandoObrigatorios: Sugestao[];
  faltandoDesejaveis: Sugestao[];
  semEvidencia: Sugestao[];
  grafia: Sugestao[];
  checklistFalho: ItemChecklist[];
}

/** Monta até 3 ações priorizadas: obrigatórios > evidência > grafia > estrutura > desejáveis. */
export function montarPlano(e: EntradaPlano): string[] {
  const acoes: string[] = [];
  if (e.faltandoObrigatorios.length) {
    const nomes = e.faltandoObrigatorios.slice(0, 3).map((s) => s.titulo);
    acoes.push(`Mostre ${lista(nomes)} no currículo: a vaga pede como requisito. Use os modelos de frase abaixo.`);
  }
  if (e.semEvidencia.length) {
    const nomes = e.semEvidencia.slice(0, 3).map((s) => s.titulo);
    acoes.push(`Mostre onde você usou ${lista(nomes)} (projeto, disciplina ou experiência), em vez de só listar.`);
  }
  if (e.grafia.length) {
    const nomes = e.grafia.slice(0, 3).map((s) => s.titulo);
    acoes.push(`Alinhe a escrita de ${lista(nomes)} com a da vaga.`);
  }
  for (const item of [...e.checklistFalho].sort((a, b) => b.peso - a.peso)) {
    acoes.push(item.dica);
  }
  if (e.faltandoDesejaveis.length) {
    const nomes = e.faltandoDesejaveis.slice(0, 3).map((s) => s.titulo);
    acoes.push(`Se fizer sentido, acrescente os diferenciais da vaga: ${lista(nomes)}.`);
  }
  if (acoes.length === 0) {
    acoes.push("Seu currículo está bem alinhado a essa vaga. Revise a ortografia, salve em PDF e envie.");
  }
  return acoes.slice(0, 3);
}
