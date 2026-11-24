/**
 * Perguntas de complemento: depois da análise, a Mayara pergunta sobre o que faltou e transforma
 * cada resposta em um trecho pronto para o currículo. TS puro (sem React), testável.
 *
 * Cada pergunta define o TIPO de resposta, e a interface mostra o campo certo:
 * botões (opcoes), só números (numero), seletor de mês/ano (mes), texto curto (texto) ou link (link).
 */
import { SKILLS_POR_ID, ehTecnica } from "./dicionario";
import type { Resultado, Skill } from "./tipos";

/** Limites de caracteres por etapa: grandes para descrições, pequenos para respostas curtas. */
export const LIMITES = {
  curriculo: 20000,
  vaga: 20000,
  textoCurto: 160,
  link: 200,
} as const;

export type SecaoTrecho = "CONTATO" | "RESUMO" | "FORMAÇÃO" | "EXPERIÊNCIA" | "PROJETOS" | "CURSOS" | "IDIOMAS";

export interface Trecho {
  secao: SecaoTrecho;
  texto: string;
}

export type TipoResposta =
  | { tipo: "opcoes"; opcoes: readonly { valor: string; rotulo: string }[] }
  | { tipo: "numero"; min: number; max: number; unidade: string }
  | { tipo: "mes" }
  | { tipo: "texto"; max: number; placeholder: string }
  | { tipo: "link"; max: number; placeholder: string };

export interface Pergunta {
  id: string;
  texto: string;
  resposta: TipoResposta;
  /** Recebe o valor já validado e devolve trechos e/ou perguntas seguintes (que entram logo depois desta). */
  aoResponder: (valor: string) => { trechos?: Trecho[]; proximas?: Pergunta[] };
}

/** No máximo isso de perguntas iniciais, para a conversa não ficar cansativa. */
const MAX_PERGUNTAS = 7;
const MAX_HABILIDADES = 3;

// ---------- Validação ----------

export type Validacao = { ok: true; valor: string; rotulo: string } | { ok: false; erro: string };

/** Só dígitos (para o campo numérico aceitar apenas números enquanto a estudante digita). */
export function apenasDigitos(texto: string): string {
  return texto.replace(/\D/g, "");
}

