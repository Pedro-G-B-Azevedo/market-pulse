import { isTechRelevant, matchTechTags } from "../tech-keywords";
import type { JobListing } from "../types";

/**
 * Formato real da Arbeitnow Job Board API (`GET /api/job-board-api`, sem
 * autenticação). Confirmado com `curl` real durante o design do pipeline.
 *
 * Importante: a Arbeitnow NÃO é um board só de tech (tem vagas de "TaxOps",
 * "Public Relations" etc. misturadas) e as `tags` são texto livre da empresa
 * que publicou — nem sempre são sobre tecnologia. Por isso o filtro
 * `isTechRelevant` aqui carrega mais peso do que nas outras fontes.
 */
export type ArbeitnowRawItem = {
  slug: string;
  company_name?: string;
  title: string;
  description?: string;
  remote?: boolean;
  url: string;
  tags?: string[];
  location?: string;
  /** Unix timestamp em segundos. */
  created_at?: number;
};

export type ArbeitnowResponse = {
  data: ArbeitnowRawItem[];
  links: { next: string | null };
};

export function normalizeArbeitnowItem(
  raw: ArbeitnowRawItem,
  fetchedAt: string,
): JobListing | null {
  const text = [raw.title, raw.tags?.join(" "), raw.description].filter(Boolean).join(" ");
  if (!isTechRelevant(text)) {
    return null;
  }

  return {
    id: `arbeitnow:${raw.slug}`,
    source: "arbeitnow",
    title: raw.title,
    company: raw.company_name ?? null,
    location: raw.location?.trim() || null,
    remote: raw.remote ?? false,
    techTags: matchTechTags(text),
    // A Arbeitnow não expõe salário estruturado em nenhum campo — só
    // aparece (às vezes) como texto solto dentro da descrição em HTML, o
    // que exigiria parsing de texto livre em várias línguas e moedas. Fora
    // do escopo do MVP: aqui sempre é null.
    salary: null,
    url: raw.url,
    postedAt: raw.created_at ? new Date(raw.created_at * 1000).toISOString() : null,
    fetchedAt,
  };
}

const ARBEITNOW_ENDPOINT = "https://www.arbeitnow.com/api/job-board-api";

/**
 * Paginação limitada a `maxPages` para não depender de um número
 * imprevisível de páginas nem martelar a API sem necessidade — a Arbeitnow
 * pede explicitamente pra "não abusar" do endpoint gratuito. Cada página
 * observada tem ~175 vagas, então 3 páginas já dá um volume razoável pro
 * dashboard sem exagerar nas chamadas.
 */
export async function fetchArbeitnowJobs(maxPages = 3): Promise<JobListing[]> {
  const fetchedAt = new Date().toISOString();
  const listings: JobListing[] = [];

  let nextUrl: string | null = ARBEITNOW_ENDPOINT;
  let pagesFetched = 0;

  while (nextUrl && pagesFetched < maxPages) {
    const res: Response = await fetch(nextUrl);
    if (!res.ok) {
      throw new Error(`Arbeitnow respondeu HTTP ${res.status}`);
    }
    const body = (await res.json()) as ArbeitnowResponse;

    for (const item of body.data) {
      const normalized = normalizeArbeitnowItem(item, fetchedAt);
      if (normalized) {
        listings.push(normalized);
      }
    }

    nextUrl = body.links.next;
    pagesFetched += 1;
  }

  return listings;
}
