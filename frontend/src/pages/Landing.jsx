import { Link } from 'react-router-dom';
import { Shield, Cpu, Activity, Layers, ArrowRight, Terminal } from 'lucide-react';
import { Button } from '../components/common/Button.jsx';

const FEATURES = [
  {
    icon: Cpu,
    title: 'V8 Isolate Execution',
    description:
      'Runs JavaScript and TypeScript inside isolated-vm V8 Isolates in restricted child-process workers instead of Node.js vm.',
  },
  {
    icon: Shield,
    title: 'Resource & Timeout Controls',
    description:
      'Configurable 64 MB isolate memory budget, 500 ms synchronous execution timeout, and 2,000 ms parent deadline enforcement.',
  },
  {
    icon: Activity,
    title: 'Real-Time Telemetry',
    description:
      'Persisted invocation metrics, bounded execution logs, and authenticated Socket.IO updates scoped per tenant.',
  },
  {
    icon: Layers,
    title: 'Multi-Tenant Isolation',
    description:
      'Tenant-scoped functions, immutable versioned deployments, KV storage, and AES-256-GCM encrypted secrets.',
  },
];

const STACK = [
  'React + Vite + Tailwind CSS',
  'Monaco Editor',
  'Node.js + Express.js',
  'isolated-vm (V8 Isolates)',
  'esbuild',
  'MongoDB + Mongoose',
  'Socket.IO',
  'Docker Compose',
];

export function Landing() {
  return (
    <div className="min-h-screen bg-[#F8FAFC] text-[#0F172A]">
      <header className="border-b border-[#E2E8F0] bg-white">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
          <Link to="/" className="flex items-center gap-2.5">
            <img src="/favicon.svg" alt="IsoCloud" className="h-7 w-7" />
            <span className="text-base font-bold">IsoCloud</span>
          </Link>
          <nav className="flex items-center gap-3">
            <a href="#features" className="hidden text-sm text-[#64748B] hover:text-[#0F172A] sm:inline">
              Features
            </a>
            <a href="#architecture" className="hidden text-sm text-[#64748B] hover:text-[#0F172A] sm:inline">
              Architecture
            </a>
            <Link to="/login">
              <Button variant="secondary" size="sm">Login</Button>
            </Link>
            <Link to="/register">
              <Button size="sm">Get Started</Button>
            </Link>
          </nav>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-14 sm:px-6">
        <section className="max-w-3xl">
          <div className="inline-flex items-center gap-2 rounded-[6px] border border-[#E2E8F0] bg-white px-3 py-1 text-xs font-medium text-[#64748B]">
            <Terminal className="h-3.5 w-3.5 text-[#2563EB]" />
            <span>Development-Stage Multi-Tenant FaaS Platform</span>
          </div>
          <h1 className="mt-4 text-3xl font-bold tracking-tight text-[#0F172A] sm:text-4xl">
            Deploy JavaScript Functions at the Edge
          </h1>
          <p className="mt-4 text-base leading-relaxed text-[#64748B]">
            IsoCloud is a serverless Function-as-a-Service platform inspired by Cloudflare Workers.
            Write, test, deploy, and monitor JavaScript and TypeScript functions inside V8 Isolates
            using <code className="rounded bg-[#E2E8F0]/60 px-1.5 py-0.5 text-xs text-[#0F172A]">isolated-vm</code> and restricted child-process workers.
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <Link to="/register">
              <Button size="lg">
                Get Started <ArrowRight className="h-4 w-4" />
              </Button>
            </Link>
            <Link to="/login">
              <Button variant="secondary" size="lg">Sign In</Button>
            </Link>
          </div>
        </section>

        <section id="features" className="mt-14 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {FEATURES.map(({ icon: Icon, title, description }) => (
            <div key={title} className="rounded-[8px] border border-[#E2E8F0] bg-white p-5">
              <div className="inline-flex rounded-[6px] border border-[#E2E8F0] bg-[#F8FAFC] p-2 text-[#2563EB]">
                <Icon className="h-4 w-4" />
              </div>
              <h2 className="mt-3 text-sm font-semibold text-[#0F172A]">{title}</h2>
              <p className="mt-1.5 text-xs leading-relaxed text-[#64748B]">{description}</p>
            </div>
          ))}
        </section>

        <section id="architecture" className="mt-12 rounded-[8px] border border-[#E2E8F0] bg-white p-6">
          <h2 className="text-base font-semibold text-[#0F172A]">Runtime Architecture</h2>
          <p className="mt-2 text-sm text-[#64748B]">
            Incoming requests pass through JWT tenant authentication and rate-limited API Gateway routing,
            compile via esbuild, enter a bounded execution queue, and run inside a separate child-process
            worker hosting a fresh V8 Isolate with strict memory and timeout limits.
          </p>
          <div className="mt-4 flex flex-wrap gap-2">
            {STACK.map((item) => (
              <span
                key={item}
                className="rounded-[6px] border border-[#E2E8F0] bg-[#F8FAFC] px-2.5 py-1 text-xs font-medium text-[#475569]"
              >
                {item}
              </span>
            ))}
          </div>
        </section>
      </main>

      <footer className="border-t border-[#E2E8F0] bg-white py-6">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2 px-4 text-xs text-[#64748B] sm:px-6">
          <span>IsoCloud · Development-stage platform pending full OS-level isolation verification</span>
          <span>MIT License</span>
        </div>
      </footer>
    </div>
  );
}
