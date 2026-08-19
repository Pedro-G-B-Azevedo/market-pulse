import { describe, expect, it } from "vitest";
import { normalizeAdzunaItem, type AdzunaRawItem } from "./adzuna";

const FETCHED_AT = "2026-08-18T21:00:00.000Z";

describe("normalizeAdzunaItem", () => {
  it("descarta vaga sem termo técnico", () => {
    const raw: AdzunaRawItem = {
      id: "1",
      title: "Vendedor Externo",
      redirect_url: "https://adzuna.com.br/x",
    };
    expect(normalizeAdzunaItem(raw, "BRL", FETCHED_AT)).toBeNull();
  });

  it("normaliza uma vaga com salário estimado (salary_is_predicted)", () => {
    const raw: AdzunaRawItem = {
      id: "42",
      title: "Desenvolvedor(a) Frontend React Jr",
      company: { display_name: "Empresa X" },
      location: { display_name: "São Paulo, SP" },
      description: "Vaga híbrida, presencial na maior parte da semana",
      redirect_url: "https://adzuna.com.br/vagas/42",
      created: "2026-08-15T10:00:00Z",
      salary_min: 3500,
      salary_max: 5000,
      salary_is_predicted: true,
    };

    expect(normalizeAdzunaItem(raw, "BRL", FETCHED_AT)).toEqual({
      id: "adzuna:42",
      source: "adzuna",
      title: "Desenvolvedor(a) Frontend React Jr",
      company: "Empresa X",
      location: "São Paulo, SP",
      remote: false,
      techTags: ["react"],
      salary: { min: 3500, max: 5000, currency: "BRL", period: "yearly", isEstimated: true },
      url: "https://adzuna.com.br/vagas/42",
      postedAt: "2026-08-15T10:00:00Z",
      fetchedAt: FETCHED_AT,
    });
  });

  it("marca isEstimated false quando salary_is_predicted vem como '0' (string)", () => {
    const raw: AdzunaRawItem = {
      id: "7",
      title: "Backend Node.js Developer",
      redirect_url: "https://adzuna.com.br/x",
      salary_min: 6000,
      salary_is_predicted: "0",
    };
    expect(normalizeAdzunaItem(raw, "BRL", FETCHED_AT)?.salary?.isEstimated).toBe(false);
  });

  it("detecta vaga remota pelo texto (Adzuna não tem campo estruturado pra isso)", () => {
    const raw: AdzunaRawItem = {
      id: "9",
      title: "Desenvolvedor Python - 100% remoto",
      redirect_url: "https://adzuna.com.br/x",
    };
    expect(normalizeAdzunaItem(raw, "BRL", FETCHED_AT)?.remote).toBe(true);
  });
});
