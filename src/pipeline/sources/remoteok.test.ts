import { describe, expect, it } from "vitest";
import { normalizeRemoteOkItem, type RemoteOkRawItem } from "./remoteok";

const FETCHED_AT = "2026-08-18T21:00:00.000Z";

describe("normalizeRemoteOkItem", () => {
  it("descarta o aviso legal do índice 0 (sem id/position)", () => {
    const legalNotice: RemoteOkRawItem = {};
    expect(normalizeRemoteOkItem(legalNotice, FETCHED_AT)).toBeNull();
  });

  it("descarta vagas de teste/spam sem termo técnico reconhecido", () => {
    // Este é um exemplo real capturado da API — a RemoteOK de fato publica
    // vagas de teste como esta misturadas com vagas reais.
    const spam: RemoteOkRawItem = {
      id: "1136953",
      slug: "remote-test-the-inua-hotel-collection-1136953",
      position: "Test",
      company: "The iNUA Hotel Collection",
      tags: ["testing", "non tech"],
      location: "Cork, ",
      url: "https://remoteOK.com/remote-jobs/remote-test-the-inua-hotel-collection-1136953",
      salary_min: 0,
      salary_max: 0,
    };
    expect(normalizeRemoteOkItem(spam, FETCHED_AT)).toBeNull();
  });

  it("normaliza uma vaga real com salário informado", () => {
    // Exemplo real capturado da API (Delinea, com tags reais incluindo "golang").
    const raw: RemoteOkRawItem = {
      id: "1136796",
      slug: "remote-staff-software-development-engineer-sdm-delinea-1136796",
      position: "Staff Software Development Engineer SDM",
      company: "Delinea",
      tags: ["dev", "devops", "golang", "cloud", "api", "backend"],
      location: "",
      date: "2026-08-16T00:00:10+00:00",
      url: "https://remoteok.com/remote-jobs/1136796",
      salary_min: 150000,
      salary_max: 200000,
    };

    const result = normalizeRemoteOkItem(raw, FETCHED_AT);

    expect(result).toEqual({
      id: "remoteok:1136796",
      source: "remoteok",
      title: "Staff Software Development Engineer SDM",
      company: "Delinea",
      location: null,
      remote: true,
      techTags: ["golang"],
      salary: {
        min: 150000,
        max: 200000,
        currency: "USD",
        period: "yearly",
        isEstimated: false,
      },
      url: "https://remoteok.com/remote-jobs/1136796",
      postedAt: "2026-08-16T00:00:10+00:00",
      fetchedAt: FETCHED_AT,
    });
  });

  it("marca salary como null quando salary_min e salary_max são 0 (convenção da API)", () => {
    const raw: RemoteOkRawItem = {
      id: "42",
      slug: "frontend-role",
      position: "Frontend Engineer (React)",
      tags: ["react"],
      salary_min: 0,
      salary_max: 0,
    };
    expect(normalizeRemoteOkItem(raw, FETCHED_AT)?.salary).toBeNull();
  });
});
