export function Badge({ children, variant = 'neutral' }) {
  const styles = {
    neutral: 'bg-[#F1F5F9] text-[#475569] border-[#E2E8F0]',
    success: 'bg-green-50 text-[#16A34A] border-green-200',
    error: 'bg-red-50 text-[#DC2626] border-red-200',
    warning: 'bg-amber-50 text-[#D97706] border-amber-200',
    primary: 'bg-blue-50 text-[#2563EB] border-blue-200',
  };

  return (
    <span
      className={`inline-flex items-center rounded-[6px] border px-2 py-0.5 text-xs font-medium ${styles[variant] || styles.neutral}`}
    >
      {children}
    </span>
  );
}
