"use client";

import {
  Bar,
  BarChart,
  CartesianGrid,
  LabelList,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { TagDemand } from "../../lib/aggregate";

/**
 * "Quantas vagas mencionam cada tecnologia" é uma comparação de magnitude
 * (mais vaga = barra maior), não uma comparação de identidade entre séries
 * — por isso é 1 hue sequencial (`--sequential`, o azul da paleta), não
 * cores categóricas diferentes por barra. Ver `choosing-a-form.md`: "Compare
 * magnitude, low -> high | bar/column | sequential (one hue)".
 *
 * Barra horizontal (não vertical) porque os nomes das tecnologias variam de
 * tamanho ("sql" vs "javascript") — na vertical, os rótulos colidiriam ou
 * ficariam girados e ilegíveis.
 */
export function TechDemandChart({ data }: { data: TagDemand[] }) {
  return (
    <ResponsiveContainer width="100%" height={Math.max(220, data.length * 34)}>
      <BarChart data={data} layout="vertical" margin={{ top: 4, right: 32, bottom: 4, left: 4 }}>
        <CartesianGrid horizontal={false} stroke="var(--color-gridline)" />
        <XAxis
          type="number"
          allowDecimals={false}
          stroke="var(--color-baseline)"
          tick={{ fill: "var(--color-text-muted)", fontSize: 12 }}
        />
        <YAxis
          type="category"
          dataKey="tag"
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
        />
        {/* radius: [0, 4, 4, 0] — cantos arredondados só na ponta da barra
            (a "data-end"), reto na base, como pede a spec de marcas */}
        <Bar
          dataKey="count"
          name="Vagas"
          fill="var(--sequential)"
          radius={[0, 4, 4, 0]}
          maxBarSize={22}
        >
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
