import { describe, it, expect, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { AuthProvider } from '../src/context/AuthContext.jsx';
import { FunctionProvider } from '../src/context/FunctionContext.jsx';
import { AppRoutes } from '../src/App.jsx';
import { Login } from '../src/pages/Login.jsx';
import { ResponseViewer } from '../src/components/testing/ResponseViewer.jsx';

describe('IsoCloud Frontend', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('renders the Landing page with key platform heading', () => {
    render(
      <MemoryRouter initialEntries={['/']}>
        <AuthProvider>
          <FunctionProvider>
            <AppRoutes />
          </FunctionProvider>
        </AuthProvider>
      </MemoryRouter>
    );
    expect(screen.getByText(/Deploy JavaScript Functions at the Edge/i)).toBeInTheDocument();
    expect(screen.getByText(/Development-Stage Multi-Tenant FaaS Platform/i)).toBeInTheDocument();
  });

  it('redirects unauthenticated users from /dashboard to /login', async () => {
    render(
      <MemoryRouter initialEntries={['/dashboard']}>
        <AuthProvider>
          <FunctionProvider>
            <AppRoutes />
          </FunctionProvider>
        </AuthProvider>
      </MemoryRouter>
    );
    expect(await screen.findByText(/Sign in to your account/i)).toBeInTheDocument();
  });

  it('validates login form inputs before submission', async () => {
    render(
      <MemoryRouter>
        <AuthProvider>
          <Login />
        </AuthProvider>
      </MemoryRouter>
    );
    fireEvent.click(screen.getByRole('button', { name: /Sign In/i }));
    expect(await screen.findByText(/Enter a valid email address/i)).toBeInTheDocument();
    expect(await screen.findByText(/Password is required/i)).toBeInTheDocument();
  });

  it('renders execution response and runtime metrics in ResponseViewer', () => {
    render(
      <ResponseViewer
        result={{
          success: true,
          response: { status: 200, body: { ok: true } },
          metrics: { executionTimeMs: 1.42, initializationTimeMs: 2.1, heapMemoryBytes: 1048576 },
        }}
      />
    );
    expect(screen.getByText(/HTTP 200/i)).toBeInTheDocument();
    expect(screen.getByText(/1.42 ms/i)).toBeInTheDocument();
    expect(screen.getByText(/1.00 MB/i)).toBeInTheDocument();
  });
});
