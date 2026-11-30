import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  Bot,
  Calendar,
  Code2,
  Flame,
  Gauge,
  KeyRound,
  Play,
  Sparkles,
  Target,
  Trophy,
} from 'lucide-react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useApp } from '../../context/AppContext';
import { getDailyWordChallengeText, MISSIONS } from '../../data/missions';
import { getNextRankInfo, RANK_CREST_EMBLEM_URL } from '../../data/presets';
import { soundEngine } from '../../lib/audioEngine';
import { getLocalDateString } from '../../lib/typingEngine';
import { MechanicalKeyboard } from '../keyboard/MechanicalKeyboard';
import { Button, Card, Progress } from '../ui/primitives';

export const DashboardView: React.FC = () => {
  const {
    account,
    activeKeyboard,
    launchPractice,
    setActiveView,
  } = useApp();

  const [pressedCodes, setPressedCodes] = useState<Set<string>>(new Set());

  // Allow users to test the 3D mechanical keyboard directly on the dashboard when not typing in an input
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (!e.repeat) {
        soundEngine.unlock();
        soundEngine.playKeyPress(e.code, account.soundSettings);
        setPressedCodes((prev) => {
          const next = new Set(prev);
          next.add(e.code);
          return next;
        });
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      setPressedCodes((prev) => {
        if (!prev.has(e.code)) return prev;
        const next = new Set(prev);
        next.delete(e.code);
        return next;
      });
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, [account.soundSettings]);

  const rankInfo = useMemo(() => getNextRankInfo(account.progress.xp), [account.progress.xp]);

  const levelMissions = useMemo(
    () => MISSIONS.filter((m) => m.level === account.profile.learningLevel),
    [account.profile.learningLevel]
  );

  const recommendedMission = useMemo(() => {
    return (
      levelMissions.find((m) => !account.progress.missionCompletions[m.id]) ||
      MISSIONS.find((m) => !account.progress.missionCompletions[m.id]) ||
      MISSIONS[0]
    );
  }, [account.progress.missionCompletions, levelMissions]);

  const completedCount = Object.keys(account.progress.missionCompletions).length;
  const overallProgressPct = Math.round((completedCount / MISSIONS.length) * 100);

  const todayStr = getLocalDateString();
  const todayMinutes = Math.round((account.progress.activeDates[todayStr] || 0) * 10) / 10;
  const dailyGoalPct = Math.min(
    100,
    Math.round((todayMinutes / Math.max(1, account.dailyGoal.practiceMinutesTarget)) * 100)
  );

  const practiceHours = (account.progress.totalPracticeSeconds / 3600).toFixed(1);
  const latestSession = account.sessions[account.sessions.length - 1];

  // Build real 7-day chart from actual sessions
  const weeklyChartData = useMemo(() => {
    const days: Array<{ day: string; wpm: number; accuracy: number; sessions: number }> = [];
    for (let i = 6; i >= 0; i--) {
      const dt = new Date();
      dt.setDate(dt.getDate() - i);
      const iso = getLocalDateString(dt);
      const dayLabel = dt.toLocaleDateString(undefined, { weekday: 'short' });
      const daySessions = account.sessions.filter((s) => s.localDate === iso);
      const avgWpm =
        daySessions.length > 0
          ? Math.round(daySessions.reduce((a, s) => a + s.netWpm, 0) / daySessions.length)
          : 0;
      const avgAcc =
        daySessions.length > 0
          ? Math.round(daySessions.reduce((a, s) => a + s.accuracy, 0) / daySessions.length)
          : 0;
      days.push({ day: dayLabel, wpm: avgWpm, accuracy: avgAcc, sessions: daySessions.length });
    }
    return days;
  }, [account.sessions]);

  const hasChartData = weeklyChartData.some((d) => d.sessions > 0);

  return (
    <div className="space-y-6">
      {/* Hero Header + Primary Continue Learning Anchor */}
      <Card className="p-5 sm:p-6">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="flex items-start sm:items-center gap-4">
            <img
              src={account.profile.avatarUrl}
              alt={account.profile.displayName}
              referrerPolicy="no-referrer"
              className="h-14 w-14 rounded-xl object-cover border shrink-0"
              style={{ borderColor: 'var(--km-border)' }}
            />
            <div>
              <div className="flex flex-wrap items-center gap-2 text-xs text-[var(--km-text-muted)]">
                <span className="capitalize">{account.profile.learningLevel} Track</span>
                <span aria-hidden="true">·</span>
                <span>{account.progress.rank}</span>
                <span aria-hidden="true">·</span>
                <span className="font-mono-km">{account.progress.xp.toLocaleString()} XP</span>
              </div>
              <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight mt-0.5 text-balance">
                Welcome back, {account.profile.displayName}
              </h1>
              <div className="mt-2 flex items-center gap-3 max-w-md">
                <Progress value={rankInfo.progressPct} className="h-1.5" />
                <span className="text-xs font-mono-km text-[var(--km-text-muted)] whitespace-nowrap shrink-0">
                  {Math.round(rankInfo.progressPct)}% to {rankInfo.nextRank}
                </span>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <Button
              size="lg"
              onClick={() => launchPractice({ mode: recommendedMission.mode, mission: recommendedMission })}
            >
              <Play className="w-4 h-4" />
              Continue Learning
            </Button>
            <Button
              variant="secondary"
              size="lg"
              onClick={() => setActiveView('typing-test')}
            >
              <Gauge className="w-4 h-4" />
              Speed Test
            </Button>
          </div>
        </div>
      </Card>

      {/* 4-Column KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <Card className="p-4">
          <div className="flex items-center justify-between text-xs text-[var(--km-text-muted)]">
            <span>Current / Best WPM</span>
            <Gauge className="w-4 h-4 text-cyan-400" />
          </div>
          <div className="font-mono-km text-2xl font-bold mt-2">
            {latestSession?.netWpm ?? 0}{' '}
            <span className="text-sm font-normal text-[var(--km-text-muted)]">
              / {account.progress.bestWpm} best
            </span>
          </div>
          <p className="text-xs text-[var(--km-text-muted)] mt-1">
            Avg {account.progress.avgWpm} net WPM
          </p>
        </Card>

        <Card className="p-4">
          <div className="flex items-center justify-between text-xs text-[var(--km-text-muted)]">
            <span>Average Accuracy</span>
            <Target className="w-4 h-4 text-emerald-400" />
          </div>
          <div className="font-mono-km text-2xl font-bold mt-2 text-emerald-400">
            {account.progress.avgAccuracy || 0}%
          </div>
          <p className="text-xs text-[var(--km-text-muted)] mt-1">
            Peak accuracy {account.progress.bestAccuracy || 0}%
          </p>
        </Card>

        <Card className="p-4">
          <div className="flex items-center justify-between text-xs text-[var(--km-text-muted)]">
            <span>Daily Streak & Goal</span>
            <Flame className="w-4 h-4 text-amber-400" />
          </div>
          <div className="font-mono-km text-2xl font-bold mt-2">
            {account.progress.dailyStreak}{' '}
            <span className="text-sm font-normal text-[var(--km-text-muted)]">days</span>
          </div>
          <div className="flex items-center gap-2 mt-1.5">
            <Progress value={dailyGoalPct} className="h-1.5" />
            <span className="text-[11px] font-mono-km text-[var(--km-text-muted)] shrink-0">
              {todayMinutes}/{account.dailyGoal.practiceMinutesTarget}m
            </span>
          </div>
        </Card>

        <Card className="p-4">
          <div className="flex items-center justify-between text-xs text-[var(--km-text-muted)]">
            <span>Academy Progress</span>
            <KeyRound className="w-4 h-4 text-cyan-400" />
          </div>
          <div className="font-mono-km text-2xl font-bold mt-2">
            {completedCount}/{MISSIONS.length}{' '}
            <span className="text-sm font-normal text-[var(--km-text-muted)]">missions</span>
          </div>
          <p className="text-xs text-[var(--km-text-muted)] mt-1">
            {account.progress.unlockedKeys.length} keys unlocked · {practiceHours}h logged
          </p>
        </Card>
      </div>

      {/* Main Split: Recommended Mission + Weekly Chart */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <Card className="lg:col-span-5 p-5 flex flex-col justify-between gap-4">
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-cyan-400">Recommended Next Mission</span>
              <span className="text-xs font-mono-km text-[var(--km-text-muted)]">
                +{recommendedMission.xpReward} XP
              </span>
            </div>
            <div>
              <h2 className="font-display text-xl font-bold">{recommendedMission.title}</h2>
              <p className="text-sm text-[var(--km-text-muted)] mt-1">
                {recommendedMission.description}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2 text-xs text-[var(--km-text-muted)] pt-1">
              <span>{recommendedMission.stageTitle}</span>
              <span aria-hidden="true">·</span>
              <span>Target {recommendedMission.targetWpm} WPM</span>
              <span aria-hidden="true">·</span>
              <span>Min {recommendedMission.minAccuracy}% Acc</span>
            </div>
            {recommendedMission.unlockKeys.length > 0 && (
              <div className="pt-2">
                <div className="text-xs text-[var(--km-text-muted)] mb-1.5">Keys unlocked on pass:</div>
                <div className="flex flex-wrap gap-1.5">
                  {recommendedMission.unlockKeys.map((k) => (
                    <span
                      key={k}
                      className="font-mono-km px-2 py-0.5 rounded border text-xs font-semibold"
                      style={{
                        backgroundColor: 'var(--km-surface-alt)',
                        borderColor: 'var(--km-border)',
                      }}
                    >
                      {k}
                    </span>
                  ))}
                </div>
              </div>
            )}
          </div>

          <div className="flex items-center justify-between pt-3 border-t" style={{ borderColor: 'var(--km-border)' }}>
            <div className="flex items-center gap-2.5">
              <img
                src={RANK_CREST_EMBLEM_URL}
                alt="Rank Crest"
                referrerPolicy="no-referrer"
                className="w-8 h-8 rounded-md object-cover border"
                style={{ borderColor: 'var(--km-border)' }}
              />
              <div className="text-xs">
                <div className="font-medium">Overall Mastery</div>
                <div className="font-mono-km text-[var(--km-text-muted)]">{overallProgressPct}% Complete</div>
              </div>
            </div>
            <Button
              size="sm"
              onClick={() => launchPractice({ mode: recommendedMission.mode, mission: recommendedMission })}
            >
              Start Mission
              <ArrowRight className="w-3.5 h-3.5" />
            </Button>
          </div>
        </Card>

        <Card className="lg:col-span-7 p-5 flex flex-col">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="font-display text-base font-semibold">Weekly Velocity Trend</h2>
              <p className="text-xs text-[var(--km-text-muted)]">
                Daily average net WPM across your completed sessions
              </p>
            </div>
            <Button variant="ghost" size="sm" onClick={() => setActiveView('analytics')}>
              Full Analytics
            </Button>
          </div>

          {hasChartData ? (
            <div className="h-[210px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={weeklyChartData}>
                  <defs>
                    <linearGradient id="kmWpmGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#06B6D4" stopOpacity={0.35} />
                      <stop offset="95%" stopColor="#06B6D4" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.12)" />
                  <XAxis dataKey="day" stroke="#94A3B8" fontSize={12} tickLine={false} />
                  <YAxis stroke="#94A3B8" fontSize={12} tickLine={false} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: 'var(--km-surface)',
                      borderColor: 'var(--km-border)',
                      borderRadius: '8px',
                      fontSize: '12px',
                    }}
                  />
                  <Area
                    type="monotone"
                    dataKey="wpm"
                    name="Net WPM"
                    stroke="#22D3EE"
                    strokeWidth={2}
                    fill="url(#kmWpmGrad)"
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <div className="flex-1 min-h-[190px] flex flex-col items-center justify-center text-center border border-dashed rounded-xl p-6" style={{ borderColor: 'var(--km-border)' }}>
              <Trophy className="w-7 h-7 text-cyan-400/80 mb-2" />
              <p className="text-sm font-medium">No sessions recorded this week yet</p>
              <p className="text-xs text-[var(--km-text-muted)] mt-1 max-w-sm">
                Complete your first mission or timed speed test to populate your real velocity curve.
              </p>
              <Button
                size="sm"
                className="mt-4"
                onClick={() => launchPractice({ mode: recommendedMission.mode, mission: recommendedMission })}
              >
                Start First Session
              </Button>
            </div>
          )}
        </Card>
      </div>

      {/* Live 3D Mechanical Keyboard Centerpiece */}
      <Card className="p-4 sm:p-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-base font-semibold">
              Interactive Mechanical Keyboard ({activeKeyboard.name})
            </h2>
            <p className="text-xs text-[var(--km-text-muted)]">
              Type on your physical keyboard to feel real-time key travel, switch acoustics, and RGB response.
            </p>
          </div>
          <Button variant="secondary" size="sm" onClick={() => setActiveView('keyboard-studio')}>
            Open Keyboard Studio
          </Button>
        </div>
        <MechanicalKeyboard
          config={activeKeyboard}
          pressedCodes={pressedCodes}
          unlockedKeys={account.progress.unlockedKeys}
          showUnlockOverlay
        />
      </Card>

      {/* Quick Practice Shortcuts + Recent Activity */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <Card className="lg:col-span-6 p-5 space-y-3">
          <h2 className="font-display text-base font-semibold">Quick Practice Shortcuts</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={() =>
                launchPractice({
                  mode: 'daily-word',
                  title: `Daily Word Challenge (${todayStr})`,
                  customText: getDailyWordChallengeText(todayStr),
                })
              }
              style={{ backgroundColor: 'var(--km-surface-alt)', borderColor: 'var(--km-border)' }}
              className="flex items-center gap-3 rounded-lg border p-3 text-left hover:brightness-110 transition cursor-pointer"
            >
              <Calendar className="w-4 h-4 text-amber-400 shrink-0" />
              <div className="min-w-0">
                <div className="text-sm font-medium truncate">Daily Word Challenge</div>
                <div className="text-xs text-[var(--km-text-muted)]">
                  {account.progress.dailyChallengeCompletedDate === todayStr ? 'Completed today' : 'Fresh daily seed'}
                </div>
              </div>
            </button>

            <button
              type="button"
              onClick={() =>
                launchPractice({
                  mode: 'race-ai',
                  title: 'AI Rival Typing Race',
                  aiWpm: Math.max(40, Math.round(account.progress.avgWpm || 45)),
                })
              }
              style={{ backgroundColor: 'var(--km-surface-alt)', borderColor: 'var(--km-border)' }}
              className="flex items-center gap-3 rounded-lg border p-3 text-left hover:brightness-110 transition cursor-pointer"
            >
              <Bot className="w-4 h-4 text-cyan-400 shrink-0" />
              <div className="min-w-0">
                <div className="text-sm font-medium truncate">Race Against AI</div>
                <div className="text-xs text-[var(--km-text-muted)]">Live bot pace tracker</div>
              </div>
            </button>

            <button
              type="button"
              onClick={() =>
                launchPractice({
                  mode: 'coding',
                  title: 'Coding Playground',
                })
              }
              style={{ backgroundColor: 'var(--km-surface-alt)', borderColor: 'var(--km-border)' }}
              className="flex items-center gap-3 rounded-lg border p-3 text-left hover:brightness-110 transition cursor-pointer"
            >
              <Code2 className="w-4 h-4 text-emerald-400 shrink-0" />
              <div className="min-w-0">
                <div className="text-sm font-medium truncate">Coding Playground</div>
                <div className="text-xs text-[var(--km-text-muted)]">TypeScript & syntax drills</div>
              </div>
            </button>

            <button
              type="button"
              onClick={() => setActiveView('custom-practice')}
              style={{ backgroundColor: 'var(--km-surface-alt)', borderColor: 'var(--km-border)' }}
              className="flex items-center gap-3 rounded-lg border p-3 text-left hover:brightness-110 transition cursor-pointer"
            >
              <Sparkles className="w-4 h-4 text-indigo-400 shrink-0" />
              <div className="min-w-0">
                <div className="text-sm font-medium truncate">Custom Key Studio</div>
                <div className="text-xs text-[var(--km-text-muted)]">Target specific keys</div>
              </div>
            </button>
          </div>
        </Card>

        <Card className="lg:col-span-6 p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-base font-semibold">Recent Activity</h2>
            <Button variant="ghost" size="sm" onClick={() => setActiveView('profile')}>
              Full History
            </Button>
          </div>

          {account.sessions.length === 0 ? (
            <div className="text-xs text-[var(--km-text-muted)] py-8 text-center">
              Your completed typing runs will appear here with WPM, accuracy, and XP earned.
            </div>
          ) : (
            <div className="divide-y" style={{ borderColor: 'var(--km-border)' }}>
              {[...account.sessions]
                .reverse()
                .slice(0, 5)
                .map((s) => (
                  <div
                    key={s.id}
                    className="py-2.5 flex items-center justify-between gap-3 text-xs"
                    style={{ borderColor: 'var(--km-border)' }}
                  >
                    <div className="min-w-0">
                      <div className="font-medium truncate">
                        {s.missionTitle || s.mode.replace('-', ' ')}
                      </div>
                      <div className="text-[var(--km-text-muted)]">
                        {s.localDate} · {s.durationSec}s
                      </div>
                    </div>
                    <div className="flex items-center gap-4 font-mono-km shrink-0">
                      <span className="text-cyan-400 font-semibold">{s.netWpm} WPM</span>
                      <span>{s.accuracy}%</span>
                      <span className="text-emerald-400">+{s.xpEarned} XP</span>
                    </div>
                  </div>
                ))}
            </div>
          )}
        </Card>
      </div>
    </div>
  );
};
