import { CartesianGrid, Legend, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { EmptyState } from '@/shared/ui';

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/** "2025-03" -> "Mar 25" */
function formatMonth(month: string): string {
  const [year, m] = month.split('-');
  return `${MONTHS[Number(m) - 1] ?? m} ${year?.slice(2) ?? ''}`;
}

export function DetectionTimeline({ data }: { data: { month: string; malware: number; benign: number }[] }) {
  if (data.length === 0) return <EmptyState title="No samples in this period" />;
  return (
    <ResponsiveContainer width="100%" height={260}>
      <LineChart data={data} margin={{ top: 8, right: 12, bottom: 0, left: -16 }}>
        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--color-border)" />
        <XAxis dataKey="month" tickFormatter={formatMonth} tick={{ fontSize: 12 }} minTickGap={12} />
        <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
        <Tooltip labelFormatter={(label) => formatMonth(String(label))} />
        <Legend />
        <Line type="monotone" dataKey="malware" name="Malware" stroke="var(--chart-malware)" strokeWidth={2} dot={false} />
        <Line type="monotone" dataKey="benign" name="Benign" stroke="var(--chart-benign)" strokeWidth={2} dot={false} />
      </LineChart>
    </ResponsiveContainer>
  );
}
