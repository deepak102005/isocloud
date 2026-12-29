import { Send } from 'lucide-react';
import { Button } from '../common/Button.jsx';

export function RequestBuilder({
  method,
  onMethodChange,
  endpointUrl,
  headersText,
  onHeadersChange,
  bodyText,
  onBodyChange,
  onSend,
  sending,
}) {
  return (
    <div className="flex flex-col gap-3 rounded-[8px] border border-[#E2E8F0] bg-white p-3">
      <div className="text-xs font-semibold text-[#0F172A]">Request Builder</div>
      <div className="flex gap-2">
        <select
          aria-label="HTTP Method"
          value={method}
          onChange={(e) => onMethodChange(e.target.value)}
          className="rounded-[6px] border border-[#E2E8F0] bg-[#F8FAFC] px-2.5 py-1.5 text-xs font-medium text-[#0F172A]"
        >
          {['GET', 'POST', 'PUT', 'PATCH', 'DELETE'].map((m) => (
            <option key={m} value={m}>
              {m}
            </option>
          ))}
        </select>
        <input
          type="text"
          readOnly
          value={endpointUrl}
          aria-label="Request URL"
          className="min-w-0 flex-1 rounded-[6px] border border-[#E2E8F0] bg-[#F8FAFC] px-2.5 py-1.5 font-mono text-xs text-[#64748B]"
        />
        <Button size="sm" onClick={onSend} disabled={sending}>
          <Send className="h-3.5 w-3.5" />
          <span>{sending ? 'Sending...' : 'Send'}</span>
        </Button>
      </div>

      <div className="space-y-1">
        <label className="block text-[11px] font-medium text-[#64748B]">Headers (JSON)</label>
        <textarea
          rows={2}
          value={headersText}
          onChange={(e) => onHeadersChange(e.target.value)}
          className="w-full rounded-[6px] border border-[#E2E8F0] bg-[#F8FAFC] p-2 font-mono text-xs text-[#0F172A] focus:border-[#2563EB] focus:outline-none"
        />
      </div>

      <div className="space-y-1">
        <label className="block text-[11px] font-medium text-[#64748B]">Request Body (JSON)</label>
        <textarea
          rows={4}
          value={bodyText}
          onChange={(e) => onBodyChange(e.target.value)}
          className="w-full rounded-[6px] border border-[#E2E8F0] bg-[#F8FAFC] p-2 font-mono text-xs text-[#0F172A] focus:border-[#2563EB] focus:outline-none"
        />
      </div>
    </div>
  );
}
