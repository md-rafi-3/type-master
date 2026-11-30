import React, { useEffect, useState } from 'react';
import { Copy, Paintbrush, Plus, Trash2 } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { STUDIO_MACRO_BACKDROP_URL } from '../../data/presets';
import { soundEngine } from '../../lib/audioEngine';
import { cn } from '../../lib/utils';
import {
  KeyboardBodyStyle,
  KeyboardConfig,
  KeyboardLayoutStandard,
  KeyboardSize,
  KeycapProfile,
  KeycapShape,
  KeyDefinition,
  RgbDirection,
  RgbMode,
} from '../../types/keymaster';
import { MechanicalKeyboard } from '../keyboard/MechanicalKeyboard';
import { Button, Card, Input, Select, Slider } from '../ui/primitives';

export const KeyboardStudioView: React.FC = () => {
  const {
    account,
    activeKeyboard,
    setActiveKeyboard,
    saveKeyboardConfig,
    deleteKeyboardConfig,
    showToast,
  } = useApp();

  const [pressedCodes, setPressedCodes] = useState<Set<string>>(new Set());
  const [paintMode, setPaintMode] = useState(false);
  const [paintColor, setPaintColor] = useState('#22D3EE');
  const [renameValue, setRenameValue] = useState(activeKeyboard.name);

  useEffect(() => {
    setRenameValue(activeKeyboard.name);
  }, [activeKeyboard.id, activeKeyboard.name]);

  // Live physical key test inside Keyboard Studio
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (!e.repeat) {
        soundEngine.unlock();
        soundEngine.playKeyPress(e.code, account.soundSettings);
        setPressedCodes((p) => new Set(p).add(e.code));
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      setPressedCodes((p) => {
        if (!p.has(e.code)) return p;
        const n = new Set(p);
        n.delete(e.code);
        return n;
      });
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, [account.soundSettings]);

  const patchKb = (patch: Partial<KeyboardConfig>) => {
    saveKeyboardConfig({ ...activeKeyboard, ...patch });
  };

  const handleDuplicate = () => {
    const copy: KeyboardConfig = {
      ...activeKeyboard,
      id: `kb-${Date.now()}`,
      name: `${activeKeyboard.name} Copy`,
    };
    saveKeyboardConfig(copy);
    showToast(`Duplicated "${activeKeyboard.name}".`, 'success');
  };

  const handleCreateCustom = () => {
    const fresh: KeyboardConfig = {
      ...activeKeyboard,
      id: `kb-${Date.now()}`,
      name: `Custom Build ${account.savedKeyboards.length + 1}`,
    };
    saveKeyboardConfig(fresh);
  };

  const handleKeyClick = (keyDef: KeyDefinition) => {
    soundEngine.unlock();
    soundEngine.playKeyPress(keyDef.code, account.soundSettings);
    if (!paintMode) return;
    const nextPerKey = { ...activeKeyboard.perKeyColors };
    if (nextPerKey[keyDef.code] === paintColor) {
      delete nextPerKey[keyDef.code];
    } else {
      nextPerKey[keyDef.code] = paintColor;
    }
    patchKb({ perKeyColors: nextPerKey });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight">
            Mechanical Keyboard Studio
          </h1>
          <p className="text-sm text-[var(--km-text-muted)] mt-1">
            Customize layout size (60%–100%), ANSI/ISO, sculpted keycap profiles, chassis materials, and per-key RGB lighting.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button variant="secondary" size="sm" onClick={handleCreateCustom}>
            <Plus className="w-4 h-4" />
            New Config
          </Button>
          <Button variant="secondary" size="sm" onClick={handleDuplicate}>
            <Copy className="w-4 h-4" />
            Duplicate
          </Button>
          {account.savedKeyboards.length > 1 && (
            <Button
              variant="ghost"
              size="sm"
              onClick={() => deleteKeyboardConfig(activeKeyboard.id)}
            >
              <Trash2 className="w-4 h-4 text-rose-400" />
              Delete
            </Button>
          )}
        </div>
      </div>

      {/* Built-in & Saved Presets Strip */}
      <Card className="p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <span className="text-xs font-medium text-[var(--km-text-muted)]">
            Keyboard Presets ({account.savedKeyboards.length})
          </span>
          <div className="flex items-center gap-2">
            <Input
              value={renameValue}
              onChange={(e) => setRenameValue(e.target.value)}
              className="h-8 w-44 text-xs"
            />
            <Button
              size="sm"
              variant="secondary"
              onClick={() => {
                if (renameValue.trim()) {
                  patchKb({ name: renameValue.trim() });
                  showToast('Keyboard preset renamed.', 'success');
                }
              }}
            >
              Rename
            </Button>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          {account.savedKeyboards.map((kb) => (
            <button
              key={kb.id}
              type="button"
              onClick={() => setActiveKeyboard(kb.id)}
              style={{
                backgroundColor:
                  kb.id === activeKeyboard.id ? 'var(--km-surface-alt)' : 'transparent',
                borderColor:
                  kb.id === activeKeyboard.id ? 'var(--km-primary)' : 'var(--km-border)',
              }}
              className={cn(
                'px-3 py-1.5 rounded-lg border text-xs font-medium cursor-pointer whitespace-nowrap',
                kb.id === activeKeyboard.id ? 'text-cyan-300' : 'text-[var(--km-text-muted)]'
              )}
            >
              {kb.name}
            </button>
          ))}
        </div>
      </Card>

      {/* Live 3D Mechanical Keyboard Stage */}
      <Card className="p-4 sm:p-5 space-y-3 relative overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="text-xs text-[var(--km-text-muted)]">
            Live Interactive Stage · Press physical keys to test acoustics &amp; RGB, or enable Per-Key RGB Painter.
          </div>
          <div className="flex items-center gap-2">
            <Button
              size="sm"
              variant={paintMode ? 'primary' : 'secondary'}
              onClick={() => setPaintMode((v) => !v)}
            >
              <Paintbrush className="w-3.5 h-3.5" />
              {paintMode ? 'Painting Active (Click Keys)' : 'Paint Individual Keys'}
            </Button>
            {paintMode && (
              <>
                <input
                  type="color"
                  value={paintColor}
                  onChange={(e) => setPaintColor(e.target.value)}
                  className="h-8 w-8 rounded cursor-pointer bg-transparent"
                />
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => patchKb({ perKeyColors: {} })}
                >
                  Clear Per-Key
                </Button>
              </>
            )}
          </div>
        </div>

        <MechanicalKeyboard
          config={activeKeyboard}
          pressedCodes={pressedCodes}
          onKeyClick={handleKeyClick}
        />
      </Card>

      {/* Customization Controls Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* Physical Geometry & Layout */}
        <Card className="p-5 space-y-4">
          <h2 className="font-display text-base font-semibold">Layout &amp; Chassis</h2>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="text-xs text-[var(--km-text-muted)]">Keyboard Size</label>
              <Select
                value={activeKeyboard.size}
                onChange={(e) => patchKb({ size: e.target.value as KeyboardSize })}
                className="w-full"
              >
                <option value="60">60% Compact</option>
                <option value="65">65% + Arrows</option>
                <option value="75">75% + F-Row</option>
                <option value="tkl">TKL 80%</option>
                <option value="full">Full-Size 100%</option>
              </Select>
            </div>
            <div className="space-y-1">
              <label className="text-xs text-[var(--km-text-muted)]">Layout Standard</label>
              <Select
                value={activeKeyboard.layoutStandard}
                onChange={(e) => patchKb({ layoutStandard: e.target.value as KeyboardLayoutStandard })}
                className="w-full"
              >
                <option value="ansi">ANSI (US)</option>
                <option value="iso">ISO (EU/UK)</option>
              </Select>
            </div>
          </div>

          <div className="space-y-1">
            <label className="text-xs text-[var(--km-text-muted)]">Chassis Body Style</label>
            <Select
              value={activeKeyboard.bodyStyle}
              onChange={(e) => patchKb({ bodyStyle: e.target.value as KeyboardBodyStyle })}
              className="w-full"
            >
              <option value="black-aluminum">Black Aluminum</option>
              <option value="white-aluminum">White Aluminum</option>
              <option value="transparent-acrylic">Transparent Acrylic</option>
              <option value="minimal-plastic">Minimal Plastic</option>
              <option value="dark-metallic">Dark Metallic Gaming Frame</option>
            </Select>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="text-xs text-[var(--km-text-muted)]">Keycap Profile</label>
              <Select
                value={activeKeyboard.keycapProfile}
                onChange={(e) => patchKb({ keycapProfile: e.target.value as KeycapProfile })}
                className="w-full"
              >
                <option value="oem">OEM</option>
                <option value="cherry">Cherry</option>
                <option value="sa">SA High</option>
                <option value="xda">XDA Uniform</option>
              </Select>
            </div>
            <div className="space-y-1">
              <label className="text-xs text-[var(--km-text-muted)]">Keycap Shape</label>
              <Select
                value={activeKeyboard.keycapShape}
                onChange={(e) => patchKb({ keycapShape: e.target.value as KeycapShape })}
                className="w-full"
              >
                <option value="sculpted">Sculpted Dish</option>
                <option value="flat">Flat</option>
                <option value="rounded">Rounded</option>
              </Select>
            </div>
          </div>

          <Slider
            label="Key Spacing"
            value={activeKeyboard.keySpacing}
            min={2}
            max={8}
            unit="px"
            onChange={(v) => patchKb({ keySpacing: v })}
          />
          <Slider
            label="Key Height Scale"
            value={Math.round(activeKeyboard.keyHeightScale * 100)}
            min={85}
            max={120}
            unit="%"
            onChange={(v) => patchKb({ keyHeightScale: v / 100 })}
          />
          <Slider
            label="Keyboard Tilt Angle"
            value={activeKeyboard.keyboardAngle}
            min={0}
            max={14}
            unit="°"
            onChange={(v) => patchKb({ keyboardAngle: v })}
          />
        </Card>

        {/* Keycap & Frame Colors */}
        <Card className="p-5 space-y-4">
          <h2 className="font-display text-base font-semibold">Keycaps, Legends &amp; Surface</h2>

          <div className="grid grid-cols-2 gap-3 text-xs">
            {(
              [
                ['Frame Color', 'frameColor'],
                ['Keycap Color', 'keycapColor'],
                ['Modifier Color', 'modifierColor'],
                ['Accent Key', 'accentKeyColor'],
                ['Legend Color', 'legendColor'],
                ['Key Border', 'keyBorderColor'],
              ] as Array<[string, keyof KeyboardConfig]>
            ).map(([label, key]) => (
              <label key={key} className="space-y-1 block">
                <span className="text-[var(--km-text-muted)] block">{label}</span>
                <div className="flex items-center gap-2 rounded-lg border px-2 py-1" style={{ borderColor: 'var(--km-border)', backgroundColor: 'var(--km-surface-alt)' }}>
                  <input
                    type="color"
                    value={String(activeKeyboard[key])}
                    onChange={(e) => patchKb({ [key]: e.target.value })}
                    className="h-6 w-6 rounded cursor-pointer bg-transparent"
                  />
                  <span className="font-mono-km">{String(activeKeyboard[key])}</span>
                </div>
              </label>
            ))}
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="text-xs text-[var(--km-text-muted)]">Legend Font</label>
              <Select
                value={activeKeyboard.legendFont}
                onChange={(e) =>
                  patchKb({ legendFont: e.target.value as KeyboardConfig['legendFont'] })
                }
                className="w-full"
              >
                <option value="JetBrains Mono">JetBrains Mono</option>
                <option value="Outfit">Outfit</option>
                <option value="Plus Jakarta Sans">Plus Jakarta Sans</option>
                <option value="Poppins">Poppins</option>
              </Select>
            </div>
            <div className="space-y-1">
              <label className="text-xs text-[var(--km-text-muted)]">Stage Backdrop</label>
              <Select
                value={activeKeyboard.backdropStyle}
                onChange={(e) =>
                  patchKb({ backdropStyle: e.target.value as KeyboardConfig['backdropStyle'] })
                }
                className="w-full"
              >
                <option value="slate">Dark Slate</option>
                <option value="deskmat-dark">Matte Deskmat</option>
                <option value="deskmat-cyan">Cyan Deskmat</option>
                <option value="studio-gradient">Studio Gradient</option>
                <option value="minimal">Transparent</option>
              </Select>
            </div>
          </div>

          <Slider
            label="Shadow Intensity"
            value={activeKeyboard.shadowIntensity}
            min={0}
            max={100}
            unit="%"
            onChange={(v) => patchKb({ shadowIntensity: v })}
          />
        </Card>

        {/* RGB Lighting Engine */}
        <Card className="p-5 space-y-4">
          <h2 className="font-display text-base font-semibold">RGB Lighting Engine</h2>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="text-xs text-[var(--km-text-muted)]">Lighting Mode</label>
              <Select
                value={activeKeyboard.rgbMode}
                onChange={(e) => patchKb({ rgbMode: e.target.value as RgbMode })}
                className="w-full"
              >
                <option value="static">Static RGB</option>
                <option value="rainbow-wave">Rainbow Wave</option>
                <option value="breathing">Breathing</option>
                <option value="reactive">Reactive Keypress</option>
                <option value="ripple">Ripple Effect</option>
                <option value="spectrum">Spectrum Cycle</option>
                <option value="single">Single Color</option>
                <option value="off">Off</option>
              </Select>
            </div>
            <div className="space-y-1">
              <label className="text-xs text-[var(--km-text-muted)]">Direction</label>
              <Select
                value={activeKeyboard.rgbDirection}
                onChange={(e) => patchKb({ rgbDirection: e.target.value as RgbDirection })}
                className="w-full"
              >
                <option value="ltr">Left to Right</option>
                <option value="rtl">Right to Left</option>
                <option value="radial">Radial</option>
              </Select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 text-xs">
            <label className="space-y-1 block">
              <span className="text-[var(--km-text-muted)] block">Primary RGB</span>
              <div className="flex items-center gap-2 rounded-lg border px-2 py-1" style={{ borderColor: 'var(--km-border)', backgroundColor: 'var(--km-surface-alt)' }}>
                <input
                  type="color"
                  value={activeKeyboard.rgbColor}
                  onChange={(e) => patchKb({ rgbColor: e.target.value })}
                  className="h-6 w-6 rounded cursor-pointer bg-transparent"
                />
                <span className="font-mono-km">{activeKeyboard.rgbColor}</span>
              </div>
            </label>
            <label className="space-y-1 block">
              <span className="text-[var(--km-text-muted)] block">Secondary RGB</span>
              <div className="flex items-center gap-2 rounded-lg border px-2 py-1" style={{ borderColor: 'var(--km-border)', backgroundColor: 'var(--km-surface-alt)' }}>
                <input
                  type="color"
                  value={activeKeyboard.rgbSecondaryColor}
                  onChange={(e) => patchKb({ rgbSecondaryColor: e.target.value })}
                  className="h-6 w-6 rounded cursor-pointer bg-transparent"
                />
                <span className="font-mono-km">{activeKeyboard.rgbSecondaryColor}</span>
              </div>
            </label>
          </div>

          <Slider
            label="RGB Brightness"
            value={activeKeyboard.rgbBrightness}
            min={0}
            max={100}
            unit="%"
            onChange={(v) => patchKb({ rgbBrightness: v })}
          />
          <Slider
            label="Animation Speed"
            value={activeKeyboard.rgbSpeed}
            min={1}
            max={10}
            onChange={(v) => patchKb({ rgbSpeed: v })}
          />
          <Slider
            label="Underglow Intensity"
            value={activeKeyboard.rgbGlowIntensity}
            min={0}
            max={100}
            unit="%"
            onChange={(v) => patchKb({ rgbGlowIntensity: v })}
          />
        </Card>
      </div>

      {/* Studio Reference Photo Card */}
      <Card className="p-4 flex flex-col sm:flex-row items-center gap-4">
        <img
          src={STUDIO_MACRO_BACKDROP_URL}
          alt="Custom mechanical keyboard studio hardware"
          referrerPolicy="no-referrer"
          className="w-full sm:w-48 h-28 rounded-xl object-cover border shrink-0"
          style={{ borderColor: 'var(--km-border)' }}
        />
        <div>
          <h3 className="font-display text-sm font-semibold">Precision Hardware Craft</h3>
          <p className="text-xs text-[var(--km-text-muted)] mt-1 leading-relaxed">
            Every keycap profile (OEM, Cherry, SA, XDA) adjusts top-dish depth and bezel curvature. Your active build automatically carries into Mission Mode, Timed Speed Tests, and Analytics Heatmaps.
          </p>
        </div>
      </Card>
    </div>
  );
};
