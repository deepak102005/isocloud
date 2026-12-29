import { Badge } from '../common/Badge.jsx';
import { formatBytes, formatMs } from '../../utils/format.js';

export function ResponseViewer({ result }) {
  if (!result) {
    return (
      <div className="rounded-[8px] border border-[#E2E8F0] bg-white p-4 text-xs text-[#94A3B8]">
        Send a test request to inspect response status, body, and V8 isolate metrics.
      </div>
    );
  }

  const status = result.response?.status ?? (result.success ? 200 : 500);
  const metrics = result.metrics || {};

  return (
    <div className="space-y-3 rounded-[8px] border border-[#E2E8F0] bg-white p-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-xs font-semibold text-[#0F172A]">Response</span>
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant={result.success ? 'success' : 'error'}>HTTP {status}</Badge>
          <span className="text-[11px] text-[#64748B]">
            Exec: {formatMs(metrics.executionTimeMs)}
          </span>
          <span className="text-[11px] text-[#64748B]">
            Init: {formatMs(metrics.initializationTimeMs)}
          </span>
          <span className="text-[11px] text-[#64748B]">
            Heap: {formatBytes(metrics.heapMemoryBytes)}
          </span>
        </div>
      </div>

      <pre className="max-h-60 overflow-auto rounded-[6px] border border-[#E2E8F0] bg-[#F8FAFC] p-3 font-mono text-xs text-[#0F172A]">
        {result.success
          ? JSON.stringify(result.response?.body ?? null, null, 2)
          : JSON.stringify(result.error, null, 2)}
      </pre>
    </div>
  );
}
