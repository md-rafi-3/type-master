import { getFingerForChar } from '../data/keyboardLayouts';
import { KeyErrorStat, TypingSession } from '../types/keymaster';

export function getLocalDateString(date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function getPreviousDateString(dateStr: string): string {
  const [y, m, d] = dateStr.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  dt.setDate(dt.getDate() - 1);
  return getLocalDateString(dt);
}

export function calculateTypingMetrics(params: {
  totalTypedChars: number;
  correctChars: number;
  uncorrectedErrors: number;
  correctedErrors: number;
  elapsedSeconds: number;
}) {
  const elapsedMinutes = Math.max(params.elapsedSeconds, 0.5) / 60;
  const grossWpm = Math.max(0, Math.round(params.totalTypedChars / 5 / elapsedMinutes));
  const netWpm = Math.max(
    0,
    Math.round((params.totalTypedChars / 5 - params.uncorrectedErrors) / elapsedMinutes)
  );
  const cpm = Math.max(0, Math.round(params.correctChars / elapsedMinutes));
  const totalAttempts = params.correctChars + params.uncorrectedErrors + params.correctedErrors;
  const accuracy =
    totalAttempts <= 0
      ? 100
      : Math.min(100, Math.max(0, Math.round((params.correctChars / totalAttempts) * 1000) / 10));

  return { grossWpm, netWpm, cpm, accuracy };
}

export interface WeakKeyAnalysis {
  weakestKeys: Array<{ key: string; errorRate: number; errors: number; attempts: number; avgLatencyMs: number }>;
  slowestKeys: Array<{ key: string; avgLatencyMs: number; attempts: number }>;
  weakestFinger: { finger: string; errorRate: number; errors: number } | null;
  weakestRow: { row: string; errorRate: number; errors: number } | null;
  improvementPct: number;
}

const ROW_CHARS: Record<string, Set<string>> = {
  'Number Row': new Set(['1', '2', '3', '4', '5', '6', '7', '8', '9', '0', '-', '=', '`']),
  'Top Row': new Set(['Q', 'W', 'E', 'R', 'T', 'Y', 'U', 'I', 'O', 'P', '[', ']', '\\']),
  'Home Row': new Set(['A', 'S', 'D', 'F', 'G', 'H', 'J', 'K', 'L', ';', "'"]),
  'Bottom Row': new Set(['Z', 'X', 'C', 'V', 'B', 'N', 'M', ',', '.', '/']),
};

export function analyzeWeakKeys(
  keyStats: Record<string, KeyErrorStat>,
  sessions: TypingSession[]
): WeakKeyAnalysis {
  const keyEntries = Object.entries(keyStats)
    .filter(([k, s]) => k.trim().length === 1 && s.attempts >= 3)
    .map(([key, s]) => ({
      key: key.toUpperCase(),
      attempts: s.attempts,
      errors: s.errors,
      errorRate: s.attempts > 0 ? Math.round((s.errors / s.attempts) * 1000) / 10 : 0,
      avgLatencyMs: s.attempts > 0 ? Math.round(s.totalLatencyMs / s.attempts) : 0,
    }));

  const weakestKeys = [...keyEntries]
    .filter((k) => k.errors > 0)
    .sort((a, b) => b.errorRate - a.errorRate || b.errors - a.errors)
    .slice(0, 8);

  const slowestKeys = [...keyEntries]
    .filter((k) => k.avgLatencyMs > 0)
    .sort((a, b) => b.avgLatencyMs - a.avgLatencyMs)
    .slice(0, 6);

  // Finger breakdown
  const fingerMap: Record<string, { attempts: number; errors: number }> = {};
  const rowMap: Record<string, { attempts: number; errors: number }> = {};

  for (const [k, s] of Object.entries(keyStats)) {
    if (k.trim().length !== 1) continue;
    const finger = getFingerForChar(k);
    if (!fingerMap[finger]) fingerMap[finger] = { attempts: 0, errors: 0 };
    fingerMap[finger].attempts += s.attempts;
    fingerMap[finger].errors += s.errors;

    const upper = k.toUpperCase();
    for (const [rowName, set] of Object.entries(ROW_CHARS)) {
      if (set.has(upper)) {
        if (!rowMap[rowName]) rowMap[rowName] = { attempts: 0, errors: 0 };
        rowMap[rowName].attempts += s.attempts;
        rowMap[rowName].errors += s.errors;
      }
    }
  }

  let weakestFinger: WeakKeyAnalysis['weakestFinger'] = null;
  for (const [finger, stat] of Object.entries(fingerMap)) {
    if (stat.attempts < 5) continue;
    const errorRate = Math.round((stat.errors / stat.attempts) * 1000) / 10;
    if (!weakestFinger || errorRate > weakestFinger.errorRate) {
      weakestFinger = { finger, errorRate, errors: stat.errors };
    }
  }

  let weakestRow: WeakKeyAnalysis['weakestRow'] = null;
  for (const [row, stat] of Object.entries(rowMap)) {
    if (stat.attempts < 5) continue;
    const errorRate = Math.round((stat.errors / stat.attempts) * 1000) / 10;
    if (!weakestRow || errorRate > weakestRow.errorRate) {
      weakestRow = { row, errorRate, errors: stat.errors };
    }
  }

  // Improvement %: compare recent 5 sessions vs earlier 5 sessions
  let improvementPct = 0;
  if (sessions.length >= 4) {
    const sorted = [...sessions].sort((a, b) => a.createdAt.localeCompare(b.createdAt));
    const half = Math.max(1, Math.floor(sorted.length / 2));
    const early = sorted.slice(0, half);
    const recent = sorted.slice(-half);
    const earlyAvg = early.reduce((acc, s) => acc + s.netWpm, 0) / early.length;
    const recentAvg = recent.reduce((acc, s) => acc + s.netWpm, 0) / recent.length;
    if (earlyAvg > 0) {
      improvementPct = Math.round(((recentAvg - earlyAvg) / earlyAvg) * 100);
    }
  }

  return {
    weakestKeys,
    slowestKeys,
    weakestFinger,
    weakestRow,
    improvementPct,
  };
}
