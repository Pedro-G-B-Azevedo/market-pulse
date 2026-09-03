/**
 * Funções puras que transformam os dados normalizados (`JobListing[]`,
 * `SalarySurveyAggregate[]`) no formato exato que cada gráfico do dashboard
 * precisa. Separado de `data.ts` (que só lê arquivo) e dos componentes de
 * gráfico (que só desenham) — assim cada pedaço é testável sozinho: dado
 * uma lista de exemplo, a saída é sempre a mesma, sem precisar renderizar
 * nada nem ler arquivo.
 */
import type { JobListing, JobSource, SalarySurveyAggregate } from "../pipeline/types";

export type TagDemand = { tag: string; count: number };

/**
 * Conta quantas vagas mencionam cada tag técnica e devolve as `limit` mais
 * frequentes, da maior pra menor. Uma vaga com 3 tags conta 1 vez pra cada
 * uma — não é "número de vagas técnicas", é "quantas vagas tocam nesse tema".
 */
export function demandByTechTag(jobs: JobListing[], limit = 10): TagDemand[] {
  const counts = new Map<string, number>();
  for (const job of jobs) {
    for (const tag of job.techTags) {
      counts.set(tag, (counts.get(tag) ?? 0) + 1);
    }
  }
  return [...counts.entries()]
    .map(([tag, count]) => ({ tag, count }))
    .sort((a, b) => b.count - a.count || a.tag.localeCompare(b.tag))
    .slice(0, limit);
}

export type SourceBreakdown = { source: JobSource; count: number };

// Ordem fixa, não por contagem: o gráfico usa a posição nesta lista pra
// escolher a cor de cada fonte (ver ChartColors no componente). Se a ordem
// dependesse da contagem, a cor de "arbeitnow" mudaria toda vez que o
// pipeline rodasse de novo com números diferentes — a mesma fonte tem que
// sempre ser a mesma cor.
const SOURCE_ORDER: JobSource[] = ["remoteok", "arbeitnow", "jobicy", "adzuna"];

export function jobsBySource(jobs: JobListing[]): SourceBreakdown[] {
  const counts = new Map<JobSource, number>();
  for (const job of jobs) {
    counts.set(job.source, (counts.get(job.source) ?? 0) + 1);
  }
  return SOURCE_ORDER.map((source) => ({ source, count: counts.get(source) ?? 0 }));
}

export type SalaryComparisonRow = {
  language: string;
  brazilMedianUsd: number;
  usMedianUsd: number;
};

const BRAZIL = "Brazil";
const UNITED_STATES = "United States of America";

/**
 * Compara a mediana salarial (em USD, já convertida pela própria pesquisa)
 * entre Brasil e Estados Unidos, língua a língua.
 *
 * Por que Brasil x EUA e não "Brasil x Global": misturar todo país numa
 * única mediana global esconderia diferença de custo de vida e feria a
 * legibilidade sem dizer nada de útil. EUA é o maior mercado individual da
 * pesquisa e a referência mais comum pra quem no Brasil considera vaga
 * remota internacional — uma comparação concreta é mais honesta que uma
 * média vaga.
 *
 * Só entram línguas com dado nos dois países, pra comparação ser justa (não
 * dá pra comparar Brasil x EUA numa língua que só um dos dois respondeu).
 */
export function salaryComparisonBrazilVsUs(survey: SalarySurveyAggregate[]): SalaryComparisonRow[] {
  const brazil = new Map(
    survey.filter((row) => row.country === BRAZIL).map((row) => [row.language, row.medianCompUsd]),
  );
  const us = new Map(
    survey
      .filter((row) => row.country === UNITED_STATES)
      .map((row) => [row.language, row.medianCompUsd]),
  );

  const languages = [...brazil.keys()].filter((language) => us.has(language));

  return languages
    .map((language) => ({
      language,
      brazilMedianUsd: brazil.get(language)!,
      usMedianUsd: us.get(language)!,
    }))
    .sort((a, b) => b.brazilMedianUsd - a.brazilMedianUsd);
}

/**
 * As vagas que trazem salário estruturado, mais recentes primeiro — é o que
 * alimenta a tabela "vagas com salário" (os gráficos agregam, a tabela
 * mostra o dado bruto por trás deles, como pede a checagem de acessibilidade
 * da skill de dataviz: sempre existir uma versão em tabela).
 */
export function jobsWithSalary(jobs: JobListing[], limit = 20): JobListing[] {
  return jobs
    .filter((job) => job.salary !== null)
    .sort((a, b) => (b.postedAt ?? "").localeCompare(a.postedAt ?? ""))
    .slice(0, limit);
}
