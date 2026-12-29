import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Eye, EyeOff } from 'lucide-react';
import toast from 'react-hot-toast';
import { useAuth } from '../context/AuthContext.jsx';
import { getErrorMessage } from '../services/api.js';
import { Input } from '../components/common/Input.jsx';
import { Button } from '../components/common/Button.jsx';

const registerSchema = z
  .object({
    name: z.string().min(2, 'Name must be at least 2 characters'),
    email: z.string().email('Enter a valid email address'),
    password: z.string().min(8, 'Password must be at least 8 characters'),
    confirmPassword: z.string(),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: 'Passwords do not match',
    path: ['confirmPassword'],
  });

export function Register() {
  const { register: registerAccount } = useAuth();
  const navigate = useNavigate();
  const [showPassword, setShowPassword] = useState(false);
  const [serverError, setServerError] = useState('');

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(registerSchema),
  });

  const onSubmit = async (values) => {
    setServerError('');
    try {
      await registerAccount({
        name: values.name,
        email: values.email,
        password: values.password,
      });
      toast.success('Workspace created');
      navigate('/dashboard');
    } catch (err) {
      setServerError(getErrorMessage(err, 'Registration failed'));
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-[#F8FAFC] px-4 py-8">
      <div className="w-full max-w-md rounded-[8px] border border-[#E2E8F0] bg-white p-6">
        <div className="mb-6">
          <Link to="/" className="inline-flex items-center gap-2">
            <img src="/favicon.svg" alt="IsoCloud" className="h-6 w-6" />
            <span className="text-base font-bold text-[#0F172A]">IsoCloud</span>
          </Link>
          <h1 className="mt-4 text-xl font-semibold text-[#0F172A]">Create developer account</h1>
          <p className="mt-1 text-sm text-[#64748B]">Provisions an isolated tenant workspace automatically.</p>
        </div>

        {serverError && (
          <div className="mb-4 rounded-[6px] border border-red-200 bg-red-50 px-3 py-2 text-xs text-[#DC2626]">
            {serverError}
          </div>
        )}

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
          <Input
            label="Full Name"
            placeholder="Alex Rivera"
            error={errors.name?.message}
            {...register('name')}
          />

          <Input
            label="Email"
            type="email"
            placeholder="alex@example.com"
            error={errors.email?.message}
            {...register('email')}
          />

          <div className="relative">
            <Input
              label="Password"
              type={showPassword ? 'text' : 'password'}
              placeholder="At least 8 characters"
              error={errors.password?.message}
              {...register('password')}
            />
            <button
              type="button"
              onClick={() => setShowPassword((v) => !v)}
              aria-label={showPassword ? 'Hide password' : 'Show password'}
              className="absolute right-2.5 top-[31px] text-[#64748B] hover:text-[#0F172A]"
            >
              {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>

          <Input
            label="Confirm Password"
            type={showPassword ? 'text' : 'password'}
            placeholder="Repeat password"
            error={errors.confirmPassword?.message}
            {...register('confirmPassword')}
          />

          <Button type="submit" className="w-full" disabled={isSubmitting}>
            {isSubmitting ? 'Creating account...' : 'Create Account'}
          </Button>
        </form>

        <p className="mt-5 text-center text-xs text-[#64748B]">
          Already registered?{' '}
          <Link to="/login" className="font-medium text-[#2563EB] hover:underline">
            Sign in
          </Link>
        </p>
      </div>
    </div>
  );
}
