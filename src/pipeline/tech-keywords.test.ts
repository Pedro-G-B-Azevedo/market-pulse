import { describe, expect, it } from "vitest";
import { isTechRelevant, matchTechTags } from "./tech-keywords";

describe("matchTechTags", () => {
  it("encontra múltiplas tecnologias num texto de vaga real", () => {
    const text = "Senior Frontend Engineer - React, TypeScript and GraphQL";
    expect(matchTechTags(text)).toEqual(["graphql", "react", "typescript"]);
  });

  it("não confunde substrings dentro de outras palavras (go vs google)", () => {
    expect(matchTechTags("Growth Marketing at Google")).toEqual([]);
  });

  it("reconhece termos com símbolos (c++, c#, .net)", () => {
    expect(matchTechTags("Backend Developer - C++ and .NET")).toEqual([".net", "c++"]);
  });

  it("é case-insensitive", () => {
    expect(matchTechTags("PYTHON developer")).toEqual(["python"]);
  });

  it("deduplica quando o termo aparece mais de uma vez", () => {
    expect(matchTechTags("React React React")).toEqual(["react"]);
  });

  it("devolve lista vazia quando não há nenhum termo técnico", () => {
    expect(matchTechTags("Sales Representative for the Northeast region")).toEqual([]);
  });
});

describe("isTechRelevant", () => {
  it("marca como relevante quando há pelo menos um termo técnico", () => {
    expect(isTechRelevant("Junior Node.js Developer")).toBe(true);
  });

  it("marca como irrelevante quando não há nenhum termo técnico", () => {
    expect(isTechRelevant("Test")).toBe(false);
  });
});
