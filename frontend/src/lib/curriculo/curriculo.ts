import { SKILLS } from "./dicionario";
import { contarPalavras, contemTermo, normalizar } from "./normalizar";
import type { Contato, Curriculo, SecaoId, SkillNoCurriculo } from "./tipos";

const RE_BULLET = /^\s*([-•·▪●◦–—]|\*\s|\d+[.)]\s)/;

/** Palavras que identificam o título de cada seção (normalizadas). */
const TITULOS: Record<SecaoId, string[]> = {
  resumo: ["resumo", "resumo profissional", "objetivo", "objetivos", "objetivo profissional", "perfil", "perfil profissional", "sobre mim", "summary", "about me", "about"],
  formacao: ["formacao", "formacao academica", "educacao", "escolaridade", "education", "academico", "academica"],
  experiencia: ["experiencia", "experiencias", "experiencia profissional", "experiencias profissionais", "historico profissional", "atuacao profissional", "experience", "work experience", "estagios", "vivencias"],
  projetos: ["projetos", "projetos pessoais", "projetos academicos", "projetos de extensao", "projects", "portfolio", "projetos e pesquisa"],
  habilidades: ["habilidades", "habilidades tecnicas", "competencias", "competencias tecnicas", "conhecimentos", "conhecimentos tecnicos", "skills", "hard skills", "soft skills", "tecnologias", "ferramentas", "stack", "stack tecnologica"],
  idiomas: ["idiomas", "idioma", "linguas", "languages"],
  cursos: ["cursos", "cursos e certificacoes", "certificacoes", "certificados", "cursos complementares", "formacao complementar", "atividades complementares", "complementares", "courses", "certifications", "treinamentos"],
};

const SECOES_DE_EVIDENCIA: (SecaoId | "fora")[] = ["experiencia", "projetos", "cursos", "formacao", "resumo", "fora"];

/** Radicais de verbos de ação; combinados com terminações de passado/gerúndio/infinitivo. */
const RADICAIS_VERBOS = [
  "desenvolv", "cri", "implement", "lider", "organiz", "automatiz", "analis", "constru", "projet", "otimiz", "reduz",
  "aument", "coorden", "particip", "elabor", "estrutur", "aplic", "configur", "integr", "test", "public", "migr",
  "document", "ministr", "apresent", "atu", "colabor", "gerenci", "planej", "realiz", "execut", "trein", "mentor",
  "ajud", "atend", "conduz", "produz", "model", "monitor", "corrig", "lanc", "redesenh", "padroniz", "apoi", "pesquis",
  "entreg", "mape",
  // 1ª pessoa do passado com mudança de grafia: "entreguei", "apliquei", "publiquei".
  "entregu", "apliqu", "publiqu",
];
const RE_VERBO = new RegExp(`^(${RADICAIS_VERBOS.join("|")})(i|ei|ou|ia|ava|ando|endo|indo|ar|er|ir)$`);

const RE_METRICA = /(\d+\s?%|r\$\s?\d|\b\d+([.,]\d+)?\s?(mil|k)\b|\b\d+\s+(usuarios|clientes|alunos|alunas|pessoas|horas|dias|meses|projetos|sistemas|vendas|participantes|funcionarios|equipes|telas|paginas|registros|atendimentos|chamados|tickets)\b|\b\d+x\b)/;

const NOMES_DE_SECAO_UNICOS = Object.entries(TITULOS) as [SecaoId, string[]][];

