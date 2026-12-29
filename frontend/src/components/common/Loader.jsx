import { Loader2 } from 'lucide-react';

export function Loader({ label = 'Loading...' }) {
  return (
    <div className="flex items-center gap-2 text-sm text-[#64748B]">
      <Loader2 className="h-4 w-4 animate-spin text-[#2563EB]" />
      <span>{label}</span>
    </div>
  );
}
