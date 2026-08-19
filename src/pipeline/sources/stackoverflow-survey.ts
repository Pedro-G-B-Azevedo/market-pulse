import { parse } from "csv-parse/sync";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { existsSync } from "node:fs";
import path from "node:path";
import type { SalarySurveyAggregate } from "../types";

/**
 * Pesquisa anual do Stack Overflow — diferente das outras 4 fontes, esta NÃO
 * é uma API: é um arquivo CSV estático publicado uma vez por ano, baixado do
 * repositório oficial da StackExchange no GitHub (confirmei a URL e as
 * colunas reais baixando o arquivo de verdade durante o design do pipeline,
 * em vez de confiar num nome de coluna genérico).
 *
 * ~54 mil respostas, ~140MB. Longe demais pra comitar no repositório ou pra
 * expor cru pro front-end — por isso este módulo faz o trabalho pesado uma
 * vez, aqui no pipeline, e devolve só o resumo agregado (poucas dezenas de
 * linhas: uma por combinação língua × país) que o dashboard efetivamente usa.
 */
const SURVEY_YEAR = 2025;
const SURVEY_CSV_URL =
  "https://github.com/StackExchange/Survey/raw/refs/heads/main/packages/archive/2025/results.csv";

// Nomes exatamente como aparecem na coluna `LanguageHaveWorkedWith` do CSV
// (confirmado inspecionando os valores reais). Lista curada: prioriza o
// stack de front-end/full-stack JS-TS (o foco do próprio Pedro) mais um
// punhado de linguagens de comparação, não every linguagem do mundo.
const SURVEY_LANGUAGES = [
  "JavaScript",
  "TypeScript",
  "Python",
  "Java",
  "C#",
  "Go",
  "PHP",
  "Ruby",
  "HTML/CSS",
  "SQL",
  "C++",
] as const;

// A pesquisa usa a string literal "NA" (não um campo vazio) pra "não
// respondeu" em várias colunas, incluindo `Country`. Sem esse filtro, "NA"
// vira o "país" com mais respostas do dataset inteiro — descobri isso
// inspecionando os dados reais, não é um detalhe óbvio da documentação.
const MISSING_VALUE = "NA";

// Faixa de sanidade pro salário: a pesquisa é auto-declarada e tem respostas
// trolls/erradas conhecidas (ex: alguém digitando um valor absurdamente alto
// por engano de unidade). Cortamos os extremos em vez de tentar adivinhar
// qual valor é "real".
const MIN_PLAUSIBLE_COMP_USD = 1_000;
const MAX_PLAUSIBLE_COMP_USD = 2_000_000;

// Só publicamos uma combinação língua × país se tiver respondentes
// suficientes pra a mediana significar alguma coisa — com 1 ou 2 pessoas o
// número é só ruído.
const MIN_RESPONDENTS_PER_GROUP = 5;

export type SurveyRow = {
  country: string;
  compUsd: number;
  languages: string[];
};

/**
 * Calcula o percentil `p` (0–1) de uma lista JÁ ordenada de forma ascendente.
 * Método "nearest rank" simplificado — não é interpolação estatística
 * precisa, mas é direto de explicar e é a mesma ideia usada em ferramentas
 * como o `numpy.percentile` no modo mais simples.
 */
export function percentile(sortedAscValues: number[], p: number): number {
  if (sortedAscValues.length === 0) {
    throw new Error("percentile: lista vazia");
  }
  const index = Math.min(
    sortedAscValues.length - 1,
    Math.floor(p * (sortedAscValues.length - 1)),
  );
  // noUncheckedIndexedAccess: o índice é sempre válido pelo clamp acima, mas o
  // TypeScript não sabe disso — o `??` documenta essa garantia em vez de usar `!`.
  return sortedAscValues[index] ?? sortedAscValues[0]!;
}

/**
 * Extrai do CSV bruto só as linhas com país e salário utilizáveis.
 *
 * Usa `csv-parse` (em vez de um parser artesanal) porque colunas de texto
 * livre da pesquisa podem conter quebra de linha dentro de aspas — um
 * `split("\n")` ingênuo quebraria nesses casos.
 */
