import React from 'react';
import { ArrowRight, KeyRound, Sparkles, Trophy } from 'lucide-react';
import { motion } from 'motion/react';
import { useApp } from '../../context/AppContext';
import { ACHIEVEMENTS_CATALOG } from '../../data/presets';
import { Button, Dialog } from '../ui/primitives';

export const KeyUnlockModal: React.FC = () => {
  const { unlockCelebration, dismissUnlockCelebration, launchPractice } = useApp();

  if (!unlockCelebration) return null;

  return (
    <Dialog
      open={Boolean(unlockCelebration)}
      onClose={dismissUnlockCelebration}
      title="Mission Accomplished"
      description={unlockCelebration.missionTitle}
      maxWidth="max-w-lg"
    >
      <div className="space-y-5">
        <div
          className="flex items-center justify-between rounded-xl border p-4"
          style={{ backgroundColor: 'var(--km-surface-alt)', borderColor: 'var(--km-border)' }}
        >
          <div>
            <div className="text-xs text-[var(--km-text-muted)]">Mission Reward</div>
            <div className="font-mono-km text-2xl font-bold text-cyan-400 mt-0.5">
              +{unlockCelebration.xpEarned} XP
            </div>
          </div>
          <Sparkles className="w-7 h-7 text-amber-400" />
        </div>

        {unlockCelebration.unlockedKeys.length > 0 && (
          <div className="space-y-2.5">
            <div className="flex items-center gap-2 text-xs font-medium text-[var(--km-text-muted)]">
              <KeyRound className="w-3.5 h-3.5 text-cyan-400" />
              Newly Unlocked Keys
            </div>
            <div className="flex flex-wrap gap-2.5">
              {unlockCelebration.unlockedKeys.map((k, idx) => (
                <motion.div
                  key={k}
                  initial={{ scale: 0.6, opacity: 0, y: 8 }}
                  animate={{ scale: 1, opacity: 1, y: 0 }}
                  transition={{ delay: idx * 0.06, duration: 0.25 }}
                  className="font-mono-km h-11 w-11 rounded-lg border-2 border-cyan-400/70 bg-cyan-500/15 flex items-center justify-center text-base font-bold text-cyan-300 shadow-md"
                >
                  {k}
                </motion.div>
              ))}
            </div>
          </div>
        )}

        {unlockCelebration.newAchievements.length > 0 && (
          <div className="space-y-2">
            <div className="flex items-center gap-2 text-xs font-medium text-amber-400">
              <Trophy className="w-3.5 h-3.5" />
              Achievements Earned
            </div>
            <div className="space-y-1.5">
              {unlockCelebration.newAchievements.map((id) => {
                const def = ACHIEVEMENTS_CATALOG.find((a) => a.id === id);
                return (
                  <div
                    key={id}
                    className="rounded-lg border px-3 py-2 text-xs flex items-center justify-between"
                    style={{ borderColor: 'var(--km-border)', backgroundColor: 'var(--km-bg)' }}
                  >
                    <span className="font-medium">{def?.title || id}</span>
                    <span className="font-mono-km text-amber-400">+{def?.xpBonus || 0} XP</span>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {unlockCelebration.nextMission && (
          <div
            className="rounded-xl border p-3.5 text-xs space-y-1"
            style={{ borderColor: 'var(--km-border)', backgroundColor: 'var(--km-bg)' }}
          >
            <div className="text-[var(--km-text-muted)]">Next Recommended Mission</div>
            <div className="text-sm font-semibold">{unlockCelebration.nextMission.title}</div>
            <div className="text-[var(--km-text-muted)]">
              Target {unlockCelebration.nextMission.targetWpm} WPM · Min {unlockCelebration.nextMission.minAccuracy}% Acc
            </div>
          </div>
        )}

        <div className="flex items-center justify-end gap-3 pt-1">
          <Button variant="secondary" onClick={dismissUnlockCelebration}>
            Close
          </Button>
          {unlockCelebration.nextMission && (
            <Button
              onClick={() => {
                const next = unlockCelebration.nextMission!;
                dismissUnlockCelebration();
                launchPractice({ mode: next.mode, mission: next });
              }}
            >
              Start Next Mission
              <ArrowRight className="w-4 h-4" />
            </Button>
          )}
        </div>
      </div>
    </Dialog>
  );
};
