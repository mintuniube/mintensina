/** Remove acentos, passa para minúsculas e padroniza espaços/quebras de linha. */
export function normalizar(texto: string): string {
  return texto
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/ /g, " ")
    .replace(/\r\n?/g, "\n")
    .replace(/[ \t]+/g, " ");
}

const cache = new Map<string, RegExp>();

/**
 * Regex de um termo com fronteira de palavra "à mão".
 * `\b` não serve para termos como `c++`, `c#` ou `.net`, e `js` não pode casar dentro de `node.js`.
 * Termos que terminam em letra aceitam plural simples ("api" → "apis").
 */
function regexDoTermo(termo: string): RegExp {
  let re = cache.get(termo);
  if (!re) {
    const esc = termo.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const plural = termo.length >= 3 && /[a-z]$/.test(termo) ? "s?" : "";
    re = new RegExp(`(?<![a-z0-9+#.])${esc}${plural}(?![a-z0-9+#])`);
    cache.set(termo, re);
  }
  return re;
}

/** `textoNormalizado` e `termoNormalizado` precisam ter passado por `normalizar`. */
export function contemTermo(textoNormalizado: string, termoNormalizado: string): boolean {
  return regexDoTermo(termoNormalizado).test(textoNormalizado);
}

/** Primeira grafia da lista presente no texto, ou undefined. */
export function primeiroTermo(textoNormalizado: string, termos: string[]): string | undefined {
  return termos.find((t) => contemTermo(textoNormalizado, t));
}

export function contarPalavras(texto: string): number {
  return texto.trim() ? texto.trim().split(/\s+/).length : 0;
}
