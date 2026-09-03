import type { JobListing } from "../../pipeline/types";

const CURRENCY_FORMATTERS = new Map<string, Intl.NumberFormat>();

function formatMoney(value: number, currency: string): string {
  let formatter = CURRENCY_FORMATTERS.get(currency);
  if (!formatter) {
    formatter = new Intl.NumberFormat("pt-BR", {
      style: "currency",
      currency,
      maximumFractionDigits: 0,
    });
    CURRENCY_FORMATTERS.set(currency, formatter);
  }
  try {
    return formatter.format(value);
  } catch {
    // moeda que o Intl não reconhece (raro, mas as fontes são texto livre) —
    // cai pro número puro em vez de quebrar a página inteira.
    return `${value} ${currency}`;
  }
}

function formatSalary(salary: JobListing["salary"]): string {
  if (!salary) return "—";
  const currency = salary.currency ?? "USD";
  const period = salary.period === "monthly" ? "/mês" : salary.period === "yearly" ? "/ano" : "";

  if (salary.min && salary.max && salary.min !== salary.max) {
    return `${formatMoney(salary.min, currency)} – ${formatMoney(salary.max, currency)}${period}`;
  }
  const single = salary.max ?? salary.min;
  return single ? `${formatMoney(single, currency)}${period}` : "—";
}

/**
 * A versão "tabela" por trás dos gráficos agregados — não é decoração, é a
 * checagem de acessibilidade da skill de dataviz: todo valor mostrado num
 * gráfico também precisa estar alcançável fora dele. Aqui é o inverso e mais
 * direto: mostra o dado individual (a vaga) que a agregação resume.
 *
 * Server Component puro (sem "use client") — é só marcação e uma função de
 * formatação, não precisa de nenhuma interatividade no navegador.
 */
export function SalaryTable({ jobs }: { jobs: JobListing[] }) {
  if (jobs.length === 0) {
    return (
      <p className="text-sm text-[var(--color-text-secondary)]">
        Nenhuma vaga com salário informado nesta coleta ainda.
      </p>
    );
  }

  return (
    <div className="overflow-x-auto rounded-lg border border-[var(--color-border)]">
      <table className="w-full min-w-[560px] text-left text-sm">
        <thead>
          <tr className="border-b border-[var(--color-border)] text-[var(--color-text-muted)]">
            <th scope="col" className="px-4 py-2 font-medium">
              Vaga
            </th>
            <th scope="col" className="px-4 py-2 font-medium">
              Empresa
            </th>
            <th scope="col" className="px-4 py-2 font-medium">
              Salário
            </th>
            <th scope="col" className="px-4 py-2 font-medium">
              Fonte
            </th>
          </tr>
        </thead>
        <tbody>
          {jobs.map((job) => (
            <tr key={job.id} className="border-b border-[var(--color-border)] last:border-0">
              <td className="px-4 py-2">
                <a
                  href={job.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-[var(--color-text-primary)] underline decoration-[var(--color-border)] underline-offset-2 hover:decoration-[var(--color-text-secondary)]"
                >
                  {job.title}
                </a>
              </td>
              <td className="px-4 py-2 text-[var(--color-text-secondary)]">{job.company ?? "—"}</td>
              <td className="px-4 py-2 text-[var(--color-text-secondary)]">
                {formatSalary(job.salary)}
                {job.salary?.isEstimated && (
                  <span className="ml-1 text-xs text-[var(--color-text-muted)]">(estimado)</span>
                )}
              </td>
              <td className="px-4 py-2 text-[var(--color-text-muted)]">{job.source}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
