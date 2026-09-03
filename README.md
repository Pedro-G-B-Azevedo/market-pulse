# Market Pulse

Dashboard público que agrega dados abertos de vagas e salário em tecnologia
— vagas remotas reais, tags de stack extraídas do texto e salário mediano
por linguagem (Brasil x Estados Unidos) — e exibe tudo em gráficos.

Projeto de portfólio: o objetivo não é só "ter um dashboard bonito", é
mostrar um pipeline de dados real (coleta de 4 fontes públicas + 1 pesquisa
estática, normalização, agregação) alimentando um front-end Next.js, do
jeito mais simples que ainda é honesto sobre os dados.

**[Ver o site no ar →](#)** _(link entra aqui assim que o deploy sair)_

![CI](https://github.com/Pedro-G-B-Azevedo/market-pulse/actions/workflows/ci.yml/badge.svg)

## Screenshots

| Claro                                                            | Escuro                                                           |
| ---------------------------------------------------------------- | ---------------------------------------------------------------- |
| ![dashboard no tema claro](docs/screenshots/dashboard-light.png) | ![dashboard no tema escuro](docs/screenshots/dashboard-dark.png) |

## Como os dados chegam até o gráfico

```mermaid
flowchart LR
    subgraph Fontes["4 APIs de vaga + 1 pesquisa estática"]
        A[RemoteOK]
        B[Arbeitnow]
        C[Jobicy]
        D[Adzuna\nsalário BR]
        E[Stack Overflow\nSurvey 2025]
    end

    Fontes -->|"npm run pipeline:fetch\n(GitHub Action, 1x/dia)"| P[Pipeline\nnormaliza + filtra + agrega]
    P --> J["data/processed/jobs.json"]
    P --> S["data/processed/salary-survey.json"]
    J --> N[Next.js\nbuild estático]
    S --> N
    N --> V[Vercel]
```

O site publicado **nunca chama essas 5 fontes ao vivo** — só lê os JSONs que
o pipeline já gerou e commitou. Isso significa: nenhuma chave de API
precisa existir no ambiente de produção, o site carrega instantâneo (é HTML
estático) e os números mudam quando o pipeline agendado roda de novo, não a
cada visita.

## Fontes de dado

| Fonte                                                                         | O que entrega                                            | Precisa de chave?        |
| ----------------------------------------------------------------------------- | -------------------------------------------------------- | ------------------------ |
| [RemoteOK](https://remoteok.com/api)                                          | Vagas remotas, tags, salário quando informado            | Não                      |
| [Arbeitnow](https://www.arbeitnow.com/api/job-board-api)                      | Vagas (BR/EU), filtradas por relevância técnica          | Não                      |
| [Jobicy](https://jobicy.com/api/v2/remote-jobs)                               | Vagas remotas com salário estruturado                    | Não                      |
| [Adzuna](https://developer.adzuna.com)                                        | Vagas + salário por região no Brasil (BRL)               | Sim (grátis, sem cartão) |
| [Stack Overflow Developer Survey 2025](https://survey.stackoverflow.co/2025/) | Mediana salarial por linguagem x país, ~54 mil respostas | Não (arquivo estático)   |

## Decisões de arquitetura, resumidas

- **Pipeline separado do site** (`src/pipeline/`): roda como script Node
  (`npm run pipeline:fetch`), nunca em resposta a uma requisição. Ver
  diagrama acima.
- **Cada fonte normaliza pro mesmo formato** (`JobListing`, em
  `src/pipeline/types.ts`) — o resto do projeto nunca lida com o formato
  bruto de nenhuma API.
- **Filtro de relevância técnica** (`src/pipeline/tech-keywords.ts`): nem
  toda fonte é um board só de tech (a Arbeitnow, por exemplo, publica vaga
  de todo tipo); uma vaga só entra se título/tags/descrição baterem com uma
  lista curada de termos técnicos.
- **Brasil x Estados Unidos, não "Brasil x Global"**: misturar todo país
  numa mediana só esconderia diferença de custo de vida. EUA é o maior
  mercado individual da pesquisa e a referência mais concreta pra quem no
  Brasil considera vaga remota internacional.
- **Sem conversão de câmbio nas vagas ao vivo**: salário de vaga fica na
  moeda/período que a fonte informou (a comparação Brasil x EUA usa os
  dados já convertidos pela própria pesquisa do Stack Overflow, não os das
  APIs de vaga). Ver "Limitações conhecidas" abaixo.
- **Cor de gráfico decidida por método, não no olho**: forma escolhida pelo
  tipo de comparação antes de qualquer cor (magnitude = 1 hue sequencial,
  identidade = cor categórica em ordem fixa), com uma paleta pré-validada
  contra daltonismo e contraste.
- **`noUncheckedIndexedAccess` + `exactOptionalPropertyTypes`** no
  TypeScript — pegaram bugs reais durante o desenvolvimento (acesso a
  índice inexistente, `undefined` passado explícito pra campo opcional).

## Rodando localmente

```bash
npm install
npm run dev          # http://localhost:3000, usando os dados já commitados
```

Pra atualizar os dados com uma coleta nova (opcional — o repositório já vem
com um snapshot commitado):

```bash
cp .env.example .env   # preencha ADZUNA_APP_ID/APP_KEY se quiser essa fonte
npm run pipeline:fetch
```

## Testes e qualidade

```bash
npm run typecheck
npm run lint
npm run format:check
npm test
npm run build
```

Os mesmos 5 comandos rodam automaticamente a cada push (`.github/workflows/ci.yml`).
35 testes cobrem a normalização de cada fonte, o filtro de relevância técnica
e as agregações que alimentam os gráficos — com fixtures baseadas em
respostas reais das APIs, não dado inventado.

## Limitações conhecidas

- Salário das 4 APIs de vaga é raro (a maioria não informa) — a amostra
  visível no dashboard reflete isso, não é um filtro artificial.
- Sem conversão de câmbio entre moedas diferentes nas vagas ao vivo (ver
  decisão acima).
- A pesquisa do Stack Overflow é anual, não em tempo real — atualiza uma
  vez por ano quando sai a edição nova.
- `MIN_RESPONDENTS_PER_GROUP = 5` na agregação salarial: combinações
  língua×país com poucas respostas somem do resultado de propósito, pra não
  mostrar uma "mediana" calculada em cima de 1 ou 2 pessoas.

## Stack

Next.js 16 (App Router) · TypeScript · Tailwind CSS · Recharts · Vitest ·
csv-parse · GitHub Actions · Vercel

## Licença

MIT — veja [LICENSE](LICENSE).

---

Projeto de portfólio de [Pedro Gabriel Branco de Azevedo](https://github.com/Pedro-G-B-Azevedo).
