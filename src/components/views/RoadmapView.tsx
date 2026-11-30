import React, { useMemo, useState } from 'react';
import { CheckCircle2, Lock, Play } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { MISSIONS } from '../../data/missions';
import { cn } from '../../lib/utils';
import { LearningLevel, Mission } from '../../types/keymaster';
import { Button, Card, Progress } from '../ui/primitives';

const LEVEL_TABS: Array<{ id: LearningLevel; label: string; subtitle: string }> = [
  { id: 'beginner', label: 'Beginner', subtitle: 'Home, Top, Bottom Rows & Foundations' },
  { id: 'intermediate', label: 'Intermediate', subtitle: 'Numbers, Shift Symbols & Paragraphs' },
  { id: 'advanced', label: 'Advanced', subtitle: 'Complex Vocabulary, Code & 70 WPM' },
  { id: 'expert', label: 'Expert', subtitle: '80–100+ WPM Trials & Zero-Defect Accuracy' },
];

export const RoadmapView: React.FC = () => {
  const { account, launchPractice, setLearningLevel } = useApp();
  const [selectedLevel, setSelectedLevel] = useState<LearningLevel>(account.profile.learningLevel);

  const levelMissions = useMemo(
    () => MISSIONS.filter((m) => m.level === selectedLevel),
    [selectedLevel]
  );

  const stages = useMemo(() => {
    const map = new Map<number, { stage: number; title: string; items: Mission[] }>();
    for (const m of levelMissions) {
      if (!map.has(m.stage)) {
        map.set(m.stage, { stage: m.stage, title: m.stageTitle, items: [] });
      }
      map.get(m.stage)!.items.push(m);
    }
    return Array.from(map.values()).sort((a, b) => a.stage - b.stage);
  }, [levelMissions]);

  const completedInLevel = levelMissions.filter(
    (m) => account.progress.missionCompletions[m.id]
  ).length;
  const levelPct = Math.round((completedInLevel / Math.max(1, levelMissions.length)) * 100);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight">Learning Roadmap</h1>
          <p className="text-sm text-[var(--km-text-muted)] mt-1">
            Structured stages from F &amp; J foundations to 100+ WPM mastery. Switching levels preserves all progress.
          </p>
        </div>
        {selectedLevel !== account.profile.learningLevel && (
          <Button variant="secondary" size="sm" onClick={() => setLearningLevel(selectedLevel)}>
            Set {selectedLevel} as Active Track
          </Button>
        )}
      </div>

      {/* Level Switcher Tabs */}
      <div
        className="grid grid-cols-2 lg:grid-cols-4 gap-2 p-1.5 rounded-xl border"
        style={{ backgroundColor: 'var(--km-surface)', borderColor: 'var(--km-border)' }}
      >
        {LEVEL_TABS.map((tab) => {
          const active = selectedLevel === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setSelectedLevel(tab.id)}
              style={{
                backgroundColor: active ? 'var(--km-surface-alt)' : 'transparent',
                borderColor: active ? 'var(--km-primary)' : 'transparent',
              }}
              className={cn(
                'rounded-lg border px-3.5 py-2.5 text-left transition-all cursor-pointer',
                active ? 'text-[var(--km-text)]' : 'text-[var(--km-text-muted)] hover:text-[var(--km-text)]'
              )}
            >
              <div className="font-display text-sm font-semibold">{tab.label}</div>
              <div className="text-xs opacity-80 truncate">{tab.subtitle}</div>
            </button>
          );
        })}
      </div>

      {/* Track Progress Header */}
      <Card className="p-4 flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="text-xs text-[var(--km-text-muted)]">
            Track Completion · {completedInLevel} of {levelMissions.length} missions
          </div>
          <div className="font-mono-km text-lg font-bold">{levelPct}% Completed</div>
        </div>
        <div className="w-full sm:w-72">
          <Progress value={levelPct} />
        </div>
      </Card>

      {/* Stages */}
      <div className="space-y-6">
        {stages.map((st) => (
          <div key={st.stage} className="space-y-3">
            <div className="flex items-center gap-3">
              <span className="font-mono-km text-xs font-semibold text-cyan-400">
                Stage 0{st.stage}
              </span>
              <h2 className="font-display text-lg font-semibold">{st.title}</h2>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {st.items.map((mission, idx) => {
                const completion = account.progress.missionCompletions[mission.id];
                const prevMission = levelMissions.find((m) => m.order === mission.order - 1);
                const isUnlocked =
                  selectedLevel !== 'beginner' ||
                  idx === 0 ||
                  mission.order === 1 ||
                  Boolean(completion) ||
                  Boolean(prevMission && account.progress.missionCompletions[prevMission.id]);

                return (
                  <Card
                    key={mission.id}
                    className={cn('p-4 flex flex-col justify-between gap-4', !isUnlocked && 'opacity-70')}
                  >
                    <div className="space-y-2">
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <div className="flex items-center gap-2 text-xs text-[var(--km-text-muted)]">
                            <span>{mission.difficulty}</span>
                            <span aria-hidden="true">·</span>
                            <span>{mission.estimatedMinutes} min</span>
                            <span aria-hidden="true">·</span>
                            <span className="font-mono-km text-cyan-400">+{mission.xpReward} XP</span>
                          </div>
                          <h3 className="font-display text-base font-semibold mt-0.5">
                            {mission.order}. {mission.title}
                          </h3>
                        </div>
                        {completion ? (
                          <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />
                        ) : !isUnlocked ? (
                          <Lock className="w-4 h-4 text-[var(--km-text-muted)] shrink-0" />
                        ) : null}
                      </div>

                      <p className="text-xs text-[var(--km-text-muted)] leading-relaxed">
                        {mission.description}
                      </p>

                      <div className="flex flex-wrap items-center gap-3 text-xs font-mono-km pt-1">
                        <span>Target: {mission.targetWpm} WPM</span>
                        <span>Min Acc: {mission.minAccuracy}%</span>
                        {completion && (
                          <span className="text-emerald-400">
                            Best: {completion.bestWpm} WPM ({completion.bestAccuracy}%)
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center justify-between pt-3 border-t" style={{ borderColor: 'var(--km-border)' }}>
                      <div className="text-xs text-[var(--km-text-muted)] truncate">
                        {mission.unlockKeys.length > 0
                          ? `Unlocks: ${mission.unlockKeys.join(', ')}`
                          : `Focus: ${mission.requiredKeys.slice(0, 5).join(', ')}`}
                      </div>
                      <Button
                        size="sm"
                        variant={isUnlocked ? 'primary' : 'secondary'}
                        onClick={() => launchPractice({ mode: mission.mode, mission })}
                      >
                        <Play className="w-3.5 h-3.5" />
                        {completion ? 'Replay' : isUnlocked ? 'Start' : 'Practice'}
                      </Button>
                    </div>
                  </Card>
                );
              })}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
