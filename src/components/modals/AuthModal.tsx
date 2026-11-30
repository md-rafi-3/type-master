import React, { useState } from 'react';
import { Check, KeyRound, Mail, ShieldCheck, User } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { Button, Dialog, Input } from '../ui/primitives';

export const AuthModal: React.FC = () => {
  const {
    account,
    authModalOpen,
    authModalMode,
    closeAuthModal,
    openAuthModal,
    login,
    register,
    showToast,
  } = useApp();

  const [emailOrUsername, setEmailOrUsername] = useState('');
  const [email, setEmail] = useState('');
  const [username, setUsername] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [password, setPassword] = useState('');
  const [migrateGuest, setMigrateGuest] = useState(true);
  const [resetCode, setResetCode] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [resetCodePreview, setResetCodePreview] = useState<string | null>(null);
  const [resetStep, setResetStep] = useState<'request' | 'confirm'>('request');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const hasGuestProgress =
    account.isGuest &&
    (account.progress.xp > 0 ||
      account.progress.totalSessions > 0 ||
      Object.keys(account.progress.missionCompletions).length > 0);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      await login(emailOrUsername, password);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Sign-in failed');
    } finally {
      setLoading(false);
    }
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      await register({
        email,
        password,
        username: username || email.split('@')[0],
        displayName: displayName || username || email.split('@')[0],
        migrateGuest: hasGuestProgress && migrateGuest,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Registration failed');
    } finally {
      setLoading(false);
    }
  };

  const handleRequestReset = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await fetch('/api/auth/forgot-password', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Requested-With': 'XMLHttpRequest',
        },
        body: JSON.stringify({ email }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Request failed');
      setResetCodePreview(data.resetCodePreview || null);
      setResetStep('confirm');
      showToast('Password reset code generated.', 'info');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to request reset');
    } finally {
      setLoading(false);
    }
  };

  const handleConfirmReset = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await fetch('/api/auth/reset-password', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Requested-With': 'XMLHttpRequest',
        },
        body: JSON.stringify({ email, code: resetCode, newPassword }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Reset failed');
      showToast('Password reset successfully. Sign in with your new password.', 'success');
      setResetStep('request');
      openAuthModal('login');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to reset password');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog
      open={authModalOpen}
      onClose={closeAuthModal}
      title={
        authModalMode === 'login'
          ? 'Sign In to KeyMaster'
          : authModalMode === 'register'
          ? 'Create Your KeyMaster Account'
          : 'Reset Your Password'
      }
      description={
        authModalMode === 'login'
          ? 'Sync your typing roadmap, custom keyboards, themes, and stats.'
          : authModalMode === 'register'
          ? 'Save your progress across sessions and compete on public leaderboards.'
          : 'Recover access to your KeyMaster profile.'
      }
    >
      {error && (
        <div className="mb-4 rounded-lg border border-rose-500/40 bg-rose-500/10 px-3.5 py-2.5 text-sm text-rose-300">
          {error}
        </div>
      )}

      {authModalMode === 'login' && (
        <form onSubmit={handleLogin} className="space-y-4">
          <div className="space-y-1.5">
            <label className="text-xs font-medium text-[var(--km-text-muted)]">
              Email or Username
            </label>
            <div className="relative">
              <Mail className="w-4 h-4 absolute left-3 top-3 text-[var(--km-text-muted)]" />
              <Input
                required
                value={emailOrUsername}
                onChange={(e) => setEmailOrUsername(e.target.value)}
                placeholder="you@example.com"
                className="pl-9"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-medium text-[var(--km-text-muted)]">Password</label>
            <div className="relative">
              <KeyRound className="w-4 h-4 absolute left-3 top-3 text-[var(--km-text-muted)]" />
              <Input
                required
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="pl-9"
              />
            </div>
          </div>

          <div className="flex items-center justify-between text-xs">
            <button
              type="button"
              onClick={() => {
                setError(null);
                openAuthModal('forgot');
              }}
              className="text-cyan-400 hover:underline cursor-pointer"
            >
              Forgot password?
            </button>
            <button
              type="button"
              onClick={() => {
                setError(null);
                openAuthModal('register');
              }}
              className="text-[var(--km-text-muted)] hover:text-[var(--km-text)] cursor-pointer"
            >
              Need an account? Create one
            </button>
          </div>

          <Button type="submit" disabled={loading} className="w-full">
            {loading ? 'Signing in...' : 'Sign In'}
          </Button>
        </form>
      )}

      {authModalMode === 'register' && (
        <form onSubmit={handleRegister} className="space-y-3.5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-[var(--km-text-muted)]">Username</label>
              <div className="relative">
                <User className="w-4 h-4 absolute left-3 top-3 text-[var(--km-text-muted)]" />
                <Input
                  required
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="velocity_pro"
                  className="pl-9"
                />
              </div>
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-[var(--km-text-muted)]">Display Name</label>
              <Input
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                placeholder="Alex Morgan"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-medium text-[var(--km-text-muted)]">Email</label>
            <Input
              required
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="alex@example.com"
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-medium text-[var(--km-text-muted)]">
              Password (minimum 6 characters)
            </label>
            <Input
              required
              minLength={6}
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
            />
          </div>

          {hasGuestProgress && (
            <label
              className="flex items-start gap-2.5 rounded-lg border p-3 text-xs cursor-pointer"
              style={{
                backgroundColor: 'var(--km-surface-alt)',
                borderColor: 'var(--km-border)',
              }}
            >
              <input
                type="checkbox"
                checked={migrateGuest}
                onChange={(e) => setMigrateGuest(e.target.checked)}
                className="mt-0.5 accent-cyan-400"
              />
              <span>
                <strong className="block text-[var(--km-text)]">
                  Migrate guest progress ({account.progress.xp} XP · {account.progress.totalSessions} sessions)
                </strong>
                <span className="text-[var(--km-text-muted)]">
                  Transfer your unlocked keys, completed missions, and custom presets into this account.
                </span>
              </span>
            </label>
          )}

          <div className="flex items-center justify-between text-xs pt-1">
            <button
              type="button"
              onClick={() => {
                setError(null);
                openAuthModal('login');
              }}
              className="text-cyan-400 hover:underline cursor-pointer"
            >
              Already registered? Sign in
            </button>
          </div>

          <Button type="submit" disabled={loading} className="w-full">
            {loading ? 'Creating account...' : 'Create Account'}
          </Button>
        </form>
      )}

      {authModalMode === 'forgot' && (
        <div className="space-y-4">
          {resetStep === 'request' ? (
            <form onSubmit={handleRequestReset} className="space-y-4">
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-[var(--km-text-muted)]">
                  Account Email
                </label>
                <Input
                  required
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                />
              </div>
              <Button type="submit" disabled={loading} className="w-full">
                {loading ? 'Generating code...' : 'Send Reset Code'}
              </Button>
            </form>
          ) : (
            <form onSubmit={handleConfirmReset} className="space-y-4">
              {resetCodePreview && (
                <div className="rounded-lg border border-cyan-500/30 bg-cyan-500/10 p-3 text-xs text-cyan-200 flex items-center gap-2">
                  <ShieldCheck className="w-4 h-4 shrink-0" />
                  <span>
                    Verification code: <strong className="font-mono-km">{resetCodePreview}</strong>
                  </span>
                </div>
              )}
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-[var(--km-text-muted)]">6-Digit Code</label>
                <Input
                  required
                  value={resetCode}
                  onChange={(e) => setResetCode(e.target.value)}
                  placeholder="123456"
                />
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-[var(--km-text-muted)]">New Password</label>
                <Input
                  required
                  minLength={6}
                  type="password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="••••••••"
                />
              </div>
              <Button type="submit" disabled={loading} className="w-full">
                <Check className="w-4 h-4" />
                {loading ? 'Updating...' : 'Reset Password'}
              </Button>
            </form>
          )}
          <button
            type="button"
            onClick={() => openAuthModal('login')}
            className="text-xs text-[var(--km-text-muted)] hover:text-[var(--km-text)] cursor-pointer"
          >
            Back to Sign In
          </button>
        </div>
      )}
    </Dialog>
  );
};
