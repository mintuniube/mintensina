# Como mesclar no site institucional

Guia para quem vai juntar esta feature ao repositório do site
(`Site-institucional-da-MINT-Mulheres-em-Inova-o-e-Tecnologia.`). A feature foi feita para entrar com
**três pastas/arquivos novos e dois pontos de contato** no site. Nenhum arquivo existente precisa ser reescrito.

## 1. Copiar (arquivos novos)

Da pasta `frontend/` deste repositório para a pasta `frontend/` do site:

```
src/lib/curriculo/            → src/lib/curriculo/
src/components/curriculo/     → src/components/curriculo/
src/pages/curriculo.tsx       → src/pages/curriculo.tsx
```

**Não copie** `main.tsx`, `index.css`, `index.html`, `vite.config.ts`, `tsconfig*`, `components.json`,
nem `src/components/ui/` e `src/lib/utils.ts`: são cópias idênticas das do site (a feature só usa
`button`, `input`, `textarea`, `label`, `badge`, `progress` e `cn`, que o site já tem).

## 2. Dependências

```bash
cd frontend
npm install pdfjs-dist
```

Os testes usam **vitest**. Se quiser manter os testes no site:

```bash
npm install -D vitest
# e em package.json, em "scripts": "test": "vitest run"
```

Se **não** quiser vitest no site, apague `src/lib/curriculo/__tests__/` depois de copiar: sem o vitest
instalado, o `tsc -b` do `npm run build` falha ao ler esses arquivos.

## 3. Registrar a rota

Em `frontend/src/main.tsx` do site:

```tsx
const CurriculoPage = lazy(() => import("@/pages/curriculo"));
// ... dentro de <Route element={<Layout />}>:
<Route path="curriculo" element={<CurriculoPage />} />
```

A página usa o `Layout` do site (navbar e footer), então no site ela **não** tem o cabeçalho provisório do módulo isolado.

## 4. (Opcional) Dar visibilidade

- Link "Currículo" na navbar (`components/site/navbar.tsx`).
- Um card em `/trilhas` ou `/comunidade` apontando para `/curriculo`.
- O texto da página fala em "Carreira": combina com o item "Oportunidades" do site.

## 5. Conferir

```bash
npm run build          # tsc + vite; precisa passar
npm run dev            # abrir /curriculo e fazer uma análise completa
```

Checklist rápido na tela: cole um currículo e uma vaga, veja o relatório, clique em uma trilha sugerida
(deve abrir `/trilhas/<slug>` do site), envie um PDF de texto e teste em tela de celular.

## 6. Pontos de atenção

- **Servidor da Uniube / nginx:** o build é estático. O pdf.js usa um arquivo de *worker* (~1,2 MB) que o Vite
  gera como **`.js`** em `dist/assets/` (de propósito: o `mime.types` do nginx 1.27 não mapeia `.mjs`, e um worker
  `.mjs` seria servido como `application/octet-stream` e recusado pelo navegador). Isso foi testado com um servidor
  que imita o nginx: com `.mjs` o envio de PDF falhava, com `.js` funciona. **Não é preciso mexer no nginx do site.**
  Não troque o import `?worker&url` em `src/lib/curriculo/pdf.ts` por `?url`.
- **Slugs das trilhas:** o dicionário aponta para `fundamentos-de-tecnologia`, `git-e-github`, `python`,
  `desenvolvimento-web`, `data-science`, `inteligencia-artificial` e `ciencia-e-pesquisa`. Se algum slug mudar
  no site, atualize `TRILHAS` em `src/lib/curriculo/dicionario.ts`.
- **Nome da assistente:** `ASSISTENTE_NOME` em `src/components/curriculo/chat.tsx`.
- **Privacidade:** a feature não faz nenhuma chamada de rede com dados da estudante. Se alguém for acrescentar
  backend, IA ou analytics, é preciso rever o aviso de privacidade da primeira mensagem do chat.
