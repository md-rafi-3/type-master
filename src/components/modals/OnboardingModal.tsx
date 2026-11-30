import React, { useEffect, useRef, useState } from 'react';
import { ArrowRight, CheckCircle2, Gauge, Keyboard } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { calculateTypingMetrics } from '../../lib/typingEngine';
import { cn } from '../../lib/utils';
import { LearningLevel } from '../../types/keymaster';
import { Button, Dialog } from '../ui/primitives';

const LEVELS: Array<{
  id: LearningLevel;
  title: string;
  range: string;
  summary: string;
}> = [
  {
    id: 'beginner',
    title: 'Beginner',
    range: '0–25 WPM',
    summary: 'Start from F & J homing bumps, home row, top row, bottom row, and basic words.',
  },
  {
    id: 'intermediate',
    title: 'Intermediate',
    range: '25–45 WPM',
    summary: 'Build fluency with numbers, Shift symbols, longer paragraphs, and blind typing.',
  },
  {
    id: 'advanced',
    title: 'Advanced',
    range: '45–75 WPM',
    summary: 'Sharpen complex vocabulary, programming syntax, dense punctuation, and speed drills.',
  },
  {
    id: 'expert',
    title: 'Expert',
    range: '75+ WPM',
    summary: 'Push for 80–100+ WPM endurance, surgical accuracy, and multi-minute pro trials.',
  },
];

const PLACEMENT_TEXT =
  'Focus on smooth finger placement over the home row keys. Accuracy builds effortless speed when every transition feels calm and deliberate.';

