import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from 'recharts';

export function InvocationChart({ data = [] }) {
  const buckets = new Map();
  for (const item of data) {
    const label = item.timestamp
      ? new Date(item.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      : 'Now';
    const current = buckets.get(label) || { time: label, success: 0, error: 0 };
    if (item.status === 'success') current.success += 1;
    else current.error += 1;
    buckets.set(label, current);
  }
  const chartData = Array.from(buckets.values());

  return (
    <div className="rounded-[8px] border border-[#E2E8F0] bg-white p-4">
      <h3 className="mb-3 text-sm font-semibold text-[#0F172A]">Invocations Over Time</h3>
      {chartData.length === 0 ? (
        <div className="flex h-52 items-center justify-center text-xs text-[#64748B]">
          No invocations recorded in this time range.
        </div>
      ) : (
        <div className="h-52 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={chartData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
              <XAxis dataKey="time" tick={{ fontSize: 11, fill: '#64748B' }} />
              <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#64748B' }} />
              <Tooltip />
              <Bar dataKey="success" name="Success" stackId="a" fill="#16A34A" radius={[2, 2, 0, 0]} />
              <Bar dataKey="error" name="Error / Timeout" stackId="a" fill="#DC2626" radius={[2, 2, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}
    </div>
  );
}
