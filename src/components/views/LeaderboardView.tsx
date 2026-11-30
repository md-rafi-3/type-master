import React, { useEffect, useMemo, useState } from 'react';
import { ShieldCheck, Trophy } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { cn } from '../../lib/utils';
import { LeaderboardEntry } from '../../types/keymaster';
import { Card, Switch } from '../ui/primitives';

type BoardCategory = 'dailyWpm' | 'weeklyWpm' | 'monthlyWpm' | 'highestAccuracy' | 'xp' | 'longestStreak';

const CATEGORIES: Array<{ id: BoardCategory; label: string; unit: string }> = [
  { id: 'dailyWpm', label: 'Daily WPM', unit: 'WPM' },
  { id: 'weeklyWpm', label: 'Weekly WPM', unit: 'WPM' },
  { id: 'monthlyWpm', label: 'Monthly WPM', unit: 'WPM' },
  { id: 'highestAccuracy', label: 'Highest Accuracy', unit: '%' },
  { id: 'xp', label: 'Most XP', unit: 'XP' },
  { id: 'longestStreak', label: 'Longest Streak', unit: 'days' },
];

export const LeaderboardView: React.FC = () => {
  const { account, updateProfile } = useApp();
  const [entries, setEntries] = useState<LeaderboardEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [category, setCategory] = useState<BoardCategory>('weeklyWpm');
  const [verifiedOnly, setVerifiedOnly] = useState(false);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      setLoading(true);
      try {
        const res = await fetch('/api/leaderboard');
        const data = await res.json();
        if (!cancelled && Array.isArray(data.entries)) {
          setEntries(data.entries);
        }
      } catch {
        // fallback empty
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [account.profile.leaderboardOptIn, account.profile.isPublic]);

  const sorted = useMemo(() => {
    const base = verifiedOnly ? entries.filter((e) => e.isVerified) : entries;
    return [...base].sort((a, b) => b[category] - a[category]);
  }, [category, entries, verifiedOnly]);

  const activeCat = CATEGORIES.find((c) => c.id === category)!;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight">Global Leaderboard</h1>
          <p className="text-sm text-[var(--km-text-muted)] mt-1">
            Public rankings across verified speed tests, XP, accuracy, and streaks. Private profiles are never exposed.
          </p>
        </div>

        {!account.isGuest && (
          <div className="flex items-center gap-3 text-xs">
            <span className="text-[var(--km-text-muted)]">Participate in Leaderboard</span>
            <Switch
              checked={account.profile.leaderboardOptIn}
              onCheckedChange={(v) => void updateProfile({ leaderboardOptIn: v })}
              label="Leaderboard opt-in"
            />
          </div>
        )}
      </div>

      {/* Category Tabs & Verified Filter */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          {CATEGORIES.map((c) => (
            <button
              key={c.id}
              type="button"
              onClick={() => setCategory(c.id)}
              style={{
                backgroundColor: category === c.id ? 'var(--km-surface-alt)' : 'transparent',
                borderColor: category === c.id ? 'var(--km-primary)' : 'var(--km-border)',
              }}
              className={cn(
                'px-3 py-1.5 rounded-lg border text-xs font-medium cursor-pointer whitespace-nowrap',
                category === c.id ? 'text-[var(--km-text)]' : 'text-[var(--km-text-muted)]'
              )}
            >
              {c.label}
            </button>
          ))}
        </div>

        <label className="flex items-center gap-2 text-xs cursor-pointer">
          <Switch checked={verifiedOnly} onCheckedChange={setVerifiedOnly} label="Verified tests only" />
          <span className="text-[var(--km-text-muted)]">Verified Tests Only</span>
        </label>
      </div>

      <Card className="overflow-hidden">
        {loading ? (
          <div className="p-8 text-center text-sm text-[var(--km-text-muted)]">
            Loading leaderboard standings...
          </div>
        ) : sorted.length === 0 ? (
          <div className="p-8 text-center text-sm text-[var(--km-text-muted)]">
            No matching leaderboard entries yet.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b text-xs text-[var(--km-text-muted)]" style={{ borderColor: 'var(--km-border)', backgroundColor: 'var(--km-surface-alt)' }}>
                  <th className="py-3 px-4 font-medium">Pos</th>
                  <th className="py-3 px-4 font-medium">Typist</th>
                  <th className="py-3 px-4 font-medium">Rank</th>
                  <th className="py-3 px-4 font-medium">Verification</th>
                  <th className="py-3 px-4 font-medium text-right">{activeCat.label}</th>
                  <th className="py-3 px-4 font-medium text-right">Verified Best</th>
                </tr>
              </thead>
              <tbody className="divide-y" style={{ borderColor: 'var(--km-border)' }}>
                {sorted.map((entry, idx) => (
                  <tr
                    key={entry.userId}
                    className="hover:bg-white/[0.02] transition-colors"
                    style={{ borderColor: 'var(--km-border)' }}
                  >
                    <td className="py-3 px-4 font-mono-km font-semibold">
                      {idx === 0 ? (
                        <span className="inline-flex items-center gap-1 text-amber-400">
                          <Trophy className="w-4 h-4" /> 1
                        </span>
                      ) : (
                        idx + 1
                      )}
                    </td>
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-3">
                        <img
                          src={entry.avatarUrl}
                          alt={entry.displayName}
                          referrerPolicy="no-referrer"
                          className="h-8 w-8 rounded-lg object-cover border"
                          style={{ borderColor: 'var(--km-border)' }}
                        />
                        <div>
                          <div className="font-medium">{entry.displayName}</div>
                          <div className="text-xs text-[var(--km-text-muted)]">@{entry.username}</div>
                        </div>
                      </div>
                    </td>
                    <td className="py-3 px-4 text-xs">{entry.rank}</td>
                    <td className="py-3 px-4 text-xs">
                      {entry.isVerified ? (
                        <span className="inline-flex items-center gap-1 text-emerald-400">
                          <ShieldCheck className="w-3.5 h-3.5" /> Verified Test
                        </span>
                      ) : (
                        <span className="text-[var(--km-text-muted)]">Practice</span>
                      )}
                    </td>
                    <td className="py-3 px-4 font-mono-km font-bold text-right text-cyan-400">
                      {entry[category].toLocaleString()} {activeCat.unit}
                    </td>
                    <td className="py-3 px-4 font-mono-km text-right">
                      {entry.verifiedBestWpm} WPM
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  );
};
