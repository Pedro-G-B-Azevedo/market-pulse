/**
 * Tipos centrais do pipeline de dados.
 *
 * Por que um arquivo de tipos separado, sem nenhuma lógica: todo fetcher de fonte
 * (RemoteOK, Arbeitnow, Jobicy, Adzuna) e todo consumidor no front-end (dashboard)
 * dependem exatamente deste formato — é o "contrato" entre o pipeline e a UI. Se
 * eu mudar aqui, o TypeScript acusa erro em todo lugar que ficou incompatível,
 * em vez de eu descobrir em produção que um gráfico está lendo campo errado.
 */

/** As 4 fontes de vaga ao vivo que o pipeline consome. */
export type JobSource = "remoteok" | "arbeitnow" | "jobicy" | "adzuna";

/**
 * Uma vaga já normalizada — não importa de qual fonte veio, todo o resto do
 * projeto (agregações, gráficos) só enxerga este formato.
 */
export type JobListing = {
  /** Id estável e único entre fontes: `${source}:${idOriginal}`. */
  id: string;
  source: JobSource;
  title: string;
  company: string | null;
  /** Texto livre de localização como a fonte informou (não geocodificado). */
  location: string | null;
  remote: boolean;
  /**
   * Tags de tecnologia normalizadas (minúsculas, deduplicadas), derivadas do
   * cruzamento entre título/tags/descrição da vaga e uma lista curada de
   * termos técnicos — ver `tech-keywords.ts`. Não é a lista de tags "crua"
   * da fonte, porque cada fonte usa uma taxonomia de tags diferente (e a
   * do Arbeitnow, por exemplo, não é nem sempre sobre tecnologia).
   */
  techTags: string[];
  /**
   * `null` quando a fonte não informou salário nenhum. Guardamos o valor
   * exatamente como a fonte informou (moeda e período originais) — o
   * pipeline NÃO faz conversão de câmbio nem normalização pra "anual"
   * automaticamente. Ver nota no README sobre essa limitação assumida.
   */
  salary: JobSalary | null;
  url: string;
  /** ISO 8601. `null` se a fonte não informou data de publicação. */
  postedAt: string | null;
  /** ISO 8601 de quando o pipeline coletou este registro. */
  fetchedAt: string;
};

export type JobSalary = {
  min: number | null;
  max: number | null;
  currency: string | null;
  period: "yearly" | "monthly" | "unknown";
  /** `true` quando a própria fonte marca o valor como estimado (ex: Adzuna). */
  isEstimated: boolean;
};

/**
 * Uma linha agregada da pesquisa anual do Stack Overflow, já resumida por
 * linguagem + país (não são as ~54 mil respostas brutas — ver comentário em
 * `sources/stackoverflow-survey.ts` sobre por que agregamos na hora do ETL
 * em vez de guardar os dados crus).
 */
export type SalarySurveyAggregate = {
  year: number;
  language: string;
  country: string;
  respondents: number;
  medianCompUsd: number;
  p25CompUsd: number;
  p75CompUsd: number;
};

/** Metadados de uma execução do pipeline — o que rodou, quando, com que resultado. */
export type PipelineRunMeta = {
  generatedAt: string;
  sources: Record<
    JobSource | "stackoverflow-survey",
    { status: "ok" | "skipped" | "error"; count: number; message?: string }
  >;
};
