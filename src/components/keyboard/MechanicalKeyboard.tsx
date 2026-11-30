import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Lock } from 'lucide-react';
import {
  buildKeyboardRows,
  FINGER_META,
} from '../../data/keyboardLayouts';
import {
  KeyboardConfig,
  KeyDefinition,
  KeyErrorStat,
} from '../../types/keymaster';
import { cn } from '../../lib/utils';

interface MechanicalKeyboardProps {
  config: KeyboardConfig;
  pressedCodes?: Set<string>;
  targetCode?: string;
  targetShiftSide?: 'left' | 'right' | null;
  errorCode?: string | null;
  unlockedKeys?: string[];
  showUnlockOverlay?: boolean;
  showFingerColors?: boolean;
  heatmapStats?: Record<string, KeyErrorStat>;
  selectedKeys?: string[];
  onKeyClick?: (keyDef: KeyDefinition) => void;
  lastRippleOrigin?: { row: number; col: number; time: number } | null;
  compactScale?: number;
}

function getKeycapRadius(shape: KeyboardConfig['keycapShape']) {
  if (shape === 'flat') return '5px';
  if (shape === 'rounded') return '10px';
  return '7px';
}

export const MechanicalKeyboard: React.FC<MechanicalKeyboardProps> = ({
  config,
  pressedCodes = new Set(),
  targetCode,
  targetShiftSide,
  errorCode,
  unlockedKeys,
  showUnlockOverlay = false,
  showFingerColors = false,
  heatmapStats,
  selectedKeys,
  onKeyClick,
  lastRippleOrigin,
  compactScale,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const [unitPx, setUnitPx] = useState(44);
  const [tick, setTick] = useState(0);

  const layout = useMemo(
    () => buildKeyboardRows(config.size, config.layoutStandard),
    [config.size, config.layoutStandard]
  );

  // Total width in 'u' units to keep exact physical proportions on all viewports
  const totalU = useMemo(() => {
    if (config.size === '60') return 15;
    if (config.size === '65' || config.size === '75') return 16;
    if (config.size === 'tkl') return 18.6;
    return 23.1; // full 100%
  }, [config.size]);

  useEffect(() => {
    const updateSize = () => {
      if (!containerRef.current) return;
      const availableWidth = containerRef.current.clientWidth - 36;
      const gapBudget = totalU * config.keySpacing;
      const computed = Math.floor((availableWidth - gapBudget) / totalU);
      const maxU = compactScale ? 40 * compactScale : 48;
      setUnitPx(Math.max(20, Math.min(maxU, computed)));
    };
    updateSize();
    const observer = new ResizeObserver(updateSize);
    if (containerRef.current) observer.observe(containerRef.current);
    return () => observer.disconnect();
  }, [totalU, config.keySpacing, compactScale]);

  // Lightweight animation loop ONLY when dynamic RGB mode is active
  const needsAnimation =
    config.rgbMode === 'rainbow-wave' ||
    config.rgbMode === 'ripple' ||
    config.rgbMode === 'reactive';

  useEffect(() => {
    if (!needsAnimation) return;
    let raf = 0;
    let lastUpdate = 0;
    const step = (ts: number) => {
      if (ts - lastUpdate >= 48) {
        lastUpdate = ts;
        setTick((t) => (t + 1) % 3600);
      }
      raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [needsAnimation]);

  const unlockedSet = useMemo(() => {
    if (!unlockedKeys) return null;
    return new Set(unlockedKeys.map((k) => k.toUpperCase()));
  }, [unlockedKeys]);

  const selectedSet = useMemo(() => {
    if (!selectedKeys) return null;
    return new Set(selectedKeys.map((k) => k.toUpperCase()));
  }, [selectedKeys]);

  const backdropClass = useMemo(() => {
    switch (config.backdropStyle) {
      case 'deskmat-dark':
        return 'bg-gradient-to-b from-zinc-900/70 to-zinc-950/90 border-zinc-800/70';
      case 'deskmat-cyan':
        return 'bg-gradient-to-br from-slate-900/90 via-cyan-950/30 to-slate-950/95 border-cyan-900/30';
      case 'studio-gradient':
        return 'bg-gradient-to-br from-slate-900/80 via-indigo-950/30 to-slate-950/90 border-slate-800/70';
      case 'minimal':
        return 'bg-transparent border-transparent';
      default:
        return 'bg-slate-950/40 border-slate-800/50';
    }
  }, [config.backdropStyle]);

  const rgbDurationSec = Math.max(1.2, 7.5 - config.rgbSpeed * 0.6);

  const getKeyRgbGlow = (
    keyDef: KeyDefinition,
    rowIdx: number,
    colIdx: number,
    isPressed: boolean
  ): string | null => {
    if (config.perKeyColors[keyDef.code]) {
      return config.perKeyColors[keyDef.code];
    }
    if (config.rgbMode === 'off' || config.rgbBrightness <= 0) {
      return null;
    }
    if (config.rgbMode === 'single' || config.rgbMode === 'breathing' || config.rgbMode === 'spectrum') {
      return config.rgbColor;
    }
    if (config.rgbMode === 'static') {
      return colIdx / 15 < 0.5 ? config.rgbColor : config.rgbSecondaryColor;
    }
    if (config.rgbMode === 'rainbow-wave') {
      const dir = config.rgbDirection === 'rtl' ? -1 : 1;
      const offset = config.rgbDirection === 'radial' ? Math.hypot(rowIdx - 2.5, colIdx - 7) * 22 : colIdx * 20 * dir;
      const hue = Math.round((tick * config.rgbSpeed * 1.4 + offset) % 360);
      return `hsl(${(hue + 360) % 360}, 88%, 58%)`;
    }
    if (config.rgbMode === 'reactive') {
      return isPressed ? config.rgbColor : null;
    }
    if (config.rgbMode === 'ripple') {
      if (!lastRippleOrigin) return config.rgbColor;
      const ageMs = Date.now() - lastRippleOrigin.time;
      if (ageMs > 950) return null;
      const dist = Math.hypot(rowIdx - lastRippleOrigin.row, colIdx - lastRippleOrigin.col);
      const waveRadius = (ageMs / 950) * 14;
      if (Math.abs(dist - waveRadius) < 1.9) {
        return config.rgbSecondaryColor;
      }
      return null;
    }
    return config.rgbColor;
  };

  const renderKey = (keyDef: KeyDefinition, rowIdx: number, colIdx: number) => {
    if (keyDef.code.startsWith('Spacer')) {
      return (
        <div
          key={`${keyDef.code}-${rowIdx}-${colIdx}`}
          style={{
            width: `${keyDef.widthU * unitPx + Math.max(0, keyDef.widthU - 1) * config.keySpacing}px`,
            height: `${unitPx * config.keyHeightScale}px`,
          }}
        />
      );
    }

    const isPressed = pressedCodes.has(keyDef.code);
    const isTarget =
      targetCode === keyDef.code ||
      (targetShiftSide === 'left' && keyDef.code === 'ShiftLeft') ||
      (targetShiftSide === 'right' && keyDef.code === 'ShiftRight');
    const isError = errorCode === keyDef.code;

    const charUpper = (keyDef.charKey || keyDef.label).toUpperCase();
    const isLocked =
      showUnlockOverlay &&
      unlockedSet !== null &&
      !keyDef.isModifier &&
      keyDef.charKey &&
      !unlockedSet.has(charUpper);

    const isSelected = selectedSet !== null && keyDef.charKey && selectedSet.has(charUpper);

    // Heatmap color calculation
    let heatmapOverlay: string | null = null;
    let heatmapRate: number | null = null;
    if (heatmapStats && keyDef.charKey) {
      const stat = heatmapStats[charUpper] || heatmapStats[keyDef.charKey.toLowerCase()];
      if (stat && stat.attempts > 0) {
        heatmapRate = stat.errors / stat.attempts;
        if (heatmapRate >= 0.14) heatmapOverlay = 'rgba(239, 68, 68, 0.55)';
        else if (heatmapRate >= 0.06) heatmapOverlay = 'rgba(245, 158, 11, 0.45)';
        else heatmapOverlay = 'rgba(16, 185, 129, 0.30)';
      }
    }

    const widthPx = keyDef.widthU * unitPx + Math.max(0, keyDef.widthU - 1) * config.keySpacing;
    const heightPx =
      (keyDef.heightU || 1) * unitPx * config.keyHeightScale +
      Math.max(0, (keyDef.heightU || 1) - 1) * config.keySpacing;

    const isAccentKey = keyDef.code === 'Escape' || keyDef.code === 'Enter' || keyDef.code === 'NumpadEnter';
    const baseCapColor = isAccentKey
      ? config.accentKeyColor
      : keyDef.isModifier
      ? config.modifierColor
      : config.keycapColor;

    const rgbColor = getKeyRgbGlow(keyDef, rowIdx, colIdx, isPressed);
    const rgbAlpha = config.rgbBrightness / 100;

    const fingerColor = showFingerColors ? FINGER_META[keyDef.finger].color : null;
    const radius = getKeycapRadius(config.keycapShape);

    const keycapShadow = `0 ${Math.round(3 + (config.shadowIntensity / 100) * 4)}px ${Math.round(
      4 + (config.shadowIntensity / 100) * 8
    )}px rgba(0,0,0,0.55), inset 0 -2px 0 rgba(0,0,0,0.35)`;

    const pressedShadow = `0 1px 2px rgba(0,0,0,0.6), inset 0 1px 3px rgba(0,0,0,0.45)`;

    const activeRingColor = isError
      ? '#EF4444'
      : isTarget
      ? 'var(--km-highlight)'
      : isSelected
      ? '#22D3EE'
      : null;

    const rgbClass =
      config.rgbMode === 'breathing' && rgbColor
        ? 'km-rgb-breathing'
        : config.rgbMode === 'spectrum' && rgbColor
        ? 'km-rgb-spectrum'
        : '';

    return (
      <button
        key={`${keyDef.code}-${rowIdx}-${colIdx}`}
        type="button"
        onClick={() => onKeyClick?.(keyDef)}
        title={
          heatmapRate !== null
            ? `${keyDef.label}: ${Math.round(heatmapRate * 100)}% error rate`
            : `${keyDef.label} · ${FINGER_META[keyDef.finger].label}`
        }
        style={{
          width: `${widthPx}px`,
          height: `${heightPx}px`,
          marginRight: keyDef.gapAfterU ? `${keyDef.gapAfterU * unitPx}px` : undefined,
          backgroundColor: baseCapColor,
          borderColor: activeRingColor || config.keyBorderColor,
          borderRadius: radius,
          boxShadow: isPressed
            ? pressedShadow
            : activeRingColor
            ? `0 0 0 2px ${activeRingColor}, ${keycapShadow}`
            : rgbColor && config.rgbMode !== 'off'
            ? `0 3px ${Math.round(8 * rgbAlpha)}px ${rgbColor}40, ${keycapShadow}`
            : keycapShadow,
          opacity: isLocked ? 0.42 : 1,
          fontFamily: `'${config.legendFont}', monospace`,
        }}
        className={cn(
          'km-keycap border text-left focus-visible:outline-none',
          `km-profile-${config.keycapProfile}`,
          isPressed && 'km-keycap-pressed',
          isError && 'ring-2 ring-rose-500'
        )}
      >
        {/* Inner RGB LED halo under keycap */}
        {rgbColor && (
          <span
            className={cn('pointer-events-none absolute inset-0 rounded-[inherit]', rgbClass)}
            style={{
              ['--km-rgb-duration' as string]: `${rgbDurationSec}s`,
              boxShadow: `inset 0 0 ${Math.round(10 * rgbAlpha)}px ${rgbColor}88`,
              opacity: isPressed ? 1 : 0.65 * rgbAlpha,
            }}
          />
        )}

        {/* Sculpted Keycap Top Dish */}
        <span
          className="km-keycap-face flex flex-col justify-between px-1.5 py-1 overflow-hidden"
          style={{
            background: heatmapOverlay
              ? heatmapOverlay
              : isTarget
              ? 'linear-gradient(180deg, rgba(34,211,238,0.28) 0%, rgba(6,182,212,0.16) 100%)'
              : isSelected
              ? 'linear-gradient(180deg, rgba(34,211,238,0.34) 0%, rgba(6,182,212,0.18) 100%)'
              : config.keycapShape === 'flat'
              ? baseCapColor
              : `linear-gradient(180deg, rgba(255,255,255,0.09) 0%, rgba(0,0,0,0.08) 100%), ${baseCapColor}`,
            boxShadow:
              config.keycapShape === 'flat'
                ? 'none'
                : 'inset 0 1px 0 rgba(255,255,255,0.12), 0 1px 2px rgba(0,0,0,0.22)',
            borderBottom: fingerColor ? `2px solid ${fingerColor}` : undefined,
          }}
        >
          {isLocked ? (
            <span className="m-auto flex items-center justify-center text-slate-400">
              <Lock className="w-3 h-3" />
            </span>
          ) : (
            <>
              <div className="flex items-start justify-between w-full leading-none">
                <span
                  style={{
                    color: isTarget ? '#22D3EE' : config.legendColor,
                    fontSize: keyDef.isModifier ? Math.max(8, Math.round(unitPx * 0.21)) : Math.max(10, Math.round(unitPx * 0.29)),
                  }}
                  className={cn(
                    'font-semibold tracking-tight select-none',
                    keyDef.code === 'Space' && 'mx-auto opacity-30'
                  )}
                >
                  {keyDef.shiftLabel ? keyDef.shiftLabel : keyDef.label}
                </span>
                {(keyDef.code === 'KeyF' || keyDef.code === 'KeyJ') && (
                  <span
                    className="h-1 w-2.5 rounded-full opacity-60 mt-0.5"
                    style={{ backgroundColor: config.legendColor }}
                  />
                )}
              </div>

              {keyDef.shiftLabel && (
                <span
                  style={{
                    color: config.legendColor,
                    fontSize: Math.max(9, Math.round(unitPx * 0.26)),
                  }}
                  className="font-medium leading-none opacity-85"
                >
                  {keyDef.label}
                </span>
              )}
              {keyDef.subLabel && (
                <span
                  style={{ color: config.legendColor, fontSize: Math.max(7, Math.round(unitPx * 0.18)) }}
                  className="opacity-55 leading-none"
                >
                  {keyDef.subLabel}
                </span>
              )}
            </>
          )}
        </span>
      </button>
    );
  };

  const underglowAlpha = (config.rgbGlowIntensity / 100) * (config.rgbBrightness / 100);
  const underglowColor = config.rgbMode === 'off' ? 'transparent' : config.rgbColor;

  return (
    <div
      ref={containerRef}
      className={cn('w-full rounded-2xl border p-3 sm:p-4 overflow-x-auto', backdropClass)}
    >
      <div className="km-keyboard-stage flex justify-center min-w-max mx-auto">
        <div className="relative py-2">
          {/* Subtle RGB underglow */}
          {config.rgbMode !== 'off' && underglowAlpha > 0.05 && (
            <div
              className="pointer-events-none absolute -inset-2 rounded-3xl blur-xl transition-all duration-300"
              style={{
                background: `radial-gradient(ellipse at center, ${underglowColor}, ${config.rgbSecondaryColor} 60%, transparent 80%)`,
                opacity: Math.min(0.42, underglowAlpha * 0.55),
              }}
            />
          )}

          {/* Mechanical Keyboard Chassis */}
          <div
            className={cn(
              'km-keyboard-chassis relative rounded-2xl p-3 sm:p-3.5',
              `km-keyboard-chassis-${config.bodyStyle}`
            )}
            style={{
              backgroundColor:
                config.bodyStyle === 'black-aluminum' || config.bodyStyle === 'dark-metallic'
                  ? config.frameColor
                  : undefined,
              transform: `rotateX(${config.keyboardAngle}deg)`,
              boxShadow: `0 ${14 + Math.round(config.shadowIntensity * 0.16)}px ${
                24 + Math.round(config.shadowIntensity * 0.3)
              }px -8px rgba(0, 0, 0, ${0.45 + (config.shadowIntensity / 100) * 0.4})`,
            }}
          >
            <div className="flex items-start" style={{ gap: `${Math.max(12, Math.round(unitPx * 0.38))}px` }}>
              {/* Main Keyboard Block */}
              <div className="flex flex-col" style={{ gap: `${config.keySpacing}px` }}>
                {layout.mainRows.map((row, rIdx) => (
                  <div
                    key={`main-row-${rIdx}`}
                    className="flex items-center"
                    style={{
                      gap: `${config.keySpacing}px`,
                      marginBottom:
                        (config.size === 'tkl' || config.size === 'full') && rIdx === 0
                          ? `${Math.max(6, config.keySpacing * 1.8)}px`
                          : undefined,
                    }}
                  >
                    {row.map((k, cIdx) => renderKey(k, rIdx, cIdx))}
                  </div>
                ))}
              </div>

              {/* TKL / Full Navigation Cluster */}
              {layout.navCluster && (
                <div className="flex flex-col" style={{ gap: `${config.keySpacing}px` }}>
                  {layout.navCluster.map((row, rIdx) => (
                    <div
                      key={`nav-row-${rIdx}`}
                      className="flex items-center"
                      style={{
                        gap: `${config.keySpacing}px`,
                        height: row.length === 0 ? `${unitPx * config.keyHeightScale}px` : undefined,
                        marginBottom: rIdx === 0 ? `${Math.max(6, config.keySpacing * 1.8)}px` : undefined,
                      }}
                    >
                      {row.map((k, cIdx) => renderKey(k, rIdx, 16 + cIdx))}
                    </div>
                  ))}
                </div>
              )}

              {/* Full-Size Numpad Cluster */}
              {layout.numpadCluster && (
                <div className="relative grid grid-cols-4" style={{ gap: `${config.keySpacing}px` }}>
                  {/* Align top spacer for function row */}
                  <div
                    className="col-span-4"
                    style={{
                      height: `${unitPx * config.keyHeightScale}px`,
                      marginBottom: `${Math.max(6, config.keySpacing * 1.8)}px`,
                    }}
                  />
                  {/* Rows 1..5 of numpad rendered cleanly */}
                  {layout.numpadCluster.slice(1).map((row, rIdx) =>
                    row.map((k, cIdx) => (
                      <div
                        key={`num-${k.code}-${rIdx}-${cIdx}`}
                        className={cn(
                          k.widthU === 2 && 'col-span-2',
                          k.heightU === 2 && 'row-span-2'
                        )}
                      >
                        {renderKey(k, rIdx + 1, 20 + cIdx)}
                      </div>
                    ))
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
