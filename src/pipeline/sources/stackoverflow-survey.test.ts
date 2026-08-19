import { describe, expect, it } from "vitest";
import {
  aggregateSalarySurvey,
  parseSurveyRows,
  percentile,
  type SurveyRow,
} from "./stackoverflow-survey";

describe("percentile", () => {
  it("calcula a mediana (p50) de uma lista ímpar", () => {
    expect(percentile([10, 20, 30], 0.5)).toBe(20);
  });

  it("calcula p25 e p75 de uma lista maior", () => {
    const sorted = [10, 20, 30, 40, 50, 60, 70, 80, 90, 100];
    expect(percentile(sorted, 0.25)).toBe(30);
    expect(percentile(sorted, 0.75)).toBe(70);
  });

  it("não estoura o índice quando p = 1", () => {
    expect(percentile([1, 2, 3], 1)).toBe(3);
  });
});

describe("parseSurveyRows", () => {
  // CSV mínimo com as 3 colunas que a gente usa, mais uma coluna extra
  // ignorada (`OtherComments`) pra provar que o filtro de colunas funciona,
  // incluindo um valor com quebra de linha dentro de aspas — o motivo de
  // usar csv-parse em vez de um split ingênuo por "\n".
  const csv = [
    "Country,ConvertedCompYearly,LanguageHaveWorkedWith,OtherComments",
    'Brazil,45000,"JavaScript;TypeScript","ótimo\nprojeto"',
    "NA,999999,JavaScript,", // país "NA" (não respondeu) — deve ser descartado
    "Germany,NA,Python,", // salário "NA" — deve ser descartado
    "France,80000,Cobol,", // linguagem fora da lista curada — deve ser descartado
    "Portugal,99999999999,Python,", // fora da faixa plausível — deve ser descartado
    "Spain,0,Python,", // zero — deve ser descartado
    "Italy,50000,JavaScript;Cobol;TypeScript,", // mistura língua válida e inválida — mantém só as válidas
  ].join("\n");

  it("mantém só linhas com país, salário e língua utilizáveis", () => {
    const rows = parseSurveyRows(csv);
    expect(rows).toEqual([
      { country: "Brazil", compUsd: 45000, languages: ["JavaScript", "TypeScript"] },
      { country: "Italy", compUsd: 50000, languages: ["JavaScript", "TypeScript"] },
    ]);
  });
});

describe("aggregateSalarySurvey", () => {
  const rows: SurveyRow[] = [
    { country: "Brazil", compUsd: 30000, languages: ["JavaScript"] },
    { country: "Brazil", compUsd: 40000, languages: ["JavaScript"] },
    { country: "Brazil", compUsd: 50000, languages: ["JavaScript"] },
    { country: "Brazil", compUsd: 60000, languages: ["JavaScript"] },
    { country: "Brazil", compUsd: 70000, languages: ["JavaScript"] },
    // só 2 respostas de TypeScript no Brasil — abaixo do mínimo, deve sumir do resultado
    { country: "Brazil", compUsd: 90000, languages: ["TypeScript"] },
    { country: "Brazil", compUsd: 95000, languages: ["TypeScript"] },
  ];

  it("agrega por língua x país e calcula mediana/p25/p75", () => {
    const result = aggregateSalarySurvey(rows, 2025);
    expect(result).toEqual([
      {
        year: 2025,
        language: "JavaScript",
        country: "Brazil",
        respondents: 5,
        medianCompUsd: 50000,
        p25CompUsd: 40000,
        p75CompUsd: 60000,
      },
    ]);
  });

  it("uma mesma resposta multi-língua conta pra cada língua que ela lista", () => {
    const multiLangRows: SurveyRow[] = [
      { country: "Brazil", compUsd: 40000, languages: ["JavaScript", "TypeScript"] },
      { country: "Brazil", compUsd: 50000, languages: ["JavaScript", "TypeScript"] },
      { country: "Brazil", compUsd: 60000, languages: ["JavaScript", "TypeScript"] },
      { country: "Brazil", compUsd: 70000, languages: ["JavaScript", "TypeScript"] },
      { country: "Brazil", compUsd: 80000, languages: ["JavaScript", "TypeScript"] },
    ];
    const result = aggregateSalarySurvey(multiLangRows, 2025);
    expect(result).toHaveLength(2);
    expect(result.map((r) => r.language).sort()).toEqual(["JavaScript", "TypeScript"]);
  });
});
