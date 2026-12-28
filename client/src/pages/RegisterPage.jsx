import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AlertCircle, CheckCircle2, Sparkles } from 'lucide-react';
import { Logo } from '../components/common/Logo.jsx';
import { Input } from '../components/common/Input.jsx';
import { Button } from '../components/common/Button.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { getApiErrorMessage } from '../services/apiClient.js';

export function RegisterPage() {
  const { register } = useAuth();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    name: '',
    email: '',
    password: '',
    confirmPassword: '',
  });
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  function validateForm() {
    const next = {};
    if (form.name.trim().length < 2) {
      next.name = 'Name must be at least 2 characters.';
    }
    if (!form.email.trim()) {
      next.email = 'Email address is required.';
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) {
      next.email = 'Enter a valid email address.';
    }
    if (form.password.length < 8) {
      next.password = 'Password must be at least 8 characters.';
    } else if (!/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).+$/.test(form.password)) {
      next.password = 'Include uppercase, lowercase, and at least one number.';
    }
    if (form.confirmPassword !== form.password) {
      next.confirmPassword = 'Passwords do not match.';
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
      await register({
        name: form.name.trim(),
        email: form.email.trim(),
        password: form.password,
      });
      navigate('/dashboard', { replace: true });
    } catch (err) {
      setServerError(getApiErrorMessage(err, 'Could not create your account.'));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="min-h-screen bg-canvas grid grid-cols-1 lg:grid-cols-2">
      {/* signup form */}
      <div className="flex flex-col justify-center items-center px-6 py-10">
        <div className="animate-page-in w-full max-w-md space-y-6">
          <Link to="/" className="inline-block">
            <Logo size={36} showTagline />
          </Link>

          <div className="card-elevated rounded-3xl p-7 sm:p-8">
            <div className="mb-6">
              <h1 className="text-2xl font-extrabold tracking-tight text-[#212A31]">
                Create your account
              </h1>
              <p className="mt-1.5 text-sm text-[#647A80]">
                Launch your API testing and reliability workspace in seconds.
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
                label="Full name"
                type="text"
                name="name"
                autoComplete="name"
                placeholder="Aarav Mehta"
                value={form.name}
                onChange={(e) => setForm((prev) => ({ ...prev, name: e.target.value }))}
                error={errors.name}
              />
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
                autoComplete="new-password"
                placeholder="Min. 8 chars (A-z, 0-9)"
                value={form.password}
                onChange={(e) => setForm((prev) => ({ ...prev, password: e.target.value }))}
                error={errors.password}
                hint="Use uppercase, lowercase, and at least one number."
              />
              <Input
                label="Confirm password"
                type="password"
                name="confirmPassword"
                autoComplete="new-password"
                placeholder="Re-enter your password"
                value={form.confirmPassword}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, confirmPassword: e.target.value }))
                }
                error={errors.confirmPassword}
              />
              <Button type="submit" className="w-full mt-2" size="lg" loading={submitting}>
                Create account
              </Button>
            </form>

            <p className="mt-6 text-center text-xs text-[#647A80]">
              Already have an account?{' '}
              <Link to="/login" className="font-semibold text-[#124E66] hover:text-[#124E66]">
                Sign in
              </Link>
            </p>
          </div>
        </div>
      </div>

      {/* right side info */}
      <div className="hidden lg:flex relative overflow-hidden items-center justify-center p-12 border-l border-[#D3D9D4] bg-gradient-to-br from-[#124E66]/10 via-white to-[#D3D9D4]/45">
        <div className="grid-backdrop absolute inset-0 pointer-events-none" />
        <div className="animate-blob absolute top-10 left-12 h-72 w-72 rounded-full bg-[#748D92]/28 blur-3xl" />
        <div className="animate-blob absolute bottom-10 right-10 h-72 w-72 rounded-full bg-[#124E66]/18 blur-3xl" style={{ animationDelay: '3s' }} />

        <div className="relative max-w-md space-y-6">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-[#124E66]/25 bg-white px-3.5 py-1 text-xs font-semibold text-[#124E66] shadow-xs">
            <Sparkles className="h-3.5 w-3.5 text-[#748D92]" />
            Private developer workspace
          </span>
          <h2 className="text-3xl font-extrabold tracking-tight text-[#212A31] leading-tight">
            Built to feel crisp, fast, and reliable from day one.
          </h2>
          <ul className="space-y-3 text-sm text-[#2E3944]">
            {[
              'Organize unlimited saved API requests into collections',
              'Track 30-day execution history with masked secret headers',
              'Monitor endpoints with automated node-cron intervals',
              'Inspect transparent 0–100 Endpoint Reliability Scores',
            ].map((item) => (
              <li key={item} className="flex items-start gap-2.5">
                <CheckCircle2 className="h-4.5 w-4.5 text-emerald-600 shrink-0 mt-0.5" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}
