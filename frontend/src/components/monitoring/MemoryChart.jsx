import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from 'recharts';

export function MemoryChart({ data = [] }) {
  const formatted = data
    .filter((d) => typeof d.heapMemoryBytes === 'number')
    .map((d, idx) => ({
      idx: idx + 1,
      time: d.timestamp ? new Date(d.timestamp).toLocaleTimeString() : `${idx + 1}`,
      heapMb: Number((d.heapMemoryBytes / (1024 * 1024)).toFixed(2)),
    }));

  return (
    <div className="rounded-[8px] border border-[#E2E8F0] bg-white p-4">
      <h3 className="mb-3 text-sm font-semibold text-[#0F172A]">Isolate Heap Memory (MB)</h3>
      {formatted.length === 0 ? (
        <div className="flex h-52 items-center justify-center text-xs text-[#64748B]">
          No isolate heap measurements available yet.
        </div>
      ) : (
        <div className="h-52 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={formatted}>
              <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
              <XAxis dataKey="time" tick={{ fontSize: 11, fill: '#64748B' }} />
              <YAxis tick={{ fontSize: 11, fill: '#64748B' }} />
              <Tooltip />
              <Area
                type="monotone"
                dataKey="heapMb"
                name="Heap (MB)"
                stroke="#2563EB"
                fill="#DBEAFE"
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      )}
    </div>
  );
}