export const OnboardingModal: React.FC = () => {
  const { onboardingOpen, setOnboardingOpen, setLearningLevel, showToast } = useApp();
  const [selectedLevel, setSelectedLevel] = useState<LearningLevel>('beginner');
  const [mode, setMode] = useState<'choose' | 'placement'>('choose');
  const [typed, setTyped] = useState('');
  const [recommended, setRecommended] = useState<{
    level: LearningLevel;
    wpm: number;
    accuracy: number;
  } | null>(null);
  const startRef = useRef<number | null>(null);

  useEffect(() => {
    if (!onboardingOpen || mode !== 'placement' || recommended) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      if (e.key === 'Backspace') {
        e.preventDefault();
        setTyped((p) => p.slice(0, -1));
        return;
      }
      if (e.key.length !== 1) return;
      if (e.key === ' ') e.preventDefault();
      if (!startRef.current) startRef.current = performance.now();

      setTyped((prev) => {
        const next = prev + e.key;
        if (next.length >= 70 || next.length >= PLACEMENT_TEXT.length) {
          const elapsed = Math.max(2, (performance.now() - (startRef.current || performance.now())) / 1000);
          let correct = 0;
          let errors = 0;
          for (let i = 0; i < next.length; i++) {
            if (next[i] === PLACEMENT_TEXT[i]) correct++;
            else errors++;
          }
          const metrics = calculateTypingMetrics({
            totalTypedChars: next.length,
            correctChars: correct,
            uncorrectedErrors: errors,
            correctedErrors: 0,
            elapsedSeconds: elapsed,
          });
          const rec: LearningLevel =
            metrics.netWpm >= 75 && metrics.accuracy >= 93
              ? 'expert'
              : metrics.netWpm >= 45 && metrics.accuracy >= 90
              ? 'advanced'
              : metrics.netWpm >= 25
              ? 'intermediate'
              : 'beginner';
          setSelectedLevel(rec);
          setRecommended({ level: rec, wpm: metrics.netWpm, accuracy: metrics.accuracy });
        }
        return next;
      });
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [mode, onboardingOpen, recommended]);

  const handleConfirm = async () => {
    await setLearningLevel(selectedLevel);
    setOnboardingOpen(false);
    showToast(`Starting roadmap set to ${selectedLevel}.`, 'success');
  };

  return (
    <Dialog
      open={onboardingOpen}
      onClose={() => {
        void handleConfirm();
      }}
      maxWidth="max-w-2xl"
      title="Welcome to KeyMaster"
      description="Choose your starting track or take a quick placement check to calibrate your roadmap."
    >
      {mode === 'choose' ? (
        <div className="space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {LEVELS.map((lvl) => {
              const active = selectedLevel === lvl.id;
              return (
                <button
                  key={lvl.id}
                  type="button"
                  onClick={() => setSelectedLevel(lvl.id)}
                  style={{
                    backgroundColor: active ? 'var(--km-surface-alt)' : 'var(--km-bg)',
                    borderColor: active ? 'var(--km-primary)' : 'var(--km-border)',
                  }}
                  className={cn(
                    'rounded-xl border p-4 text-left transition-all cursor-pointer',
                    active && 'ring-1 ring-cyan-400/50'
                  )}
                >
                  <div className="flex items-center justify-between">
                    <span className="font-display font-semibold">{lvl.title}</span>
                    <span className="font-mono-km text-xs text-cyan-400">{lvl.range}</span>
                  </div>
                  <p className="text-xs text-[var(--km-text-muted)] mt-1.5 leading-relaxed">
                    {lvl.summary}
                  </p>
                </button>
              );
            })}
          </div>

          <div
            className="flex flex-wrap items-center justify-between gap-3 rounded-xl border p-4"
            style={{ backgroundColor: 'var(--km-surface-alt)', borderColor: 'var(--km-border)' }}
          >
            <div className="flex items-center gap-3">
              <Gauge className="w-5 h-5 text-cyan-400 shrink-0" />
              <div>
                <p className="text-sm font-medium">Unsure where to start?</p>
                <p className="text-xs text-[var(--km-text-muted)]">
                  Type 70 characters in our quick placement check to get a tailored recommendation.
                </p>
              </div>
            </div>
            <Button
              variant="secondary"
              size="sm"
              onClick={() => {
                setTyped('');
                setRecommended(null);
                startRef.current = null;
                setMode('placement');
              }}
            >
              <Keyboard className="w-4 h-4" />
              Take Placement Test
            </Button>
          </div>

          <div className="flex items-center justify-end gap-3 pt-1">
            <Button onClick={handleConfirm}>
              Enter Academy
              <ArrowRight className="w-4 h-4" />
            </Button>
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          {!recommended ? (
            <>
              <div
                className="rounded-xl border p-4 font-mono-km text-base leading-relaxed"
                style={{ backgroundColor: 'var(--km-bg)', borderColor: 'var(--km-border)' }}
              >
                {PLACEMENT_TEXT.slice(0, 75).split('').map((ch, idx) => {
                  const isTyped = idx < typed.length;
                  const match = isTyped && typed[idx] === ch;
                  return (
                    <span
                      key={idx}
                      style={{
                        color: isTyped
                          ? match
                            ? 'var(--km-key-correct)'
                            : 'var(--km-key-incorrect)'
                          : idx === typed.length
                          ? 'var(--km-highlight)'
                          : 'var(--km-text-muted)',
                      }}
                    >
                      {ch}
                    </span>
                  );
                })}
              </div>
              <p className="text-xs text-[var(--km-text-muted)]">
                Type on your physical keyboard ({typed.length}/70 characters).
              </p>
              <div className="flex justify-between">
                <Button variant="ghost" size="sm" onClick={() => setMode('choose')}>
                  Back
                </Button>
              </div>
            </>
          ) : (
            <div className="space-y-4">
              <div
                className="rounded-xl border p-4 space-y-2"
                style={{ backgroundColor: 'var(--km-surface-alt)', borderColor: 'var(--km-primary)' }}
              >
                <div className="flex items-center gap-2 text-emerald-400 text-sm font-semibold">
                  <CheckCircle2 className="w-4 h-4" />
                  Placement Complete
                </div>
                <p className="text-sm">
                  Measured <strong className="font-mono-km text-cyan-400">{recommended.wpm} WPM</strong> at{' '}
                  <strong className="font-mono-km">{recommended.accuracy}%</strong> accuracy. Recommended level:{' '}
                  <strong className="capitalize text-cyan-300">{recommended.level}</strong>.
                </p>
              </div>
              <div className="flex items-center justify-end gap-3">
                <Button variant="secondary" onClick={() => setMode('choose')}>
                  Change Level
                </Button>
                <Button onClick={handleConfirm}>
                  Start {recommended.level} Roadmap
                  <ArrowRight className="w-4 h-4" />
                </Button>
              </div>
            </div>
          )}
        </div>
      )}
    </Dialog>
  );
};
