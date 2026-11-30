import React, { useState } from 'react';
import {
  CheckCircle2,
  Download,
  KeyRound,
  Shield,
  Trash2,
  Upload,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { ALL_TYPING_KEYS, MISSIONS } from '../../data/missions';
import { cn } from '../../lib/utils';
import { Button, Card, Dialog, Input, Switch, Textarea } from '../ui/primitives';

export const ProfileView: React.FC = () => {
  const {
    account,
    openAuthModal,
    updateProfile,
    uploadAvatar,
    verifyEmail,
    changePassword,
    exportRecords,
    deleteAccount,
    showToast,
  } = useApp();

  const [displayName, setDisplayName] = useState(account.profile.displayName);
  const [username, setUsername] = useState(account.profile.username);
  const [bio, setBio] = useState(account.profile.bio);
  const [verifyCode, setVerifyCode] = useState('');
  const [currentPw, setCurrentPw] = useState('');
  const [newPw, setNewPw] = useState('');
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [saving, setSaving] = useState(false);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await updateProfile({ displayName, username, bio });
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to update profile', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleAvatarFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!['image/png', 'image/jpeg', 'image/webp'].includes(file.type)) {
      showToast('Please select a PNG, JPEG, or WebP image.', 'error');
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      showToast('Image must be 2 MB or smaller.', 'error');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        void uploadAvatar(reader.result).catch((err) =>
          showToast(err instanceof Error ? err.message : 'Avatar upload failed', 'error')
        );
      }
    };
    reader.readAsDataURL(file);
  };

  const handleVerifyEmail = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await verifyEmail(verifyCode);
      setVerifyCode('');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Verification failed', 'error');
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await changePassword(currentPw, newPw);
      setCurrentPw('');
      setNewPw('');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Password change failed', 'error');
    }
  };

  const unlockedSet = new Set(account.progress.unlockedKeys.map((k) => k.toUpperCase()));
  const completedMissions = Object.values(account.progress.missionCompletions);
  const totalMinutes = Math.round(account.progress.totalPracticeSeconds / 60);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight">My Profile</h1>
          <p className="text-sm text-[var(--km-text-muted)] mt-1">
            Manage your identity, privacy, unlocked keys, typing history, and account security.
          </p>
        </div>
        <div className="flex items-center gap-2.5">
          <Button variant="secondary" size="sm" onClick={exportRecords}>
            <Download className="w-4 h-4" />
            Export Records
          </Button>
          {account.isGuest && (
            <Button size="sm" onClick={() => openAuthModal('register')}>
              Create Cloud Account
            </Button>
          )}
        </div>
      </div>

      {/* Top Profile Header + Stats */}
      <Card className="p-5 sm:p-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="flex items-center gap-4">
            <div className="relative">
              <img
                src={account.profile.avatarUrl}
                alt={account.profile.displayName}
                referrerPolicy="no-referrer"
                className="h-20 w-20 rounded-2xl object-cover border"
                style={{ borderColor: 'var(--km-border)' }}
              />
              <label
                className="absolute -bottom-1.5 -right-1.5 h-7 w-7 rounded-lg border flex items-center justify-center cursor-pointer hover:brightness-110"
                style={{ backgroundColor: 'var(--km-surface-alt)', borderColor: 'var(--km-border)' }}
                title="Upload profile picture"
              >
                <Upload className="w-3.5 h-3.5 text-cyan-400" />
                <input type="file" accept="image/png,image/jpeg,image/webp" className="hidden" onChange={handleAvatarFile} />
              </label>
            </div>
            <div>
              <h2 className="font-display text-xl font-bold">{account.profile.displayName}</h2>
              <div className="text-xs text-[var(--km-text-muted)] flex flex-wrap items-center gap-2 mt-0.5">
                <span>@{account.profile.username}</span>
                <span aria-hidden="true">·</span>
                <span className="capitalize">{account.profile.learningLevel}</span>
                <span aria-hidden="true">·</span>
                <span>{account.progress.rank}</span>
                <span aria-hidden="true">·</span>
                <span>Joined {account.profile.createdAt.slice(0, 10)}</span>
              </div>
              <p className="text-xs text-[var(--km-text-muted)] mt-2 max-w-md">{account.profile.bio}</p>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-center">
            <div className="rounded-xl border px-3 py-2.5" style={{ borderColor: 'var(--km-border)', backgroundColor: 'var(--km-surface-alt)' }}>
              <div className="font-mono-km text-lg font-bold text-cyan-400">{account.progress.bestWpm}</div>
              <div className="text-[11px] text-[var(--km-text-muted)]">Best WPM</div>
            </div>
            <div className="rounded-xl border px-3 py-2.5" style={{ borderColor: 'var(--km-border)', backgroundColor: 'var(--km-surface-alt)' }}>
              <div className="font-mono-km text-lg font-bold text-emerald-400">{account.progress.bestAccuracy}%</div>
              <div className="text-[11px] text-[var(--km-text-muted)]">Best Acc</div>
            </div>
            <div className="rounded-xl border px-3 py-2.5" style={{ borderColor: 'var(--km-border)', backgroundColor: 'var(--km-surface-alt)' }}>
              <div className="font-mono-km text-lg font-bold">{account.progress.xp.toLocaleString()}</div>
              <div className="text-[11px] text-[var(--km-text-muted)]">Total XP</div>
            </div>
            <div className="rounded-xl border px-3 py-2.5" style={{ borderColor: 'var(--km-border)', backgroundColor: 'var(--km-surface-alt)' }}>
              <div className="font-mono-km text-lg font-bold">{totalMinutes}m</div>
              <div className="text-[11px] text-[var(--km-text-muted)]">Practice Time</div>
            </div>
          </div>
        </div>
      </Card>

      {/* Edit Profile & Visibility + Security */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <Card className="lg:col-span-6 p-5">
          <form onSubmit={handleSaveProfile} className="space-y-4">
            <h3 className="font-display text-base font-semibold">Edit Profile Information</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="text-xs text-[var(--km-text-muted)]">Display Name</label>
                <Input value={displayName} onChange={(e) => setDisplayName(e.target.value)} />
              </div>
              <div className="space-y-1">
                <label className="text-xs text-[var(--km-text-muted)]">Username</label>
                <Input value={username} onChange={(e) => setUsername(e.target.value)} />
              </div>
            </div>
            <div className="space-y-1">
              <label className="text-xs text-[var(--km-text-muted)]">Bio</label>
              <Textarea value={bio} onChange={(e) => setBio(e.target.value)} />
            </div>

            {!account.isGuest && (
              <div className="space-y-3 pt-2 border-t" style={{ borderColor: 'var(--km-border)' }}>
                <div className="flex items-center justify-between text-xs">
                  <div>
                    <div className="font-medium text-sm">Public Profile</div>
                    <div className="text-[var(--km-text-muted)]">Allow your display name and WPM on leaderboards</div>
                  </div>
                  <Switch
                    checked={account.profile.isPublic}
                    onCheckedChange={(v) => void updateProfile({ isPublic: v })}
                    label="Public profile"
                  />
                </div>
                <div className="flex items-center justify-between text-xs">
                  <div>
                    <div className="font-medium text-sm">Leaderboard Participation</div>
                    <div className="text-[var(--km-text-muted)]">Include verified &amp; practice scores in rankings</div>
                  </div>
                  <Switch
                    checked={account.profile.leaderboardOptIn}
                    onCheckedChange={(v) => void updateProfile({ leaderboardOptIn: v })}
                    label="Leaderboard opt-in"
                  />
                </div>
              </div>
            )}

            <Button type="submit" disabled={saving}>
              {saving ? 'Saving...' : 'Save Profile'}
            </Button>
          </form>
        </Card>

        <Card className="lg:col-span-6 p-5 space-y-5">
          <div className="flex items-center justify-between">
            <h3 className="font-display text-base font-semibold">Account Security &amp; Verification</h3>
            {account.profile.emailVerified ? (
              <span className="inline-flex items-center gap-1 text-xs text-emerald-400">
                <CheckCircle2 className="w-3.5 h-3.5" /> Email Verified
              </span>
            ) : (
              <span className="text-xs text-[var(--km-text-muted)]">
                {account.isGuest ? 'Guest Mode' : 'Email Unverified'}
              </span>
            )}
          </div>

          {account.isGuest ? (
            <div className="space-y-3 text-xs text-[var(--km-text-muted)]">
              <p>
                You are currently exploring in Guest Mode. All progress is stored safely in this browser. Register an account to synchronize across sessions, upload avatars to the server, and join the leaderboard.
              </p>
              <div className="flex gap-2">
                <Button size="sm" onClick={() => openAuthModal('register')}>Register &amp; Migrate Progress</Button>
                <Button size="sm" variant="secondary" onClick={() => openAuthModal('login')}>Sign In</Button>
              </div>
            </div>
          ) : (
            <>
              {!account.profile.emailVerified && (
                <form onSubmit={handleVerifyEmail} className="space-y-2 pb-4 border-b" style={{ borderColor: 'var(--km-border)' }}>
                  <label className="text-xs text-[var(--km-text-muted)] block">
                    Verify Email ({account.profile.email})
                  </label>
                  <div className="flex gap-2">
                    <Input
                      value={verifyCode}
                      onChange={(e) => setVerifyCode(e.target.value)}
                      placeholder="6-digit verification code"
                    />
                    <Button type="submit" size="sm" variant="secondary">Verify</Button>
                  </div>
                </form>
              )}

              <form onSubmit={handleChangePassword} className="space-y-3">
                <div className="flex items-center gap-2 text-xs font-medium text-[var(--km-text-muted)]">
                  <Shield className="w-3.5 h-3.5 text-cyan-400" />
                  Change Password
                </div>
                <Input
                  type="password"
                  required
                  value={currentPw}
                  onChange={(e) => setCurrentPw(e.target.value)}
                  placeholder="Current password"
                />
                <Input
                  type="password"
                  required
                  minLength={6}
                  value={newPw}
                  onChange={(e) => setNewPw(e.target.value)}
                  placeholder="New password (min 6 chars)"
                />
                <Button type="submit" size="sm" variant="secondary">Update Password</Button>
              </form>

              <div className="pt-3 border-t flex items-center justify-between" style={{ borderColor: 'var(--km-border)' }}>
                <span className="text-xs text-[var(--km-text-muted)]">Permanently delete account and history</span>
                <Button variant="danger" size="sm" onClick={() => setDeleteDialogOpen(true)}>
                  <Trash2 className="w-3.5 h-3.5" />
                  Delete Account
                </Button>
              </div>
            </>
          )}
        </Card>
      </div>

      {/* Unlocked Keys Grid */}
      <Card className="p-5 space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <KeyRound className="w-4 h-4 text-cyan-400" />
            <h3 className="font-display text-base font-semibold">Unlocked Keyboard Keys</h3>
          </div>
          <span className="font-mono-km text-xs text-[var(--km-text-muted)]">
            {account.progress.unlockedKeys.length} keys unlocked
          </span>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {ALL_TYPING_KEYS.map((k) => {
            const unlocked = unlockedSet.has(k);
            return (
              <span
                key={k}
                style={{
                  borderColor: unlocked ? 'var(--km-primary)' : 'var(--km-border)',
                  backgroundColor: unlocked ? 'var(--km-surface-alt)' : 'transparent',
                }}
                className={cn(
                  'font-mono-km h-8 w-8 rounded-md border flex items-center justify-center text-xs font-semibold',
                  unlocked ? 'text-cyan-300' : 'text-[var(--km-text-muted)] opacity-40'
                )}
              >
                {k}
              </span>
            );
          })}
        </div>
      </Card>

      {/* Mission & Typing History */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <Card className="p-5 space-y-3">
          <h3 className="font-display text-base font-semibold">
            Completed Missions ({completedMissions.length}/{MISSIONS.length})
          </h3>
          {completedMissions.length === 0 ? (
            <p className="text-xs text-[var(--km-text-muted)] py-4">No completed missions yet.</p>
          ) : (
            <div className="divide-y max-h-72 overflow-y-auto" style={{ borderColor: 'var(--km-border)' }}>
              {completedMissions.map((mc) => {
                const def = MISSIONS.find((m) => m.id === mc.missionId);
                return (
                  <div key={mc.missionId} className="py-2.5 flex items-center justify-between text-xs" style={{ borderColor: 'var(--km-border)' }}>
                    <div>
                      <div className="font-medium">{def?.title || mc.missionId}</div>
                      <div className="text-[var(--km-text-muted)]">
                        Completed {mc.completedAt.slice(0, 10)} · {mc.attempts} attempts
                      </div>
                    </div>
                    <div className="font-mono-km text-right">
                      <div className="text-cyan-400 font-semibold">{mc.bestWpm} WPM</div>
                      <div className="text-emerald-400">{mc.bestAccuracy}% Acc</div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </Card>

        <Card className="p-5 space-y-3">
          <h3 className="font-display text-base font-semibold">
            Typing History ({account.sessions.length} runs)
          </h3>
          {account.sessions.length === 0 ? (
            <p className="text-xs text-[var(--km-text-muted)] py-4">No typing sessions recorded yet.</p>
          ) : (
            <div className="divide-y max-h-72 overflow-y-auto" style={{ borderColor: 'var(--km-border)' }}>
              {[...account.sessions].reverse().slice(0, 30).map((s) => (
                <div key={s.id} className="py-2.5 flex items-center justify-between text-xs" style={{ borderColor: 'var(--km-border)' }}>
                  <div>
                    <div className="font-medium">{s.missionTitle || s.mode}</div>
                    <div className="text-[var(--km-text-muted)]">
                      {s.localDate} · {s.durationSec}s {s.isVerifiedTest ? '· Verified' : ''}
                    </div>
                  </div>
                  <div className="font-mono-km text-right">
                    <div className="text-cyan-400 font-semibold">{s.netWpm} WPM</div>
                    <div>{s.accuracy}% · +{s.xpEarned} XP</div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>

      {/* Delete Account Confirmation Modal */}
      <Dialog
        open={deleteDialogOpen}
        onClose={() => setDeleteDialogOpen(false)}
        title="Delete Account Permanently?"
        description="This action permanently deletes your profile, typing history, custom themes, and keyboard presets."
      >
        <div className="flex justify-end gap-3 pt-2">
          <Button variant="secondary" onClick={() => setDeleteDialogOpen(false)}>Cancel</Button>
          <Button
            variant="danger"
            onClick={async () => {
              setDeleteDialogOpen(false);
              await deleteAccount();
            }}
          >
            Yes, Delete My Account
          </Button>
        </div>
      </Dialog>
    </div>
  );
};
