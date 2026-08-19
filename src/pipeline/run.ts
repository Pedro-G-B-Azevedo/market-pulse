/**
 * Orquestrador do pipeline. Roda as 5 fontes (4 de vaga + a pesquisa do
 * Stack Overflow), junta o resultado e escreve em `data/processed/`.
 *
 * Executado com `npm run pipeline:fetch` (localmente, ou pela GitHub Action
 * agendada mais pra frente) — nunca em resposta a uma requisição do usuário
 * no site. Essa separação é proposital: o app publicado só LÊ os JSONs já
 * prontos, nunca chama essas APIs externas em tempo real. Isso significa
 * que nenhuma chave de API (a do Adzuna, por exemplo) precisa existir no
 * ambiente da Vercel — só no ambiente onde o pipeline roda.
 */
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { fetchAdzunaJobs } from "./sources/adzuna";
import { fetchArbeitnowJobs } from "./sources/arbeitnow";
import { fetchJobicyJobs } from "./sources/jobicy";
import { fetchRemoteOkJobs } from "./sources/remoteok";
import { fetchStackOverflowSurveyAggregates } from "./sources/stackoverflow-survey";
import type { JobListing, JobSource, PipelineRunMeta, SalarySurveyAggregate } from "./types";

const PROCESSED_DIR = path.join(process.cwd(), "data", "processed");

const JOB_SOURCE_FETCHERS: Record<JobSource, () => Promise<JobListing[]>> = {
  remoteok: fetchRemoteOkJobs,
  arbeitnow: fetchArbeitnowJobs,
  jobicy: fetchJobicyJobs,
  adzuna: fetchAdzunaJobs,
};

async function run(): Promise<void> {
  console.log("Market Pulse — pipeline de dados\n");

  const sourceNames = Object.keys(JOB_SOURCE_FETCHERS) as JobSource[];
  // Promise.allSettled (não Promise.all): se uma fonte cair — ex: RemoteOK
  // fora do ar por um dia — as outras 3 ainda devem gerar dados válidos em
  // vez de o pipeline inteiro falhar por causa de uma fonte só.
  const jobResults = await Promise.allSettled(
    sourceNames.map((name) => JOB_SOURCE_FETCHERS[name]()),
  );
  const surveyResult = await Promise.allSettled([fetchStackOverflowSurveyAggregates()]);
  const survey = surveyResult[0]!;

  const jobs: JobListing[] = [];
  const meta: PipelineRunMeta = {
    generatedAt: new Date().toISOString(),
    sources: {
      remoteok: { status: "error", count: 0 },
      arbeitnow: { status: "error", count: 0 },
      jobicy: { status: "error", count: 0 },
      adzuna: { status: "error", count: 0 },
      "stackoverflow-survey": { status: "error", count: 0 },
    },
  };

  sourceNames.forEach((name, i) => {
    const result = jobResults[i]!;
    if (result.status === "fulfilled") {
      jobs.push(...result.value);
      // A Adzuna é a única fonte com credencial opcional: sem
      // ADZUNA_APP_ID/APP_KEY ela devolve [] de propósito (ver adzuna.ts),
      // então "skipped" é mais preciso que "ok" com 0 resultados nesse caso.
      const skipped = name === "adzuna" && !process.env["ADZUNA_APP_ID"];
      meta.sources[name] = { status: skipped ? "skipped" : "ok", count: result.value.length };
      console.log(`${skipped ? "○" : "✓"} ${name}: ${result.value.length} vagas`);
    } else {
      meta.sources[name] = { status: "error", count: 0, message: String(result.reason) };
      console.error(`✗ ${name}:`, result.reason);
    }
  });

  let salarySurvey: SalarySurveyAggregate[] = [];
  if (survey.status === "fulfilled") {
    salarySurvey = survey.value;
    meta.sources["stackoverflow-survey"] = { status: "ok", count: survey.value.length };
    console.log(`✓ stackoverflow-survey: ${survey.value.length} grupos agregados`);
  } else {
    meta.sources["stackoverflow-survey"] = {
      status: "error",
      count: 0,
      message: String(survey.reason),
    };
    console.error("✗ stackoverflow-survey:", survey.reason);
  }

  await mkdir(PROCESSED_DIR, { recursive: true });
  await writeFile(path.join(PROCESSED_DIR, "jobs.json"), JSON.stringify(jobs, null, 2));
  await writeFile(
    path.join(PROCESSED_DIR, "salary-survey.json"),
    JSON.stringify(salarySurvey, null, 2),
  );
  await writeFile(path.join(PROCESSED_DIR, "meta.json"), JSON.stringify(meta, null, 2));

  console.log(
    `\n${jobs.length} vagas e ${salarySurvey.length} grupos salariais salvos em data/processed/`,
  );
}

run().catch((err: unknown) => {
  console.error("Pipeline falhou:", err);
  process.exitCode = 1;
});
