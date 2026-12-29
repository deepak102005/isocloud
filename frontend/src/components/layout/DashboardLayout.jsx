import { useState } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { Sidebar } from './Sidebar.jsx';
import { Navbar } from './Navbar.jsx';
import { Footer } from './Footer.jsx';

const ROUTE_TITLES = {
  '/dashboard': 'Overview',
  '/functions': 'Functions',
  '/deployments': 'Deployments',
  '/monitoring': 'Monitoring',
  '/logs': 'Execution Logs',
  '/stress-test': 'Stress Testing',
  '/kv': 'KV Storage',
  '/secrets': 'Secrets',
  '/settings': 'Settings',
};

export function DashboardLayout() {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const { pathname } = useLocation();
  const title =
    ROUTE_TITLES[pathname] ||
    (pathname.startsWith('/functions/') ? 'Function Editor' : 'IsoCloud');

  return (
    <div className="flex min-h-screen bg-[#F8FAFC]">
      <Sidebar open={sidebarOpen} onClose={() => setSidebarOpen(false)} />
      <div className="flex min-w-0 flex-1 flex-col">
        <Navbar title={title} onMenuClick={() => setSidebarOpen(true)} />
        <main className="flex-1 p-4 lg:p-6">
          <Outlet />
        </main>
        <Footer />
      </div>
    </div>
  );
}
