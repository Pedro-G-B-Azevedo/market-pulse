"use client";

import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  LabelList,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { SourceBreakdown } from "../../lib/aggregate";
import type { JobSource } from "../../pipeline/types";

const SOURCE_LABEL: Record<JobSource, string> = {
  remoteok: "RemoteOK",
  arbeitnow: "Arbeitnow",
  jobicy: "Jobicy",
  adzuna: "Adzuna",
};

// Mesma ordem de `SOURCE_ORDER` em aggregate.ts — cada fonte sempre cai no
// mesmo slot de cor, em qualquer execução do pipeline, porque a cor aqui
// identifica a FONTE (uma entidade fixa), não um ranking por volume.
const SOURCE_COLOR: Record<JobSource, string> = {
  remoteok: "var(--series-1)",
  arbeitnow: "var(--series-2)",
  jobicy: "var(--series-3)",
  adzuna: "var(--series-4)",
};

/**
 * Cada barra aqui é uma fonte de dado diferente (identidade), não uma faixa
 * de magnitude — por isso cor categórica por barra (`<Cell>` individual),
 * mesmo sendo uma métrica só (`count`). Com 4 categorias, rótulo direto no
 * valor é obrigatório pela escada de séries da skill ("4 séries: rótulo
 * direto vira obrigatório").
 */
export function SourceBreakdownChart({ data }: { data: SourceBreakdown[] }) {
  const chartData = data.map((row) => ({ ...row, label: SOURCE_LABEL[row.source] }));

  return (
    <ResponsiveContainer width="100%" height={160}>
      <BarChart
        data={chartData}
        layout="vertical"
        margin={{ top: 4, right: 32, bottom: 4, left: 4 }}
      >
        <CartesianGrid horizontal={false} stroke="var(--color-gridline)" />
        <XAxis
          type="number"
          allowDecimals={false}
          stroke="var(--color-baseline)"
          tick={{ fill: "var(--color-text-muted)", fontSize: 12 }}
        />
        <YAxis
          type="category"
          dataKey="label"
          width={80}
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
        />
        <Bar dataKey="count" name="Vagas" radius={[0, 4, 4, 0]} maxBarSize={20}>
          {chartData.map((row) => (
            <Cell key={row.source} fill={SOURCE_COLOR[row.source]} />
          ))}
          <LabelList
            dataKey="count"
            position="right"
            fill="var(--color-text-secondary)"
            fontSize={12}
          />
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  );
}
