"use client";
import { Bar, CartesianGrid, ComposedChart, Line, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

const axis = { stroke: "var(--muted-foreground)", fontSize: 11, tickLine: false, axisLine: false };

export function SupplierTrend({ data }: { data: { month: string; acceptance: number | null; ppm: number }[] }) {
  if (!data.length) return <p className="grid h-56 place-items-center text-sm text-muted-foreground">Trends appear after the first incoming inspection.</p>;
  return (
    <div className="h-56">
      <ResponsiveContainer>
        <ComposedChart data={data}>
          <CartesianGrid stroke="var(--border)" vertical={false} />
          <XAxis dataKey="month" {...axis} />
          <YAxis yAxisId="l" domain={[0, 100]} unit="%" width={40} {...axis} />
          <YAxis yAxisId="r" orientation="right" width={48} {...axis} />
          <Tooltip contentStyle={{ background: "var(--card)", backdropFilter: "blur(12px)", border: "1px solid var(--border)", borderRadius: 10, fontSize: 12 }} />
          <Bar yAxisId="r" dataKey="ppm" name="PPM" fill="var(--destructive)" fillOpacity={0.35} radius={[6, 6, 0, 0]} />
          <Line yAxisId="l" dataKey="acceptance" name="Acceptance %" stroke="var(--primary)" strokeWidth={2.5} dot={{ r: 3 }} connectNulls />
        </ComposedChart>
      </ResponsiveContainer>
    </div>
  );
}
