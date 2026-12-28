import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Activity, AlertCircle, Gauge, ShieldCheck } from 'lucide-react';
import { Logo } from '../components/common/Logo.jsx';
import { Input } from '../components/common/Input.jsx';
import { Button } from '../components/common/Button.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { getApiErrorMessage } from '../services/apiClient.js';

export function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const redirectTo = location.state?.from?.pathname || '/dashboard';

  const [form, setForm] = useState({ email: '', password: '' });
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  function validateForm() {
    const next = {};
    if (!form.email.trim()) {
      next.email = 'Email address is required.';
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) {
      next.email = 'Enter a valid email address.';
    }
    if (!form.password) {
      next.password = 'Password is required.';
    }
    setErrors(next);
    return Object.keys(next).length === 0;
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setServerError('');
    if (!validateForm()) return;

    setSubmitting(true);
    try {
      await login({ email: form.email.trim(), password: form.password });
      navigate(redirectTo, { replace: true });
    } catch (err) {
      setServerError(getApiErrorMessage(err, 'Invalid email or password.'));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="min-h-screen bg-canvas grid grid-cols-1 lg:grid-cols-2">
      {/* login form */}
      <div className="flex flex-col justify-center items-center px-6 py-12">
        <div className="animate-page-in w-full max-w-md space-y-7">
          <Link to="/" className="inline-block">
            <Logo size={36} showTagline />
          </Link>

          <div className="card-elevated rounded-3xl p-7 sm:p-8">
            <div className="mb-6">
              <h1 className="text-2xl font-extrabold tracking-tight text-[#212A31]">
                Welcome back
              </h1>
              <p className="mt-1.5 text-sm text-[#647A80]">
                Sign in to access your workspace, collections, and monitors.
              </p>
            </div>

            {serverError && (
              <div className="mb-5 flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700">
                <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                <span>{serverError}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4" noValidate>
              <Input
                label="Email address"
                type="email"
                name="email"
                autoComplete="email"
                placeholder="developer@example.com"
                value={form.email}
                onChange={(e) => setForm((prev) => ({ ...prev, email: e.target.value }))}
                error={errors.email}
              />
              <Input
                label="Password"
                type="password"
                name="password"
                autoComplete="current-password"
                placeholder="Enter your password"
                value={form.password}
                onChange={(e) => setForm((prev) => ({ ...prev, password: e.target.value }))}
                error={errors.password}
              />
              <Button type="submit" className="w-full mt-2" size="lg" loading={submitting}>
                Sign in
              </Button>
            </form>

            <p className="mt-6 text-center text-xs text-[#647A80]">
              New to EndpointX?{' '}
              <Link to="/register" className="font-semibold text-[#124E66] hover:text-[#124E66]">
                Create an account
              </Link>
            </p>
          </div>
        </div>
      </div>

      {/* right side info */}
      <div className="hidden lg:flex relative overflow-hidden items-center justify-center p-12 border-l border-[#D3D9D4] bg-gradient-to-br from-[#D3D9D4]/45 via-white to-[#124E66]/10">
        <div className="grid-backdrop absolute inset-0 pointer-events-none" />
        <div className="animate-blob absolute -top-16 right-8 h-72 w-72 rounded-full bg-[#124E66]/18 blur-3xl" />
        <div className="animate-blob absolute bottom-8 left-8 h-72 w-72 rounded-full bg-[#748D92]/28 blur-3xl" style={{ animationDelay: '3s' }} />

        <div className="relative max-w-md space-y-6">
          <div className="relative h-24 w-24 flex items-center justify-center">
            <span className="animate-pulse-ring absolute inset-0 rounded-full border-2 border-[#124E66]/45" />
            <span className="animate-radar-spin absolute inset-2 rounded-full border border-dashed border-[#748D92]" />
            <Logo size={46} showText={false} />
          </div>

          <h2 className="text-3xl font-extrabold tracking-tight text-[#212A31] leading-tight">
            Test APIs safely. Watch reliability in real time.
          </h2>
          <p className="text-sm text-[#46575D] leading-relaxed">
            Your workspace runs behind an SSRF-hardened backend proxy with automatic header
            redaction and transparent 0–100 reliability scoring.
          </p>

          <div className="space-y-3 pt-2">
            {[
              { icon: ShieldCheck, text: 'httpOnly JWT cookie authentication', color: 'text-emerald-600 bg-emerald-50 border-emerald-100' },
              { icon: Activity, text: 'Scheduled node-cron availability monitoring', color: 'text-[#124E66] bg-[#124E66]/10 border-[#124E66]/15' },
              { icon: Gauge, text: 'Deterministic reliability & degradation alerts', color: 'text-[#124E66] bg-[#748D92]/15 border-[#748D92]/25' },
            ].map(({ icon: Icon, text, color }) => (
              <div
                key={text}
                className="flex items-center gap-3 rounded-xl border border-[#D3D9D4] bg-white/90 px-4 py-3 shadow-xs backdrop-blur-xs"
              >
                <span className={`flex h-8 w-8 items-center justify-center rounded-lg border ${color}`}>
                  <Icon className="h-4 w-4" />
                </span>
                <span className="text-xs font-semibold text-[#2E3944]">{text}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
