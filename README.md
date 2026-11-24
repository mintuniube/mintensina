# mintensina · Triagem de currículo da MINT

Módulo do projeto de extensão **MINT** (UNIUBE) que ajuda estudantes de TI a adaptar o currículo
a uma vaga. A estudante cola o currículo (ou envia um PDF) e a descrição da vaga; uma assistente em
formato de chat mostra **o que já combina, o que falta e como escrever cada ajuste**, no estilo da
triagem que sistemas de recrutamento (ATS) fazem.

> Atende ao objetivo específico do projeto MINT: *"ampliar as possibilidades de carreira e de inserção
> qualificada no mercado de trabalho de TI"*.

Este repositório é um **MVP**, desenvolvido à parte do site institucional para depois ser mesclado a ele
(ver [MERGE.md](./MERGE.md)). Nada do site foi alterado.

## Como rodar

```bash
cd frontend
npm install
npm run dev        # http://localhost:5173
npm test           # testes do motor de análise
npm run build      # gera frontend/dist (arquivos estáticos)
```

Requer Node 22 ou superior.

## O que faz

1. A estudante cola o texto do currículo (ou envia **PDF/TXT**, lido no navegador).
2. Cola a descrição da vaga.
3. A assistente responde no chat e mostra um relatório ao lado:
   - **score de aderência** (0 a 100);
   - requisitos da vaga que já aparecem, os **obrigatórios** que faltam e os **diferenciais** que faltam;
   - habilidades que estão só *listadas*, sem evidência de uso (projeto, disciplina, experiência);
   - sugestão de **usar o mesmo termo da vaga** ("PowerBI" x "Power BI"), porque sistemas de triagem comparam texto literal;
   - checklist de estrutura (contato, LinkedIn/GitHub, seções, verbos de ação, números e resultados, tamanho);
   - **modelos de frase** para preencher e **plano de até 3 ações** em ordem de prioridade;
   - link para as **trilhas da MINT** quando a habilidade que falta tem uma trilha correspondente.
4. Respostas rápidas: *Como escrevo isso?*, *Analisar outra vaga*, *Atualizar currículo*, *Recomeçar*, e botão para copiar o relatório.

A assistente se chama **Mayara** (nome definido pelo grupo; fica na constante `ASSISTENTE_NOME`, em
`components/curriculo/chat.tsx`). O tom é acolhedor e profissional: a assistente sempre diz "o que fortalecer", nunca "você não serve para a vaga".

## Privacidade (LGPD)

Currículo é dado pessoal. **Toda a análise roda no navegador da estudante**: o texto e o arquivo não são
enviados a nenhum servidor, não são salvos e não passam por serviço de terceiros. A página avisa isso
logo na primeira mensagem.

## Por que estas escolhas

| Decisão | Motivo |
|---|---|
| **Mesma stack do site** (React 19, Vite, TypeScript, Tailwind 4, Radix, react-router) e mesmos caminhos de pasta | O merge vira "copiar arquivos"; quem mantém o site já conhece tudo. Os arquivos base (tema, `ui/`, `utils`) foram copiados **sem alteração**. |
| **Regras em vez de IA/LLM** | Custo zero e sem chave de API para guardar; o currículo não sai do navegador (LGPD); resultado previsível e fácil de demonstrar e testar; não cria dependência de serviço externo num projeto que precisa ser mantido por estudantes. |
| **Só front-end, sem backend** | Não há o que salvar. O build é estático e pode ser hospedado no servidor da Uniube sem banco ou processo extra. |
| **pdf.js (`pdfjs-dist`) em import dinâmico** | Lê PDF no navegador. Só é baixado quando a estudante envia um arquivo, então não pesa o carregamento da página. O worker sai como `.js` para funcionar em qualquer nginx sem configuração extra. |
| **Vitest** | Integra direto com o Vite (mesma configuração) e roda em milissegundos. |
| **Motor em TypeScript puro** (`lib/curriculo/`) | Sem React nem DOM: fácil de testar e de reaproveitar (ex.: no futuro, num backend ou na plataforma de mentoria). |

## Como funciona por dentro

```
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
│   └── __tests__/            58 testes (fixtures fictícias em fixtures.ts)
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

## Limitações

- **É por regras, não é IA.** Reconhece só o que está no dicionário e não entende contexto: "análise e
  visualização de informações" não conta como "análise de dados" para o sistema. Isso é parecido com o que um ATS real faz.
- Aponta lacunas e dá **modelos de frase**; **não reescreve** o currículo.
- PDF escaneado (imagem) não tem texto para ler; a página orienta a colar o texto.
- PDF com duas colunas pode misturar a ordem das linhas. Se acontecer, cole o texto.
- No módulo isolado, o link das trilhas leva a uma página ilustrativa; no site ele abre a trilha de verdade.

## Próximos passos

- Camada opcional com LLM em `analise.ts`, com chave guardada no servidor, para reescrever as sugestões.
- Ligar o resultado às trilhas reais (hoje o vínculo é por habilidade) e sugerir trilhas na plataforma de mentoria.
- Histórico de análises para estudantes logadas (exige backend e consentimento explícito).
- Ampliar o dicionário com termos de outras áreas (design, marketing, gestão).
