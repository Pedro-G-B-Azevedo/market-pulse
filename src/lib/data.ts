/**
 * Ponte tipada entre os JSONs que o pipeline gera (`data/processed/`) e o
 * resto do app. Só este arquivo sabe onde os arquivos ficam no disco — se um
 * dia eles vierem de outro lugar (um bucket, uma API própria), só aqui muda.
 *
 * Por que `import` direto do JSON, em vez de `fs.readFileSync` num Server
 * Component: o `tsconfig.json` já tem `resolveJsonModule: true`, e importar
 * o JSON faz o conteúdo virar parte do bundle de build do Next.js — os dados
 * ficam "congelados" no snapshot de quando o site foi buildado, o que é
 * exatamente o comportamento que eu quero (site publicado só lê o que o
 * pipeline gerou, nunca busca dado ao vivo). Pra atualizar os números, o
 * fluxo é: rodar o pipeline de novo -> os JSONs mudam -> novo build/deploy.
 */
import jobsRaw from "../../data/processed/jobs.json";
import metaRaw from "../../data/processed/meta.json";
import salarySurveyRaw from "../../data/processed/salary-survey.json";
import type { JobListing, PipelineRunMeta, SalarySurveyAggregate } from "../pipeline/types";

export function getJobs(): JobListing[] {
  return jobsRaw as JobListing[];
}

export function getSalarySurvey(): SalarySurveyAggregate[] {
  return salarySurveyRaw as SalarySurveyAggregate[];
}

export function getPipelineMeta(): PipelineRunMeta {
  return metaRaw as PipelineRunMeta;
}
