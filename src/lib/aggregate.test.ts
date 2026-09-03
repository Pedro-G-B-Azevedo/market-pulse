import { describe, expect, it } from "vitest";
import {
  demandByTechTag,
  jobsBySource,
  jobsWithSalary,
  salaryComparisonBrazilVsUs,
} from "./aggregate";
import type { JobListing, SalarySurveyAggregate } from "../pipeline/types";

function makeJob(overrides: Partial<JobListing>): JobListing {
  return {
    id: "x:1",
    source: "remoteok",
    title: "Job",
    company: null,
    location: null,
    remote: true,
    techTags: [],
    salary: null,
    url: "https://example.com",
    postedAt: null,
    fetchedAt: "2026-08-19T00:00:00.000Z",
    ...overrides,
  };
}

describe("demandByTechTag", () => {
  it("conta tags por número de vagas, ordenado da maior pra menor", () => {
    const jobs = [
      makeJob({ techTags: ["react", "typescript"] }),
      makeJob({ techTags: ["react"] }),
      makeJob({ techTags: ["python"] }),
    ];
    expect(demandByTechTag(jobs)).toEqual([
      { tag: "react", count: 2 },
      { tag: "python", count: 1 },
      { tag: "typescript", count: 1 },
    ]);
  });

  it("respeita o limite pedido", () => {
    const jobs = [
      makeJob({ techTags: ["a"] }),
      makeJob({ techTags: ["b"] }),
      makeJob({ techTags: ["c"] }),
    ];
    expect(demandByTechTag(jobs, 2)).toHaveLength(2);
  });
});

describe("jobsBySource", () => {
  it("devolve as 4 fontes sempre na mesma ordem, mesmo com contagem 0", () => {
    const jobs = [makeJob({ source: "jobicy" }), makeJob({ source: "jobicy" })];
    expect(jobsBySource(jobs)).toEqual([
      { source: "remoteok", count: 0 },
      { source: "arbeitnow", count: 0 },
      { source: "jobicy", count: 2 },
      { source: "adzuna", count: 0 },
    ]);
  });
});

describe("salaryComparisonBrazilVsUs", () => {
  const survey: SalarySurveyAggregate[] = [
    {
      year: 2025,
      language: "TypeScript",
      country: "Brazil",
      respondents: 100,
      medianCompUsd: 28000,
      p25CompUsd: 15000,
      p75CompUsd: 50000,
    },
    {
      year: 2025,
      language: "TypeScript",
      country: "United States of America",
      respondents: 500,
      medianCompUsd: 130000,
      p25CompUsd: 90000,
      p75CompUsd: 170000,
    },
    {
      year: 2025,
      language: "Python",
      country: "Brazil",
      respondents: 90,
      medianCompUsd: 27000,
      p25CompUsd: 14000,
      p75CompUsd: 48000,
    },
    {
      year: 2025,
      language: "Python",
      country: "United States of America",
      respondents: 400,
      medianCompUsd: 125000,
      p25CompUsd: 88000,
      p75CompUsd: 165000,
    },
    // Go só tem dado dos EUA nesta amostra — não deve entrar na comparação
    {
      year: 2025,
      language: "Go",
      country: "United States of America",
      respondents: 80,
      medianCompUsd: 140000,
      p25CompUsd: 100000,
      p75CompUsd: 180000,
    },
  ];

  it("só inclui línguas com dado nos dois países", () => {
    const result = salaryComparisonBrazilVsUs(survey);
    expect(result.map((r) => r.language)).toEqual(["TypeScript", "Python"]);
  });

  it("ordena por mediana do Brasil, da maior pra menor", () => {
    const result = salaryComparisonBrazilVsUs(survey);
    expect(result[0]).toEqual({
      language: "TypeScript",
      brazilMedianUsd: 28000,
      usMedianUsd: 130000,
    });
  });
});

describe("jobsWithSalary", () => {
  it("filtra só vagas com salário e ordena mais recente primeiro", () => {
    const jobs = [
      makeJob({ id: "a", postedAt: "2026-08-01T00:00:00Z", salary: null }),
      makeJob({
        id: "b",
        postedAt: "2026-08-10T00:00:00Z",
        salary: { min: 1000, max: 2000, currency: "USD", period: "yearly", isEstimated: false },
      }),
      makeJob({
        id: "c",
        postedAt: "2026-08-15T00:00:00Z",
        salary: { min: 3000, max: 4000, currency: "USD", period: "yearly", isEstimated: false },
      }),
    ];
    expect(jobsWithSalary(jobs).map((j) => j.id)).toEqual(["c", "b"]);
  });
});
