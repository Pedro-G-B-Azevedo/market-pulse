import { describe, expect, it } from "vitest";
import { normalizeJobicyItem, type JobicyRawItem } from "./jobicy";

const FETCHED_AT = "2026-08-18T21:00:00.000Z";

describe("normalizeJobicyItem", () => {
  it("descarta vaga sem termo técnico (Jobicy também publica vagas de outras áreas)", () => {
    // Exemplo real capturado da API: vaga de vendas técnicas de laboratório,
    // não é uma vaga de tecnologia da informação.
    const raw: JobicyRawItem = {
      id: 150020,
      url: "https://jobicy.com/jobs/150020-x",
      jobTitle: "Technical Sales Specialist, Life Science Mass Spectrometry",
      companyName: "Thermo Fisher Scientific",
      jobIndustry: ["Sales"],
      jobGeo: "USA",
      salaryMin: 112400,
      salaryMax: 168650,
      salaryCurrency: "USD",
      salaryPeriod: "yearly",
    };
    expect(normalizeJobicyItem(raw, FETCHED_AT)).toBeNull();
  });

  it("normaliza uma vaga técnica com salário estruturado", () => {
    const raw: JobicyRawItem = {
      id: 150099,
      url: "https://jobicy.com/jobs/150099-senior-react-developer",
      jobTitle: "Senior React Developer",
      companyName: "Acme Corp",
      jobIndustry: ["Software Development"],
      jobGeo: "Worldwide",
      jobExcerpt: "Build UIs with React and TypeScript",
      pubDate: "2026-08-18T19:40:04+00:00",
      salaryMin: 90000,
      salaryMax: 120000,
      salaryCurrency: "USD",
      salaryPeriod: "yearly",
    };

    expect(normalizeJobicyItem(raw, FETCHED_AT)).toEqual({
      id: "jobicy:150099",
      source: "jobicy",
      title: "Senior React Developer",
      company: "Acme Corp",
      location: "Worldwide",
      remote: true,
      techTags: ["react", "typescript"],
      salary: {
        min: 90000,
        max: 120000,
        currency: "USD",
        period: "yearly",
        isEstimated: false,
      },
      url: "https://jobicy.com/jobs/150099-senior-react-developer",
      postedAt: "2026-08-18T19:40:04+00:00",
      fetchedAt: FETCHED_AT,
    });
  });

  it("marca salary como null quando nem salaryMin nem salaryMax vêm na resposta", () => {
    const raw: JobicyRawItem = {
      id: 1,
      url: "https://jobicy.com/jobs/1",
      jobTitle: "Frontend Engineer (Vue)",
      jobIndustry: ["Software Development"],
    };
    expect(normalizeJobicyItem(raw, FETCHED_AT)?.salary).toBeNull();
  });

  it("normaliza salaryPeriod desconhecido para 'unknown' em vez de quebrar", () => {
    const raw: JobicyRawItem = {
      id: 2,
      url: "https://jobicy.com/jobs/2",
      jobTitle: "Backend Engineer (Node.js)",
      salaryMin: 5000,
      salaryPeriod: "weekly",
    };
    expect(normalizeJobicyItem(raw, FETCHED_AT)?.salary?.period).toBe("unknown");
  });
});
