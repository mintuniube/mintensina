# mintensina · Triagem de currículo da MINT

Ferramenta do projeto de extensão **MINT** (UNIUBE) que ajuda estudantes de TI a adaptar o currículo a uma vaga.
A estudante envia o currículo e a vaga, e a **Mayara**, uma assistente em formato de chat, mostra o que já combina,
o que falta e como escrever cada ajuste, imitando a triagem que sistemas de recrutamento (ATS) fazem.

> Atende ao objetivo específico do projeto MINT: *"ampliar as possibilidades de carreira e de inserção qualificada
> no mercado de trabalho de TI"*.

Este repositório é um **MVP** do squad *Plataforma de Mentoria*, desenvolvido à parte do site institucional para ser
mesclado a ele depois. O passo a passo está em [MERGE.md](./MERGE.md). Nada do site foi alterado.

---

## Sumário

- [O que a ferramenta faz](#o-que-a-ferramenta-faz)
- [Como rodar](#como-rodar)
- [Testar em 2 minutos](#testar-em-2-minutos)
- [Privacidade e segurança](#privacidade-e-segurança)
- [Por que estas escolhas](#por-que-estas-escolhas)
- [Como funciona por dentro](#como-funciona-por-dentro)
- [Como estender](#como-estender)
- [Limitações](#limitações)
- [Próximos passos](#próximos-passos)

---

## O que a ferramenta faz

```mermaid
flowchart LR
    A[Currículo<br/>texto ou PDF] --> C{Vaga}
    C -->|link Gupy, Vagas.com.br, InfoJobs| D[Servidor lê a vaga]
    C -->|link LinkedIn, Indeed, Glassdoor| E[Mayara avisa e pede o texto]
    C -->|texto colado| F{Tem requisitos?}
    D --> F
    E --> F
    F -->|não| G[Mayara pergunta pela parte que faltou]
    G --> F
    F -->|sim| H[Análise + relatório]
    H --> I[Me ajude a completar:<br/>perguntas com campo certo]
    I --> J[Trechos prontos para o currículo]
    J -->|Atualizar meu currículo| H
```

1. **Currículo.** A estudante cola o texto ou envia um **PDF/TXT**. O PDF é lido no navegador e o texto sai organizado,
   com seções separadas e frases inteiras, para ela conferir antes de enviar.
2. **Vaga.** O mesmo campo aceita **link ou texto**:
   - links da **Gupy**, do **Vagas.com.br** e do **InfoJobs** são lidos automaticamente, e a Mayara diz qual vaga leu;
   - **LinkedIn, Indeed e Glassdoor** bloqueiam a visualização por terceiros: a Mayara avisa no chat e pede a descrição;
   - se a descrição não tiver requisitos reconhecíveis, a Mayara **pergunta pela parte que faltou**, soma o que vier
     e oferece *Analisar assim mesmo* (útil para vagas que não listam requisitos).
3. **Análise.** No chat e num relatório ao lado:
   - **nota de aderência** de 0 a 100;
   - requisitos que já aparecem, os **obrigatórios** que faltam e os **diferenciais** que faltam;
   - habilidades só *listadas*, sem mostrar onde foram usadas;
   - aviso para **usar o mesmo termo da vaga** ("PowerBI" x "Power BI"), porque sistemas de triagem comparam o texto literalmente;
   - checklist de estrutura (contato, LinkedIn/GitHub, seções, verbos de ação, números, tamanho);
   - **modelos de frase**, **plano de até 3 ações** e link para as **trilhas da MINT** ligadas ao que falta.
4. **Me ajude a completar.** A Mayara faz perguntas curtas sobre o que faltou, e **cada pergunta tem o campo certo**:

   | Pergunta (exemplo) | Campo |
   |---|---|
   | "A vaga pede SQL. Você já usou?" | botões |
   | "Quantas horas tinha o curso?" | **só números** (teclado numérico no celular; letras são bloqueadas) |
   | "Quando você conclui o curso?" | **seletor de mês/ano** |
   | "Conte uma situação em que mostrou comunicação" | texto curto com contador |
   | "Cole seu LinkedIn ou GitHub" | campo de link |

   Toda pergunta pode ser pulada. As respostas viram **trechos prontos** para o currículo, e
   *Atualizar meu currículo com isso* refaz a análise mostrando a evolução (ex.: "subiu de 14% para 64%").
5. **Outras ações:** *Como escrevo isso?*, *Analisar outra vaga* (mantém o currículo), *Atualizar currículo*,
   *Recomeçar* e *Copiar relatório*, que copia o resultado com os trechos em texto simples.

O tom da Mayara é acolhedor e profissional: ela sempre fala em "o que fortalecer", nunca em "você não serve para a vaga".

---

## Como rodar

Requer **Node 22 ou superior**.

```bash
# Terminal 1: API (usada só para ler a vaga a partir do link)
cd backend
npm install
npm run dev          # http://localhost:3333

# Terminal 2: interface
cd frontend
npm install
npm run dev          # http://localhost:5173  (o Vite repassa /api para a porta 3333)
```

Abra http://localhost:5173. Sem o backend no ar, tudo funciona, menos a leitura por link (a página pede para colar o texto).

| Comando | Onde | O que faz |
|---|---|---|
| `npm test` | `frontend/` | 88 testes do motor de análise, conversa, perguntas e PDF |
| `npm test` | `backend/` | 22 testes da leitura de vaga por link (formatos, segurança, erros) |
| `npm run build` | `frontend/` | gera `frontend/dist`, arquivos estáticos |
| `npm run build` | `backend/` | compila a API para `backend/dist` |

---

## Testar em 2 minutos

A pasta [`exemplos/`](./exemplos) tem um currículo fictício em PDF e duas vagas:

1. Clique em **Enviar PDF ou TXT** e escolha `exemplos/curriculo-exemplo-juliana.pdf`. Depois, **Enviar currículo**.
2. Cole o conteúdo de `exemplos/vaga-1-estagio-dados.txt` e clique em **Analisar currículo**. A nota esperada fica em torno de 65%.
3. Clique em **Me ajude a completar**, responda e depois em **Atualizar meu currículo com isso**.
4. Em **Analisar outra vaga**, cole `exemplos/vaga-2-front-end-junior.txt` (nota bem mais baixa) ou um link real
   da Gupy, do Vagas.com.br ou do InfoJobs.
5. Para ver o aviso de bloqueio, cole qualquer link do LinkedIn.

`curriculo-exemplo.html` é a fonte do PDF: dá para editar e imprimir em PDF pelo navegador para criar outros testes.

---

## Privacidade e segurança

- **O currículo nunca sai do navegador.** Análise, leitura do PDF, perguntas e trechos rodam na máquina da
  estudante. Nada é enviado, salvo ou repassado a terceiros. Currículo é dado pessoal (LGPD).
- **Só o link da vaga vai ao servidor**, quando a estudante usa essa opção. O servidor abre a página pública da
  vaga e devolve o texto, sem guardar nada.
- **A rota de link é protegida contra SSRF** (alguém usar o servidor para abrir endereços internos):
  - só abre domínios de uma **lista fechada** (Gupy, Vagas.com.br, InfoJobs);
  - só HTTPS na porta padrão, sem usuário ou senha no link;
  - **cada redirecionamento é conferido de novo** (máximo de 3);
  - tempo limite de 10 s e resposta de até 3 MB;
  - **limite de 15 consultas a cada 5 minutos por IP**.
- **Não contornamos bloqueios.** LinkedIn, Indeed e Glassdoor proíbem leitura automática nos termos de uso e
  bloqueiam robôs (testado em 24/11/2026). A Mayara explica e pede o texto, em vez de tentar burlar a proteção.

---

## Por que estas escolhas

| Decisão | Motivo |
|---|---|
| **Mesma stack e caminhos do site** (React 19, Vite, TypeScript, Tailwind 4, Radix, react-router; Express + zod no backend) | O merge vira "copiar arquivos e registrar rotas"; quem mantém o site já conhece tudo. Os arquivos base (tema, `components/ui/`, `utils`, `middleware/errors.ts`) foram copiados **sem alteração**. |
| **Análise por regras, sem IA/LLM** | Custo zero e nenhuma chave de API para guardar; o currículo não sai do navegador; o resultado é previsível, fácil de testar e de demonstrar; não depende de serviço externo num projeto mantido por estudantes. |
| **Análise no front-end** | O currículo não precisa ir a servidor nenhum, e não há banco de dados para manter. |
| **Uma rota de backend só para o link da vaga** | O navegador não pode abrir páginas de outros sites (bloqueio de CORS); quem busca é o servidor. A rota segue o padrão do backend do site e não usa banco. |
| **Vaga lida pelos dados schema.org `JobPosting`** | Gupy, Vagas.com.br e InfoJobs publicam a vaga nesse formato para o Google: é estável e não depende do layout da página. |
| **pdf.js em import dinâmico, worker como `.js`** | Lê PDF no navegador e só é baixado quando a estudante envia um arquivo. O worker sai como `.js` porque o nginx 1.27 do site não reconhece `.mjs` e o navegador recusaria o arquivo. |
| **Motor em TypeScript puro** (`lib/curriculo/`) | Sem React nem DOM: testável em milissegundos e reaproveitável (ex.: num backend ou na plataforma de mentoria). |
| **Vitest** | Usa a mesma configuração do Vite. |

---

## Como funciona por dentro

```
mintensina/
├── README.md                     este arquivo
├── MERGE.md                      passo a passo para juntar ao site
├── exemplos/                     currículo fictício (PDF + HTML-fonte) e duas vagas para teste
├── backend/                      só a leitura de vaga por link
│   ├── src/lib/vaga-por-link.ts  lista de sites, validação do link, busca segura, JSON-LD, HTML → texto
│   ├── src/routes/vagas.ts       POST /api/vagas/extrair  { url } → { fonte, titulo, empresa, texto }
│   ├── src/middleware/errors.ts  cópia idêntica à do site
│   ├── src/servidor-local.ts     servidor mínimo para rodar isolado (não vai para o site)
│   └── test/                     22 testes
└── frontend/
    └── src/
        ├── lib/curriculo/        motor (TypeScript puro, sem React)
        │   ├── normalizar.ts     tira acentos; compara termos com fronteira de palavra (c++, c#, .net, node.js)
        │   ├── dicionario.ts     95 habilidades, grafias aceitas e a trilha da MINT de cada uma
        │   ├── vaga.ts           requisitos da vaga e peso (obrigatório x diferencial)
        │   ├── curriculo.ts      seções, contato, habilidades (e onde aparecem), sinais de qualidade
        │   ├── analise.ts        analisar(currículo, vaga) → Resultado   ← ponto de entrada
        │   ├── sugestoes.ts      textos de orientação, modelos de frase, plano de ações
        │   ├── perguntas.ts      perguntas de complemento, tipos de campo, LIMITES, validação, trechos
        │   ├── conversa.ts       Resultado → mensagens do chat e relatório em texto
        │   ├── estado.ts         estado da conversa (reducer puro)
        │   ├── link.ts           detecta link colado e chama a API
        │   ├── pdf.ts            leitura e organização do texto de PDF/TXT
        │   └── __tests__/        88 testes (fixtures fictícias em fixtures.ts)
        ├── components/curriculo/ chat, mensagens, campos (currículo, vaga, resposta), relatório, hook da conversa
        └── pages/curriculo.tsx   a página /curriculo
```

### A nota de aderência

**Score = 60% requisitos obrigatórios + 15% diferenciais + 25% estrutura do currículo.**

- Uma habilidade que só aparece listada, sem evidência de uso (projeto, experiência, curso), vale 70%.
- Se a vaga não tem diferenciais (ou não tem requisitos), o peso dessa parte é redistribuído.
- Faixas: 75 ou mais é "bem alinhado"; de 50 a 74, "no caminho certo"; abaixo de 50, "bastante a fortalecer".

### O peso dos requisitos

Vem da **seção** da vaga em que o termo aparece (*Requisitos*, *Diferenciais*, *Benefícios*...) ou de **marcas na
própria linha** ("será um diferencial", "obrigatório"). Sem nenhuma pista, vale obrigatório. Habilidades citadas em
*Benefícios* são ignoradas, e "Requisitos: Excel e inglês" é lido mesmo com o conteúdo na mesma linha do título.

### A conversa

`estado.ts` é um reducer puro com as etapas `curriculo → vaga → analisando → resultado ⇄ perguntas`.
Os efeitos colaterais (atraso da análise, chamada à API) ficam no hook `useConversa`. Isso deixa toda a lógica da
conversa testável sem navegador.

---

## Como estender

### Adicionar uma habilidade ao dicionário

Em `frontend/src/lib/curriculo/dicionario.ts`, acrescente uma linha em `SKILLS`:

```ts
d("docker", "Docker", "nuvem-devops", ["containers", "conteineres"]),     // id, nome, categoria, outras grafias
d("python", "Python", "linguagem", [], "python"),                         // 5º argumento: slug da trilha da MINT
dx("go", "Go", "linguagem", ["golang", "linguagem go"]),                  // dx: o nome NÃO vira grafia (palavra ambígua)
```

- Acentos e maiúsculas não importam, e o plural simples ("api" → "apis") já é aceito.
- Só preencha a trilha quando o vínculo for óbvio; ela precisa existir em `/trilhas` do site.
- Evite siglas curtas e palavras comuns ("go", "r", "c", "ia"): use `dx` com grafias mais específicas.

### Adicionar um site de vagas

1. Abra uma vaga real e confira se a página tem `<script type="application/ld+json">` com `"@type":"JobPosting"`.
2. Inclua o domínio em `SITES_SUPORTADOS` (`backend/src/lib/vaga-por-link.ts`) e o nome em
   `SITES_DE_VAGA_SUPORTADOS` (`frontend/src/lib/curriculo/link.ts`).
3. Teste com o link real e rode `npm test` nos dois lados.

### Criar ou mudar perguntas de complemento

Em `frontend/src/lib/curriculo/perguntas.ts`, cada pergunta define o texto, o **tipo de resposta**
(`opcoes`, `numero`, `mes`, `texto`, `link`) e `aoResponder`, que devolve **trechos** de currículo e/ou
**perguntas seguintes**. A ordem e o máximo de perguntas ficam em `gerarPerguntas`.

### Ajustar limites de caracteres

Em `LIMITES` (`perguntas.ts`): currículo e vaga até **20.000**, respostas curtas até **160**, links até **200**
(o nome do curso usa **80**). Números têm mínimo e máximo por pergunta (ex.: horas de curso de 1 a 2.000).

### Trocar o nome da assistente

`ASSISTENTE_NOME`, em `frontend/src/components/curriculo/chat.tsx`.

---

## Limitações

- **É por regras, não é IA.** Reconhece só o que está no dicionário e não entende contexto: "análise e visualização
  de informações" não conta como "análise de dados". É parecido com o que um ATS real faz.
- Aponta lacunas, dá modelos e monta trechos a partir das respostas, mas **não reescreve** o currículo inteiro.
- Exemplos citados na vaga ("ex.: MySQL, PostgreSQL") contam como requisitos, como faria um ATS.
- PDF escaneado (imagem) não tem texto para ler; PDF em duas colunas pode misturar a ordem das linhas. Nesses casos,
  a página orienta a colar o texto.
- Vaga por link só nos três sites suportados. Se um deles mudar o formato da página, a mensagem pede o texto e o
  restante continua funcionando.
- O limite de consultas da rota de link fica em memória: reinicia junto com o servidor.

---

## Próximos passos

- Camada opcional com LLM em `analise.ts`, com chave guardada no servidor, para reescrever trechos inteiros.
- Ligar o resultado às trilhas reais (hoje o vínculo é por habilidade) e sugerir trilhas na plataforma de mentoria.
- Histórico de análises para estudantes logadas (exige backend, banco e consentimento explícito).
- Ampliar o dicionário com termos de outras áreas (design, marketing, gestão).

---

**Integração ao site:** veja [MERGE.md](./MERGE.md). O guia foi seguido à risca numa cópia do site, e build,
testes, página e rota de link funcionaram sem ajustes.
