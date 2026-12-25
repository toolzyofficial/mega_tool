import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  Eye,
  EyeOff,
  Loader2,
  Lock,
  ShieldAlert,
  ShieldCheck,
  UserCheck,
} from 'lucide-react';
import { MegaToolsLogo } from '../../assets/logo';
import { FormField, inputClassName } from '../../components/common/FormField';
import { ThemeToggle } from '../../components/common/ThemeToggle';
import { useAppData } from '../../contexts/AppDataContext';
import { useTelegram } from '../../hooks/useTelegram';
import { backendIntegrationApi } from '../../services/api';
import { useToast } from '../../contexts/ToastContext';

export const AdminLoginPage: React.FC = () => {
  const { settings, setAdminSession } = useAppData();
  const { user } = useTelegram();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [username, setUsername] = useState('demo_admin');
  const [password, setPassword] = useState('demo-preview-only');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberSession, setRememberSession] = useState(true);
  const [loading, setLoading] = useState(false);
  const [tgChecking, setTgChecking] = useState(false);
  const [errors, setErrors] = useState<{ username?: string; password?: string; form?: string }>({});
  const [tgMessage, setTgMessage] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const nextErrors: { username?: string; password?: string } = {};

    if (!username.trim() || username.trim().length < 3) {
      nextErrors.username = 'Username must be at least 3 characters.';
    }
    if (!password || password.length < 6) {
      nextErrors.password = 'Password must be at least 6 characters.';
    }

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }

    setErrors({});
    setLoading(true);
    try {
      const res = await backendIntegrationApi.verifyAdminLogin(username.trim(), password);
      if (res.ok) {
        setAdminSession({
          isAuthenticated: true,
          username: username.trim(),
          authMethod: 'demo-credentials',
          rememberSession,
          loggedInAt: new Date().toISOString(),
          note: res.message,
        });
        showToast('Entered Admin Demo Workspace', 'info', res.message);
        navigate('/admin');
      }
    } catch {
      setErrors({ form: 'Unable to initialize demo admin session.' });
    } finally {
      setLoading(false);
    }
  };

  const handleTelegramIdCheck = async () => {
    setTgChecking(true);
    setTgMessage('');
    try {
      const res = await backendIntegrationApi.verifyTelegramAdminId(user.id);
      setTgMessage(res.message);
    } finally {
      setTgChecking(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-navy-950 flex flex-col justify-center p-4 sm:p-6">
      <div className="mx-auto w-full max-w-md space-y-5">
        <div className="flex items-center justify-between">
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 dark:text-slate-400 hover:text-brand-purple dark:hover:text-violet-300"
          >
            <ArrowLeft className="h-3.5 w-3.5" /> Back to User App
          </Link>
          <ThemeToggle />
        </div>

        <div className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-navy-850 p-6 sm:p-7 shadow-xl space-y-6">
          <div className="flex items-center gap-3">
            <MegaToolsLogo size="md" colorScheme={settings.logoColor} />
            <div>
              <h1 className="text-lg font-extrabold text-slate-900 dark:text-white">
                {settings.appName} Admin Portal
              </h1>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Frontend UI Preview • Backend Verification Required
              </p>
            </div>
          </div>

          <div className="rounded-2xl border border-amber-500/30 bg-amber-500/10 p-3.5 flex items-start gap-2.5 text-xs text-amber-800 dark:text-amber-200">
            <ShieldAlert className="h-4 w-4 text-amber-500 shrink-0 mt-0.5" />
            <span>
              <strong>Frontend Demo Mode:</strong> No real production authentication is active here.
              In production, credentials and Telegram <code className="font-mono">initData</code> must
              be verified server-side.
            </span>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4" noValidate>
            {errors.form && (
              <div className="rounded-xl bg-rose-500/10 p-3 text-xs font-medium text-rose-500">
                {errors.form}
              </div>
            )}

            <FormField label="Admin Username" htmlFor="admin-username" error={errors.username} required>
              <input
                id="admin-username"
                type="text"
                autoComplete="username"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="Enter username"
                className={inputClassName}
              />
            </FormField>

            <FormField label="Password" htmlFor="admin-password" error={errors.password} required>
              <div className="relative">
                <input
                  id="admin-password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter password"
                  className={`${inputClassName} pr-10`}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </FormField>

            <label className="flex items-center gap-2 text-xs font-medium text-slate-600 dark:text-slate-300 cursor-pointer">
              <input
                type="checkbox"
                checked={rememberSession}
                onChange={(e) => setRememberSession(e.target.checked)}
                className="rounded accent-brand-purple"
              />
              Remember demo session locally
            </label>

            <button
              type="submit"
              disabled={loading}
              className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-brand-purple to-brand-blue px-4 py-3 text-sm font-semibold text-white shadow-md hover:opacity-95 disabled:opacity-60"
            >
              {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Lock className="h-4 w-4" />}
              {loading ? 'Initializing Demo Session...' : 'Sign In (Demo Preview)'}
            </button>
          </form>

          {/* Telegram ID Admin Integration Readiness */}
          <div className="pt-4 border-t border-slate-200 dark:border-slate-800 space-y-3">
            <div className="flex items-center justify-between text-xs">
              <span className="font-bold text-slate-700 dark:text-slate-200 flex items-center gap-1.5">
                <UserCheck className="h-4 w-4 text-brand-blue" />
                Telegram ID Admin Auth (Integration Ready)
              </span>
              <span className="font-mono text-[11px] text-slate-400">ID: {user.id}</span>
            </div>

            <button
              type="button"
              onClick={handleTelegramIdCheck}
              disabled={tgChecking}
              className="w-full inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-navy-900 px-4 py-2.5 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-navy-800"
            >
              {tgChecking ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <ShieldCheck className="h-3.5 w-3.5 text-brand-purple" />
              )}
              Verify Telegram Admin ID ({user.id})
            </button>

            {tgMessage && (
              <p className="rounded-xl bg-slate-100 dark:bg-navy-900 p-3 text-[11px] text-slate-600 dark:text-slate-300 leading-relaxed">
                {tgMessage}
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
