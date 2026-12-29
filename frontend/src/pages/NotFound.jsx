import { Link } from 'react-router-dom';
import { Button } from '../components/common/Button.jsx';

export function NotFound() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-[#F8FAFC] px-4 text-center">
      <div className="text-4xl font-bold text-[#0F172A]">404</div>
      <p className="mt-2 text-sm text-[#64748B]">The page you requested does not exist.</p>
      <Link to="/dashboard" className="mt-5">
        <Button>Return to Dashboard</Button>
      </Link>
    </div>
  );
}
