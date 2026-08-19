import { describe, expect, it } from "vitest";
import { normalizeArbeitnowItem, type ArbeitnowRawItem } from "./arbeitnow";

const FETCHED_AT = "2026-08-18T21:00:00.000Z";

describe("normalizeArbeitnowItem", () => {
  it("descarta vaga sem nenhum termo técnico (board não é só de tech)", () => {
    // Exemplo real capturado da API: vaga de CRM/marketing, "react" só
    // aparece como substring de "Reactivations" no título — não deve casar.
    const marketingJob: ArbeitnowRawItem = {
      slug: "senior-crm-strategy-manager-reactivations-all-genders-berlin-berlin-12467",
      company_name: "hellofresh",
      title: "Senior CRM Strategy Manager, Reactivations (all genders)",
      remote: false,
      url: "https://www.arbeitnow.com/jobs/companies/hellofresh/x",
      tags: ["Marketing"],
      location: "Berlin, Berlin",
      created_at: 1787075723,
    };
    expect(normalizeArbeitnowItem(marketingJob, FETCHED_AT)).toBeNull();
  });

  it("normaliza uma vaga técnica real, sempre com salary null (fonte não expõe salário)", () => {
    // Exemplo real capturado da API.
    const raw: ArbeitnowRawItem = {
      slug: "principal-software-engineer-typescript-backendheavy-berlin-413158",
      company_name: "Rematiq Gmbh",
      title: "Principal Software Engineer (TypeScript, Backend‑Heavy)",
      description: "We are building an AI-native platform...",
      remote: false,
      url: "https://www.arbeitnow.com/jobs/companies/rematiq-gmbh/x",
      tags: ["Tech"],
      location: "Berlin",
      created_at: 1787074825,
    };

    const result = normalizeArbeitnowItem(raw, FETCHED_AT);

    expect(result).toEqual({
      id: "arbeitnow:principal-software-engineer-typescript-backendheavy-berlin-413158",
      source: "arbeitnow",
      title: "Principal Software Engineer (TypeScript, Backend‑Heavy)",
      company: "Rematiq Gmbh",
      location: "Berlin",
      remote: false,
      techTags: ["typescript"],
      salary: null,
      url: "https://www.arbeitnow.com/jobs/companies/rematiq-gmbh/x",
      postedAt: new Date(1787074825 * 1000).toISOString(),
      fetchedAt: FETCHED_AT,
    });
  });

  it("usa location null quando a fonte não informa", () => {
    const raw: ArbeitnowRawItem = {
      slug: "react-dev",
      title: "React Developer",
      url: "https://www.arbeitnow.com/jobs/x",
      tags: ["react"],
    };
    expect(normalizeArbeitnowItem(raw, FETCHED_AT)?.location).toBeNull();
  });
});
