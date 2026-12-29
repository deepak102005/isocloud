export function MetricCard({ label, value, sublabel, icon: Icon }) {
  return (
    <div className="rounded-[8px] border border-[#E2E8F0] bg-white p-4">
      <div className="flex items-center justify-between">
        <span className="text-xs font-medium text-[#64748B]">{label}</span>
        {Icon && <Icon className="h-4 w-4 text-[#64748B]" />}
      </div>
      <div className="mt-2 text-2xl font-semibold text-[#0F172A]">{value}</div>
      {sublabel && <div className="mt-1 text-xs text-[#64748B]">{sublabel}</div>}
    </div>
  );
}
