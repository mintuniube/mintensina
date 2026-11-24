# mintensina · Triagem de currículo da MINT

Módulo do projeto de extensão **MINT** (UNIUBE) que ajuda estudantes de TI a adaptar o currículo
a uma vaga. A estudante cola o currículo (ou envia um PDF) e o link ou a descrição da vaga; uma assistente em
formato de chat mostra **o que já combina, o que falta e como escrever cada ajuste**, no estilo da
triagem que sistemas de recrutamento (ATS) fazem.

> Atende ao objetivo específico do projeto MINT: *"ampliar as possibilidades de carreira e de inserção
> qualificada no mercado de trabalho de TI"*.

Este repositório é um **MVP**, desenvolvido à parte do site institucional para depois ser mesclado a ele
(ver [MERGE.md](./MERGE.md)). Nada do site foi alterado.

## Como rodar

```bash
# terminal 1: API (só usada para ler vaga por link)
cd backend
npm install
npm run dev        # http://localhost:3333

# terminal 2: interface
cd frontend
npm install
npm run dev        # http://localhost:5173 (o Vite repassa /api para a porta 3333)
```

Testes: `npm test` dentro de `frontend/` (motor de análise) e de `backend/` (leitura de vaga por link).
Sem o backend rodando, tudo funciona, menos a leitura por link (a página pede para colar o texto).

Requer Node 22 ou superior.

## O que faz

1. A estudante cola o texto do currículo (ou envia **PDF/TXT**, lido no navegador).
2. Manda a vaga: **cola o link** (Gupy, Vagas.com.br ou InfoJobs) **ou o texto** da descrição.
3. A assistente responde no chat e mostra um relatório ao lado:
   - **score de aderência** (0 a 100);
   - requisitos da vaga que já aparecem, os **obrigatórios** que faltam e os **diferenciais** que faltam;
   - habilidades que estão só *listadas*, sem evidência de uso (projeto, disciplina, experiência);
   - sugestão de **usar o mesmo termo da vaga** ("PowerBI" x "Power BI"), porque sistemas de triagem comparam texto literal;
   - checklist de estrutura (contato, LinkedIn/GitHub, seções, verbos de ação, números e resultados, tamanho);
   - **modelos de frase** para preencher e **plano de até 3 ações** em ordem de prioridade;
   - link para as **trilhas da MINT** quando a habilidade que falta tem uma trilha correspondente.
4. Respostas rápidas: *Me ajude a completar*, *Como escrevo isso?*, *Analisar outra vaga*, *Atualizar currículo*, *Recomeçar*, e botão para copiar o relatório.
5. **Perguntas de complemento** (*Me ajude a completar*): a Mayara pergunta sobre o que faltou, e cada pergunta
   tem o campo certo: botões, **só números** (teclado numérico no celular), **seletor de mês/ano**, texto curto ou link,
   sempre com limite de caracteres. As respostas viram **trechos prontos** para o currículo, e *Atualizar meu currículo
   com isso* reanalisa a vaga e mostra a evolução da nota.
6. **A Mayara pergunta quando falta informação**: link de site que bloqueia leitura (LinkedIn, Indeed, Glassdoor) →
   ela avisa no chat e pede a descrição; descrição sem requisitos reconhecíveis → ela pede a parte de requisitos,
   soma o que vier e oferece *Analisar assim mesmo*.

A assistente se chama **Mayara** (nome definido pelo grupo; fica na constante `ASSISTENTE_NOME`, em
`components/curriculo/chat.tsx`). O tom é acolhedor e profissional: a assistente sempre diz "o que fortalecer", nunca "você não serve para a vaga".

## Privacidade (LGPD)

Currículo é dado pessoal. **Toda a análise roda no navegador da estudante**: o texto e o arquivo do currículo
não são enviados a nenhum servidor, não são salvos e não passam por serviço de terceiros.

