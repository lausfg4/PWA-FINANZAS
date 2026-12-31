"use client";

import React from "react";
import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from "recharts";
import { CATEGORY_COLORS, formatUSD } from "@/lib/quincena";

export interface CategorySlice {
  name: string;
  value: number;
}

interface CategoryChartProps {
  data: CategorySlice[];
  total: number;
}

export function CategoryChart({ data, total }: CategoryChartProps) {
  if (data.length === 0 || total <= 0) {
    return (
      <div className="flex h-48 flex-col items-center justify-center rounded-2xl border border-dashed border-slate-700/70 px-4 text-center">
        <p className="text-sm font-medium text-slate-300">Aún no hay gastos en esta quincena</p>
        <p className="mt-1 text-xs text-slate-500">
          Cuando registres un gasto (comida, regalo, transporte), verás el desglose aquí.
        </p>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 items-center gap-4 sm:grid-cols-[170px_1fr]">
      <div className="relative mx-auto h-44 w-44">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie
              data={data}
              dataKey="value"
              nameKey="name"
              cx="50%"
              cy="50%"
              innerRadius={52}
              outerRadius={76}
              paddingAngle={3}
              stroke="none"
            >
              {data.map((entry) => (
                <Cell
                  key={entry.name}
                  fill={CATEGORY_COLORS[entry.name] || "#64748b"}
                />
              ))}
            </Pie>
            <Tooltip
              formatter={(value: number) => [formatUSD(value), "Gasto"]}
              contentStyle={{
                background: "rgba(15, 23, 42, 0.94)",
                border: "1px solid rgba(148, 163, 184, 0.25)",
                borderRadius: "12px",
                color: "#f8fafc",
                fontSize: "12px",
              }}
            />
          </PieChart>
        </ResponsiveContainer>
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
          <span className="text-[11px] text-slate-400">Gastado</span>
          <span className="tabular-nums text-base font-semibold text-white">
            {formatUSD(total)}
          </span>
        </div>
      </div>

      <div className="space-y-2.5">
        {data.map((slice) => {
          const pct = Math.round((slice.value / total) * 100);
          const color = CATEGORY_COLORS[slice.name] || "#64748b";
          return (
            <div key={slice.name} className="space-y-1">
              <div className="flex items-center justify-between text-xs">
                <div className="flex items-center gap-2">
                  <span
                    className="h-2.5 w-2.5 rounded-full"
                    style={{ backgroundColor: color }}
                  />
                  <span className="font-medium text-slate-200">{slice.name}</span>
                </div>
                <div className="tabular-nums flex items-center gap-2">
                  <span className="text-slate-400">{pct}%</span>
                  <span className="font-semibold text-slate-100">
                    {formatUSD(slice.value)}
                  </span>
                </div>
              </div>
              <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-800/90">
                <div
                  className="h-full rounded-full transition-all duration-500"
                  style={{ width: `${pct}%`, backgroundColor: color }}
                />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