export function parseSurveyRows(csvText: string): SurveyRow[] {
  const relevantColumns = new Set(["Country", "ConvertedCompYearly", "LanguageHaveWorkedWith"]);

  const records = parse(csvText, {
    columns: (header: string[]) => header.map((name) => (relevantColumns.has(name) ? name : null)),
    skip_empty_lines: true,
    relax_quotes: true,
  }) as Array<Record<string, string | undefined>>;

  const rows: SurveyRow[] = [];
  for (const record of records) {
    const country = record["Country"];
    const compRaw = record["ConvertedCompYearly"];
    const languagesRaw = record["LanguageHaveWorkedWith"];
    if (!country || country === MISSING_VALUE || !compRaw || !languagesRaw) {
      continue;
    }

    const compUsd = Number(compRaw);
    if (
      !Number.isFinite(compUsd) ||
      compUsd < MIN_PLAUSIBLE_COMP_USD ||
      compUsd > MAX_PLAUSIBLE_COMP_USD
    ) {
      continue;
    }

    const languages = languagesRaw
      .split(";")
      .filter((lang): lang is (typeof SURVEY_LANGUAGES)[number] =>
        (SURVEY_LANGUAGES as readonly string[]).includes(lang),
      );
    if (languages.length === 0) {
      continue;
    }

    rows.push({ country, compUsd, languages });
  }
  return rows;
}

/**
 * Agrupa as respostas por língua × país e calcula as estatísticas. Função
 * pura — não sabe nada sobre CSV ou arquivo, só recebe linhas já limpas e
 * devolve o resumo. Isso que faz ela fácil de testar com uma lista pequena
 * de exemplos, em vez de precisar do CSV de 140MB no teste.
 */
export function aggregateSalarySurvey(
  rows: SurveyRow[],
  year: number = SURVEY_YEAR,
): SalarySurveyAggregate[] {
  const groups = new Map<string, { country: string; language: string; comps: number[] }>();

  for (const row of rows) {
    for (const language of row.languages) {
      const key = `${language}::${row.country}`;
      let group = groups.get(key);
      if (!group) {
        group = { country: row.country, language, comps: [] };
        groups.set(key, group);
      }
      group.comps.push(row.compUsd);
    }
  }

  const result: SalarySurveyAggregate[] = [];
  for (const group of groups.values()) {
    if (group.comps.length < MIN_RESPONDENTS_PER_GROUP) {
      continue;
    }
    const sorted = [...group.comps].sort((a, b) => a - b);
    result.push({
      year,
      language: group.language,
      country: group.country,
      respondents: sorted.length,
      medianCompUsd: Math.round(percentile(sorted, 0.5)),
      p25CompUsd: Math.round(percentile(sorted, 0.25)),
      p75CompUsd: Math.round(percentile(sorted, 0.75)),
    });
  }

  result.sort((a, b) => a.language.localeCompare(b.language) || a.country.localeCompare(b.country));
  return result;
}

const RAW_CACHE_PATH = path.join(process.cwd(), "data", "raw", `stackoverflow-survey-${SURVEY_YEAR}.csv`);

/**
 * Baixa o CSV (com cache local em disco — 140MB não é algo pra baixar de
 * novo a cada execução do pipeline) e devolve o resumo agregado pronto.
 */
export async function fetchStackOverflowSurveyAggregates(): Promise<SalarySurveyAggregate[]> {
  let csvText: string;

  if (existsSync(RAW_CACHE_PATH)) {
    csvText = await readFile(RAW_CACHE_PATH, "utf-8");
  } else {
    const res = await fetch(SURVEY_CSV_URL);
    if (!res.ok) {
      throw new Error(`Download da pesquisa do Stack Overflow respondeu HTTP ${res.status}`);
    }
    csvText = await res.text();
    await mkdir(path.dirname(RAW_CACHE_PATH), { recursive: true });
    await writeFile(RAW_CACHE_PATH, csvText, "utf-8");
  }

  const rows = parseSurveyRows(csvText);
  return aggregateSalarySurvey(rows, SURVEY_YEAR);
}