A única coisa que vai ao servidor é o **link da vaga**, quando a estudante usa essa opção: o servidor da MINT
abre a página pública da vaga e devolve o texto. Nada é guardado.

## Por que estas escolhas

| Decisão | Motivo |
|---|---|
| **Mesma stack do site** (React 19, Vite, TypeScript, Tailwind 4, Radix, react-router) e mesmos caminhos de pasta | O merge vira "copiar arquivos"; quem mantém o site já conhece tudo. Os arquivos base (tema, `ui/`, `utils`) foram copiados **sem alteração**. |
| **Regras em vez de IA/LLM** | Custo zero e sem chave de API para guardar; o currículo não sai do navegador (LGPD); resultado previsível e fácil de demonstrar e testar; não cria dependência de serviço externo num projeto que precisa ser mantido por estudantes. |
| **Análise só no front-end** | O currículo não precisa sair do navegador e não há o que salvar. |
| **Uma rota de backend só para o link da vaga** | O navegador não pode abrir páginas de outros sites (bloqueio de CORS), então quem busca a vaga é o servidor. A rota segue o padrão do backend do site (Express + zod + `HttpError`), sem banco de dados. |
| **Ler a vaga pelos dados `JobPosting` (schema.org)** | Gupy, Vagas.com.br e InfoJobs publicam a vaga nesse formato para o Google. É estável e não depende do layout da página. |
| **Lista fechada de sites** | Segurança: impede que alguém use o servidor da MINT para abrir endereços internos ou arbitrários (SSRF). Cada redirecionamento é conferido de novo, com tempo limite, tamanho máximo e limite de consultas por pessoa. |
| **LinkedIn, Indeed e Glassdoor ficam de fora** | Testados em 24/11/2026: bloqueiam leitura automática (429/403). Contornar isso viola os termos de uso deles. A página explica e pede o texto. |
| **pdf.js (`pdfjs-dist`) em import dinâmico** | Lê PDF no navegador. Só é baixado quando a estudante envia um arquivo, então não pesa o carregamento da página. O worker sai como `.js` para funcionar em qualquer nginx sem configuração extra. |
| **Vitest** | Integra direto com o Vite (mesma configuração) e roda em milissegundos. |
| **Motor em TypeScript puro** (`lib/curriculo/`) | Sem React nem DOM: fácil de testar e de reaproveitar (ex.: no futuro, num backend ou na plataforma de mentoria). |

## Como funciona por dentro

```
backend/src/                  leitura de vaga por link (única parte que roda no servidor)
├── lib/vaga-por-link.ts      lista de sites, validação do link, busca segura, leitura do JSON-LD, HTML → texto
├── routes/vagas.ts           POST /api/vagas/extrair  { url } → { fonte, titulo, empresa, texto }
├── middleware/errors.ts      cópia idêntica à do site
└── servidor-local.ts         servidor mínimo para rodar isolado (não vai para o site)
backend/test/                 22 testes (formatos de página, segurança, erros)

frontend/src/
├── lib/curriculo/            motor (TypeScript puro, sem React)
│   ├── normalizar.ts         tira acentos e compara termos com fronteira de palavra (c++, c#, .net, node.js)
│   ├── dicionario.ts         ~95 habilidades, grafias aceitas e trilha da MINT correspondente
│   ├── vaga.ts               lê a vaga: requisitos e peso (obrigatório x diferencial) pela seção ou pela linha
│   ├── curriculo.ts          lê o currículo: seções, contato, habilidades (e onde aparecem), sinais de qualidade
│   ├── analise.ts            ponto de entrada: analisar(currículo, vaga) → Resultado (score, achados, checklist, plano)
│   ├── sugestoes.ts          textos de orientação e modelos de frase
│   ├── conversa.ts           resultado → mensagens do chat e relatório em texto
│   ├── estado.ts             estado da conversa (reducer puro)
│   ├── pdf.ts                leitura de PDF/TXT no navegador
│   ├── link.ts               detecta link colado e chama a API de leitura de vaga
│   ├── perguntas.ts          perguntas de complemento, tipos de resposta, limites (LIMITES), validação e trechos
│   └── __tests__/            88 testes (fixtures fictícias em fixtures.ts)
├── components/curriculo/     interface: chat, mensagens, entradas, relatório
└── pages/curriculo.tsx       página da feature
```

