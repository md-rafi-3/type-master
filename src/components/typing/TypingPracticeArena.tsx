import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Award,
  Bot,
  CheckCircle2,
  Copy,
  EyeOff,
  Ghost,
  Maximize2,
  Minimize2,
  Pause,
  Play,
  RotateCcw,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { charNeedsShift, getCodeForChar } from '../../data/keyboardLayouts';
import { generatePracticeTextForMode } from '../../data/missions';
import { soundEngine } from '../../lib/audioEngine';
import { calculateTypingMetrics, getLocalDateString } from '../../lib/typingEngine';
import { cn } from '../../lib/utils';
import {
  KeyErrorStat,
  KeystrokeEventRecord,
  TypingSession,
} from '../../types/keymaster';
import { FingerGuide } from '../keyboard/FingerGuide';
import { MechanicalKeyboard } from '../keyboard/MechanicalKeyboard';
import { Button, Card, Progress } from '../ui/primitives';

export const TypingPracticeArena: React.FC = () => {
  const {
    account,
    activeKeyboard,
    activePractice,
    closePractice,
    launchPractice,
    recordSession,
    updateSoundSettings,
    showToast,
  } = useApp();

  const arenaRef = useRef<HTMLDivElement>(null);

  const initialText = useMemo(() => {
    if (!activePractice) return '';
    if (activePractice.mission) return activePractice.mission.practiceText;
    if (activePractice.customText) return activePractice.customText;
    return generatePracticeTextForMode(activePractice.mode, activePractice.durationSec ? 520 : 240);
  }, [activePractice]);

  const [targetText, setTargetText] = useState(initialText);
  const [typedChars, setTypedChars] = useState<string[]>([]);
  const [status, setStatus] = useState<'idle' | 'running' | 'paused' | 'completed'>('idle');
  const [elapsedMs, setElapsedMs] = useState(0);
  const [pressedCodes, setPressedCodes] = useState<Set<string>>(new Set());
  const [errorCode, setErrorCode] = useState<string | null>(null);
  const [lastRipple, setLastRipple] = useState<{ row: number; col: number; time: number } | null>(null);
  const [showFingerGuide, setShowFingerGuide] = useState(true);
  const [showFingerColors, setShowFingerColors] = useState(
    account.profile.learningLevel === 'beginner'
  );
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [completedSummary, setCompletedSummary] = useState<{
    session: TypingSession;
    passedMission?: boolean;
    xpEarned: number;
    isNewBest: boolean;
  } | null>(null);

  // High-frequency mutable refs to avoid lag during rapid typing
  const typedCharsRef = useRef<string[]>([]);
  const startTimeRef = useRef<number | null>(null);
  const accumulatedMsRef = useRef<number>(0);
  const lastKeyTimeRef = useRef<number>(0);
  const correctedErrorsRef = useRef<number>(0);
  const totalTypedAttemptsRef = useRef<number>(0);
  const perKeyStatsRef = useRef<Record<string, KeyErrorStat>>({});
  const ghostTimelineRef = useRef<KeystrokeEventRecord[]>([]);
  const textViewportRef = useRef<HTMLDivElement>(null);

  // Reset when activePractice changes
  useEffect(() => {
    setTargetText(initialText);
    setTypedChars([]);
    typedCharsRef.current = [];
    setStatus('idle');
    setElapsedMs(0);
    setCompletedSummary(null);
    startTimeRef.current = null;
    accumulatedMsRef.current = 0;
    lastKeyTimeRef.current = 0;
    correctedErrorsRef.current = 0;
    totalTypedAttemptsRef.current = 0;
    perKeyStatsRef.current = {};
    ghostTimelineRef.current = [];
  }, [initialText]);

  const durationLimitSec = activePractice?.durationSec;
  const isTimedMode = Boolean(durationLimitSec && durationLimitSec > 0);
  const isBlindMode = activePractice?.mode === 'blind';
  const isFocusMode = activePractice?.mode === 'focus';
  const isRaceAi = activePractice?.mode === 'race-ai';
  const isGhostMode = activePractice?.mode === 'ghost';

  const aiTargetWpm = activePractice?.aiWpm || Math.max(35, account.progress.avgWpm || 45);

  const finishSession = useCallback(
    async (finalTyped: string[], finalElapsedMs: number) => {
      if (!activePractice) return;
      setStatus('completed');

      let correctChars = 0;
      let uncorrectedErrors = 0;
      for (let i = 0; i < finalTyped.length; i++) {
        if (finalTyped[i] === targetText[i]) correctChars++;
        else uncorrectedErrors++;
      }

      const elapsedSec = Math.max(1, finalElapsedMs / 1000);
      const metrics = calculateTypingMetrics({
        totalTypedChars: finalTyped.length,
        correctChars,
        uncorrectedErrors,
        correctedErrors: correctedErrorsRef.current,
        elapsedSeconds: elapsedSec,
      });

      const xpBase = Math.max(
        15,
        Math.round((metrics.netWpm * 0.6 + (metrics.accuracy / 100) * 20) * Math.min(2.5, elapsedSec / 30))
      );

      const prevBest = account.progress.bestWpm;
      const session: TypingSession = {
        id: `sess-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        createdAt: new Date().toISOString(),
        localDate: getLocalDateString(),
        mode: activePractice.mode,
        missionId: activePractice.mission?.id,
        missionTitle: activePractice.mission?.title || activePractice.title,
        durationSec: Math.round(elapsedSec * 10) / 10,
        grossWpm: metrics.grossWpm,
        netWpm: metrics.netWpm,
        cpm: metrics.cpm,
        accuracy: metrics.accuracy,
        correctChars,
        incorrectChars: uncorrectedErrors,
        correctedErrors: correctedErrorsRef.current,
        uncorrectedErrors,
        totalChars: finalTyped.length,
        xpEarned: xpBase,
        isVerifiedTest: Boolean(activePractice.isVerifiedTest),
        perKeyStats: perKeyStatsRef.current,
        ghostTimeline: ghostTimelineRef.current.slice(0, 600),
      };

      const res = await recordSession(session, activePractice.mission);
      setCompletedSummary({
        session,
        passedMission: res.passedMission,
        xpEarned: res.xpEarned,
        isNewBest: metrics.netWpm > prevBest && metrics.netWpm > 0,
      });
    },
    [account.progress.bestWpm, activePractice, recordSession, targetText]
  );

  // Live timer loop
  useEffect(() => {
    if (status !== 'running') return;
    const interval = window.setInterval(() => {
      if (startTimeRef.current === null) return;
      const nowElapsed = accumulatedMsRef.current + (performance.now() - startTimeRef.current);
      setElapsedMs(nowElapsed);

      if (isTimedMode && durationLimitSec && nowElapsed >= durationLimitSec * 1000) {
        window.clearInterval(interval);
        void finishSession(typedCharsRef.current, durationLimitSec * 1000);
      }
    }, 100);
    return () => window.clearInterval(interval);
  }, [durationLimitSec, finishSession, isTimedMode, status]);

  const handleRestart = useCallback(() => {
    const freshText =
      activePractice?.mission?.practiceText ||
      activePractice?.customText ||
      generatePracticeTextForMode(
        activePractice?.mode || 'words',
        activePractice?.durationSec ? 520 : 240
      );
    setTargetText(freshText);
    setTypedChars([]);
    typedCharsRef.current = [];
    setStatus('idle');
    setElapsedMs(0);
    setCompletedSummary(null);
    startTimeRef.current = null;
    accumulatedMsRef.current = 0;
    lastKeyTimeRef.current = 0;
    correctedErrorsRef.current = 0;
    totalTypedAttemptsRef.current = 0;
    perKeyStatsRef.current = {};
    ghostTimelineRef.current = [];
  }, [activePractice]);

  const togglePause = useCallback(() => {
    if (status === 'running') {
      if (startTimeRef.current !== null) {
        accumulatedMsRef.current += performance.now() - startTimeRef.current;
        startTimeRef.current = null;
      }
      setStatus('paused');
    } else if (status === 'paused') {
      startTimeRef.current = performance.now();
      setStatus('running');
    }
  }, [status]);

  const toggleFullscreen = useCallback(() => {
    if (!document.fullscreenElement && arenaRef.current) {
      void arenaRef.current.requestFullscreen?.().catch(() => {});
      setIsFullscreen(true);
    } else if (document.fullscreenElement) {
      void document.exitFullscreen?.().catch(() => {});
      setIsFullscreen(false);
    }
  }, []);

  // Global physical keyboard listener
  useEffect(() => {
    if (!activePractice) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      // Ignore browser shortcuts
      if (e.ctrlKey || e.metaKey || e.altKey) {
        if (e.key === 'Escape') closePractice();
        return;
      }

      if (e.key === 'Escape') {
        e.preventDefault();
        if (status === 'running') togglePause();
        else closePractice();
        return;
      }

      soundEngine.unlock();

      // Virtual keyboard physical keydown + sound (skip OS key repeat)
      if (!e.repeat) {
        setPressedCodes((prev) => {
          const next = new Set(prev);
          next.add(e.code);
          return next;
        });
        soundEngine.playKeyPress(e.code, account.soundSettings);

        if (activeKeyboard.rgbMode === 'ripple') {
          setLastRipple({ row: 2, col: Math.floor(Math.random() * 12), time: Date.now() });
        }
      }

      if (status === 'completed' || status === 'paused') return;

      // Ignore pure modifier keys for character matching
      if (
        e.key === 'Shift' ||
        e.key === 'CapsLock' ||
        e.key === 'Tab' ||
        e.key === 'Control' ||
        e.key === 'Alt' ||
        e.key === 'Meta' ||
        e.key.startsWith('Arrow') ||
        (e.key.startsWith('F') && e.key.length > 1)
      ) {
        if (e.key === 'Tab') e.preventDefault();
        return;
      }

      if (e.key === ' ') {
        e.preventDefault();
      }

      if (e.key === 'Backspace') {
        e.preventDefault();
        const curr = typedCharsRef.current;
        if (curr.length === 0) return;
        const removedIdx = curr.length - 1;
        if (curr[removedIdx] !== targetText[removedIdx]) {
          correctedErrorsRef.current += 1;
        }
        const next = curr.slice(0, -1);
        typedCharsRef.current = next;
        setTypedChars(next);
        return;
      }

      if (e.key.length !== 1 && e.key !== 'Enter') return;
      const typedChar = e.key === 'Enter' ? '\n' : e.key;

      const curr = typedCharsRef.current;
      const idx = curr.length;
      if (idx >= targetText.length) return;

      const now = performance.now();
      if (status === 'idle') {
        startTimeRef.current = now;
        lastKeyTimeRef.current = now;
        setStatus('running');
      }

      const latency = lastKeyTimeRef.current ? Math.min(2500, Math.round(now - lastKeyTimeRef.current)) : 180;
      lastKeyTimeRef.current = now;
      const elapsedSinceStart =
        accumulatedMsRef.current + (startTimeRef.current ? now - startTimeRef.current : 0);

      const expected = targetText[idx];
      const isCorrect = typedChar === expected;
      totalTypedAttemptsRef.current += 1;

      const statKey = expected.toUpperCase();
      if (!perKeyStatsRef.current[statKey]) {
        perKeyStatsRef.current[statKey] = { attempts: 0, errors: 0, totalLatencyMs: 0 };
      }
      perKeyStatsRef.current[statKey].attempts += 1;
      perKeyStatsRef.current[statKey].totalLatencyMs += latency;
      if (!isCorrect) {
        perKeyStatsRef.current[statKey].errors += 1;
        setErrorCode(e.code);
        window.setTimeout(() => setErrorCode((c) => (c === e.code ? null : c)), 190);
      }

      ghostTimelineRef.current.push({
        t: Math.round(elapsedSinceStart),
        idx: idx + 1,
        correct: isCorrect,
      });

      const next = [...curr, typedChar];
      typedCharsRef.current = next;
      setTypedChars(next);

      if (isTimedMode && next.length >= targetText.length - 40) {
        setTargetText((t) => `${t} ${generatePracticeTextForMode(activePractice.mode, 180)}`);
      }

      if (!isTimedMode && next.length >= targetText.length) {
        void finishSession(next, elapsedSinceStart);
      }
    };

    const handleKeyUp = (e: KeyboardEvent) => {
      setPressedCodes((prev) => {
        if (!prev.has(e.code)) return prev;
        const next = new Set(prev);
        next.delete(e.code);
        return next;
      });
      soundEngine.playKeyRelease(e.code, account.soundSettings);
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
    };
  }, [
    account.soundSettings,
    activeKeyboard.rgbMode,
    activePractice,
    closePractice,
    finishSession,
    isTimedMode,
    status,
    targetText,
    togglePause,
  ]);

  // Keep active character scrolled nicely into view
  useEffect(() => {
    const el = textViewportRef.current?.querySelector('[data-active-char="true"]');
    if (el) {
      el.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    }
  }, [typedChars.length]);

  if (!activePractice) return null;

  // Live Metrics
  let liveCorrect = 0;
  let liveErrors = 0;
  for (let i = 0; i < typedChars.length; i++) {
    if (typedChars[i] === targetText[i]) liveCorrect++;
    else liveErrors++;
  }
  const liveMetrics = calculateTypingMetrics({
    totalTypedChars: typedChars.length,
    correctChars: liveCorrect,
    uncorrectedErrors: liveErrors,
    correctedErrors: correctedErrorsRef.current,
    elapsedSeconds: elapsedMs / 1000,
  });

  const nextChar = targetText[typedChars.length] || '';
  const targetCode = getCodeForChar(nextChar);
  const targetShiftSide = charNeedsShift(nextChar);

  const progressPct = isTimedMode && durationLimitSec
    ? Math.min(100, (elapsedMs / (durationLimitSec * 1000)) * 100)
    : Math.min(100, (typedChars.length / Math.max(1, targetText.length)) * 100);

  const remainingSeconds =
    isTimedMode && durationLimitSec
      ? Math.max(0, Math.ceil(durationLimitSec - elapsedMs / 1000))
      : Math.floor(elapsedMs / 1000);

  // AI & Ghost Rival positions
  const aiCharIndex = isRaceAi
    ? Math.min(targetText.length, Math.floor(((aiTargetWpm * 5) / 60) * (elapsedMs / 1000)))
    : -1;

  let ghostCharIndex = -1;
  if (isGhostMode && account.progress.bestGhostTimeline?.length) {
    const tl = account.progress.bestGhostTimeline;
    for (let i = tl.length - 1; i >= 0; i--) {
      if (tl[i].t <= elapsedMs) {
        ghostCharIndex = Math.min(targetText.length, tl[i].idx);
        break;
      }
    }
  }

  const copyResultSummary = () => {
    if (!completedSummary) return;
    const s = completedSummary.session;
    const summary = `KEYMASTER Result · ${s.missionTitle || s.mode.toUpperCase()} · ${s.netWpm} Net WPM · ${s.accuracy}% Accuracy · ${s.cpm} CPM`;
    void navigator.clipboard?.writeText(summary);
    showToast('Result summary copied to clipboard.', 'success');
  };

  return (
    <div
      ref={arenaRef}
      className="fixed inset-0 z-40 flex flex-col overflow-y-auto"
      style={{
        backgroundColor: account.uiCustomization.practiceBg.primaryColor || 'var(--km-bg)',
        backgroundImage:
          account.uiCustomization.practiceBg.type === 'gradient'
            ? `linear-gradient(160deg, ${account.uiCustomization.practiceBg.primaryColor}, ${account.uiCustomization.practiceBg.secondaryColor})`
            : undefined,
      }}
    >
      {/* Top Practice Toolbar */}
      <header
        className="flex flex-wrap items-center justify-between gap-4 border-b px-5 py-3 shrink-0"
        style={{
          backgroundColor: 'var(--km-surface)',
          borderColor: 'var(--km-border)',
        }}
      >
        <div className="flex items-center gap-3 min-w-0">
          <Button variant="ghost" size="sm" onClick={closePractice}>
            <X className="w-4 h-4" />
            Exit
          </Button>
          <span className="text-[var(--km-text-muted)]" aria-hidden="true">·</span>
          <div className="truncate">
            <h2 className="font-display text-sm sm:text-base font-semibold truncate">
              {activePractice.mission?.title || activePractice.title || 'Practice Session'}
            </h2>
            <p className="text-xs text-[var(--km-text-muted)]">
              {activePractice.mission
                ? `Target ${activePractice.mission.targetWpm} WPM · Min ${activePractice.mission.minAccuracy}% Acc`
                : isRaceAi
                ? `AI Rival Pace: ${aiTargetWpm} WPM`
                : isGhostMode
                ? `Ghost Pace: ${account.progress.bestGhostWpm || 45} WPM`
                : isBlindMode
                ? 'Blind Typing Mode (text hidden)'
                : `${activePractice.mode.replace('-', ' ')} mode`}
            </p>
          </div>
        </div>

        {/* Live Telemetry Strip */}
        <div className="flex items-center gap-5 font-mono-km text-sm">
          <div>
            <span className="text-xs text-[var(--km-text-muted)] mr-1.5">WPM</span>
            <span className="text-lg font-bold text-cyan-400">{liveMetrics.netWpm}</span>
          </div>
          <div>
            <span className="text-xs text-[var(--km-text-muted)] mr-1.5">ACC</span>
            <span className="text-lg font-bold">{liveMetrics.accuracy}%</span>
          </div>
          <div>
            <span className="text-xs text-[var(--km-text-muted)] mr-1.5">CPM</span>
            <span className="text-base font-semibold">{liveMetrics.cpm}</span>
          </div>
          <div>
            <span className="text-xs text-[var(--km-text-muted)] mr-1.5">
              {isTimedMode ? 'LEFT' : 'TIME'}
            </span>
            <span className="text-base font-semibold">{remainingSeconds}s</span>
          </div>
        </div>

        {/* Controls */}
        <div className="flex items-center gap-2 shrink-0">
          {!isFocusMode && (
            <>
              <Button
                variant="secondary"
                size="sm"
                onClick={() => setShowFingerColors((v) => !v)}
              >
                {showFingerColors ? 'Hide Finger Colors' : 'Finger Colors'}
              </Button>
              <Button
                variant="secondary"
                size="sm"
                onClick={() => setShowFingerGuide((v) => !v)}
              >
                {showFingerGuide ? 'Hide Guide' : 'Finger Guide'}
              </Button>
            </>
          )}
          <Button
            variant="ghost"
            size="icon"
            aria-label="Toggle mechanical sound"
            onClick={() => updateSoundSettings({ enabled: !account.soundSettings.enabled })}
          >
            {account.soundSettings.enabled ? (
              <Volume2 className="w-4 h-4 text-cyan-400" />
            ) : (
              <VolumeX className="w-4 h-4" />
            )}
          </Button>
          {status === 'running' || status === 'paused' ? (
            <Button variant="secondary" size="sm" onClick={togglePause}>
              {status === 'paused' ? <Play className="w-4 h-4" /> : <Pause className="w-4 h-4" />}
              {status === 'paused' ? 'Resume' : 'Pause'}
            </Button>
          ) : null}
          <Button variant="secondary" size="sm" onClick={handleRestart}>
            <RotateCcw className="w-4 h-4" />
            Restart
          </Button>
          <Button variant="ghost" size="icon" aria-label="Toggle fullscreen" onClick={toggleFullscreen}>
            {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
          </Button>
        </div>
      </header>

      {/* Main Arena Body */}
      <main className="flex-1 w-full max-w-[1220px] mx-auto px-4 sm:px-6 py-5 flex flex-col justify-between gap-4">
        <div className="space-y-3">
          <Progress value={progressPct} />

          {/* AI / Ghost Race Track */}
          {(isRaceAi || isGhostMode) && (
            <div
              className="rounded-xl border px-4 py-2.5 space-y-2 text-xs"
              style={{ backgroundColor: 'var(--km-surface)', borderColor: 'var(--km-border)' }}
            >
              <div className="flex items-center justify-between">
                <span className="font-medium text-cyan-400">You ({liveMetrics.netWpm} WPM)</span>
                <span className="flex items-center gap-1.5 text-amber-400 font-medium">
                  {isRaceAi ? <Bot className="w-3.5 h-3.5" /> : <Ghost className="w-3.5 h-3.5" />}
                  {isRaceAi ? `AI Rival (${aiTargetWpm} WPM)` : `Personal Ghost (${account.progress.bestGhostWpm || 45} WPM)`}
                </span>
              </div>
              <div className="relative h-2 rounded-full bg-slate-800 overflow-hidden">
                <div
                  className="absolute inset-y-0 left-0 bg-cyan-400/80 transition-all duration-150"
                  style={{ width: `${Math.min(100, (typedChars.length / Math.max(1, targetText.length)) * 100)}%` }}
                />
                <div
                  className="absolute top-0 bottom-0 w-1.5 bg-amber-400 rounded-full transition-all duration-150"
                  style={{
                    left: `${Math.min(
                      99,
                      (((isRaceAi ? aiCharIndex : ghostCharIndex) / Math.max(1, targetText.length)) * 100)
                    )}%`,
                  }}
                />
              </div>
            </div>
          )}
        </div>

        {/* Completed Summary OR Live Text Prompt */}
        {completedSummary ? (
          <Card className="p-6 sm:p-8 max-w-3xl mx-auto w-full space-y-6">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <div className="flex items-center gap-2 text-sm text-[var(--km-text-muted)]">
                  <span>{activePractice.mission ? 'Mission Result' : 'Session Complete'}</span>
                  {completedSummary.isNewBest && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span className="text-amber-400 font-semibold">New Personal Best</span>
                    </>
                  )}
                </div>
                <h3 className="font-display text-2xl font-bold mt-1">
                  {activePractice.mission
                    ? completedSummary.passedMission
                      ? 'Mission Passed'
                      : 'Keep Practicing — Target Not Met'
                    : 'Typing Session Summary'}
                </h3>
              </div>
              <div className="flex items-center gap-2 text-emerald-400 font-mono-km text-lg font-bold">
                <Award className="w-5 h-5" />
                +{completedSummary.xpEarned} XP
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
              <div className="rounded-lg border p-3.5" style={{ borderColor: 'var(--km-border)', backgroundColor: 'var(--km-surface-alt)' }}>
                <div className="text-xs text-[var(--km-text-muted)]">Net WPM</div>
                <div className="font-mono-km text-2xl font-bold text-cyan-400 mt-1">
                  {completedSummary.session.netWpm}
                </div>
              </div>
              <div className="rounded-lg border p-3.5" style={{ borderColor: 'var(--km-border)', backgroundColor: 'var(--km-surface-alt)' }}>
                <div className="text-xs text-[var(--km-text-muted)]">Gross WPM</div>
                <div className="font-mono-km text-2xl font-bold mt-1">
                  {completedSummary.session.grossWpm}
                </div>
              </div>
              <div className="rounded-lg border p-3.5" style={{ borderColor: 'var(--km-border)', backgroundColor: 'var(--km-surface-alt)' }}>
                <div className="text-xs text-[var(--km-text-muted)]">Accuracy</div>
                <div className="font-mono-km text-2xl font-bold text-emerald-400 mt-1">
                  {completedSummary.session.accuracy}%
                </div>
              </div>
              <div className="rounded-lg border p-3.5" style={{ borderColor: 'var(--km-border)', backgroundColor: 'var(--km-surface-alt)' }}>
                <div className="text-xs text-[var(--km-text-muted)]">CPM</div>
                <div className="font-mono-km text-2xl font-bold mt-1">
                  {completedSummary.session.cpm}
                </div>
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 text-xs border-t pt-4" style={{ borderColor: 'var(--km-border)' }}>
              <div>
                <span className="text-[var(--km-text-muted)] block">Correct Chars</span>
                <span className="font-mono-km text-sm font-semibold">{completedSummary.session.correctChars}</span>
              </div>
              <div>
                <span className="text-[var(--km-text-muted)] block">Incorrect Chars</span>
                <span className="font-mono-km text-sm font-semibold text-rose-400">{completedSummary.session.incorrectChars}</span>
              </div>
              <div>
                <span className="text-[var(--km-text-muted)] block">Corrected Mistakes</span>
                <span className="font-mono-km text-sm font-semibold text-amber-400">{completedSummary.session.correctedErrors}</span>
              </div>
              <div>
                <span className="text-[var(--km-text-muted)] block">Uncorrected</span>
                <span className="font-mono-km text-sm font-semibold">{completedSummary.session.uncorrectedErrors}</span>
              </div>
              <div>
                <span className="text-[var(--km-text-muted)] block">Time Taken</span>
                <span className="font-mono-km text-sm font-semibold">{completedSummary.session.durationSec}s</span>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
              <Button variant="secondary" onClick={copyResultSummary}>
                <Copy className="w-4 h-4" />
                Share Result Card
              </Button>
              <div className="flex items-center gap-3">
                <Button variant="secondary" onClick={handleRestart}>
                  <RotateCcw className="w-4 h-4" />
                  Try Again
                </Button>
                <Button onClick={closePractice}>
                  <CheckCircle2 className="w-4 h-4" />
                  Continue
                </Button>
              </div>
            </div>
          </Card>
        ) : (
          <Card className="relative p-5 sm:p-7">
            {status === 'paused' && (
              <div className="absolute inset-0 z-20 flex flex-col items-center justify-center rounded-[inherit] bg-black/75 backdrop-blur-sm gap-3">
                <p className="font-display text-xl font-semibold">Session Paused</p>
                <div className="flex items-center gap-3">
                  <Button onClick={togglePause}>
                    <Play className="w-4 h-4" />
                    Resume Typing
                  </Button>
                  <Button variant="secondary" onClick={handleRestart}>
                    Restart
                  </Button>
                </div>
              </div>
            )}

            <div className="flex items-center justify-between text-xs text-[var(--km-text-muted)] mb-3">
              <span>
                {status === 'idle'
                  ? 'Start typing on your physical keyboard to begin the timer'
                  : `Characters: ${typedChars.length} / ${targetText.length} · Mistakes: ${liveErrors + correctedErrorsRef.current}`}
              </span>
              {isBlindMode && (
                <span className="flex items-center gap-1.5 text-cyan-400">
                  <EyeOff className="w-3.5 h-3.5" />
                  Blind Typing Active
                </span>
              )}
            </div>

            <div
              ref={textViewportRef}
              className="font-mono-km text-lg sm:text-2xl leading-[1.85] tracking-wide max-h-[190px] overflow-y-auto select-none break-words"
            >
              {targetText.split('').map((ch, idx) => {
                const isTyped = idx < typedChars.length;
                const isCurrent = idx === typedChars.length;
                const isMatch = isTyped && typedChars[idx] === ch;
                const isAiCursor = isRaceAi && idx === aiCharIndex;
                const isGhostCursor = isGhostMode && idx === ghostCharIndex;

                const hiddenInBlind = isBlindMode && idx > typedChars.length;

                return (
                  <span
                    key={idx}
                    data-active-char={isCurrent ? 'true' : undefined}
                    style={{
                      color: isTyped
                        ? isMatch
                          ? 'var(--km-key-correct)'
                          : 'var(--km-key-incorrect)'
                        : isCurrent
                        ? 'var(--km-highlight)'
                        : 'var(--km-text-muted)',
                      backgroundColor: isTyped && !isMatch
                        ? 'rgba(239, 68, 68, 0.16)'
                        : isCurrent
                        ? 'rgba(34, 211, 238, 0.14)'
                        : undefined,
                      borderBottom: isCurrent
                        ? '2px solid var(--km-highlight)'
                        : isAiCursor || isGhostCursor
                        ? '2px dashed #F59E0B'
                        : undefined,
                      filter: hiddenInBlind ? 'blur(5px)' : undefined,
                      opacity: hiddenInBlind ? 0.35 : 1,
                    }}
                    className={cn('rounded-[2px] transition-colors duration-75')}
                  >
                    {ch === ' ' && isTyped && !isMatch ? '·' : ch}
                  </span>
                );
              })}
            </div>
          </Card>
        )}

        {/* Finger Guide & Ultra-Realistic 3D Mechanical Keyboard */}
        {!isFocusMode && !completedSummary && (
          <div className="space-y-3">
            {showFingerGuide && (
              <FingerGuide targetChar={nextChar} shiftSide={targetShiftSide} compact />
            )}
            <MechanicalKeyboard
              config={activeKeyboard}
              pressedCodes={pressedCodes}
              targetCode={targetCode}
              targetShiftSide={targetShiftSide}
              errorCode={errorCode}
              unlockedKeys={account.progress.unlockedKeys}
              showUnlockOverlay={Boolean(activePractice.mission)}
              showFingerColors={showFingerColors}
              lastRippleOrigin={lastRipple}
            />
          </div>
        )}
      </main>
    </div>
  );
};
