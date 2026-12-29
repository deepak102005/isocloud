import { useEffect, useState, useCallback } from 'react';
import { Download, Search, ScrollText } from 'lucide-react';
import { telemetryService } from '../services/telemetryService.js';
import { functionService } from '../services/functionService.js';
import { useSocket } from '../context/SocketContext.jsx';
import { Button } from '../components/common/Button.jsx';
import { Badge } from '../components/common/Badge.jsx';
import { Loader } from '../components/common/Loader.jsx';
import { EmptyState } from '../components/common/EmptyState.jsx';
import { formatDateTime } from '../utils/format.js';

export function Logs() {
  const [logs, setLogs] = useState([]);
  const [functions, setFunctions] = useState([]);
  const [search, setSearch] = useState('');
  const [functionId, setFunctionId] = useState('');
  const [level, setLevel] = useState('');
  const [loading, setLoading] = useState(true);
  const { socket } = useSocket();

  const load = useCallback(async () => {
    try {
      const res = await telemetryService.getLogs({
        ...(search ? { search } : {}),
        ...(functionId ? { functionId } : {}),
        ...(level ? { level } : {}),
      });
      setLogs(res.logs || []);
    } finally {
      setLoading(false);
    }
  }, [search, functionId, level]);

  useEffect(() => {
    functionService.list().then(setFunctions).catch(() => {});
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    if (!socket) return undefined;
    const onNewLogs = () => load();
    socket.on('logs:new', onNewLogs);
    return () => socket.off('logs:new', onNewLogs);
  }, [socket, load]);

  const exportJson = () => {
    const blob = new Blob([JSON.stringify(logs, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `isocloud-logs-${Date.now()}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const exportCsv = () => {
    const header = 'timestamp,level,executionId,function,status,message\n';
    const rows = logs
      .map((l) =>
        [
          l.timestamp,
          l.level,
          l.executionId,
          l.functionId?.name || '',
          l.status,
          `"${String(l.message || '').replace(/"/g, '""')}"`,
        ].join(',')
      )
      .join('\n');
    const blob = new Blob([header + rows], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `isocloud-logs-${Date.now()}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <Search className="absolute left-3 top-2.5 h-3.5 w-3.5 text-[#94A3B8]" />
            <input
              type="text"
              placeholder="Search message or execution ID..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="rounded-[6px] border border-[#E2E8F0] bg-white py-1.5 pl-8 pr-3 text-xs"
            />
          </div>

          <select
            aria-label="Filter by function"
            value={functionId}
            onChange={(e) => setFunctionId(e.target.value)}
            className="rounded-[6px] border border-[#E2E8F0] bg-white px-2.5 py-1.5 text-xs"
          >
            <option value="">All functions</option>
            {functions.map((f) => (
              <option key={f._id} value={f._id}>
                {f.name}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter by level"
            value={level}
            onChange={(e) => setLevel(e.target.value)}
            className="rounded-[6px] border border-[#E2E8F0] bg-white px-2.5 py-1.5 text-xs"
          >
            <option value="">All levels</option>
            <option value="INFO">INFO</option>
            <option value="DEBUG">DEBUG</option>
            <option value="WARN">WARN</option>
            <option value="ERROR">ERROR</option>
          </select>
        </div>

        <div className="flex gap-2">
          <Button variant="secondary" size="sm" onClick={exportJson} disabled={logs.length === 0}>
            <Download className="h-3.5 w-3.5" />
            Export JSON
          </Button>
          <Button variant="secondary" size="sm" onClick={exportCsv} disabled={logs.length === 0}>
            <Download className="h-3.5 w-3.5" />
            Export CSV
          </Button>
        </div>
      </div>

      {loading ? (
        <Loader label="Loading execution logs..." />
      ) : logs.length === 0 ? (
        <EmptyState
          icon={ScrollText}
          title="No execution logs"
          description="Logs captured from console.log and runtime errors appear here."
        />
      ) : (
        <div className="overflow-x-auto rounded-[8px] border border-[#E2E8F0] bg-white">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-[#E2E8F0] bg-[#F8FAFC] text-[#64748B]">
                <th className="px-3 py-2.5 font-medium">Timestamp</th>
                <th className="px-3 py-2.5 font-medium">Level</th>
                <th className="px-3 py-2.5 font-medium">Function</th>
                <th className="px-3 py-2.5 font-medium">Execution ID</th>
                <th className="px-3 py-2.5 font-medium">Message</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2E8F0] font-mono">
              {logs.map((log) => (
                <tr key={log._id} className="hover:bg-[#F8FAFC]">
                  <td className="whitespace-nowrap px-3 py-2 text-[#64748B]">
                    {formatDateTime(log.timestamp)}
                  </td>
                  <td className="px-3 py-2">
                    <Badge
                      variant={
                        log.level === 'ERROR'
                          ? 'error'
                          : log.level === 'WARN'
                            ? 'warning'
                            : 'neutral'
                      }
                    >
                      {log.level}
                    </Badge>
                  </td>
                  <td className="px-3 py-2 font-sans text-[#0F172A]">
                    {log.functionId?.name || '—'}
                  </td>
                  <td className="px-3 py-2 text-[#64748B]">{log.executionId.slice(0, 8)}</td>
                  <td className="px-3 py-2 text-[#0F172A]">{log.message}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
