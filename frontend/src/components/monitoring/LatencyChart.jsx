import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from 'recharts';

export function LatencyChart({ data = [] }) {
  const formatted = data.map((d, idx) => ({
    idx: idx + 1,
    time: d.timestamp ? new Date(d.timestamp).toLocaleTimeString() : `${idx + 1}`,
    latency: d.executionTimeMs ?? 0,
  }));

  return (
    <div className="rounded-[8px] border border-[#E2E8F0] bg-white p-4">
      <h3 className="mb-3 text-sm font-semibold text-[#0F172A]">Execution Latency (ms)</h3>
      {formatted.length === 0 ? (
        <div className="flex h-52 items-center justify-center text-xs text-[#64748B]">
          No latency measurements recorded in this time range.
        </div>
      ) : (
        <div className="h-52 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={formatted}>
              <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
              <XAxis dataKey="time" tick={{ fontSize: 11, fill: '#64748B' }} />
              <YAxis tick={{ fontSize: 11, fill: '#64748B' }} />
              <Tooltip />
              <Line
                type="monotone"
                dataKey="latency"
                name="Latency (ms)"
                stroke="#2563EB"
                strokeWidth={2}
                dot={false}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      )}
    </div>
  );
}
