import { useEffect, useState } from 'react';
import { Play, Square } from 'lucide-react';
import toast from 'react-hot-toast';
import { functionService } from '../services/functionService.js';
import { stressTestService } from '../services/stressTestService.js';
import { getErrorMessage } from '../services/api.js';
import { useSocket } from '../context/SocketContext.jsx';
import { Button } from '../components/common/Button.jsx';
import { MetricCard } from '../components/monitoring/MetricCard.jsx';
import { formatBytes, formatMs } from '../utils/format.js';

export function StressTest() {
  const [functions, setFunctions] = useState([]);
  const [functionId, setFunctionId] = useState('');
  const [totalRequests, setTotalRequests] = useState(25);
  const [concurrency, setConcurrency] = useState(5);
  const [payloadText, setPayloadText] = useState('{\n  "sample": true\n}');
  const [job, setJob] = useState(null);
  const [starting, setStarting] = useState(false);
  const { socket } = useSocket();

  useEffect(() => {
    functionService
      .list()
      .then((list) => {
        setFunctions(list);
        if (list.length > 0) setFunctionId(list[0]._id);
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (!socket || !job?._id) return undefined;
    const onProgress = (data) => {
      if (data.jobId === job._id) {
        setJob((prev) => (prev ? { ...prev, ...data } : prev));
      }
    };
    const onCompleted = (finalJob) => {
      if (finalJob._id === job._id) {
        setJob(finalJob);
        toast.success(`Stress test ${finalJob.status}`);
      }
    };
    socket.on('stress-test:progress', onProgress);
    socket.on('stress-test:completed', onCompleted);
    return () => {
      socket.off('stress-test:progress', onProgress);
      socket.off('stress-test:completed', onCompleted);
    };
  }, [socket, job?._id]);

  const handleStart = async (e) => {
    e.preventDefault();
    if (!functionId) {
      toast.error('Select a function first');
      return;
    }

    let payload = {};
    try {
      payload = payloadText.trim() ? JSON.parse(payloadText) : {};
    } catch {
      toast.error('Payload must be valid JSON');
      return;
    }

    setStarting(true);
    try {
      const created = await stressTestService.start(functionId, {
        totalRequests: Number(totalRequests),
        concurrency: Number(concurrency),
        payload,
      });
      setJob(created);
      toast.success('Bounded stress test started');
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to start stress test'));
    } finally {
      setStarting(false);
    }
  };

  const handleCancel = async () => {
    if (!job?._id) return;
    try {
      const updated = await stressTestService.cancel(job._id);
      setJob(updated);
      toast.success('Stress test cancelled');
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to cancel'));
    }
  };

  const progressPct =
    job && job.totalRequests > 0
      ? Math.round(((job.completedRequests || 0) / job.totalRequests) * 100)
      : 0;

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-lg font-semibold text-[#0F172A]">Controlled Stress Testing</h2>
        <p className="text-xs text-[#64748B]">
          Run bounded internal load tests against your own tenant functions (max 100 requests, max concurrency 10).
        </p>
      </div>

      <form
        onSubmit={handleStart}
        className="grid gap-4 rounded-[8px] border border-[#E2E8F0] bg-white p-4 sm:grid-cols-3"
      >
        <div className="space-y-1">
          <label className="block text-xs font-medium text-[#0F172A]">Target Function</label>
          <select
            value={functionId}
            onChange={(e) => setFunctionId(e.target.value)}
            className="w-full rounded-[6px] border border-[#E2E8F0] bg-white px-3 py-2 text-sm"
          >
            {functions.length === 0 && <option value="">No functions available</option>}
            {functions.map((f) => (
              <option key={f._id} value={f._id}>
                {f.name}
              </option>
            ))}
          </select>
        </div>

        <div className="space-y-1">
          <label className="block text-xs font-medium text-[#0F172A]">
            Total Requests (1–100)
          </label>
          <input
            type="number"
            min={1}
            max={100}
            value={totalRequests}
            onChange={(e) => setTotalRequests(e.target.value)}
            className="w-full rounded-[6px] border border-[#E2E8F0] px-3 py-2 text-sm"
          />
        </div>

        <div className="space-y-1">
          <label className="block text-xs font-medium text-[#0F172A]">
            Concurrency (1–10)
          </label>
          <input
            type="number"
            min={1}
            max={10}
            value={concurrency}
            onChange={(e) => setConcurrency(e.target.value)}
            className="w-full rounded-[6px] border border-[#E2E8F0] px-3 py-2 text-sm"
          />
        </div>

        <div className="space-y-1 sm:col-span-3">
          <label className="block text-xs font-medium text-[#0F172A]">Request Payload (JSON)</label>
          <textarea
            rows={3}
            value={payloadText}
            onChange={(e) => setPayloadText(e.target.value)}
            className="w-full rounded-[6px] border border-[#E2E8F0] bg-[#F8FAFC] p-2.5 font-mono text-xs"
          />
        </div>

        <div className="flex gap-2 sm:col-span-3">
          <Button type="submit" disabled={starting || job?.status === 'running'}>
            <Play className="h-3.5 w-3.5" />
            {starting ? 'Starting...' : 'Start Test'}
          </Button>
          {job?.status === 'running' && (
            <Button variant="danger" onClick={handleCancel}>
              <Square className="h-3.5 w-3.5" />
              Stop Test
            </Button>
          )}
        </div>
      </form>

      {job && (
        <div className="space-y-4">
          <div className="rounded-[8px] border border-[#E2E8F0] bg-white p-4">
            <div className="flex items-center justify-between text-xs font-medium">
              <span>Status: {job.status}</span>
              <span>
                {job.completedRequests || 0} / {job.totalRequests} ({progressPct}%)
              </span>
            </div>
            <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-[#E2E8F0]">
              <div
                className="h-full bg-[#2563EB] transition-all"
                style={{ width: `${progressPct}%` }}
              />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
            <MetricCard label="Requests / sec" value={job.requestsPerSecond ?? 0} />
            <MetricCard label="Successful" value={job.successCount ?? 0} />
            <MetricCard label="Failed" value={job.failureCount ?? 0} />
            <MetricCard
              label="Avg / P95 Latency"
              value={formatMs(job.avgLatencyMs ?? 0)}
              sublabel={`P95: ${formatMs(job.p95LatencyMs ?? 0)}`}
            />
            <MetricCard
              label="Avg Isolate Heap"
              value={job.avgMemoryBytes ? formatBytes(job.avgMemoryBytes) : 'Unavailable'}
            />
          </div>
        </div>
      )}
    </div>
  );
}
