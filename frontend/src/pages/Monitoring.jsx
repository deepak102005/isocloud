import { useEffect, useState, useCallback } from 'react';
import { Activity, Clock, AlertTriangle, Zap } from 'lucide-react';
import { telemetryService } from '../services/telemetryService.js';
import { functionService } from '../services/functionService.js';
import { useSocket } from '../context/SocketContext.jsx';
import { MetricCard } from '../components/monitoring/MetricCard.jsx';
import { InvocationChart } from '../components/monitoring/InvocationChart.jsx';
import { LatencyChart } from '../components/monitoring/LatencyChart.jsx';
import { MemoryChart } from '../components/monitoring/MemoryChart.jsx';
import { Loader } from '../components/common/Loader.jsx';
import { formatMs } from '../utils/format.js';

export function Monitoring() {
  const [range, setRange] = useState('24h');
  const [functionId, setFunctionId] = useState('');
  const [functions, setFunctions] = useState([]);
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const { socket } = useSocket();

  const load = useCallback(async () => {
    try {
      const res = await telemetryService.getTelemetry({
        range,
        ...(functionId ? { functionId } : {}),
      });
      setData(res);
    } finally {
      setLoading(false);
    }
  }, [range, functionId]);

  useEffect(() => {
    functionService.list().then(setFunctions).catch(() => {});
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    if (!socket) return undefined;
    const onTelemetry = () => load();
    socket.on('telemetry:update', onTelemetry);
    return () => socket.off('telemetry:update', onTelemetry);
  }, [socket, load]);

  if (loading && !data) return <Loader label="Loading telemetry..." />;

  const summary = data?.summary || {};
  const points = data?.points || [];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold text-[#0F172A]">Live Monitoring</h2>
          <p className="text-xs text-[#64748B]">
            Persisted invocation latencies, V8 isolate heap usage, and cold/warm start counts.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <select
            aria-label="Filter by function"
            value={functionId}
            onChange={(e) => setFunctionId(e.target.value)}
            className="rounded-[6px] border border-[#E2E8F0] bg-white px-3 py-1.5 text-xs"
          >
            <option value="">All functions</option>
            {functions.map((f) => (
              <option key={f._id} value={f._id}>
                {f.name}
              </option>
            ))}
          </select>

          <select
            aria-label="Time range"
            value={range}
            onChange={(e) => setRange(e.target.value)}
            className="rounded-[6px] border border-[#E2E8F0] bg-white px-3 py-1.5 text-xs"
          >
            <option value="1h">Last 1 hour</option>
            <option value="6h">Last 6 hours</option>
            <option value="24h">Last 24 hours</option>
            <option value="7d">Last 7 days</option>
          </select>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <MetricCard
          label="Total Invocations"
          value={summary.totalInvocations ?? 0}
          sublabel={`${summary.successRate ?? 0}% success rate`}
          icon={Activity}
        />
        <MetricCard
          label="P50 / P95 / P99 Latency"
          value={formatMs(summary.p50LatencyMs ?? 0)}
          sublabel={`P95: ${formatMs(summary.p95LatencyMs ?? 0)} · P99: ${formatMs(summary.p99LatencyMs ?? 0)}`}
          icon={Clock}
        />
        <MetricCard
          label="Timeouts & Failures"
          value={(summary.timeoutCount ?? 0) + (summary.failureCount ?? 0)}
          sublabel={`${summary.timeoutCount ?? 0} timeouts · ${summary.failureCount ?? 0} errors`}
          icon={AlertTriangle}
        />
        <MetricCard
          label="Cold vs Warm Starts"
          value={`${summary.coldStarts ?? 0} / ${summary.warmStarts ?? 0}`}
          sublabel={`Active executions: ${summary.activeExecutions ?? 0}`}
          icon={Zap}
        />
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <InvocationChart data={points} />
        <LatencyChart data={points} />
      </div>

      <MemoryChart data={points} />
    </div>
  );
}