function detectarSecao(linha: string, linhaNorm: string): SecaoId | undefined {
  if (RE_BULLET.test(linha)) return undefined;
  const limpa = linhaNorm.replace(/[*_#:|/\\-]/g, " ").replace(/\s+/g, " ").trim();
  if (!limpa || limpa.length > 45) return undefined;
  const palavras = limpa.split(" ").length;
  const maiuscula = linha.trim() === linha.trim().toUpperCase() && /[A-ZÀ-Ý]/.test(linha);
  if (palavras > 4 && !maiuscula && !/:\s*$/.test(linha.trim())) return undefined;
  for (const [id, nomes] of NOMES_DE_SECAO_UNICOS) {
    if (nomes.includes(limpa)) return id;
  }
  // Título em CAIXA ALTA com complemento ("EXPERIÊNCIA PROFISSIONAL EM TI").
  if (maiuscula) {
    for (const [id, nomes] of NOMES_DE_SECAO_UNICOS) {
      if (nomes.some((n) => limpa.startsWith(`${n} `))) return id;
    }
  }
  return undefined;
}

function detectarContato(textoNorm: string): Contato {
  return {
    email: /[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}/.test(textoNorm),
    telefone:
      /\(\d{2}\)\s?9?\d{4}[-\s]?\d{4}/.test(textoNorm) ||
      /\+55\s?\d{2}\s?9?\d{4}[-\s]?\d{4}/.test(textoNorm) ||
      /\b\d{2}\s?9?\d{4}-\d{4}\b/.test(textoNorm) ||
      /\b\d{2}9\d{8}\b/.test(textoNorm),
    linkedin: /linkedin\.com\/(in|pub)\//.test(textoNorm) || /\blinkedin\b/.test(textoNorm),
    github: /github\.com\/[a-z0-9-]+/.test(textoNorm),
    portfolio: /\b(portfolio|portifolio)\b/.test(textoNorm) || /https?:\/\/(?!(www\.)?(linkedin|github)\.com)[^\s]+/.test(textoNorm),
  };
}

function ehVerboDeAcao(linha: string): boolean {
  const primeira = normalizar(linha)
    .replace(RE_BULLET, "")
    .trim()
    .split(/[\s,.:;]+/)[0];
  return !!primeira && RE_VERBO.test(primeira);
}

/** Lê o texto do currículo e extrai seções, contato, habilidades (e onde aparecem) e sinais de qualidade. */
export function analisarCurriculo(texto: string): Curriculo {
  const linhas = texto.split(/\r?\n/);
  const norm = normalizar(texto);
  const palavras = contarPalavras(texto);

  const secoes: Record<SecaoId, boolean> = {
    resumo: false, formacao: false, experiencia: false, projetos: false, habilidades: false, idiomas: false, cursos: false,
  };

  // Texto de cada "região", para checar onde cada habilidade aparece.
  const regioes: Record<SecaoId | "fora", string[]> = {
    resumo: [], formacao: [], experiencia: [], projetos: [], habilidades: [], idiomas: [], cursos: [], fora: [],
  };
  const candidatas: string[] = []; // linhas de descrição (experiência/projetos)
  const bullets: string[] = [];
  let atual: SecaoId | "fora" = "fora";

  for (const linha of linhas) {
    if (!linha.trim()) continue;
    // "Ferramentas: Git, Docker": o título vem antes dos dois-pontos e o conteúdo fica na seção.
    const doisPontos = linha.indexOf(":");
    const cabeca = doisPontos > 0 && linha.slice(doisPontos + 1).trim() ? linha.slice(0, doisPontos) : linha;
    const secao = detectarSecao(cabeca, normalizar(cabeca));
    if (secao) {
      secoes[secao] = true;
      atual = secao;
      if (cabeca !== linha) regioes[secao].push(normalizar(linha.slice(doisPontos + 1)));
      continue;
    }
    const n = normalizar(linha);
    regioes[atual].push(n);
    const ehBullet = RE_BULLET.test(linha);
    if (ehBullet) bullets.push(linha);
    if ((atual === "experiencia" || atual === "projetos") && contarPalavras(linha) >= 3) candidatas.push(linha);
  }

  const linhasDescricao = candidatas.length > 0 ? candidatas : bullets.filter((b) => contarPalavras(b) >= 6);
  const linhasComVerbo = linhasDescricao.filter(ehVerboDeAcao).length;
  const linhasComMetrica = linhasDescricao.filter((l) => RE_METRICA.test(normalizar(l))).length;

  const habilidadesTexto = [...regioes.habilidades, ...regioes.idiomas].join("\n");
  const evidenciaTexto = SECOES_DE_EVIDENCIA.flatMap((s) => regioes[s]).join("\n");
  const semNenhumaSecao = !Object.values(secoes).some(Boolean);

  const skills: SkillNoCurriculo[] = [];
  for (const skill of SKILLS) {
    const encontrados = skill.aliases.filter((a) => contemTermo(norm, a));
    if (encontrados.length === 0) continue;
    const emHabilidades = skill.aliases.some((a) => contemTermo(habilidadesTexto, a));
    const comEvidencia = semNenhumaSecao || skill.aliases.some((a) => contemTermo(evidenciaTexto, a));
    skills.push({ skill, emHabilidades, comEvidencia, termosEncontrados: encontrados });
  }

  return {
    palavras,
    vazio: palavras < 20,
    secoes,
    contato: detectarContato(norm),
    skills,
    linhasDescricao: linhasDescricao.length,
    linhasComVerbo,
    linhasComMetrica,
    mencoesPrimeiraPessoa: (norm.match(/\b(eu|meu|minha|meus|minhas)\b/g) ?? []).length,
    bulletsLongos: bullets.filter((b) => contarPalavras(b) > 40).length,
  };
}
