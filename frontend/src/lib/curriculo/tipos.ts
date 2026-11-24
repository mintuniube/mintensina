/** Tipos do motor de triagem de currículo. TS puro: nada aqui depende de React ou do DOM. */

export type Categoria =
  | "linguagem"
  | "framework"
  | "ferramenta"
  | "dados"
  | "nuvem-devops"
  | "metodologia"
  | "soft-skill"
  | "idioma";

/** Slugs de trilhas que já existem no site institucional (/trilhas/:slug). */
export type TrilhaSlug =
  | "fundamentos-de-tecnologia"
  | "git-e-github"
  | "python"
  | "desenvolvimento-web"
  | "data-science"
  | "inteligencia-artificial"
  | "ciencia-e-pesquisa";

export interface Skill {
  id: string;
  /** Nome para exibição ao usuário. */
  nome: string;
  /** Todas as grafias aceitas, já normalizadas (sem acento, minúsculas). */
  aliases: string[];
  categoria: Categoria;
  trilha?: TrilhaSlug;
}

export type Peso = "obrigatorio" | "desejavel";
export type NivelVaga = "estagio" | "junior" | "pleno" | "senior";

export interface Requisito {
  skill: Skill;
  peso: Peso;
  /** Grafia (normalizada) usada na vaga: serve para sugerir "use o mesmo termo da vaga". */
  termoNaVaga: string;
  /** Linha da vaga onde o termo apareceu (truncada). */
  trecho: string;
}

export interface Vaga {
  requisitos: Requisito[];
  nivel?: NivelVaga;
}

export type SecaoId = "resumo" | "formacao" | "experiencia" | "projetos" | "habilidades" | "idiomas" | "cursos";

export interface SkillNoCurriculo {
  skill: Skill;
  /** Aparece na seção de habilidades/idiomas. */
  emHabilidades: boolean;
  /** Aparece em experiência, projetos, cursos, formação, resumo, ou fora de qualquer seção. */
  comEvidencia: boolean;
  /** Grafias (normalizadas) encontradas no currículo. */
  termosEncontrados: string[];
}

export interface Contato {
  email: boolean;
  telefone: boolean;
  linkedin: boolean;
  github: boolean;
  portfolio: boolean;
}

export interface Curriculo {
  palavras: number;
  vazio: boolean;
  secoes: Record<SecaoId, boolean>;
  contato: Contato;
  skills: SkillNoCurriculo[];
  /** Linhas de descrição de experiências/projetos (base para as métricas abaixo). */
  linhasDescricao: number;
  linhasComVerbo: number;
  linhasComMetrica: number;
  mencoesPrimeiraPessoa: number;
  bulletsLongos: number;
}

export interface ItemChecklist {
  id: string;
  titulo: string;
  ok: boolean;
  /** Peso do item no score de estrutura. */
  peso: number;
  /** Texto de orientação mostrado quando o item não está ok. */
  dica: string;
}

export interface Trilha {
  slug: TrilhaSlug;
  titulo: string;
  href: string;
}

export type TipoSugestao = "faltando" | "evidencia" | "grafia" | "estrutura";

export interface Sugestao {
  tipo: TipoSugestao;
  titulo: string;
  texto: string;
  /** Modelo de frase para a estudante adaptar. Pode conter "**negrito**" e "___" para preencher. */
  exemplo?: string;
  trilha?: Trilha;
  /** Habilidade a que a sugestão se refere (usado pelas perguntas de complemento). */
  skillId?: string;
}

export interface Achado {
  skill: Skill;
  peso: Peso;
}

export interface Resultado {
  /** 0 a 100. */
  score: number;
  faixa: "alta" | "media" | "baixa";
  nivelVaga?: NivelVaga;
  totalRequisitos: number;
  presentes: Achado[];
  faltandoObrigatorios: Sugestao[];
  faltandoDesejaveis: Sugestao[];
  semEvidencia: Sugestao[];
  grafia: Sugestao[];
  checklist: ItemChecklist[];
  sugestoesEstrutura: Sugestao[];
  pontosFortes: string[];
  /** Até 3 ações priorizadas. */
  plano: string[];
  /** Avisos sobre a qualidade da entrada (vaga sem requisitos reconhecidos, currículo curto...). */
  avisos: string[];
}
