import React from 'react';
import { FINGER_META, getFingerForChar } from '../../data/keyboardLayouts';
import { FingerId } from '../../types/keymaster';
import { cn } from '../../lib/utils';

interface FingerGuideProps {
  targetChar?: string;
  shiftSide?: 'left' | 'right' | null;
  compact?: boolean;
}

const LEFT_FINGERS: FingerId[] = ['left-pinky', 'left-ring', 'left-middle', 'left-index'];
const RIGHT_FINGERS: FingerId[] = ['right-index', 'right-middle', 'right-ring', 'right-pinky'];

export const FingerGuide: React.FC<FingerGuideProps> = ({ targetChar, shiftSide, compact = false }) => {
  const activeFinger: FingerId = targetChar ? getFingerForChar(targetChar) : 'thumb';
  const meta = FINGER_META[activeFinger];
  const displayChar = targetChar === ' ' ? 'SPACE' : targetChar || 'Ready';

  const isFingerHighlighted = (f: FingerId) => {
    if (f === activeFinger) return true;
    if (shiftSide === 'left' && f === 'left-pinky') return true;
    if (shiftSide === 'right' && f === 'right-pinky') return true;
    return false;
  };

  return (
    <div
      className={cn(
        'flex flex-wrap items-center justify-between gap-4 rounded-xl border px-4',
        compact ? 'py-2' : 'py-3'
      )}
      style={{
        backgroundColor: 'var(--km-surface)',
        borderColor: 'var(--km-border)',
      }}
    >
      {/* Left Hand Visual */}
      <div className="flex items-end gap-1.5">
        {LEFT_FINGERS.map((f, i) => {
          const fMeta = FINGER_META[f];
          const active = isFingerHighlighted(f);
          const heights = [24, 32, 36, 31];
          return (
            <div key={f} className="flex flex-col items-center gap-1">
              <div
                style={{
                  height: `${heights[i]}px`,
                  backgroundColor: active ? fMeta.color : 'var(--km-surface-alt)',
                  borderColor: fMeta.color,
                }}
                className={cn(
                  'w-4 rounded-t-full border transition-all duration-150',
                  active ? 'scale-110 shadow-md' : 'opacity-65'
                )}
              />
              <span className="text-[10px] font-mono-km text-[var(--km-text-muted)]">{fMeta.homeKey}</span>
            </div>
          );
        })}
        {/* Left Thumb */}
        <div className="flex flex-col items-center gap-1 ml-1">
          <div
            style={{
              height: '18px',
              backgroundColor: activeFinger === 'thumb' ? FINGER_META.thumb.color : 'var(--km-surface-alt)',
              borderColor: FINGER_META.thumb.color,
            }}
            className={cn(
              'w-5 rounded-t-full border transition-all duration-150',
              activeFinger === 'thumb' ? 'scale-110' : 'opacity-60'
            )}
          />
          <span className="text-[9px] text-[var(--km-text-muted)]">SPC</span>
        </div>
      </div>

      {/* Central Callout */}
      <div className="flex items-center gap-4 text-sm">
        <div className="flex items-center gap-2">
          <span className="text-xs text-[var(--km-text-muted)]">Next key</span>
          <span
            className="font-mono-km inline-flex min-w-[34px] items-center justify-center rounded-md border px-2 py-0.5 text-sm font-semibold"
            style={{
              backgroundColor: 'var(--km-surface-alt)',
              borderColor: meta.color,
              color: meta.color,
            }}
          >
            {displayChar}
          </span>
        </div>
        <span className="text-[var(--km-text-muted)]" aria-hidden="true">·</span>
        <div className="flex items-center gap-2 text-xs">
          <span className="font-medium" style={{ color: meta.color }}>
            {meta.label}
          </span>
          <span className="text-[var(--km-text-muted)]">
            ({meta.hand} hand{shiftSide ? ` + ${shiftSide === 'left' ? 'L' : 'R'} Shift` : ''})
          </span>
        </div>
      </div>

      {/* Right Hand Visual */}
      <div className="flex items-end gap-1.5">
        {/* Right Thumb */}
        <div className="flex flex-col items-center gap-1 mr-1">
          <div
            style={{
              height: '18px',
              backgroundColor: activeFinger === 'thumb' ? FINGER_META.thumb.color : 'var(--km-surface-alt)',
              borderColor: FINGER_META.thumb.color,
            }}
            className={cn(
              'w-5 rounded-t-full border transition-all duration-150',
              activeFinger === 'thumb' ? 'scale-110' : 'opacity-60'
            )}
          />
          <span className="text-[9px] text-[var(--km-text-muted)]">SPC</span>
        </div>
        {RIGHT_FINGERS.map((f, i) => {
          const fMeta = FINGER_META[f];
          const active = isFingerHighlighted(f);
          const heights = [31, 36, 32, 24];
          return (
            <div key={f} className="flex flex-col items-center gap-1">
              <div
                style={{
                  height: `${heights[i]}px`,
                  backgroundColor: active ? fMeta.color : 'var(--km-surface-alt)',
                  borderColor: fMeta.color,
                }}
                className={cn(
                  'w-4 rounded-t-full border transition-all duration-150',
                  active ? 'scale-110 shadow-md' : 'opacity-65'
                )}
              />
              <span className="text-[10px] font-mono-km text-[var(--km-text-muted)]">{fMeta.homeKey}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
};
