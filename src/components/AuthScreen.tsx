import { useState, type FormEvent } from 'react';
import { CalendarCheck, Loader2, Mail, Lock, User as UserIcon, Building2 } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';

export default function AuthScreen() {
  const { signIn, signUp } = useAuth();
  const [mode, setMode] = useState<'signin' | 'signup'>('signin');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setNotice(null);
    setBusy(true);
    if (mode === 'signin') {
      const { error: err } = await signIn(email, password);
      if (err) setError(err);
    } else {
      const { error: err } = await signUp(email, password, fullName);
      if (err) {
        setError(err);
      } else {
        setNotice('Account created. You can sign in now.');
        setMode('signin');
      }
    }
    setBusy(false);
  }

  const inputClasses =
    'w-full rounded-lg border border-slate-300 bg-white py-2.5 pl-10 pr-3 text-sm text-slate-900 placeholder-slate-400 focus:border-teal-500 focus:outline-none focus:ring-2 focus:ring-teal-500/20 transition';

  return (
    <div className="min-h-screen flex bg-slate-50">
      {/* Brand panel */}
      <div className="hidden lg:flex lg:w-1/2 flex-col justify-between bg-teal-900 p-12 relative overflow-hidden">
        <div className="absolute -top-24 -right-24 w-96 h-96 rounded-full bg-teal-800/60 blur-3xl" />
        <div className="absolute bottom-0 left-0 w-72 h-72 rounded-full bg-teal-700/40 blur-3xl translate-y-1/3" />
        <div className="flex items-center gap-3 relative">
          <div className="w-11 h-11 rounded-xl bg-white/10 flex items-center justify-center">
            <Building2 className="w-6 h-6 text-teal-100" />
          </div>
          <span className="text-white text-lg font-semibold tracking-tight">OfficeHub</span>
        </div>
        <div className="relative">
          <h1 className="text-4xl font-bold text-white leading-tight tracking-tight">
            Daily management,
            <br />
            made simple.
          </h1>
          <p className="mt-4 text-teal-200/90 max-w-md leading-relaxed">
            Mark your attendance in one tap and record your work progress every day — all in one clean place.
          </p>
          <div className="mt-10 space-y-4">
            {[
              'One-tap daily attendance with check-in / check-out',
              'Log tasks, hours and blockers in seconds',
              'A private record of your last 30 days',
            ].map((line) => (
              <div key={line} className="flex items-center gap-3">
                <span className="w-1.5 h-1.5 rounded-full bg-teal-300" />
                <span className="text-teal-100 text-sm">{line}</span>
              </div>
            ))}
          </div>
        </div>
        <p className="text-teal-300/60 text-sm relative">© 2026 OfficeHub</p>
      </div>

      {/* Form panel */}
      <div className="w-full lg:w-1/2 flex items-center justify-center p-6">
        <div className="w-full max-w-md">
          <div className="lg:hidden flex items-center gap-3 mb-8">
            <div className="w-10 h-10 rounded-xl bg-teal-700 flex items-center justify-center">
              <Building2 className="w-5 h-5 text-white" />
            </div>
            <span className="text-slate-900 text-lg font-semibold">OfficeHub</span>
          </div>

          <h2 className="text-2xl font-bold text-slate-900 tracking-tight">
            {mode === 'signin' ? 'Welcome back' : 'Create your account'}
          </h2>
          <p className="mt-1.5 text-sm text-slate-500">
            {mode === 'signin'
              ? 'Sign in with your work email and password.'
              : 'Sign up with your work email to get started.'}
          </p>

          {notice && (
            <div className="mt-5 rounded-lg bg-teal-50 border border-teal-200 px-4 py-3 text-sm text-teal-800">
              {notice}
            </div>
          )}
          {error && (
            <div className="mt-5 rounded-lg bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-700">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            {mode === 'signup' && (
              <div className="relative">
                <UserIcon className="absolute left-3 top-1/2 -translate-y-1/2 w-4.5 h-4.5 text-slate-400" />
                <input
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Full name"
                  className={inputClasses}
                />
              </div>
            )}
            <div className="relative">
              <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
              <input
                type="email"
                required
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@company.com"
                className={inputClasses}
              />
            </div>
            <div className="relative">
              <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
              <input
                type="password"
                required
                minLength={6}
                autoComplete={mode === 'signin' ? 'current-password' : 'new-password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Password"
                className={inputClasses}
              />
            </div>

            <button
              type="submit"
              disabled={busy}
              className="w-full flex items-center justify-center gap-2 rounded-lg bg-teal-700 py-2.5 text-sm font-semibold text-white hover:bg-teal-800 focus:outline-none focus:ring-2 focus:ring-teal-600 focus:ring-offset-2 transition disabled:opacity-60 disabled:cursor-not-allowed"
            >
              {busy && <Loader2 className="w-4 h-4 animate-spin" />}
              {mode === 'signin' ? 'Sign in' : 'Create account'}
            </button>
          </form>

          <p className="mt-6 text-center text-sm text-slate-500">
            {mode === 'signin' ? "Don't have an account? " : 'Already have an account? '}
            <button
              type="button"
              onClick={() => {
                setMode(mode === 'signin' ? 'signup' : 'signin');
                setError(null);
                setNotice(null);
              }}
              className="font-semibold text-teal-700 hover:text-teal-800 transition"
            >
              {mode === 'signin' ? 'Sign up' : 'Sign in'}
            </button>
          </p>
        </div>
      </div>
    </div>
  );
}
