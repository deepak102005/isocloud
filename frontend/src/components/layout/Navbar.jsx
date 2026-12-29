import { Menu, LogOut, Wifi, WifiOff } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext.jsx';
import { useSocket } from '../../context/SocketContext.jsx';
import { Button } from '../common/Button.jsx';

export function Navbar({ onMenuClick, title = 'Dashboard' }) {
  const { user, tenant, logout } = useAuth();
  const { connected } = useSocket();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  return (
    <header className="flex h-16 shrink-0 items-center justify-between border-b border-[#E2E8F0] bg-white px-4 lg:px-6">
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={onMenuClick}
          className="rounded-[6px] border border-[#E2E8F0] p-1.5 text-[#64748B] hover:bg-[#F8FAFC] lg:hidden"
          aria-label="Open menu"
        >
          <Menu className="h-4 w-4" />
        </button>
        <h1 className="text-base font-semibold text-[#0F172A]">{title}</h1>
      </div>

      <div className="flex items-center gap-4">
        <div
          className="hidden items-center gap-1.5 rounded-[6px] border border-[#E2E8F0] bg-[#F8FAFC] px-2.5 py-1 text-xs text-[#64748B] sm:flex"
          title={connected ? 'Live telemetry connected' : 'Live telemetry disconnected'}
        >
          {connected ? (
            <Wifi className="h-3.5 w-3.5 text-[#16A34A]" />
          ) : (
            <WifiOff className="h-3.5 w-3.5 text-[#94A3B8]" />
          )}
          <span>{tenant?.slug || 'tenant'}</span>
        </div>

        <div className="hidden text-right sm:block">
          <div className="text-xs font-medium text-[#0F172A]">{user?.name}</div>
          <div className="text-[11px] text-[#64748B]">{user?.email}</div>
        </div>

        <Button variant="secondary" size="sm" onClick={handleLogout} aria-label="Logout">
          <LogOut className="h-3.5 w-3.5" />
          <span className="hidden sm:inline">Logout</span>
        </Button>
      </div>
    </header>
  );
}
