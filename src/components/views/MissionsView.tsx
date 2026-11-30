import React, { useMemo, useState } from 'react';
import { CheckCircle2, Play, Sparkles } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { generateCustomKeyExercise, MISSIONS } from '../../data/missions';
import { analyzeWeakKeys } from '../../lib/typingEngine';
import { cn } from '../../lib/utils';
import { LearningLevel } from '../../types/keymaster';
import { Button, Card, Input } from '../ui/primitives';

export const MissionsView: React.FC = () => {
  const { account, launchPractice } = useApp();
  const [filterLevel, setFilterLevel] = useState<'all' | LearningLevel>('all');
  const [filterStatus, setFilterStatus] = useState<'all' | 'completed' | 'pending'>('all');
  const [search, setSearch] = useState('');

  const weakAnalysis = useMemo(
    () => analyzeWeakKeys(account.progress.keyStats, account.sessions),
    [account.progress.keyStats, account.sessions]
  );

  const filteredMissions = useMemo(() => {
    return MISSIONS.filter((m) => {
      if (filterLevel !== 'all' && m.level !== filterLevel) return false;
      const done = Boolean(account.progress.missionCompletions[m.id]);
      if (filterStatus === 'completed' && !done) return false;
      if (filterStatus === 'pending' && done) return false;
      if (search.trim()) {
        const q = search.toLowerCase();
        if (
          !m.title.toLowerCase().includes(q) &&
          !m.description.toLowerCase().includes(q) &&
          !m.stageTitle.toLowerCase().includes(q)
        ) {
          return false;
        }
      }
      return true;
    });
  }, [account.progress.missionCompletions, filterLevel, filterStatus, search]);

  const launchWeakKeyMission = () => {
    const targetKeys =
      weakAnalysis.weakestKeys.length > 0
        ? weakAnalysis.weakestKeys.slice(0, 5).map((k) => k.key)
        : ['Q', 'P', 'Z', 'X', ';'];
    const text = generateCustomKeyExercise(targetKeys, {
      length: 140,
      difficulty: 'medium',
      randomness: 55,
      wordCombinations: true,
    });
    launchPractice({
      mode: 'words',
      title: `Smart Weak-Key Drill (${targetKeys.join(', ')})`,
      customText: text,
    });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight">Missions</h1>
          <p className="text-sm text-[var(--km-text-muted)] mt-1">
            Browse every academy mission or launch an adaptive weak-key drill tailored to your recent accuracy.
          </p>
        </div>
      </div>

      {/* Smart Weak-Key Remedial Banner */}
      <Card className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2 text-xs font-medium text-cyan-400">
            <Sparkles className="w-3.5 h-3.5" />
            Smart Weak-Key Detection
          </div>
          <h2 className="font-display text-base font-semibold">
            {weakAnalysis.weakestKeys.length > 0
              ? `Targeted Practice for ${weakAnalysis.weakestKeys
                  .slice(0, 4)
                  .map((k) => k.key)
                  .join(', ')}`
              : 'Adaptive Accuracy Booster'}
          </h2>
          <p className="text-xs text-[var(--km-text-muted)]">
            {weakAnalysis.weakestKeys.length > 0
              ? `Detected elevated error rates on ${weakAnalysis.weakestKeys
                  .slice(0, 4)
                  .map((k) => `${k.key} (${k.errorRate}%)`)
                  .join(', ')}.`
              : 'Complete a few sessions to detect your weakest keys, or run a preventive pinky & corner drill.'}
          </p>
        </div>
        <Button onClick={launchWeakKeyMission} className="shrink-0">
          <Play className="w-4 h-4" />
          Launch Remedial Mission
        </Button>
      </Card>

      {/* Filters */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          {(['all', 'beginner', 'intermediate', 'advanced', 'expert'] as const).map((lvl) => (
            <button
              key={lvl}
              type="button"
              onClick={() => setFilterLevel(lvl)}
              style={{
                backgroundColor: filterLevel === lvl ? 'var(--km-surface-alt)' : 'transparent',
                borderColor: filterLevel === lvl ? 'var(--km-primary)' : 'var(--km-border)',
              }}
              className={cn(
                'px-3 py-1.5 rounded-lg border text-xs font-medium capitalize cursor-pointer whitespace-nowrap shrink-0',
                filterLevel === lvl ? 'text-[var(--km-text)]' : 'text-[var(--km-text-muted)]'
              )}
            >
              {lvl}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2">
          <div className="flex items-center p-1 rounded-lg border" style={{ borderColor: 'var(--km-border)', backgroundColor: 'var(--km-surface)' }}>
            {(['all', 'pending', 'completed'] as const).map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => setFilterStatus(st)}
                className={cn(
                  'px-2.5 py-1 rounded-md text-xs font-medium capitalize cursor-pointer',
                  filterStatus === st
                    ? 'bg-cyan-500/20 text-cyan-300'
                    : 'text-[var(--km-text-muted)]'
                )}
              >
                {st}
              </button>
            ))}
          </div>
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Filter missions..."
            className="w-44 h-8 text-xs"
          />
        </div>
      </div>

      {/* Mission Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {filteredMissions.map((m) => {
          const completion = account.progress.missionCompletions[m.id];
          return (
            <Card key={m.id} className="p-4 flex flex-col justify-between gap-4">
              <div className="space-y-2">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="text-xs text-[var(--km-text-muted)] capitalize">
                      {m.level} · {m.difficulty} · +{m.xpReward} XP
                    </div>
                    <h3 className="font-display text-base font-semibold mt-0.5">{m.title}</h3>
                  </div>
                  {completion && <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-1" />}
                </div>
                <p className="text-xs text-[var(--km-text-muted)] leading-relaxed">{m.description}</p>
                <div className="flex items-center gap-3 text-xs font-mono-km pt-1">
                  <span>{m.targetWpm} WPM</span>
                  <span>{m.minAccuracy}% Acc</span>
                  {completion && (
                    <span className="text-emerald-400">Best {completion.bestWpm} WPM</span>
                  )}
                </div>
              </div>

              <div className="flex items-center justify-between pt-3 border-t" style={{ borderColor: 'var(--km-border)' }}>
                <span className="text-xs text-[var(--km-text-muted)]">
                  Keys: {m.requiredKeys.slice(0, 6).join(' ')}
                </span>
                <Button size="sm" onClick={() => launchPractice({ mode: m.mode, mission: m })}>
                  <Play className="w-3.5 h-3.5" />
                  {completion ? 'Replay' : 'Start'}
                </Button>
              </div>
            </Card>
          );
        })}
      </div>
    </div>
  );
};
