/**
 * Ponto de entrada da triagem: `analisar(currículo, vaga)`.
 *
 * A análise é por regras (dicionário + padrões de texto) e roda inteira no navegador.
 * PONTO DE EXTENSÃO: para usar um modelo de linguagem no futuro, é aqui que o resultado
 * poderia ser enriquecido (por ex. reescrever as sugestões), mantendo o mesmo tipo `Resultado`.
 */
import { analisarCurriculo } from "./curriculo";
import { ehTecnica } from "./dicionario";
import { analisarVaga } from "./vaga";
import {
  montarPlano,
  sugerirEstrutura,
  sugerirGrafia,
  sugerirParaFaltante,
  sugerirSemEvidencia,
} from "./sugestoes";
import type { Achado, Curriculo, ItemChecklist, Resultado, Sugestao } from "./tipos";

/** Pesos do score: cobertura dos requisitos obrigatórios, desejáveis e estrutura do currículo. */
const PESOS = { obrigatorios: 60, desejaveis: 15, estrutura: 25 };
/** Quanto vale uma habilidade que só aparece listada, sem evidência de uso. */
const FATOR_SEM_EVIDENCIA = 0.7;

export function montarChecklist(cv: Curriculo): ItemChecklist[] {
  const temVerbosSuficientes = cv.linhasDescricao < 3 || cv.linhasComVerbo / cv.linhasDescricao >= 0.5;
  return [
    {
      id: "contato",
      titulo: "E-mail e telefone",
      ok: cv.contato.email && cv.contato.telefone,
      peso: 2,
      dica: "Coloque e-mail e telefone no topo do currículo, para quem for chamar você não precisar procurar.",
    },
    {
      id: "presenca-online",
      titulo: "LinkedIn ou GitHub",
      ok: cv.contato.linkedin || cv.contato.github,
      peso: 2,
      dica: "Inclua o link do seu LinkedIn e/ou GitHub: é onde a pessoa vai conferir seus projetos.",
    },
    {
      id: "formacao",
      titulo: "Seção de formação",
      ok: cv.secoes.formacao,
      peso: 2,
      dica: 'Crie uma seção "Formação" com curso, instituição (UNIUBE) e previsão de conclusão.',
    },
    {
      id: "experiencia-ou-projetos",
      titulo: "Experiência ou projetos",
      ok: cv.secoes.experiencia || cv.secoes.projetos,
      peso: 3,
      dica: 'Para quem está começando, a seção "Projetos" (de aula, extensão ou pessoais) vale como experiência. Descreva ao menos dois.',
    },
    {
      id: "habilidades",
      titulo: "Seção de habilidades",
      ok: cv.secoes.habilidades,
      peso: 2,
      dica: 'Crie uma seção "Habilidades" agrupando tecnologias e ferramentas; ela é lida primeiro pelos sistemas de triagem.',
    },
    {
      id: "resumo",
      titulo: "Resumo ou objetivo",
      ok: cv.secoes.resumo,
      peso: 1,
      dica: "Abra com 2 ou 3 linhas dizendo quem você é, o que estuda e o tipo de vaga que busca.",
    },
    {
      id: "verbos",
      titulo: "Verbos de ação",
      ok: temVerbosSuficientes,
      peso: 2,
      dica: 'Comece as frases de experiências e projetos com verbos de ação: "Desenvolvi", "Criei", "Organizei", "Automatizei".',
    },
    {
      id: "metricas",
      titulo: "Números e resultados",
      ok: cv.linhasComMetrica >= 1,
      peso: 2,
      dica: "Acrescente ao menos um resultado com número (%, quantidade de usuários, horas economizadas, alunos atendidos).",
    },
    {
      id: "tamanho",
      titulo: "Tamanho adequado",
      ok: cv.palavras >= 150 && cv.palavras <= 900,
      peso: 1,
      dica:
        cv.palavras < 150
          ? "O currículo está curto. Detalhe projetos, cursos e atividades de extensão que você já fez."
          : "O currículo está longo. Para estágio e júnior, uma página (no máximo duas) é o ideal.",
    },
    {
      id: "bullets",
      titulo: "Tópicos objetivos",
      ok: cv.bulletsLongos === 0,
      peso: 1,
      dica: "Alguns tópicos estão muito longos. Prefira frases de até duas linhas, com uma ideia por tópico.",
    },
    {
      id: "primeira-pessoa",
      titulo: 'Sem excesso de "eu/meu"',
      ok: cv.mencoesPrimeiraPessoa <= 3,
      peso: 1,
      dica: 'Evite "eu", "meu" e "minha" no texto: comece direto pelo verbo ("Desenvolvi...").',
    },
  ];
}

function pontuarEstrutura(checklist: ItemChecklist[]): number {
  const total = checklist.reduce((s, i) => s + i.peso, 0);
  return total ? checklist.filter((i) => i.ok).reduce((s, i) => s + i.peso, 0) / total : 0;
}

