export function EmptyState({ icon: Icon, title, description, action }) {
  return (
    <div className="flex flex-col items-center justify-center rounded-[8px] border border-dashed border-[#E2E8F0] bg-white px-6 py-12 text-center">
      {Icon && (
        <div className="mb-3 rounded-[8px] border border-[#E2E8F0] bg-[#F8FAFC] p-3 text-[#64748B]">
          <Icon className="h-5 w-5" />
        </div>
      )}
      <h4 className="text-sm font-semibold text-[#0F172A]">{title}</h4>
      {description && <p className="mt-1 max-w-sm text-xs text-[#64748B]">{description}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}
