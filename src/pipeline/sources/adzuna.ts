import { isTechRelevant, matchTechTags } from "../tech-keywords";
import type { JobListing } from "../types";

/**
 * Formato real da Adzuna Job Search API v1 (documentação oficial:
 * https://developer.adzuna.com/docs/search). Diferente das outras 3 fontes,
 * esta precisa de credenciais — `ADZUNA_APP_ID` e `ADZUNA_APP_KEY`, geradas
 * de graça em https://developer.adzuna.com. Sem essas variáveis de
 * ambiente, `fetchAdzunaJobs` simplesmente não roda (ver mais abaixo) em vez
 * de quebrar o pipeline inteiro.
 *
 * É a única fonte com salário atrelado a região de verdade — inclusive
 * Brasil (`country = "br"`, moeda BRL) — por isso ela entra no projeto apesar
 * de precisar de cadastro, diferente das outras 3.
 */
export type AdzunaRawItem = {
  id: string;
  title: string;
  company?: { display_name?: string };
  location?: { display_name?: string };
  description?: string;
  redirect_url: string;
  created?: string;
  salary_min?: number;
  salary_max?: number;
  /** A API devolve isso como boolean real na v1, mas documentação de terceiros
   * às vezes mostra como "1"/"0" — aceitamos os dois formatos por segurança. */
  salary_is_predicted?: boolean | string;
};

export type AdzunaResponse = {
  results: AdzunaRawItem[];
};

const REMOTE_HINT = /\bremot[eo]\b|home.?office/i;

export function normalizeAdzunaItem(
  raw: AdzunaRawItem,
  currency: string,
  fetchedAt: string,
): JobListing | null {
  const text = [raw.title, raw.description].filter(Boolean).join(" ");
  if (!isTechRelevant(text)) {
    return null;
  }

  const hasSalary = raw.salary_min !== undefined || raw.salary_max !== undefined;

  return {
    id: `adzuna:${raw.id}`,
    source: "adzuna",
    title: raw.title,
    company: raw.company?.display_name ?? null,
    location: raw.location?.display_name ?? null,
    // A Adzuna não tem um campo booleano de "remoto" — inferimos do texto,
    // então isto é uma heurística, não um dado estruturado da fonte.
    remote: REMOTE_HINT.test(text),
    techTags: matchTechTags(text),
    salary: hasSalary
      ? {
          min: raw.salary_min ?? null,
          max: raw.salary_max ?? null,
          currency,
          period: "yearly",
          isEstimated: raw.salary_is_predicted === true || raw.salary_is_predicted === "1",
        }
      : null,
    url: raw.redirect_url,
    postedAt: raw.created ?? null,
    fetchedAt,
  };
}

const ADZUNA_COUNTRY = "br";
const ADZUNA_CURRENCY = "BRL";
// Termos de busca cobrindo o funil Jr → Pleno do público-alvo do próprio
// projeto. A Adzuna não tem um endpoint de "listar tudo" (é busca por termo),
// então o pipeline precisa escolher termos — poucos, pra caber no limite
// gratuito de ~1000 chamadas/mês mesmo rodando o pipeline várias vezes.
const SEARCH_TERMS = ["desenvolvedor", "developer", "programador"];
const RESULTS_PER_PAGE = 50;

/**
 * Busca vagas no Adzuna Brasil pros termos de `SEARCH_TERMS`, uma chamada
 * por termo, e devolve tudo já normalizado e deduplicado por id.
 *
 * Devolve `[]` (sem lançar erro) se as credenciais não estiverem configuradas
 * — assim a ausência da chave do Adzuna degrada o pipeline (essa fonte fica
 * de fora), em vez de quebrar a coleta das outras 4 fontes.
 */
export async function fetchAdzunaJobs(): Promise<JobListing[]> {
  const appId = process.env["ADZUNA_APP_ID"];
  const appKey = process.env["ADZUNA_APP_KEY"];
  if (!appId || !appKey) {
    console.warn(
      "[adzuna] ADZUNA_APP_ID/ADZUNA_APP_KEY não configurados — pulando esta fonte. " +
        "Gere credenciais grátis em https://developer.adzuna.com e preencha o .env.",
    );
    return [];
  }

  const fetchedAt = new Date().toISOString();
  const byId = new Map<string, JobListing>();

  for (const term of SEARCH_TERMS) {
    const url = new URL(`https://api.adzuna.com/v1/api/jobs/${ADZUNA_COUNTRY}/search/1`);
    url.searchParams.set("app_id", appId);
    url.searchParams.set("app_key", appKey);
    url.searchParams.set("results_per_page", String(RESULTS_PER_PAGE));
    url.searchParams.set("what", term);
    url.searchParams.set("content-type", "application/json");

    const res = await fetch(url);
    if (!res.ok) {
      throw new Error(`Adzuna respondeu HTTP ${res.status} para o termo "${term}"`);
    }
    const body = (await res.json()) as AdzunaResponse;

    for (const item of body.results) {
      const normalized = normalizeAdzunaItem(item, ADZUNA_CURRENCY, fetchedAt);
      if (normalized) {
        byId.set(normalized.id, normalized);
      }
    }
  }

  return [...byId.values()];
}