/** Forma compacta de um termo: sem pontuação/espaços e sem "s" final ("Node.js" e "nodejs" ficam iguais). */
function compacto(termo: string): string {
  return termo.replace(/[^a-z0-9#+]/g, "").replace(/s$/, "");
}

/**
 * Só sugere "use o mesmo termo da vaga" quando o currículo escreve a MESMA palavra de outro jeito
 * ("PowerBI" x "Power BI", "NodeJS" x "Node.js"). Sinônimos ("Scrum" x "metodologias ágeis")
 * e singular/plural não contam: seriam ruído.
 */
function variacaoDeGrafia(termoVaga: string, termosCurriculo: string[]): string | undefined {
  if (termosCurriculo.includes(termoVaga)) return undefined;
  if (termosCurriculo.some((t) => compacto(t) === compacto(termoVaga) && t.replace(/s$/, "") === termoVaga.replace(/s$/, ""))) {
    return undefined; // só difere no plural
  }
  return termosCurriculo.find((t) => compacto(t) === compacto(termoVaga));
}

export function analisar(textoCurriculo: string, textoVaga: string): Resultado {
  const cv = analisarCurriculo(textoCurriculo);
  const vaga = analisarVaga(textoVaga);
  const avisos: string[] = [];

  if (cv.vazio) avisos.push("O texto do currículo está muito curto. Cole o currículo completo para uma análise melhor.");
  if (vaga.requisitos.length === 0) {
    avisos.push("Não reconheci habilidades na descrição da vaga. Cole o texto completo (requisitos, atividades e diferenciais).");
  }

  const presentes: Achado[] = [];
  const faltandoObrigatorios: Sugestao[] = [];
  const faltandoDesejaveis: Sugestao[] = [];
  const semEvidencia: Sugestao[] = [];
  const grafia: Sugestao[] = [];
  const credito = { obrigatorio: { total: 0, soma: 0 }, desejavel: { total: 0, soma: 0 } };

  for (const req of vaga.requisitos) {
    credito[req.peso].total += 1;
    const noCv = cv.skills.find((s) => s.skill.id === req.skill.id);
    if (!noCv) {
      (req.peso === "obrigatorio" ? faltandoObrigatorios : faltandoDesejaveis).push(sugerirParaFaltante(req));
      continue;
    }
    presentes.push({ skill: req.skill, peso: req.peso });
    const listadoSemUso = ehTecnica(req.skill) && noCv.emHabilidades && !noCv.comEvidencia;
    credito[req.peso].soma += listadoSemUso ? FATOR_SEM_EVIDENCIA : 1;
    if (listadoSemUso) semEvidencia.push(sugerirSemEvidencia(req.skill));
    const variacao = variacaoDeGrafia(req.termoNaVaga, noCv.termosEncontrados);
    if (variacao) grafia.push(sugerirGrafia(req.skill, req.termoNaVaga, [variacao]));
  }

  const checklist = montarChecklist(cv);
  const checklistFalho = checklist.filter((i) => !i.ok);

  // Partes sem itens (ex.: vaga sem diferenciais) saem da conta e o peso é redistribuído.
  const partes = [
    credito.obrigatorio.total > 0 && { peso: PESOS.obrigatorios, valor: credito.obrigatorio.soma / credito.obrigatorio.total },
    credito.desejavel.total > 0 && { peso: PESOS.desejaveis, valor: credito.desejavel.soma / credito.desejavel.total },
    { peso: PESOS.estrutura, valor: pontuarEstrutura(checklist) },
  ].filter((p): p is { peso: number; valor: number } => !!p);
  const pesoTotal = partes.reduce((s, p) => s + p.peso, 0);
  const score = Math.round((partes.reduce((s, p) => s + p.peso * p.valor, 0) / pesoTotal) * 100);

  const pontosFortes: string[] = [];
  const obrigPresentes = presentes.filter((p) => p.peso === "obrigatorio");
  if (obrigPresentes.length) {
    pontosFortes.push(`Você já cobre ${obrigPresentes.length} requisito(s) obrigatório(s): ${obrigPresentes.map((p) => p.skill.nome).join(", ")}.`);
  }
  const desejPresentes = presentes.filter((p) => p.peso === "desejavel");
  if (desejPresentes.length) {
    pontosFortes.push(`Você também tem diferenciais da vaga: ${desejPresentes.map((p) => p.skill.nome).join(", ")}.`);
  }
  if (cv.linhasComMetrica >= 2) pontosFortes.push("Seu currículo mostra resultados com números, o que fortalece suas experiências.");
  if (checklist.find((i) => i.id === "verbos")?.ok && cv.linhasDescricao >= 3) {
    pontosFortes.push("Suas descrições começam com verbos de ação.");
  }
  if (cv.contato.github || cv.contato.linkedin) pontosFortes.push("Você inclui link de perfil profissional (LinkedIn/GitHub).");

  return {
    score,
    faixa: score >= 75 ? "alta" : score >= 50 ? "media" : "baixa",
    nivelVaga: vaga.nivel,
    totalRequisitos: vaga.requisitos.length,
    presentes,
    faltandoObrigatorios,
    faltandoDesejaveis,
    semEvidencia,
    grafia,
    checklist,
    sugestoesEstrutura: checklistFalho.map(sugerirEstrutura),
    pontosFortes,
    plano: montarPlano({ faltandoObrigatorios, faltandoDesejaveis, semEvidencia, grafia, checklistFalho }),
    avisos,
  };
}
