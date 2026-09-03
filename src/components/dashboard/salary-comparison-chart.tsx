"use client";

import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { SalaryComparisonRow } from "../../lib/aggregate";

const usdFormatter = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  maximumFractionDigits: 0,
});

/**
 * Aqui SIM são duas séries de verdade (Brasil e Estados Unidos são
 * identidades diferentes, não dois pedaços da mesma magnitude) — por isso é
 * cor categórica (slot 1 e slot 2 da paleta, sempre nessa ordem) com
 * legenda, diferente do gráfico de demanda por tecnologia acima.
 */
export function SalaryComparisonChart({ data }: { data: SalaryComparisonRow[] }) {
  return (
    <ResponsiveContainer width="100%" height={Math.max(220, data.length * 40)}>
      <BarChart data={data} layout="vertical" margin={{ top: 4, right: 24, bottom: 4, left: 4 }}>
        <CartesianGrid horizontal={false} stroke="var(--color-gridline)" />
        <XAxis
          type="number"
          tickFormatter={(value: number) => usdFormatter.format(value)}
          stroke="var(--color-baseline)"
          tick={{ fill: "var(--color-text-muted)", fontSize: 12 }}
        />
        <YAxis
          type="category"
          dataKey="language"
          width={92}
          stroke="var(--color-baseline)"
          tick={{ fill: "var(--color-text-secondary)", fontSize: 12 }}
        />
        <Tooltip
          cursor={{ fill: "var(--color-gridline)" }}
          contentStyle={{
            background: "var(--color-surface)",
            border: "1px solid var(--color-border)",
            borderRadius: 8,
            fontSize: 13,
          }}
          labelStyle={{ color: "var(--color-text-secondary)" }}
          formatter={(value) => (typeof value === "number" ? usdFormatter.format(value) : value)}
        />
        <Legend wrapperStyle={{ fontSize: 13, color: "var(--color-text-secondary)" }} />
        <Bar
          dataKey="brazilMedianUsd"
          name="Brasil"
          fill="var(--series-1)"
          radius={[0, 4, 4, 0]}
          maxBarSize={16}
        />
        <Bar
          dataKey="usMedianUsd"
          name="Estados Unidos"
          fill="var(--series-2)"
          radius={[0, 4, 4, 0]}
          maxBarSize={16}
        />
      </BarChart>
    </ResponsiveContainer>
  );
}
