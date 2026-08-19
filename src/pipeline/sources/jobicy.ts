import { isTechRelevant, matchTechTags } from "../tech-keywords";
import type { JobListing } from "../types";

/**
 * Formato real da Jobicy API v2 (`GET /api/v2/remote-jobs`, sem
 * autenticação). Confirmado com `curl` real.
 *
 * Diferente do RemoteOK e da Arbeitnow, a Jobicy expõe salário como campos
 * estruturados (`salaryMin`/`salaryMax`/`salaryCurrency`/`salaryPeriod`) —
 * é a única das três fontes "sem cadastro" que dá pra usar direto num
 * gráfico de salário sem precisar de parsing de texto.
 */
export type JobicyRawItem = {
  id: number;
  url: string;
  jobTitle: string;
  companyName?: string;
  jobIndustry?: string[];
  jobGeo?: string;
  jobExcerpt?: string;
  pubDate?: string;
  salaryMin?: number;
  salaryMax?: number;
  salaryCurrency?: string;
  salaryPeriod?: string;
};

export type JobicyResponse = {
  jobs: JobicyRawItem[];
};

function normalizeSalaryPeriod(period: string | undefined): "yearly" | "monthly" | "unknown" {
  if (period === "yearly" || period === "monthly") {
    return period;
  }
  return "unknown";
}

export function normalizeJobicyItem(raw: JobicyRawItem, fetchedAt: string): JobListing | null {
  const text = [raw.jobTitle, raw.jobIndustry?.join(" "), raw.jobExcerpt].filter(Boolean).join(" ");
  if (!isTechRelevant(text)) {
    return null;
  }

  const hasSalary = raw.salaryMin !== undefined || raw.salaryMax !== undefined;

  return {
    id: `jobicy:${raw.id}`,
    source: "jobicy",
    title: raw.jobTitle,
    company: raw.companyName ?? null,
    location: raw.jobGeo ?? null,
    // Jobicy é, por definição, um board 100% de vagas remotas.
    remote: true,
    techTags: matchTechTags(text),
    salary: hasSalary
      ? {
          min: raw.salaryMin ?? null,
          max: raw.salaryMax ?? null,
          currency: raw.salaryCurrency ?? null,
          period: normalizeSalaryPeriod(raw.salaryPeriod),
          isEstimated: false,
        }
      : null,
    url: raw.url,
    postedAt: raw.pubDate ?? null,
    fetchedAt,
  };
}

const JOBICY_ENDPOINT = "https://jobicy.com/api/v2/remote-jobs?count=50";

/**
 * A API só devolve as 50 vagas mais recentes por chamada (não pagina) e
 * pede pra não chamar mais de 1x/hora — então uma chamada única por
 * execução do pipeline já respeita o limite deles com folga.
 */
export async function fetchJobicyJobs(): Promise<JobListing[]> {
  const res = await fetch(JOBICY_ENDPOINT);
  if (!res.ok) {
    throw new Error(`Jobicy respondeu HTTP ${res.status}`);
  }

  const body = (await res.json()) as JobicyResponse;
  const fetchedAt = new Date().toISOString();
  const listings: JobListing[] = [];
  for (const item of body.jobs) {
    const normalized = normalizeJobicyItem(item, fetchedAt);
    if (normalized) {
      listings.push(normalized);
    }
  }
  return listings;
}
