import { isTechRelevant, matchTechTags } from "../tech-keywords";
import type { JobListing } from "../types";

/**
 * Formato real da API pública do RemoteOK (`GET https://remoteok.com/api`,
 * sem autenticação). Só declaro os campos que a gente realmente usa — não é
 * o schema completo da resposta deles.
 *
 * Peguei este formato rodando `curl https://remoteok.com/api` de verdade
 * durante o design do pipeline, não de documentação de terceiros: o primeiro
 * item do array é sempre um aviso legal sem `id`/`position` (por isso o
 * `id` é opcional aqui), e vagas de teste como uma chamada literalmente
 * "Test" aparecem misturadas nos dados reais — é a `isTechRelevant` que
 * filtra esse ruído, não um campo dedicado da API.
 */
export type RemoteOkRawItem = {
  id?: string;
  slug?: string;
  position?: string;
  company?: string;
  tags?: string[];
  location?: string;
  description?: string;
  url?: string;
  apply_url?: string;
  date?: string;
  salary_min?: number;
  salary_max?: number;
};

/**
 * Converte um item cru da API em `JobListing`, ou `null` se o item deve ser
 * descartado (aviso legal do topo do array, ou vaga sem nenhum termo técnico
 * reconhecido).
 *
 * Função pura e exportada separadamente do fetch para poder testar as regras
 * de normalização com um JSON de exemplo, sem precisar bater na rede.
 */
export function normalizeRemoteOkItem(
  raw: RemoteOkRawItem,
  fetchedAt: string,
): JobListing | null {
  if (!raw.id || !raw.position) {
    // É o aviso legal do índice 0, ou um item malformado.
    return null;
  }

  const text = [raw.position, raw.tags?.join(" "), raw.description].filter(Boolean).join(" ");
  if (!isTechRelevant(text)) {
    return null;
  }

  // RemoteOK só publica salário em USD (não expõe moeda por campo separado),
  // e usa 0 como "não informado" em vez de omitir o campo.
  const hasSalary = (raw.salary_min ?? 0) > 0 || (raw.salary_max ?? 0) > 0;

  return {
    id: `remoteok:${raw.id}`,
    source: "remoteok",
    title: raw.position,
    company: raw.company ?? null,
    location: raw.location?.trim() || null,
    // RemoteOK é, por definição, um board 100% de vagas remotas.
    remote: true,
    techTags: matchTechTags(text),
    salary: hasSalary
      ? {
          min: raw.salary_min || null,
          max: raw.salary_max || null,
          currency: "USD",
          period: "yearly",
          isEstimated: false,
        }
      : null,
    url: raw.url ?? raw.apply_url ?? `https://remoteok.com/remote-jobs/${raw.slug}`,
    postedAt: raw.date ?? null,
    fetchedAt,
  };
}

const REMOTEOK_ENDPOINT = "https://remoteok.com/api";

/**
 * Busca e normaliza as vagas do RemoteOK.
 *
 * Um `User-Agent` de navegador comum evita respostas 403 que a API dá pra
 * clientes sem esse header (confirmado testando com e sem o header antes de
 * escrever este código).
 */
export async function fetchRemoteOkJobs(): Promise<JobListing[]> {
  const res = await fetch(REMOTEOK_ENDPOINT, {
    headers: {
      "User-Agent":
        "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0 Safari/537.36",
    },
  });
  if (!res.ok) {
    throw new Error(`RemoteOK respondeu HTTP ${res.status}`);
  }

  const raw = (await res.json()) as RemoteOkRawItem[];
  const fetchedAt = new Date().toISOString();
  const listings: JobListing[] = [];
  for (const item of raw) {
    const normalized = normalizeRemoteOkItem(item, fetchedAt);
    if (normalized) {
      listings.push(normalized);
    }
  }
  return listings;
}
