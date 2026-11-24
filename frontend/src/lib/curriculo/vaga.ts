import { SKILLS } from "./dicionario";
import { normalizar, primeiroTermo } from "./normalizar";
import type { NivelVaga, Peso, Requisito, Vaga } from "./tipos";

type Estado = Peso | "ignorar";

const RE_BULLET = /^\s*([-•·▪●◦–—]|\*\s|\d+[.)]\s)/;

/** Cabeçalhos que mudam o "clima" das linhas seguintes. */
const CABECALHOS: { re: RegExp; estado: Estado }[] = [
  // "\b" no fim: a palavra do cabeçalho precisa terminar ali ("Local" sim, "Localizar falhas" não).
  { re: /^(diferencia(l|is)|desejavel|desejaveis|nice to have|sera um plus|e um plus|bonus|conhecimentos desejaveis|desejamos)\b/, estado: "desejavel" },
  { re: /^(requisitos|pre.?requisitos|obrigatorio|obrigatorios|necessario|necessarios|o que esperamos|o que buscamos|o que procuramos|o que voce precisa|o que precisa|qualificacoes|conhecimentos necessarios|habilidades necessarias|voce precisa|perfil|exigencias|competencias)\b/, estado: "obrigatorio" },
  { re: /^(responsabilidades|atividades|o que voce vai fazer|o que voce fara|sobre a vaga|descricao|principais atividades|atribuicoes)\b/, estado: "obrigatorio" },
  { re: /^(beneficios|o que oferecemos|nossos beneficios|remuneracao|sobre a empresa|sobre nos|quem somos|local|como se candidatar|processo seletivo|etapas)\b/, estado: "ignorar" },
];

/** Marcas dentro da linha que sobrescrevem o estado da seção. */
const RE_LINHA_DESEJAVEL = /\b(diferencial|diferenciais|desejavel|desejaveis|nice to have|sera um plus|e um plus|um plus|bonus|sera considerado|ponto positivo|pontos positivos)\b/;
const RE_LINHA_OBRIGATORIA = /\b(obrigatorio|obrigatorios|obrigatoria|indispensavel|imprescindivel|essencial)\b/;

function limparCabecalho(linhaNorm: string): string {
  return linhaNorm.replace(/[*_#>:]/g, "").replace(/^\W+/, "").trim();
}

function detectarEstado(linha: string, linhaNorm: string): Estado | undefined {
  if (RE_BULLET.test(linha)) return undefined;
  const limpa = limparCabecalho(linhaNorm);
  if (!limpa || limpa.length > 70) return undefined;
  const terminaEmDoisPontos = /:\s*$/.test(linha.trim());
  const curta = limpa.split(" ").length <= 6;
  if (!terminaEmDoisPontos && !curta) return undefined;
  return CABECALHOS.find((c) => c.re.test(limpa))?.estado;
}

function detectarNivel(textoNorm: string): NivelVaga | undefined {
  if (/\bestagi(o|ario|aria)\b/.test(textoNorm)) return "estagio";
  if (/\b(junior|jr)\b/.test(textoNorm)) return "junior";
  if (/\bpleno\b/.test(textoNorm)) return "pleno";
  if (/\b(senior|sr)\b/.test(textoNorm)) return "senior";
  return undefined;
}

function truncar(texto: string, max = 160): string {
  const t = texto.trim().replace(/\s+/g, " ");
  return t.length > max ? `${t.slice(0, max - 1)}…` : t;
}

/**
 * Lê a descrição de uma vaga e extrai os requisitos reconhecidos pelo dicionário.
 * O peso (obrigatório x desejável) vem da seção em que o termo aparece ("Diferenciais", "Requisitos"...)
 * ou de marcas na própria linha ("será um diferencial"). Sem pista, vale obrigatório.
 */
export function analisarVaga(texto: string): Vaga {
  const linhas = texto.split(/\r?\n/);
  const porSkill = new Map<string, Requisito>();
  let estado: Estado = "obrigatorio";

  for (const linha of linhas) {
    if (!linha.trim()) continue;
    let norm = normalizar(linha);

    // "Requisitos: Excel e inglês": o cabeçalho vem antes dos dois-pontos e o conteúdo continua sendo lido.
    const doisPontos = linha.indexOf(":");
    const resto = doisPontos > 0 ? linha.slice(doisPontos + 1).trim() : "";
    const cabeca = resto ? linha.slice(0, doisPontos + 1) : linha;

    const novo = detectarEstado(cabeca, normalizar(cabeca));
    if (novo) {
      estado = novo;
      if (resto) {
        norm = normalizar(resto);
      } else if (limparCabecalho(norm).split(" ").length <= 4) {
        continue; // cabeçalho puro ("Requisitos", "Diferenciais:") não carrega habilidades
      }
    }
    if (estado === "ignorar") continue;

    let peso: Peso = estado;
    if (RE_LINHA_DESEJAVEL.test(norm)) peso = "desejavel";
    else if (RE_LINHA_OBRIGATORIA.test(norm)) peso = "obrigatorio";

    for (const skill of SKILLS) {
      const termo = primeiroTermo(norm, skill.aliases);
      if (!termo) continue;
      const atual = porSkill.get(skill.id);
      // Obrigatório vence desejável quando o termo aparece nos dois lugares.
      if (!atual || (atual.peso === "desejavel" && peso === "obrigatorio")) {
        porSkill.set(skill.id, { skill, peso, termoNaVaga: termo, trecho: truncar(linha) });
      }
    }
  }

  return { requisitos: [...porSkill.values()], nivel: detectarNivel(normalizar(texto)) };
}
