import { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { Code2, Rocket, Activity, Clock, CheckCircle2, Cpu, Plus } from 'lucide-react';
import { telemetryService } from '../services/telemetryService.js';
import { useSocket } from '../context/SocketContext.jsx';
import { MetricCard } from '../components/monitoring/MetricCard.jsx';
import { InvocationChart } from '../components/monitoring/InvocationChart.jsx';
import { LatencyChart } from '../components/monitoring/LatencyChart.jsx';
import { CreateFunctionModal } from '../components/functions/CreateFunctionModal.jsx';
import { Button } from '../components/common/Button.jsx';
import { Badge } from '../components/common/Badge.jsx';
import { Loader } from '../components/common/Loader.jsx';
import { formatBytes, formatDateTime, formatMs } from '../utils/format.js';

export function Dashboard() {
  const [range, setRange] = useState('24h');
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(true);
  const [createOpen, setCreateOpen] = useState(false);
  const { socket } = useSocket();

  const loadSummary = useCallback(async () => {
    try {
      const data = await telemetryService.getDashboardSummary(range);
      setSummary(data);
    } finally {
      setLoading(false);
    }
  }, [range]);

  useEffect(() => {
    loadSummary();
  }, [loadSummary]);

  useEffect(() => {
    if (!socket) return undefined;
    const onUpdate = () => loadSummary();
    socket.on('telemetry:update', onUpdate);
    socket.on('deployment:updated', onUpdate);
    return () => {
      socket.off('telemetry:update', onUpdate);
      socket.off('deployment:updated', onUpdate);
    };
  }, [socket, loadSummary]);

  if (loading && !summary) {
    return <Loader label="Loading dashboard metrics..." />;
  }

  const metrics = summary?.metrics || {};
  const runtime = summary?.runtimeStatus || {};

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold text-[#0F172A]">Workspace Overview</h2>
          <p className="text-xs text-[#64748B]">
            Real-time metrics from MongoDB telemetry and V8 Isolate worker pool.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <select
            aria-label="Time range filter"
            value={range}
            onChange={(e) => setRange(e.target.value)}
            className="rounded-[6px] border border-[#E2E8F0] bg-white px-3 py-1.5 text-xs font-medium text-[#0F172A]"
          >
            <option value="1h">Last 1 hour</option>
            <option value="6h">Last 6 hours</option>
            <option value="24h">Last 24 hours</option>
            <option value="7d">Last 7 days</option>
          </select>
          <Button size="sm" onClick={() => setCreateOpen(true)}>
            <Plus className="h-3.5 w-3.5" />
            Create Function
          </Button>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
        <MetricCard label="Total Functions" value={metrics.totalFunctions ?? 0} icon={Code2} />
        <MetricCard label="Active Deployments" value={metrics.activeDeployments ?? 0} icon={Rocket} />
        <MetricCard label="Total Invocations" value={metrics.totalInvocations ?? 0} icon={Activity} />
        <MetricCard
          label="Avg Latency"
          value={metrics.totalInvocations ? formatMs(metrics.avgLatencyMs) : '0.00 ms'}
          icon={Clock}
        />
        <MetricCard
          label="Success Rate"
          value={`${metrics.successRate ?? 0}%`}
          icon={CheckCircle2}
        />
        <MetricCard
          label="Avg Heap Memory"
          value={metrics.avgMemoryBytes ? formatBytes(metrics.avgMemoryBytes) : '0 B'}
          icon={Cpu}
        />
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <InvocationChart data={summary?.chartSeries || []} />
        <LatencyChart data={summary?.chartSeries || []} />
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <div className="rounded-[8px] border border-[#E2E8F0] bg-white p-4 lg:col-span-2">
          <div className="mb-3 flex items-center justify-between">
            <h3 className="text-sm font-semibold text-[#0F172A]">Recent Functions</h3>
            <Link to="/functions" className="text-xs font-medium text-[#2563EB] hover:underline">
              View all
            </Link>
          </div>
          {summary?.recentFunctions?.length ? (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-[#E2E8F0] text-[#64748B]">
                    <th className="py-2 font-medium">Name</th>
                    <th className="py-2 font-medium">Language</th>
                    <th className="py-2 font-medium">Status</th>
                    <th className="py-2 font-medium">Updated</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E2E8F0]">
                  {summary.recentFunctions.map((fn) => (
                    <tr key={fn._id}>
                      <td className="py-2 font-medium text-[#0F172A]">
                        <Link to={`/functions/${fn._id}`} className="hover:text-[#2563EB]">
                          {fn.name}
                        </Link>
                      </td>
                      <td className="py-2 text-[#64748B]">{fn.language}</td>
                      <td className="py-2">
                        <Badge variant={fn.status === 'deployed' ? 'success' : 'neutral'}>
                          {fn.status}
                        </Badge>
                      </td>
                      <td className="py-2 text-[#64748B]">{formatDateTime(fn.updatedAt)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <p className="py-6 text-center text-xs text-[#64748B]">
              No functions created yet. Click Create Function to get started.
            </p>
          )}
        </div>

        <div className="rounded-[8px] border border-[#E2E8F0] bg-white p-4">
          <h3 className="mb-3 text-sm font-semibold text-[#0F172A]">Runtime Worker Pool</h3>
          <dl className="space-y-2 text-xs">
            <div className="flex justify-between">
              <dt className="text-[#64748B]">Active Workers</dt>
              <dd className="font-medium text-[#0F172A]">
                {runtime.pool?.totalWorkers ?? 0} / {runtime.pool?.maxPoolSize ?? 10}
              </dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-[#64748B]">Busy Workers</dt>
              <dd className="font-medium text-[#0F172A]">{runtime.pool?.busyWorkers ?? 0}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-[#64748B]">Queued Requests</dt>
              <dd className="font-medium text-[#0F172A]">{runtime.queue?.queued ?? 0}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-[#64748B]">Active Executions</dt>
              <dd className="font-medium text-[#0F172A]">{runtime.queue?.activeGlobal ?? 0}</dd>
            </div>
          </dl>

          <h4 className="mb-2 mt-5 text-xs font-semibold text-[#0F172A]">Recent Logs</h4>
          {summary?.recentLogs?.length ? (
            <div className="space-y-1.5 font-mono text-[11px]">
              {summary.recentLogs.slice(0, 5).map((log) => (
                <div key={log._id} className="truncate text-[#475569]">
                  <span className="text-[#94A3B8]">[{log.level}]</span> {log.message}
                </div>
              ))}
            </div>
          ) : (
            <p className="text-xs text-[#94A3B8]">No execution logs recorded yet.</p>
          )}
        </div>
      </div>

      <CreateFunctionModal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        onCreated={() => loadSummary()}
      />
    </div>
  );
}
