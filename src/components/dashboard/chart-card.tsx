import type { ReactNode } from "react";

/**
 * Moldura padrão pra cada seção do dashboard: título, descrição curta do que
 * o gráfico mostra (e às vezes uma ressalva sobre o dado) e o conteúdo. Um
 * componente só pra isso evita repetir a mesma marcação de card 4 vezes com
 * pequenas inconsistências entre uma seção e outra.
 */
export function ChartCard({
  title,
  description,
  children,
}: {
  title: string;
  description?: string;
  children: ReactNode;
}) {
  return (
    <section className="rounded-lg border border-[var(--color-border)] bg-[var(--color-surface)] p-4 sm:p-6">
      <h2 className="font-semibold text-[var(--color-text-primary)]">{title}</h2>
      {description && (
        <p className="mt-1 text-sm text-[var(--color-text-secondary)]">{description}</p>
      )}
      <div className="mt-4">{children}</div>
    </section>
  );
}
