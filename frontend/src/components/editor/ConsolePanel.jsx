import { Terminal } from 'lucide-react';

export function ConsolePanel({ logs = [], error = null }) {
  return (
    <div className="rounded-[8px] border border-[#E2E8F0] bg-white">
      <div className="flex items-center gap-2 border-b border-[#E2E8F0] px-3 py-2 text-xs font-semibold text-[#0F172A]">
        <Terminal className="h-3.5 w-3.5 text-[#64748B]" />
        <span>Execution Console</span>
      </div>
      <div className="max-h-40 overflow-y-auto p-3 font-mono text-xs">
        {error && (
          <div className="mb-2 rounded border border-red-200 bg-red-50 px-2.5 py-1.5 text-[#DC2626]">
            [{error.code}] {error.message}
          </div>
        )}
        {logs.length === 0 && !error ? (
          <div className="text-[#94A3B8]">Run the function to see console output.</div>
        ) : (
          <div className="space-y-1">
            {logs.map((entry, idx) => (
              <div key={idx} className="flex gap-2">
                <span className="shrink-0 text-[#94A3B8]">[{entry.level}]</span>
                <span
                  className={
                    entry.level === 'ERROR'
                      ? 'text-[#DC2626]'
                      : entry.level === 'WARN'
                        ? 'text-[#D97706]'
                        : 'text-[#0F172A]'
                  }
                >
                  {entry.message}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
