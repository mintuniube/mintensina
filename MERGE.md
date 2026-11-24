# Como mesclar no site institucional

Guia para quem vai juntar esta feature ao repositório do site
(`Site-institucional-da-MINT-Mulheres-em-Inova-o-e-Tecnologia.`). A feature entra com **arquivos novos no
frontend e no backend e três pontos de contato** (rota no `main.tsx`, rota no `app.ts` e a dependência
`pdfjs-dist`). Nenhum arquivo existente precisa ser reescrito.

> Este guia foi seguido à risca numa cópia do site (24/11/2026): build, testes e a página funcionaram sem ajustes.

## 1. Copiar (arquivos novos)

### Frontend

Da pasta `frontend/` deste repositório para a pasta `frontend/` do site:

```
src/lib/curriculo/            → src/lib/curriculo/
src/components/curriculo/     → src/components/curriculo/
src/pages/curriculo.tsx       → src/pages/curriculo.tsx
```

**Não copie** `main.tsx`, `index.css`, `index.html`, `vite.config.ts`, `tsconfig*`, `components.json`,
nem `src/components/ui/` e `src/lib/utils.ts`: são cópias idênticas das do site (a feature só usa
`button`, `input`, `textarea`, `label`, `badge`, `progress` e `cn`, que o site já tem).

### Backend (leitura de vaga por link)

Da pasta `backend/` deste repositório para a pasta `backend/` do site:

```
src/lib/vaga-por-link.ts      → src/lib/vaga-por-link.ts
src/routes/vagas.ts           → src/routes/vagas.ts
```

**Não copie** `src/middleware/errors.ts` (é idêntico ao do site), `src/servidor-local.ts` (só serve para rodar
isolado), `package.json` nem `tsconfig.json`. A rota não usa banco de dados nem dependência nova: só `express` e
`zod`, que o site já tem. Os testes ficam em `backend/test/`; o site não tem vitest no backend, então não precisa copiá-los.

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

## 3. Registrar as rotas

No **backend**, em `backend/src/app.ts` do site:

```ts
import { vagasRouter } from "./routes/vagas";
// ... junto das outras rotas, ANTES de app.use("/api", contentRouter):
app.use("/api/vagas", vagasRouter);
```

O limite de consultas da rota é por IP (`req.ip`). O `app.ts` do site **já tem** `app.set("trust proxy", 1)`
(conferido em 24/11/2026): **não remova essa linha**. Sem ela, atrás do nginx, `req.ip` seria o IP do proxy e todas
as estudantes dividiriam o mesmo limite de 15 consultas a cada 5 minutos.

No **frontend**, em `frontend/src/main.tsx` do site:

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

Teste também a vaga por link: cole `https://` de uma vaga da Gupy, Vagas.com.br ou InfoJobs no campo da vaga.
A Mayara deve dizer qual vaga leu. Um link do LinkedIn deve mostrar a mensagem pedindo o texto.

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
- **Privacidade:** o currículo nunca sai do navegador. A única chamada de rede é `POST /api/vagas/extrair` com o
  link da vaga. Se alguém for acrescentar IA, analytics ou salvar dados, é preciso rever os avisos de privacidade
  (dica abaixo do campo do currículo e painel "Como funciona").
- **Segurança da rota de link:** ela só abre domínios de `SITES_SUPORTADOS` e revalida redirecionamentos. Não troque
  isso por "qualquer link": o servidor passaria a abrir endereços internos (SSRF).
- **Hospedagem:** a rota precisa do backend no ar (no compose do site, já está). Sem ele, a página continua
  funcionando e pede para colar o texto da vaga.

## Bug encontrado no site (fora desta feature)

Os campos de formulário do site (`components/ui/input.tsx`, `select.tsx`, `textarea.tsx`) usam a classe `text-base`.
Como o tema define uma **cor** chamada `base` (`--color-base`, o roxo-escuro do fundo), no Tailwind 4 `text-base`
vira `color: var(--base)`, e **o texto digitado fica quase invisível**. Isso acontece, por exemplo, no formulário
de **Contato**. A triagem de currículo contorna o problema nos próprios campos (`text-ink!`), sem alterar o site.

Correção sugerida para o site: nos três componentes, trocar `text-base` por `text-[1rem] text-ink` (ou renomear
a cor `base` do tema para algo como `bg-base`/`fundo`, revisando os usos).
