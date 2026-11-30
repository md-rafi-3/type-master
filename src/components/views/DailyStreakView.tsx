import React from 'react';
import { CalendarCheck, Flame, Target } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { getDailyWordChallengeText } from '../../data/missions';
import { getLocalDateString } from '../../lib/typingEngine';
import { Button, Card, Input, Progress, Switch } from '../ui/primitives';

export const DailyStreakView: React.FC = () => {
  const { account, updateDailyGoal, launchPractice, showToast } = useApp();
  const todayStr = getLocalDateString();
  const todayMins = Math.round((account.progress.activeDates[todayStr] || 0) * 10) / 10;
  const todaySessions = account.sessions.filter((s) => s.localDate === todayStr);
  const todayMissions = todaySessions.filter((s) => s.passedMission || s.missionId).length;

  const minsPct = Math.min(
    100,
    Math.round((todayMins / Math.max(1, account.dailyGoal.practiceMinutesTarget)) * 100)
  );
  const missionsPct = Math.min(
    100,
    Math.round((todayMissions / Math.max(1, account.dailyGoal.missionsTarget)) * 100)
  );

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold tracking-tight">Daily Streak &amp; Goals</h1>
        <p className="text-sm text-[var(--km-text-muted)] mt-1">
          Track consecutive practice days in your local timezone and configure daily performance targets.
        </p>
      </div>

      {/* Streak Hero */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card className="p-5 flex items-center gap-4">
          <div className="h-12 w-12 rounded-xl bg-amber-500/15 border border-amber-500/30 flex items-center justify-center shrink-0">
            <Flame className="w-6 h-6 text-amber-400" />
          </div>
          <div>
            <div className="text-xs text-[var(--km-text-muted)]">Current Streak</div>
            <div className="font-mono-km text-2xl font-bold">{account.progress.dailyStreak} days</div>
          </div>
        </Card>

        <Card className="p-5 flex items-center gap-4">
          <div className="h-12 w-12 rounded-xl bg-cyan-500/15 border border-cyan-500/30 flex items-center justify-center shrink-0">
            <CalendarCheck className="w-6 h-6 text-cyan-400" />
          </div>
          <div>
            <div className="text-xs text-[var(--km-text-muted)]">Longest Streak</div>
            <div className="font-mono-km text-2xl font-bold">{account.progress.longestStreak} days</div>
          </div>
        </Card>

        <Card className="p-5 flex items-center gap-4">
          <div className="h-12 w-12 rounded-xl bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center shrink-0">
            <Target className="w-6 h-6 text-emerald-400" />
          </div>
          <div>
            <div className="text-xs text-[var(--km-text-muted)]">Weekly Challenge Runs</div>
            <div className="font-mono-km text-2xl font-bold">
              {account.progress.weeklyChallengeSessions} / 7
            </div>
          </div>
        </Card>
      </div>

      {/* Today's Progress & Daily Challenge */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <Card className="lg:col-span-6 p-5 space-y-4">
          <h2 className="font-display text-base font-semibold">Today&apos;s Progress ({todayStr})</h2>

          <div className="space-y-2">
            <div className="flex justify-between text-xs">
              <span>Practice Time</span>
              <span className="font-mono-km">
                {todayMins} / {account.dailyGoal.practiceMinutesTarget} min ({minsPct}%)
              </span>
            </div>
            <Progress value={minsPct} />
          </div>

          <div className="space-y-2">
            <div className="flex justify-between text-xs">
              <span>Missions &amp; Drills Completed</span>
              <span className="font-mono-km">
                {todayMissions} / {account.dailyGoal.missionsTarget} ({missionsPct}%)
              </span>
            </div>
            <Progress value={missionsPct} />
          </div>

          <div className="pt-2 border-t flex items-center justify-between gap-3" style={{ borderColor: 'var(--km-border)' }}>
            <div className="text-xs">
              <div className="font-medium">Daily Word Challenge</div>
              <div className="text-[var(--km-text-muted)]">
                {account.progress.dailyChallengeCompletedDate === todayStr
                  ? 'Completed for today'
                  : 'Complete today’s shared word seed'}
              </div>
            </div>
            <Button
              size="sm"
              onClick={() =>
                launchPractice({
                  mode: 'daily-word',
                  title: `Daily Word Challenge (${todayStr})`,
                  customText: getDailyWordChallengeText(todayStr),
                })
              }
            >
              Play Challenge
            </Button>
          </div>
        </Card>

        {/* Daily Goal Configuration */}
        <Card className="lg:col-span-6 p-5 space-y-4">
          <h2 className="font-display text-base font-semibold">Configure Daily Targets</h2>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="text-xs text-[var(--km-text-muted)]">Daily Minutes</label>
              <Input
                type="number"
                min={5}
                max={180}
                value={account.dailyGoal.practiceMinutesTarget}
                onChange={(e) =>
                  updateDailyGoal({ practiceMinutesTarget: Math.max(5, Number(e.target.value) || 15) })
                }
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs text-[var(--km-text-muted)]">Daily Missions</label>
              <Input
                type="number"
                min={1}
                max={20}
                value={account.dailyGoal.missionsTarget}
                onChange={(e) =>
                  updateDailyGoal({ missionsTarget: Math.max(1, Number(e.target.value) || 2) })
                }
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs text-[var(--km-text-muted)]">WPM Goal</label>
              <Input
                type="number"
                min={15}
                max={160}
                value={account.dailyGoal.wpmGoal}
                onChange={(e) =>
                  updateDailyGoal({ wpmGoal: Math.max(15, Number(e.target.value) || 50) })
                }
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs text-[var(--km-text-muted)]">Accuracy Goal (%)</label>
              <Input
                type="number"
                min={80}
                max={100}
                value={account.dailyGoal.accuracyGoal}
                onChange={(e) =>
                  updateDailyGoal({ accuracyGoal: Math.min(100, Math.max(80, Number(e.target.value) || 95)) })
                }
              />
            </div>
          </div>

          <div className="flex items-center justify-between pt-2">
            <div>
              <div className="text-sm font-medium">In-App Practice Reminders</div>
              <div className="text-xs text-[var(--km-text-muted)]">
                Show reminder when daily goal is incomplete
              </div>
            </div>
            <Switch
              checked={account.dailyGoal.remindersEnabled}
              onCheckedChange={(v) => {
                updateDailyGoal({ remindersEnabled: v });
                showToast('Daily goal preferences updated.', 'success');
              }}
              label="In-app reminders"
            />
          </div>
        </Card>
      </div>
    </div>
  );
};
