import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import type { FeatureImportance } from '@/shared/types/domain';
import { EmptyState } from '@/shared/ui';

function colorFor(feature: string): string {
  if (feature.startsWith('permission.')) return '#c2412d';
  if (feature.startsWith('graph.')) return '#1f6f5c';
  return '#3b6ea5';
}

export function FeatureImportanceChart({ data }: { data: FeatureImportance[] }) {
  if (data.length === 0) return <EmptyState title="No explanation available" />;
  return (
    <ResponsiveContainer width="100%" height={Math.max(220, data.length * 32)}>
      <BarChart data={data} layout="vertical" margin={{ top: 4, right: 16, bottom: 4, left: 8 }}>
        <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="var(--color-border)" />
        <XAxis type="number" tick={{ fontSize: 12 }} />
        <YAxis type="category" dataKey="feature" width={250} tick={{ fontSize: 11 }} />
        <Tooltip formatter={(value) => Number(value).toFixed(3)} cursor={{ fill: 'var(--color-surface-muted)' }} />
        <Bar
          dataKey="importance"
          name="Importance"
          radius={[0, 4, 4, 0]}
          shape={(props: unknown) => {
            const { x, y, width, height, payload } = props as {
              x: number;
              y: number;
              width: number;
              height: number;
              payload: FeatureImportance;
            };
            return <rect x={x} y={y} width={width} height={height} rx={3} fill={colorFor(payload.feature)} />;
          }}
        />
      </BarChart>
    </ResponsiveContainer>
  );
}
