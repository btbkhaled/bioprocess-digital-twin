"use client";

import {
  CartesianGrid,
  ComposedChart,
  Legend,
  Line,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

import { ChartTooltip } from "./chart-tooltip";

export function DualAxisChart({
  data,
  xKey = "t",
  left,
  right,
  height = 280,
  xFormatter,
}: {
  data: any[];
  xKey?: string;
  left: Array<{ key: string; label: string; color: string; dashed?: boolean }>;
  right: Array<{ key: string; label: string; color: string; dashed?: boolean }>;
  height?: number;
  xFormatter?: (value: number) => string;
}) {
  return (
    <ResponsiveContainer width="100%" height={height}>
      <ComposedChart data={data} margin={{ top: 8, right: 8, bottom: 4, left: 0 }}>
        <CartesianGrid stroke="#d5dfda" strokeDasharray="2 4" vertical={false} />
        <XAxis
          dataKey={xKey}
          tickLine={false}
          axisLine={false}
          minTickGap={20}
          tickFormatter={xFormatter ? (value: number) => xFormatter(value) : undefined}
        />
        <YAxis yAxisId="left" tickLine={false} axisLine={false} width={42} tickFormatter={(value: number) => String(Math.round(value))} />
        <YAxis
          yAxisId="right"
          orientation="right"
          tickLine={false}
          axisLine={false}
          width={42}
          tickFormatter={(value: number) => String(Math.round(value * 10) / 10)}
        />
        <Tooltip content={(props: any) => <ChartTooltip {...props} />} />
        <Legend iconType="circle" iconSize={6} wrapperStyle={{ fontSize: 11 }} />
        {left.map((item) => (
          <Line
            key={item.key}
            yAxisId="left"
            type="monotone"
            dataKey={item.key}
            name={item.label}
            stroke={item.color}
            strokeWidth={2.2}
            strokeDasharray={item.dashed ? "4 4" : undefined}
            dot={false}
            activeDot={{ r: 3.5, strokeWidth: 0 }}
          />
        ))}
        {right.map((item) => (
          <Line
            key={item.key}
            yAxisId="right"
            type="monotone"
            dataKey={item.key}
            name={item.label}
            stroke={item.color}
            strokeWidth={2}
            strokeDasharray={item.dashed ? "4 4" : undefined}
            dot={false}
            activeDot={{ r: 3.5, strokeWidth: 0 }}
          />
        ))}
      </ComposedChart>
    </ResponsiveContainer>
  );
}
