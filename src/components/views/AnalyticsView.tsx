import React, { useMemo, useState } from 'react';
import { AlertTriangle, Clock, Play, Sparkles, TrendingUp } from 'lucide-react';
import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useApp } from '../../context/AppContext';
import { FINGER_META } from '../../data/keyboardLayouts';
import { generateCustomKeyExercise } from '../../data/missions';
import { analyzeWeakKeys, getLocalDateString } from '../../lib/typingEngine';
import { cn } from '../../lib/utils';
import { FingerId } from '../../types/keymaster';
import { MechanicalKeyboard } from '../keyboard/MechanicalKeyboard';
import { Button, Card } from '../ui/primitives';

type TimeRange = 'daily' | 'weekly' | 'monthly' | 'all';

export const AnalyticsView: React.FC = () => {
  const { account, activeKeyboard, launchPractice } = useApp();
  const [range, setRange] = useState<TimeRange>('weekly');

  const filteredSessions = useMemo(() => {
    const now = Date.now();
    const cutoff =
      range === 'daily'
        ? now - 24 * 3600 * 1000
        : range === 'weekly'
        ? now - 7 * 24 * 3600 * 1000
        : range === 'monthly'
        ? now - 30 * 24 * 3600 * 1000
        : 0;
    return account.sessions.filter((s) => new Date(s.createdAt).getTime() >= cutoff);
  }, [account.sessions, range]);

  const summary = useMemo(() => {
    if (filteredSessions.length === 0) {
      return { avgWpm: 0, bestWpm: 0, avgAcc: 0, totalMin: 0 };
    }
    const avgWpm = Math.round(
      filteredSessions.reduce((a, s) => a + s.netWpm, 0) / filteredSessions.length
    );
    const bestWpm = Math.max(...filteredSessions.map((s) => s.netWpm));
    const avgAcc =
      Math.round(
        (filteredSessions.reduce((a, s) => a + s.accuracy, 0) / filteredSessions.length) * 10
      ) / 10;
    const totalMin =
      Math.round((filteredSessions.reduce((a, s) => a + s.durationSec, 0) / 60) * 10) / 10;
    return { avgWpm, bestWpm, avgAcc, totalMin };
  }, [filteredSessions]);

  const chartData = useMemo(() => {
    return filteredSessions.slice(-24).map((s, idx) => ({
      idx: idx + 1,
      label: s.localDate.slice(5),
      netWpm: s.netWpm,
      grossWpm: s.grossWpm,
      accuracy: s.accuracy,
    }));
  }, [filteredSessions]);

  const weak = useMemo(
    () => analyzeWeakKeys(account.progress.keyStats, account.sessions),
    [account.progress.keyStats, account.sessions]
  );

  // 84-day (12-week) practice calendar heatmap
  const calendarCells = useMemo(() => {
    const cells: Array<{ date: string; minutes: number }> = [];
    for (let i = 83; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const iso = getLocalDateString(d);
      cells.push({ date: iso, minutes: account.progress.activeDates[iso] || 0 });
    }
    return cells;
  }, [account.progress.activeDates]);

  const launchTargetedDrill = () => {
    const keys =
      weak.weakestKeys.length > 0
        ? weak.weakestKeys.slice(0, 6).map((k) => k.key)
        : ['Q', 'P', 'Z', 'X', ';'];
    const text = generateCustomKeyExercise(keys, {
      length: 160,
      difficulty: 'medium',
      randomness: 50,
      wordCombinations: true,
    });
    launchPractice({
      mode: 'words',
      title: `Weak-Key Remedial (${keys.join(' ')})`,
      customText: text,
    });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight">Typing Analytics</h1>
          <p className="text-sm text-[var(--km-text-muted)] mt-1">
            Live metrics computed exclusively from your recorded typing sessions and per-key telemetry.
          </p>
        </div>

        <div
          className="flex items-center p-1 rounded-lg border"
          style={{ backgroundColor: 'var(--km-surface)', borderColor: 'var(--km-border)' }}
        >
          {(['daily', 'weekly', 'monthly', 'all'] as TimeRange[]).map((r) => (
            <button
              key={r}
              type="button"
              onClick={() => setRange(r)}
              className={cn(
                'px-3 py-1.5 rounded-md text-xs font-medium capitalize cursor-pointer whitespace-nowrap',
                range === r ? 'bg-cyan-500/20 text-cyan-300' : 'text-[var(--km-text-muted)]'
              )}
            >
              {r === 'all' ? 'All Time' : r}
            </button>
          ))}
        </div>
      </div>

      {/* KPI Row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="p-4">
          <div className="text-xs text-[var(--km-text-muted)]">Period Avg / Peak WPM</div>
          <div className="font-mono-km text-2xl font-bold mt-1.5">
            {summary.avgWpm}{' '}
            <span className="text-sm font-normal text-cyan-400">/ {summary.bestWpm}</span>
          </div>
          <div className="text-xs text-[var(--km-text-muted)] mt-1">
            {filteredSessions.length} sessions
          </div>
        </Card>

        <Card className="p-4">
          <div className="text-xs text-[var(--km-text-muted)]">Period Accuracy</div>
          <div className="font-mono-km text-2xl font-bold text-emerald-400 mt-1.5">
            {summary.avgAcc}%
          </div>
          <div className="text-xs text-[var(--km-text-muted)] mt-1">
            All-time best {account.progress.bestAccuracy}%
          </div>
        </Card>

        <Card className="p-4">
          <div className="flex items-center justify-between text-xs text-[var(--km-text-muted)]">
            <span>Practice Time</span>
            <Clock className="w-4 h-4 text-cyan-400" />
          </div>
          <div className="font-mono-km text-2xl font-bold mt-1.5">{summary.totalMin} min</div>
          <div className="text-xs text-[var(--km-text-muted)] mt-1">
            {Math.round(account.progress.totalPracticeSeconds / 60)} min total
          </div>
        </Card>

        <Card className="p-4">
          <div className="flex items-center justify-between text-xs text-[var(--km-text-muted)]">
            <span>Improvement Trend</span>
            <TrendingUp className="w-4 h-4 text-emerald-400" />
          </div>
          <div className="font-mono-km text-2xl font-bold mt-1.5">
            {weak.improvementPct >= 0 ? `+${weak.improvementPct}%` : `${weak.improvementPct}%`}
          </div>
          <div className="text-xs text-[var(--km-text-muted)] mt-1">
            Recent vs earlier runs
          </div>
        </Card>
      </div>

      {/* WPM & Accuracy Chart */}
      <Card className="p-5">
        <h2 className="font-display text-base font-semibold mb-4">WPM &amp; Accuracy Progression</h2>
        {chartData.length > 0 ? (
          <div className="h-[260px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.12)" />
                <XAxis dataKey="label" stroke="#94A3B8" fontSize={12} />
                <YAxis stroke="#94A3B8" fontSize={12} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: 'var(--km-surface)',
                    borderColor: 'var(--km-border)',
                    borderRadius: '8px',
                    fontSize: '12px',
                  }}
                />
                <Line type="monotone" dataKey="netWpm" name="Net WPM" stroke="#22D3EE" strokeWidth={2.5} dot={{ r: 3 }} />
                <Line type="monotone" dataKey="grossWpm" name="Gross WPM" stroke="#64748B" strokeWidth={1.5} strokeDasharray="4 4" dot={false} />
                <Line type="monotone" dataKey="accuracy" name="Accuracy %" stroke="#10B981" strokeWidth={2} dot={false} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        ) : (
          <div className="py-12 text-center text-sm text-[var(--km-text-muted)]">
            No sessions recorded in this timeframe yet. Complete a practice session or typing test to see real trend charts.
          </div>
        )}
      </Card>

      {/* Keyboard Error Heatmap & Weak Key Analysis */}
      <Card className="p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-base font-semibold">
              Visual Keyboard Accuracy Heatmap
            </h2>
            <p className="text-xs text-[var(--km-text-muted)]">
              Green keys indicate &lt;6% error rate, amber 6–13%, and red ≥14%.
            </p>
          </div>
          <Button size="sm" onClick={launchTargetedDrill}>
            <Play className="w-3.5 h-3.5" />
            Practice Weak Keys
          </Button>
        </div>

        <MechanicalKeyboard
          config={activeKeyboard}
          heatmapStats={account.progress.keyStats}
        />

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-2">
          <div className="rounded-xl border p-4 space-y-2" style={{ borderColor: 'var(--km-border)', backgroundColor: 'var(--km-surface-alt)' }}>
            <div className="flex items-center gap-2 text-xs font-medium text-rose-400">
              <AlertTriangle className="w-3.5 h-3.5" />
              Most Mistyped Keys
            </div>
            {weak.weakestKeys.length > 0 ? (
              <div className="flex flex-wrap gap-2">
                {weak.weakestKeys.map((k) => (
                  <span key={k.key} className="font-mono-km text-xs px-2 py-1 rounded border" style={{ borderColor: 'var(--km-border)', backgroundColor: 'var(--km-bg)' }}>
                    {k.key} · {k.errorRate}%
                  </span>
                ))}
              </div>
            ) : (
              <p className="text-xs text-[var(--km-text-muted)]">
                Not enough keystrokes yet (minimum 3 attempts per key).
              </p>
            )}
          </div>

          <div className="rounded-xl border p-4 space-y-2" style={{ borderColor: 'var(--km-border)', backgroundColor: 'var(--km-surface-alt)' }}>
            <div className="flex items-center gap-2 text-xs font-medium text-amber-400">
              <Clock className="w-3.5 h-3.5" />
              Slowest Keys (Avg Latency)
            </div>
            {weak.slowestKeys.length > 0 ? (
              <div className="flex flex-wrap gap-2">
                {weak.slowestKeys.map((k) => (
                  <span key={k.key} className="font-mono-km text-xs px-2 py-1 rounded border" style={{ borderColor: 'var(--km-border)', backgroundColor: 'var(--km-bg)' }}>
                    {k.key} · {k.avgLatencyMs}ms
                  </span>
                ))}
              </div>
            ) : (
              <p className="text-xs text-[var(--km-text-muted)]">
                Complete a session to measure per-key response speed.
              </p>
            )}
          </div>

          <div className="rounded-xl border p-4 space-y-2" style={{ borderColor: 'var(--km-border)', backgroundColor: 'var(--km-surface-alt)' }}>
            <div className="flex items-center gap-2 text-xs font-medium text-cyan-400">
              <Sparkles className="w-3.5 h-3.5" />
              Weakest Finger &amp; Row
            </div>
            <div className="text-xs space-y-1">
              <div>
                Finger:{' '}
                <span className="font-semibold">
                  {weak.weakestFinger
                    ? `${FINGER_META[weak.weakestFinger.finger as FingerId]?.label || weak.weakestFinger.finger} (${weak.weakestFinger.errorRate}% err)`
                    : 'No weakness detected yet'}
                </span>
              </div>
              <div>
                Row:{' '}
                <span className="font-semibold">
                  {weak.weakestRow
                    ? `${weak.weakestRow.row} (${weak.weakestRow.errorRate}% err)`
                    : 'No row bottleneck yet'}
                </span>
              </div>
            </div>
          </div>
        </div>
      </Card>

      {/* Practice Calendar Heatmap */}
      <Card className="p-5 space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-base font-semibold">12-Week Practice Calendar</h2>
          <span className="text-xs text-[var(--km-text-muted)]">Minutes practiced per day</span>
        </div>
        <div className="grid grid-cols-14 sm:grid-cols-21 md:grid-cols-28 gap-1.5">
          {calendarCells.map((cell) => {
            const intensity =
              cell.minutes >= 20
                ? 'bg-cyan-400'
                : cell.minutes >= 10
                ? 'bg-cyan-500/75'
                : cell.minutes > 0
                ? 'bg-cyan-600/45'
                : 'bg-slate-800/70';
            return (
              <div
                key={cell.date}
                title={`${cell.date}: ${cell.minutes} min`}
                className={cn('h-4 rounded-[3px] transition-colors', intensity)}
              />
            );
          })}
        </div>
      </Card>
    </div>
  );
};
