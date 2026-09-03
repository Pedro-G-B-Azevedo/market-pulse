/**
 * Contrato de "stat tile" da skill de dataviz: label (sem dois-pontos no
 * fim) + valor em destaque. Sem delta/sparkline por enquanto — isso exigiria
 * guardar snapshots anteriores do pipeline pra comparar "hoje vs mês
 * passado", o que é um passo natural pra quando as execuções agendadas
 * (fase de CI) começarem a se acumular.
 *
 * Não é Client Component: não tem estado nem interação, só marcação —
 * então fica no lado do servidor, sem enviar JS pro navegador à toa.
 */
export function StatTile({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-lg border border-[var(--color-border)] bg-[var(--color-surface)] p-4">
      <p className="text-sm text-[var(--color-text-secondary)]">{label}</p>
      {/* Números grandes usam algarismos proporcionais (padrão da fonte),
          não tabulares — tabular é só pra colunas que precisam alinhar. */}
      <p className="mt-1 text-2xl font-semibold text-[var(--color-text-primary)]">{value}</p>
    </div>
  );
}
