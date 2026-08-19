/**
 * Lista curada de termos técnicos usada em duas coisas ao mesmo tempo:
 *
 * 1. Filtro de relevância: uma vaga só entra no dashboard se o título, as
 *    tags originais ou a descrição mencionarem pelo menos um destes termos.
 *    Isso importa porque nem toda fonte é um board só de tech — o Arbeitnow,
 *    por exemplo, tem vagas de "TaxOps" e "Public Relations" junto com as de
 *    dev. Sem esse filtro, o dashboard mostraria ruído.
 * 2. Fonte das `techTags` normalizadas de cada `JobListing` — em vez de
 *    confiar na taxonomia de tags de cada fonte (que varia muito: o RemoteOK
 *    usa tags genéricas tipo "backend", o Arbeitnow usa texto livre tipo
 *    "1Y_TWDEU SL DATA"), a gente deriva a tag técnica do próprio texto da
 *    vaga com esta lista — assim toda vaga no projeto usa o mesmo vocabulário,
 *    e dá pra comparar "quantas vagas de React" entre fontes diferentes.
 *
 * O viés da lista é proposital: prioriza o stack de front-end/full-stack JS-TS
 * (público-alvo do próprio Pedro), sem tentar cobrir toda tecnologia do mundo.
 */
export const TECH_KEYWORDS = [
  // linguagens
  "javascript",
  "typescript",
  "python",
  "java",
  "c#",
  "c++",
  "golang",
  "go",
  "php",
  "ruby",
  "rust",
  "kotlin",
  "swift",

  // frontend
  "react",
  "react native",
  "vue",
  "angular",
  "svelte",
  "next.js",
  "nextjs",
  "nuxt",
  "html",
  "css",
  "tailwind",
  "sass",

  // backend / runtime
  "node.js",
  "nodejs",
  "node",
  "express",
  "django",
  "flask",
  "spring",
  "laravel",
  "rails",
  ".net",
  "dotnet",

  // dados / infra
  "sql",
  "postgres",
  "postgresql",
  "mysql",
  "mongodb",
  "redis",
  "aws",
  "azure",
  "gcp",
  "docker",
  "kubernetes",
  "graphql",
] as const;

export type TechKeyword = (typeof TECH_KEYWORDS)[number];

/** Escapa caracteres especiais de regex num termo (`c++`, `.net`, `c#`). */
function escapeRegExp(term: string): string {
  return term.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

// Um regex por keyword, com fronteira de palavra nas duas pontas quando o termo
// só tem caracteres alfanuméricos (evita "go" bater dentro de "google" ou
// "algorithm"). Termos com símbolo (c++, c#, .net) não usam \b porque \b não
// funciona de forma útil ao redor de símbolo — o próprio símbolo já funciona
// como delimitador natural na prática (ninguém escreve "xc++y").
const KEYWORD_PATTERNS: ReadonlyArray<{ keyword: TechKeyword; pattern: RegExp }> =
  TECH_KEYWORDS.map((keyword) => {
    const escaped = escapeRegExp(keyword);
    const isAlnumOnly = /^[a-z0-9]+$/i.test(keyword);
    const pattern = isAlnumOnly ? `\\b${escaped}\\b` : escaped;
    return { keyword, pattern: new RegExp(pattern, "i") };
  });

/**
 * Varre um texto (título + tags + descrição concatenados) e devolve as tags
 * técnicas normalizadas que apareceram nele, deduplicadas.
 *
 * Heurística simples por substring/regex, não é NLP de verdade — pra um
 * dashboard de portfólio é suficiente e, principalmente, é fácil de explicar
 * e testar (função pura: texto entra, lista de tags sai).
 */
export function matchTechTags(text: string): string[] {
  const found = new Set<string>();
  for (const { keyword, pattern } of KEYWORD_PATTERNS) {
    if (pattern.test(text)) {
      found.add(keyword);
    }
  }
  return [...found].sort();
}

/** Uma vaga só é "relevante" pro dashboard se bater com pelo menos 1 termo técnico. */
export function isTechRelevant(text: string): boolean {
  return KEYWORD_PATTERNS.some(({ pattern }) => pattern.test(text));
}
