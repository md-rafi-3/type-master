import React, { useState } from 'react';
import { Copy, Download, Plus, RotateCcw, Trash2, Upload } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { BUILTIN_THEMES, DEFAULT_UI_CUSTOMIZATION } from '../../data/presets';
import { cn } from '../../lib/utils';
import {
  BackgroundStyleType,
  ThemeColors,
  ThemeConfig,
  UiCustomization,
} from '../../types/keymaster';
import { Button, Card, Input, Select, Slider, Switch } from '../ui/primitives';

const COLOR_TOKENS: Array<{ key: keyof ThemeColors; label: string }> = [
  { key: 'background', label: 'Background' },
  { key: 'surface', label: 'Card Surface' },
  { key: 'surfaceAlt', label: 'Elevated Surface' },
  { key: 'primary', label: 'Primary Color' },
  { key: 'secondary', label: 'Secondary Color' },
  { key: 'accent', label: 'Accent Color' },
  { key: 'text', label: 'Text Color' },
  { key: 'textMuted', label: 'Muted Text' },
  { key: 'border', label: 'Border Color' },
  { key: 'button', label: 'Button Color' },
  { key: 'keyboardBg', label: 'Keyboard Surface' },
  { key: 'correctKey', label: 'Correct Key' },
  { key: 'incorrectKey', label: 'Incorrect Key' },
  { key: 'lockedKey', label: 'Locked Key' },
  { key: 'highlight', label: 'Highlight Color' },
];

