import React, { useState } from 'react';
import {
  Bot,
  Calendar,
  Code2,
  EyeOff,
  FileText,
  Gauge,
  Ghost,
  Keyboard,
  Maximize,
  Play,
  Quote,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { getDailyWordChallengeText } from '../../data/missions';
import { getLocalDateString } from '../../lib/typingEngine';
import { cn } from '../../lib/utils';
import { PracticeMode } from '../../types/keymaster';
import { Button, Card, Input, Textarea } from '../ui/primitives';

const DURATIONS = [15, 30, 60, 120, 180];

const TEST_CONTENT_TYPES: Array<{ id: PracticeMode; label: string }> = [
  { id: 'sentences', label: 'Natural Sentences' },
  { id: 'words', label: 'Common Words' },
  { id: 'paragraphs', label: 'Paragraphs' },
  { id: 'numbers', label: 'Numbers' },
  { id: 'symbols', label: 'Symbols' },
  { id: 'coding', label: 'Code Snippets' },
  { id: 'random', label: 'Random Chars' },
];

export const TypingTestCenter: React.FC = () => {
  const { account, launchPractice } = useApp();
  const [durationSec, setDurationSec] = useState(60);
  const [customDuration, setCustomDuration] = useState(90);
  const [useCustomDuration, setUseCustomDuration] = useState(false);
  const [contentMode, setContentMode] = useState<PracticeMode>('sentences');
  const [aiWpm, setAiWpm] = useState(Math.max(45, Math.round(account.progress.avgWpm || 50)));
  const [customLessonText, setCustomLessonText] = useState(
    'Paste or write any article, speech, code block, or personal study notes here to practice typing them.'
  );

  const effectiveDuration = useCustomDuration ? Math.max(10, Math.min(600, customDuration)) : durationSec;
  const todayStr = getLocalDateString();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold tracking-tight">
          Typing Test Center &amp; Game Modes
        </h1>
        <p className="text-sm text-[var(--km-text-muted)] mt-1">
          Take verified timed speed tests or challenge yourself with AI Race, Ghost Mode, Blind Typing, Coding, and Daily Challenges.
        </p>
      </div>

      {/* Verified Timed Speed Test Card */}
      <Card className="p-5 sm:p-6 space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 text-xs text-cyan-400 font-medium">
              <Gauge className="w-4 h-4" />
              Verified Speed Assessment
            </div>
            <h2 className="font-display text-xl font-bold mt-1">
              {effectiveDuration}-Second Official Typing Test
            </h2>
            <p className="text-xs text-[var(--km-text-muted)] mt-1">
              Verified test scores rank separately on the public leaderboard and record your personal best.
            </p>
          </div>
          <Button
            size="lg"
            onClick={() =>
              launchPractice({
                mode: contentMode,
                title: `${effectiveDuration}s Verified Typing Test`,
                durationSec: effectiveDuration,
                isVerifiedTest: true,
              })
            }
          >
            <Play className="w-4 h-4" />
            Start {effectiveDuration}s Test
          </Button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5 pt-2 border-t" style={{ borderColor: 'var(--km-border)' }}>
          <div className="space-y-2">
            <div className="text-xs font-medium text-[var(--km-text-muted)]">Test Duration</div>
            <div className="flex flex-wrap items-center gap-2">
              {DURATIONS.map((sec) => (
                <button
                  key={sec}
                  type="button"
                  onClick={() => {
                    setUseCustomDuration(false);
                    setDurationSec(sec);
                  }}
                  style={{
                    backgroundColor:
                      !useCustomDuration && durationSec === sec
                        ? 'var(--km-primary)'
                        : 'var(--km-surface-alt)',
                    borderColor: 'var(--km-border)',
                  }}
                  className={cn(
                    'px-3 py-1.5 rounded-lg border text-xs font-mono-km font-semibold cursor-pointer',
                    !useCustomDuration && durationSec === sec ? 'text-white' : 'text-[var(--km-text)]'
                  )}
                >
                  {sec}s
                </button>
              ))}
              <button
                type="button"
                onClick={() => setUseCustomDuration(true)}
                style={{
                  backgroundColor: useCustomDuration ? 'var(--km-primary)' : 'var(--km-surface-alt)',
                  borderColor: 'var(--km-border)',
                }}
                className={cn(
                  'px-3 py-1.5 rounded-lg border text-xs font-medium cursor-pointer',
                  useCustomDuration ? 'text-white' : 'text-[var(--km-text)]'
                )}
              >
                Custom
              </button>
              {useCustomDuration && (
                <Input
                  type="number"
                  min={10}
                  max={600}
                  value={customDuration}
                  onChange={(e) => setCustomDuration(Number(e.target.value))}
                  className="w-24 h-8 text-xs font-mono-km"
                />
              )}
            </div>
          </div>

          <div className="space-y-2">
            <div className="text-xs font-medium text-[var(--km-text-muted)]">Text Material</div>
            <div className="flex flex-wrap items-center gap-2">
              {TEST_CONTENT_TYPES.map((ct) => (
                <button
                  key={ct.id}
                  type="button"
                  onClick={() => setContentMode(ct.id)}
                  style={{
                    backgroundColor:
                      contentMode === ct.id ? 'var(--km-surface-alt)' : 'transparent',
                    borderColor: contentMode === ct.id ? 'var(--km-primary)' : 'var(--km-border)',
                  }}
                  className="px-2.5 py-1.5 rounded-lg border text-xs font-medium cursor-pointer"
                >
                  {ct.label}
                </button>
              ))}
            </div>
          </div>
        </div>
      </Card>

      {/* Specialized Game & Training Modes */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        <Card className="p-5 flex flex-col justify-between gap-4">
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <Bot className="w-5 h-5 text-cyan-400" />
              <span className="font-mono-km text-xs text-[var(--km-text-muted)]">AI Pace: {aiWpm} WPM</span>
            </div>
            <h3 className="font-display text-base font-semibold">Typing Race vs AI</h3>
            <p className="text-xs text-[var(--km-text-muted)]">
              Race head-to-head against a live AI pace cursor at your chosen WPM target.
            </p>
            <div className="flex items-center gap-2 pt-1">
              <span className="text-xs text-[var(--km-text-muted)]">Bot WPM:</span>
              <Input
                type="number"
                min={20}
                max={160}
                value={aiWpm}
                onChange={(e) => setAiWpm(Number(e.target.value) || 45)}
                className="w-20 h-8 text-xs font-mono-km"
              />
            </div>
          </div>
          <Button
            onClick={() =>
              launchPractice({ mode: 'race-ai', title: `AI Race (${aiWpm} WPM)`, aiWpm })
            }
          >
            Start AI Race
          </Button>
        </Card>

        <Card className="p-5 flex flex-col justify-between gap-4">
          <div className="space-y-2">
            <Ghost className="w-5 h-5 text-amber-400" />
            <h3 className="font-display text-base font-semibold">Ghost Mode (Personal Best)</h3>
            <p className="text-xs text-[var(--km-text-muted)]">
              Compete against the exact keystroke-by-keystroke replay of your personal best run (
              {account.progress.bestGhostWpm ? `${account.progress.bestGhostWpm} WPM` : 'Baseline 45 WPM'}).
            </p>
          </div>
          <Button
            variant="secondary"
            onClick={() => launchPractice({ mode: 'ghost', title: 'Ghost Replay Challenge' })}
          >
            Race Personal Ghost
          </Button>
        </Card>

        <Card className="p-5 flex flex-col justify-between gap-4">
          <div className="space-y-2">
            <EyeOff className="w-5 h-5 text-indigo-400" />
            <h3 className="font-display text-base font-semibold">Blind Typing Mode</h3>
            <p className="text-xs text-[var(--km-text-muted)]">
              Upcoming text blurs away so you develop genuine touch-typing recall without visual peeking.
            </p>
          </div>
          <Button
            variant="secondary"
            onClick={() => launchPractice({ mode: 'blind', title: 'Blind Typing Drill' })}
          >
            Start Blind Typing
          </Button>
        </Card>

        <Card className="p-5 flex flex-col justify-between gap-4">
          <div className="space-y-2">
            <Maximize className="w-5 h-5 text-emerald-400" />
            <h3 className="font-display text-base font-semibold">Focus Mode</h3>
            <p className="text-xs text-[var(--km-text-muted)]">
              Zero-distraction typing canvas hiding overlays for pure flow-state prose practice.
            </p>
          </div>
          <Button
            variant="secondary"
            onClick={() => launchPractice({ mode: 'focus', title: 'Zen Focus Mode' })}
          >
            Enter Focus Mode
          </Button>
        </Card>

        <Card className="p-5 flex flex-col justify-between gap-4">
          <div className="space-y-2">
            <Calendar className="w-5 h-5 text-amber-400" />
            <h3 className="font-display text-base font-semibold">Daily Word Challenge</h3>
            <p className="text-xs text-[var(--km-text-muted)]">
              Same deterministic word sequence for everyone today ({todayStr}).
            </p>
          </div>
          <Button
            variant="secondary"
            onClick={() =>
              launchPractice({
                mode: 'daily-word',
                title: `Daily Word Challenge (${todayStr})`,
                customText: getDailyWordChallengeText(todayStr),
              })
            }
          >
            Play Today&apos;s Challenge
          </Button>
        </Card>

        <Card className="p-5 flex flex-col justify-between gap-4">
          <div className="space-y-2">
            <div className="flex items-center gap-3">
              <Code2 className="w-5 h-5 text-cyan-400" />
              <Quote className="w-5 h-5 text-emerald-400" />
              <Keyboard className="w-5 h-5 text-indigo-400" />
            </div>
            <h3 className="font-display text-base font-semibold">Coding, Quotes &amp; Shortcuts</h3>
            <p className="text-xs text-[var(--km-text-muted)]">
              Launch specialized drills for TypeScript syntax, classic quotes, or productivity shortcuts.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button size="sm" variant="secondary" onClick={() => launchPractice({ mode: 'coding', title: 'Coding Playground' })}>
              Code
            </Button>
            <Button size="sm" variant="secondary" onClick={() => launchPractice({ mode: 'quote', title: 'Random Quote' })}>
              Quote
            </Button>
            <Button size="sm" variant="secondary" onClick={() => launchPractice({ mode: 'shortcuts', title: 'Keyboard Shortcuts' })}>
              Shortcuts
            </Button>
          </div>
        </Card>
      </div>

      {/* Custom Lesson Creator */}
      <Card className="p-5 space-y-3">
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <FileText className="w-4 h-4 text-cyan-400" />
            <h2 className="font-display text-base font-semibold">Custom Lesson Creator</h2>
          </div>
          <Button
            size="sm"
            disabled={customLessonText.trim().length < 10}
            onClick={() =>
              launchPractice({
                mode: 'custom-text',
                title: 'Custom Lesson',
                customText: customLessonText.trim(),
              })
            }
          >
            <Play className="w-3.5 h-3.5" />
            Practice This Text
          </Button>
        </div>
        <Textarea
          value={customLessonText}
          onChange={(e) => setCustomLessonText(e.target.value)}
          placeholder="Paste any paragraph, code snippet, or study material..."
        />
      </Card>
    </div>
  );
};
