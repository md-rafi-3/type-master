import React, { useState } from 'react';
import { Award, CheckCircle2, Lock } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { ACHIEVEMENTS_CATALOG } from '../../data/presets';
import { cn } from '../../lib/utils';
import { Card } from '../ui/primitives';

export const AchievementsView: React.FC = () => {
  const { account } = useApp();
  const [category, setCategory] = useState<'all' | 'milestone' | 'speed' | 'accuracy' | 'consistency'>('all');

  const unlockedMap = account.progress.unlockedAchievements;
  const unlockedCount = Object.keys(unlockedMap).length;

  const list = ACHIEVEMENTS_CATALOG.filter(
    (a) => category === 'all' || a.category === category
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight">Achievements</h1>
          <p className="text-sm text-[var(--km-text-muted)] mt-1">
            Earn verified XP bonuses by reaching speed, accuracy, and daily consistency milestones.
          </p>
        </div>
        <div className="font-mono-km text-sm font-semibold text-cyan-400">
          {unlockedCount} / {ACHIEVEMENTS_CATALOG.length} Unlocked
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        {(['all', 'milestone', 'speed', 'accuracy', 'consistency'] as const).map((cat) => (
          <button
            key={cat}
            type="button"
            onClick={() => setCategory(cat)}
            style={{
              backgroundColor: category === cat ? 'var(--km-surface-alt)' : 'transparent',
              borderColor: category === cat ? 'var(--km-primary)' : 'var(--km-border)',
            }}
            className="px-3 py-1.5 rounded-lg border text-xs font-medium capitalize cursor-pointer"
          >
            {cat}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {list.map((ach) => {
          const unlockedAt = unlockedMap[ach.id];
          const unlocked = Boolean(unlockedAt);
          return (
            <Card
              key={ach.id}
              className={cn('p-5 flex flex-col justify-between gap-4', !unlocked && 'opacity-70')}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="space-y-1">
                  <div className="text-xs text-[var(--km-text-muted)] capitalize">
                    {ach.category} · {ach.metricLabel}
                  </div>
                  <h2 className="font-display text-base font-semibold">{ach.title}</h2>
                  <p className="text-xs text-[var(--km-text-muted)] leading-relaxed">
                    {ach.description}
                  </p>
                </div>
                {unlocked ? (
                  <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />
                ) : (
                  <Lock className="w-4 h-4 text-[var(--km-text-muted)] shrink-0" />
                )}
              </div>

              <div className="flex items-center justify-between pt-3 border-t text-xs" style={{ borderColor: 'var(--km-border)' }}>
                <span className="font-mono-km text-amber-400 flex items-center gap-1.5 font-semibold">
                  <Award className="w-3.5 h-3.5" />
                  +{ach.xpBonus} XP
                </span>
                <span className="text-[var(--km-text-muted)]">
                  {unlocked ? `Earned ${unlockedAt.slice(0, 10)}` : 'Locked'}
                </span>
              </div>
            </Card>
          );
        })}
      </div>
    </div>
  );
};