export const ThemeStudioView: React.FC = () => {
  const {
    account,
    activeTheme,
    setActiveTheme,
    saveCustomTheme,
    deleteCustomTheme,
    updateUiCustomization,
    showToast,
  } = useApp();

  const allThemes = [...BUILTIN_THEMES, ...account.customThemes];
  const [draftName, setDraftName] = useState(activeTheme.name);
  const [jsonInput, setJsonInput] = useState('');

  const handleCloneAsCustom = () => {
    const newTheme: ThemeConfig = {
      id: `theme-${Date.now()}`,
      name: `${activeTheme.name} Custom`,
      isDark: activeTheme.isDark,
      isCustom: true,
      colors: { ...activeTheme.colors },
    };
    saveCustomTheme(newTheme);
    setDraftName(newTheme.name);
  };

  const handlePatchColor = (key: keyof ThemeColors, val: string) => {
    if (!activeTheme.isCustom) {
      const forked: ThemeConfig = {
        id: `theme-${Date.now()}`,
        name: `${activeTheme.name} Custom`,
        isDark: activeTheme.isDark,
        isCustom: true,
        colors: { ...activeTheme.colors, [key]: val },
      };
      saveCustomTheme(forked);
      setDraftName(forked.name);
    } else {
      saveCustomTheme({
        ...activeTheme,
        colors: { ...activeTheme.colors, [key]: val },
      });
    }
  };

  const handleExportThemeJson = () => {
    const json = JSON.stringify(activeTheme, null, 2);
    void navigator.clipboard?.writeText(json);
    setJsonInput(json);
    showToast('Theme JSON copied to clipboard.', 'success');
  };

  const handleImportThemeJson = () => {
    try {
      const parsed = JSON.parse(jsonInput) as Partial<ThemeConfig>;
      if (!parsed.colors || typeof parsed.colors.background !== 'string') {
        throw new Error('Invalid theme JSON');
      }
      const imported: ThemeConfig = {
        id: `theme-${Date.now()}`,
        name: parsed.name || 'Imported Theme',
        isDark: parsed.isDark ?? true,
        isCustom: true,
        colors: { ...BUILTIN_THEMES[0].colors, ...parsed.colors },
      };
      saveCustomTheme(imported);
      showToast(`Imported theme "${imported.name}".`, 'success');
    } catch {
      showToast('Invalid Theme JSON format.', 'error');
    }
  };

  const handleBgImageUpload = (
    target: 'dashboardBg' | 'practiceBg',
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        updateUiCustomization({
          [target]: {
            ...account.uiCustomization[target],
            type: 'custom-image',
            customImageUrl: reader.result,
          },
        });
        showToast('Custom background image applied.', 'success');
      }
    };
    reader.readAsDataURL(file);
  };

  const ui = account.uiCustomization;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight">
            Theme &amp; Interface Studio
          </h1>
          <p className="text-sm text-[var(--km-text-muted)] mt-1">
            Switch across 12 curated palettes, create unlimited custom color systems, and tailor typography, surfaces, and backgrounds globally.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button variant="secondary" size="sm" onClick={handleCloneAsCustom}>
            <Plus className="w-4 h-4" />
            New Custom Theme
          </Button>
          <Button variant="secondary" size="sm" onClick={handleExportThemeJson}>
            <Download className="w-4 h-4" />
            Export JSON
          </Button>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => {
              setActiveTheme(BUILTIN_THEMES[0].id);
              updateUiCustomization(DEFAULT_UI_CUSTOMIZATION);
              showToast('Reset to Midnight Pro defaults.', 'info');
            }}
          >
            <RotateCcw className="w-4 h-4" />
            Reset
          </Button>
        </div>
      </div>

      {/* Theme Gallery (12 Built-In + Custom) */}
      <Card className="p-5 space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-base font-semibold">Theme Library</h2>
          {activeTheme.isCustom && (
            <div className="flex items-center gap-2">
              <Input
                value={draftName}
                onChange={(e) => setDraftName(e.target.value)}
                className="h-8 w-40 text-xs"
              />
              <Button
                size="sm"
                variant="secondary"
                onClick={() =>
                  saveCustomTheme({ ...activeTheme, name: draftName.trim() || activeTheme.name })
                }
              >
                Rename
              </Button>
              <Button
                size="sm"
                variant="ghost"
                onClick={() => deleteCustomTheme(activeTheme.id)}
              >
                <Trash2 className="w-4 h-4 text-rose-400" />
              </Button>
            </div>
          )}
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-6 gap-3">
          {allThemes.map((t) => {
            const active = t.id === activeTheme.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => {
                  setActiveTheme(t.id);
                  setDraftName(t.name);
                }}
                style={{
                  backgroundColor: t.colors.surface,
                  borderColor: active ? t.colors.primary : t.colors.border,
                  color: t.colors.text,
                }}
                className={cn(
                  'rounded-xl border p-3 text-left transition-all cursor-pointer',
                  active && 'ring-2 ring-cyan-400/50'
                )}
              >
                <div className="flex items-center gap-1.5 mb-2">
                  <span className="h-3.5 w-3.5 rounded-full" style={{ backgroundColor: t.colors.background }} />
                  <span className="h-3.5 w-3.5 rounded-full" style={{ backgroundColor: t.colors.primary }} />
                  <span className="h-3.5 w-3.5 rounded-full" style={{ backgroundColor: t.colors.accent }} />
                </div>
                <div className="text-xs font-semibold truncate">{t.name}</div>
                <div className="text-[10px] opacity-70">{t.isCustom ? 'Custom' : t.isDark ? 'Dark' : 'Light'}</div>
              </button>
            );
          })}
        </div>
      </Card>

      {/* Custom Color Token Editor + Import JSON */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <Card className="lg:col-span-8 p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-base font-semibold">
              Color Palette Editor ({activeTheme.name})
            </h2>
            <Button size="sm" variant="secondary" onClick={handleCloneAsCustom}>
              <Copy className="w-3.5 h-3.5" />
              Duplicate Theme
            </Button>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-xs">
            {COLOR_TOKENS.map(({ key, label }) => (
              <div
                key={key}
                className="rounded-lg border p-2 space-y-1.5"
                style={{ borderColor: 'var(--km-border)', backgroundColor: 'var(--km-surface-alt)' }}
              >
                <span className="text-[var(--km-text-muted)] block">{label}</span>
                <div className="flex items-center gap-2">
                  <input
                    type="color"
                    value={activeTheme.colors[key]}
                    onChange={(e) => handlePatchColor(key, e.target.value)}
                    className="h-6 w-6 rounded cursor-pointer bg-transparent shrink-0"
                  />
                  <Input
                    value={activeTheme.colors[key]}
                    onChange={(e) => {
                      if (/^#[0-9A-Fa-f]{6}$/.test(e.target.value)) {
                        handlePatchColor(key, e.target.value);
                      }
                    }}
                    className="h-7 text-xs font-mono-km px-2"
                  />
                </div>
              </div>
            ))}
          </div>
        </Card>

        <Card className="lg:col-span-4 p-5 space-y-4">
          <h2 className="font-display text-base font-semibold">Import / Export JSON</h2>
          <p className="text-xs text-[var(--km-text-muted)]">
            Paste a KeyMaster Theme JSON object below to import or share palettes.
          </p>
          <textarea
            value={jsonInput}
            onChange={(e) => setJsonInput(e.target.value)}
            placeholder='{"name":"My Theme","isDark":true,"colors":{...}}'
            style={{
              backgroundColor: 'var(--km-surface-alt)',
              borderColor: 'var(--km-border)',
              color: 'var(--km-text)',
            }}
            className="w-full h-44 rounded-lg border p-3 font-mono-km text-xs"
          />
          <Button onClick={handleImportThemeJson} className="w-full">
            Import Theme JSON
          </Button>
        </Card>
      </div>

      {/* Typography, Surface & Background Customization */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <Card className="p-5 space-y-4">
          <h2 className="font-display text-base font-semibold">Typography &amp; Interface System</h2>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="text-xs text-[var(--km-text-muted)]">Font Family</label>
              <Select
                value={ui.fontFamily}
                onChange={(e) =>
                  updateUiCustomization({
                    fontFamily: e.target.value as UiCustomization['fontFamily'],
                  })
                }
                className="w-full"
              >
                <option value="Plus Jakarta Sans">Plus Jakarta Sans</option>
                <option value="Outfit">Outfit</option>
                <option value="DM Sans">DM Sans</option>
                <option value="Poppins">Poppins</option>
                <option value="Roboto">Roboto</option>
                <option value="Inter">Inter</option>
                <option value="JetBrains Mono">JetBrains Mono</option>
              </Select>
            </div>
            <div className="space-y-1">
              <label className="text-xs text-[var(--km-text-muted)]">Base Font Size</label>
              <Select
                value={ui.fontSize}
                onChange={(e) =>
                  updateUiCustomization({ fontSize: e.target.value as UiCustomization['fontSize'] })
                }
                className="w-full"
              >
                <option value="sm">Compact (14px)</option>
                <option value="md">Standard (15.5px)</option>
                <option value="lg">Large (17px)</option>
              </Select>
            </div>
            <div className="space-y-1">
              <label className="text-xs text-[var(--km-text-muted)]">Border Radius</label>
              <Select
                value={ui.borderRadius}
                onChange={(e) =>
                  updateUiCustomization({
                    borderRadius: e.target.value as UiCustomization['borderRadius'],
                  })
                }
                className="w-full"
              >
                <option value="sharp">Sharp (6px)</option>
                <option value="medium">Medium (10px)</option>
                <option value="rounded">Rounded (16px)</option>
              </Select>
            </div>
            <div className="space-y-1">
              <label className="text-xs text-[var(--km-text-muted)]">UI Density</label>
              <Select
                value={ui.density}
                onChange={(e) =>
                  updateUiCustomization({ density: e.target.value as UiCustomization['density'] })
                }
                className="w-full"
              >
                <option value="compact">Compact</option>
                <option value="comfortable">Comfortable</option>
                <option value="spacious">Spacious</option>
              </Select>
            </div>
          </div>

          <div className="flex items-center justify-between text-sm pt-2">
            <div>
              <div className="font-medium">Glassmorphism Surfaces</div>
              <div className="text-xs text-[var(--km-text-muted)]">Apply translucent blur on overlays</div>
            </div>
            <Switch
              checked={ui.glassmorphism}
              onCheckedChange={(v) => updateUiCustomization({ glassmorphism: v })}
              label="Glassmorphism"
            />
          </div>

          <div className="flex items-center justify-between text-sm">
            <div>
              <div className="font-medium">Reduce Motion</div>
              <div className="text-xs text-[var(--km-text-muted)]">Minimize UI transitions and RGB motion</div>
            </div>
            <Switch
              checked={ui.reduceMotion}
              onCheckedChange={(v) => updateUiCustomization({ reduceMotion: v })}
              label="Reduce Motion"
            />
          </div>
        </Card>

        <Card className="p-5 space-y-4">
          <h2 className="font-display text-base font-semibold">Dashboard &amp; Practice Backgrounds</h2>

          {(['dashboardBg', 'practiceBg'] as const).map((target) => {
            const bg = ui[target];
            return (
              <div
                key={target}
                className="rounded-xl border p-3.5 space-y-3"
                style={{ borderColor: 'var(--km-border)', backgroundColor: 'var(--km-surface-alt)' }}
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold">
                    {target === 'dashboardBg' ? 'Dashboard Canvas' : 'Practice Arena Canvas'}
                  </span>
                  <label className="inline-flex items-center gap-1.5 text-xs text-cyan-400 cursor-pointer">
                    <Upload className="w-3.5 h-3.5" />
                    Upload Image
                    <input
                      type="file"
                      accept="image/png,image/jpeg,image/webp"
                      className="hidden"
                      onChange={(e) => handleBgImageUpload(target, e)}
                    />
                  </label>
                </div>

                <div className="grid grid-cols-3 gap-2">
                  <Select
                    value={bg.type}
                    onChange={(e) =>
                      updateUiCustomization({
                        [target]: { ...bg, type: e.target.value as BackgroundStyleType },
                      })
                    }
                    className="col-span-3 sm:col-span-1 h-8 text-xs"
                  >
                    <option value="solid">Solid</option>
                    <option value="gradient">Gradient</option>
                    <option value="animated-gradient">Animated Gradient</option>
                    <option value="pattern-grid">Grid Pattern</option>
                    <option value="geometric">Geometric</option>
                    <option value="particles">Particles</option>
                    <option value="custom-image">Custom Image</option>
                  </Select>
                  <input
                    type="color"
                    value={bg.primaryColor}
                    onChange={(e) =>
                      updateUiCustomization({ [target]: { ...bg, primaryColor: e.target.value } })
                    }
                    className="h-8 w-full rounded cursor-pointer bg-transparent"
                  />
                  <input
                    type="color"
                    value={bg.secondaryColor}
                    onChange={(e) =>
                      updateUiCustomization({ [target]: { ...bg, secondaryColor: e.target.value } })
                    }
                    className="h-8 w-full rounded cursor-pointer bg-transparent"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <Slider
                    label="Blur"
                    value={bg.blur}
                    min={0}
                    max={20}
                    unit="px"
                    onChange={(v) => updateUiCustomization({ [target]: { ...bg, blur: v } })}
                  />
                  <Slider
                    label="Opacity"
                    value={bg.opacity}
                    min={20}
                    max={100}
                    unit="%"
                    onChange={(v) => updateUiCustomization({ [target]: { ...bg, opacity: v } })}
                  />
                </div>
              </div>
            );
          })}
        </Card>
      </div>
    </div>
  );
};