export function validarResposta(tipo: TipoResposta, bruto: string, hoje = new Date()): Validacao {
  const texto = bruto.trim();
  switch (tipo.tipo) {
    case "opcoes": {
      const op = tipo.opcoes.find((o) => o.valor === texto);
      return op ? { ok: true, valor: op.valor, rotulo: op.rotulo } : { ok: false, erro: "Escolha uma das opções." };
    }
    case "numero": {
      const n = Number(apenasDigitos(texto));
      if (!texto || !Number.isInteger(n) || n < tipo.min || n > tipo.max) {
        return { ok: false, erro: `Digite um número entre ${tipo.min} e ${tipo.max.toLocaleString("pt-BR")}.` };
      }
      return { ok: true, valor: String(n), rotulo: `${n.toLocaleString("pt-BR")} ${tipo.unidade}` };
    }
    case "mes": {
      // Aceita "2027-12" (input type="month") e "12/2027" (navegadores sem seletor de mês).
      const m = texto.match(/^(\d{4})-(\d{1,2})$/) ?? texto.match(/^(\d{1,2})\/(\d{4})$/)?.slice(0, 3).reverse();
      const [ano, mes] = m ? (texto.includes("-") ? [Number(m[1]), Number(m[2])] : [Number(m[0]), Number(m[1])]) : [NaN, NaN];
      const anoAtual = hoje.getFullYear();
      if (!m || mes < 1 || mes > 12 || ano < anoAtual - 10 || ano > anoAtual + 8) {
        return { ok: false, erro: "Escolha o mês e o ano (ex.: 12/2027)." };
      }
      const rotulo = `${String(mes).padStart(2, "0")}/${ano}`;
      return { ok: true, valor: rotulo, rotulo };
    }
    case "texto": {
      if (texto.length < 3) return { ok: false, erro: "Escreva pelo menos algumas palavras." };
      if (texto.length > tipo.max) return { ok: false, erro: `Use no máximo ${tipo.max} caracteres.` };
      return { ok: true, valor: texto, rotulo: texto };
    }
    case "link": {
      if (texto.length > tipo.max) return { ok: false, erro: `Use no máximo ${tipo.max} caracteres.` };
      try {
        const url = new URL(/^https?:\/\//i.test(texto) ? texto : `https://${texto}`);
        if (!/\.[a-z]{2,}$/i.test(url.hostname) || /\s/.test(texto)) throw new Error();
        const limpo = url.toString().replace(/\/$/, "");
        return { ok: true, valor: limpo, rotulo: limpo };
      } catch {
        return { ok: false, erro: "Cole um link válido (ex.: linkedin.com/in/seu-nome)." };
      }
    }
  }
}

// ---------- Geração das perguntas ----------

const ponto = (t: string) => (/[.!?]$/.test(t) ? t : `${t}.`);
const minuscula = (t: string) => t.charAt(0).toLowerCase() + t.slice(1);

function perguntaHabilidade(skill: Skill): Pergunta {
  return {
    id: `usou-${skill.id}`,
    texto: `A vaga pede **${skill.nome}**. Você já usou?`,
    resposta: {
      tipo: "opcoes",
      opcoes: [
        { valor: "projeto", rotulo: "Sim, em um projeto" },
        { valor: "trabalho", rotulo: "Sim, no trabalho ou estágio" },
        { valor: "curso", rotulo: "Sim, em um curso" },
        { valor: "nao", rotulo: "Ainda não" },
      ],
    },
    aoResponder: (valor) => {
      if (valor === "curso") {
        return {
          proximas: [
            {
              id: `horas-${skill.id}`,
              texto: `Quantas horas tinha o curso de **${skill.nome}**?`,
              resposta: { tipo: "numero", min: 1, max: 2000, unidade: "horas" },
              aoResponder: (horas) => ({ trechos: [{ secao: "CURSOS", texto: `- ${skill.nome} (curso, ${horas} horas)` }] }),
            },
          ],
        };
      }
      if (valor === "projeto" || valor === "trabalho") {
        const secao: SecaoTrecho = valor === "projeto" ? "PROJETOS" : "EXPERIÊNCIA";
        return {
          proximas: [
            {
              id: `fez-${skill.id}`,
              texto: `Complete a frase: "Usei **${skill.nome}** para..."`,
              resposta: { tipo: "texto", max: LIMITES.textoCurto, placeholder: "ex.: organizar os dados de vendas da loja" },
              aoResponder: (feito) => ({ trechos: [{ secao, texto: `- Utilizei ${skill.nome} para ${ponto(minuscula(feito))}` }] }),
            },
          ],
        };
      }
      return {}; // "ainda não": a trilha sugerida no relatório cobre esse caso
    },
  };
}

function perguntaIdioma(skill: Skill): Pergunta {
  const niveis = ["Básico", "Intermediário", "Avançado", "Fluente"];
  return {
    id: `nivel-${skill.id}`,
    texto: `A vaga pede **${skill.nome}**. Qual é o seu nível?`,
    resposta: {
      tipo: "opcoes",
      opcoes: [...niveis.map((n) => ({ valor: n.toLowerCase(), rotulo: n })), { valor: "nenhum", rotulo: "Ainda não estudei" }],
    },
    aoResponder: (valor) => (valor === "nenhum" ? {} : { trechos: [{ secao: "IDIOMAS", texto: `${skill.nome}: ${valor}` }] }),
  };
}

function perguntaSoftSkill(skill: Skill): Pergunta {
  return {
    id: `situacao-${skill.id}`,
    texto: `A vaga valoriza **${skill.nome}**. Conte, em uma frase, uma situação em que você mostrou isso.`,
    resposta: { tipo: "texto", max: LIMITES.textoCurto, placeholder: "ex.: apresentei o projeto final para a turma e a banca" },
    // Começa com o nome da habilidade: é a palavra-chave que o ATS procura; a frase é a evidência.
    aoResponder: (valor) => ({ trechos: [{ secao: "EXPERIÊNCIA", texto: `- ${skill.nome}: ${ponto(minuscula(valor))}` }] }),
  };
}

const perguntaFormacao: Pergunta = {
  id: "curso",
  texto: "Não achei sua formação. **Qual curso você faz** (ou fez)?",
  resposta: { tipo: "texto", max: 80, placeholder: "ex.: Sistemas de Informação" },
  aoResponder: (curso) => ({
    proximas: [
      {
        id: "conclusao",
        texto: "E **quando você conclui** (ou concluiu)?",
        resposta: { tipo: "mes" },
        aoResponder: (mes) => ({ trechos: [{ secao: "FORMAÇÃO", texto: `${curso}, UNIUBE. Conclusão: ${mes}` }] }),
      },
    ],
  }),
};

const perguntaResumo: Pergunta = {
  id: "resumo",
  texto: "Seu currículo não tem um resumo. Em uma frase: **que tipo de vaga você procura?**",
  resposta: { tipo: "texto", max: LIMITES.textoCurto, placeholder: "ex.: estágio em análise de dados" },
  aoResponder: (valor) => ({ trechos: [{ secao: "RESUMO", texto: `Estudante da UNIUBE em busca de ${ponto(minuscula(valor))}` }] }),
};

const perguntaLink: Pergunta = {
  id: "link",
  texto: "Faltou um link profissional. Cole o seu **LinkedIn ou GitHub**.",
  resposta: { tipo: "link", max: LIMITES.link, placeholder: "linkedin.com/in/seu-nome" },
  aoResponder: (url) => ({ trechos: [{ secao: "CONTATO", texto: url }] }),
};

const perguntaMetrica: Pergunta = {
  id: "metrica",
  texto: "Números deixam o currículo mais forte. Em algum projeto ou trabalho, **quantas pessoas** você atendeu ou usaram o que você fez?",
  resposta: { tipo: "numero", min: 1, max: 1_000_000, unidade: "pessoas" },
  aoResponder: (n) => ({
    proximas: [
      {
        id: "metrica-onde",
        texto: `E em qual atividade foram essas ${Number(n).toLocaleString("pt-BR")} pessoas?`,
        resposta: { tipo: "texto", max: LIMITES.textoCurto, placeholder: "ex.: atendimento no balcão da papelaria" },
        aoResponder: (onde) => ({
          trechos: [{ secao: "EXPERIÊNCIA", texto: `- ${onde.charAt(0).toUpperCase() + onde.slice(1).replace(/[.]$/, "")}, alcançando ${Number(n).toLocaleString("pt-BR")} pessoas.` }],
        }),
      },
    ],
  }),
};

/** Monta a fila de perguntas a partir do que faltou na análise, em ordem de prioridade. */
export function gerarPerguntas(r: Resultado): Pergunta[] {
  const fila: Pergunta[] = [];
  const skillsDe = (lista: Resultado["faltandoObrigatorios"]) =>
    lista.map((s) => (s.skillId ? SKILLS_POR_ID[s.skillId] : undefined)).filter((s): s is Skill => !!s);

  const obrigatorias = skillsDe(r.faltandoObrigatorios);
  const desejaveis = skillsDe(r.faltandoDesejaveis);

  for (const skill of obrigatorias.filter(ehTecnica).slice(0, MAX_HABILIDADES)) fila.push(perguntaHabilidade(skill));
  const idioma = [...obrigatorias, ...desejaveis].find((s) => s.categoria === "idioma");
  if (idioma) fila.push(perguntaIdioma(idioma));
  const soft = obrigatorias.find((s) => s.categoria === "soft-skill");
  if (soft) fila.push(perguntaSoftSkill(soft));

  const falhou = (id: string) => r.checklist.some((i) => i.id === id && !i.ok);
  if (falhou("formacao")) fila.push(perguntaFormacao);
  if (falhou("resumo")) fila.push(perguntaResumo);
  if (falhou("presenca-online")) fila.push(perguntaLink);
  if (falhou("metricas")) fila.push(perguntaMetrica);

  return fila.slice(0, MAX_PERGUNTAS);
}

// ---------- Trechos ----------

const ORDEM: SecaoTrecho[] = ["CONTATO", "RESUMO", "FORMAÇÃO", "EXPERIÊNCIA", "PROJETOS", "CURSOS", "IDIOMAS"];

/** Trechos agrupados por seção, no formato de currículo (também lido pela análise ao reanalisar). */
export function trechosEmTexto(trechos: Trecho[]): string {
  return ORDEM.filter((secao) => trechos.some((t) => t.secao === secao))
    .map((secao) => `${secao}\n${trechos.filter((t) => t.secao === secao).map((t) => t.texto).join("\n")}`)
    .join("\n\n");
}

/** Currículo + trechos novos, para reanalisar. */
export function curriculoComTrechos(curriculo: string, trechos: Trecho[]): string {
  return trechos.length ? `${curriculo.trim()}\n\n${trechosEmTexto(trechos)}` : curriculo;
}