**Score** = 60% requisitos obrigatórios + 15% diferenciais + 25% estrutura do currículo. Habilidade que só
aparece listada, sem evidência, vale 70%. Se a vaga não tem diferenciais, o peso é redistribuído.

**Peso dos requisitos:** vem da seção em que o termo aparece (*Requisitos*, *Diferenciais*, *Benefícios*...)
ou de marcas na linha ("será um diferencial"). Sem nenhuma pista, vale obrigatório. Habilidades citadas em
*Benefícios* são ignoradas.

### Como estender o dicionário

Abra `frontend/src/lib/curriculo/dicionario.ts` e acrescente uma linha em `SKILLS`:

```ts
d("docker", "Docker", "nuvem-devops", ["containers", "conteineres"]),          // id, nome, categoria, outras grafias
d("python", "Python", "linguagem", [], "python"),                              // 5º argumento: slug da trilha da MINT
dx("go", "Go", "linguagem", ["golang", "linguagem go"]),                       // dx: o nome NÃO vira grafia (palavras ambíguas)
```

- Acentos e maiúsculas não importam. Plural simples ("api" → "apis") já é aceito.
- Só preencha a trilha quando o vínculo for óbvio; ela precisa ser um slug que exista em `/trilhas` do site.
- Evite siglas curtas e palavras comuns ("go", "r", "c", "ia"): use `dx` com grafias mais específicas.
- Depois rode `npm test`.

### Limites de caracteres

Ficam em `LIMITES` (`frontend/src/lib/curriculo/perguntas.ts`): currículo e vaga até 20.000; respostas curtas até
160; links até 200; curso até 80. Números têm mínimo e máximo por pergunta (ex.: horas de curso de 1 a 2.000).

### Como adicionar um site de vagas

1. Abra uma vaga real do site e confira se a página tem `<script type="application/ld+json">` com `"@type":"JobPosting"`.
2. Inclua o domínio em `SITES_SUPORTADOS`, em `backend/src/lib/vaga-por-link.ts`.
3. Teste com o link real (`npm run dev` no backend e cole o link na página) e rode `npm test`.

## Limitações

- **É por regras, não é IA.** Reconhece só o que está no dicionário e não entende contexto: "análise e
  visualização de informações" não conta como "análise de dados" para o sistema. Isso é parecido com o que um ATS real faz.
- Aponta lacunas e dá **modelos de frase**; **não reescreve** o currículo.
- PDF escaneado (imagem) não tem texto para ler; a página orienta a colar o texto.
- Vaga por link só para Gupy, Vagas.com.br e InfoJobs. Se um desses sites mudar o formato da página, a leitura
  pode parar; nesse caso a mensagem pede para colar o texto, e o resto continua funcionando.
- Exemplos citados na vaga ("ex.: MySQL, PostgreSQL") contam como requisitos, como faria um ATS.
- PDF com duas colunas pode misturar a ordem das linhas. Se acontecer, cole o texto.
- No módulo isolado, o link das trilhas leva a uma página ilustrativa; no site ele abre a trilha de verdade.

## Próximos passos

- Camada opcional com LLM em `analise.ts`, com chave guardada no servidor, para reescrever as sugestões.
- Ligar o resultado às trilhas reais (hoje o vínculo é por habilidade) e sugerir trilhas na plataforma de mentoria.
- Histórico de análises para estudantes logadas (exige backend e consentimento explícito).
- Ampliar o dicionário com termos de outras áreas (design, marketing, gestão).
