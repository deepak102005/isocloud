import { NavLink } from 'react-router-dom';
import {
  LayoutDashboard,
  Code2,
  Rocket,
  Activity,
  ScrollText,
  Gauge,
  Database,
  KeyRound,
  Settings,
  X,
} from 'lucide-react';

const NAV_ITEMS = [
  { to: '/dashboard', label: 'Overview', icon: LayoutDashboard },
  { to: '/functions', label: 'Functions', icon: Code2 },
  { to: '/deployments', label: 'Deployments', icon: Rocket },
  { to: '/monitoring', label: 'Monitoring', icon: Activity },
  { to: '/logs', label: 'Execution Logs', icon: ScrollText },
  { to: '/stress-test', label: 'Stress Testing', icon: Gauge },
  { to: '/kv', label: 'KV Storage', icon: Database },
  { to: '/secrets', label: 'Secrets', icon: KeyRound },
  { to: '/settings', label: 'Settings', icon: Settings },
];

export function Sidebar({ open, onClose }) {
  return (
    <>
      {open && (
        <div
          className="fixed inset-0 z-30 bg-slate-900/30 lg:hidden"
          onClick={onClose}
          aria-hidden="true"
        />
      )}
      <aside
        className={`fixed inset-y-0 left-0 z-40 flex w-[230px] flex-col border-r border-[#E2E8F0] bg-white transition-transform lg:static lg:translate-x-0 ${
          open ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="flex h-16 items-center justify-between border-b border-[#E2E8F0] px-4">
          <NavLink to="/dashboard" className="flex items-center gap-2.5">
            <img src="/favicon.svg" alt="IsoCloud" className="h-7 w-7" />
            <span className="text-base font-bold tracking-tight text-[#0F172A]">IsoCloud</span>
          </NavLink>
          <button
            type="button"
            onClick={onClose}
            className="rounded p-1 text-[#64748B] hover:bg-[#F1F5F9] lg:hidden"
            aria-label="Close navigation"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-4" aria-label="Main Navigation">
          {NAV_ITEMS.map(({ to, label, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              onClick={onClose}
              className={({ isActive }) =>
                `flex items-center gap-2.5 rounded-[6px] px-3 py-2 text-sm font-medium transition-colors ${
                  isActive
                    ? 'bg-blue-50 text-[#2563EB]'
                    : 'text-[#64748B] hover:bg-[#F8FAFC] hover:text-[#0F172A]'
                }`
              }
            >
              <Icon className="h-4 w-4 shrink-0" />
              <span>{label}</span>
            </NavLink>
          ))}
        </nav>

        <div className="border-t border-[#E2E8F0] px-4 py-3 text-xs text-[#64748B]">
          <div>V8 Isolate Runtime</div>
          <div className="mt-0.5 text-[11px] text-[#94A3B8]">Dev Mode · 64 MB / 500 ms</div>
        </div>
      </aside>
    </>
  );
}
