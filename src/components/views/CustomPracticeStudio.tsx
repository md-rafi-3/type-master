import React, { useMemo, useState } from 'react';
import { Bookmark, Play, RefreshCw, Trash2 } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { ALL_TYPING_KEYS, generateCustomKeyExercise } from '../../data/missions';
import { CustomPracticePreset, KeyDefinition } from '../../types/keymaster';
import { MechanicalKeyboard } from '../keyboard/MechanicalKeyboard';
import { Button, Card, Input, Select, Slider, Switch } from '../ui/primitives';

const QUICK_GROUPS: Record<string, string[]> = {
  'Home Row': ['A', 'S', 'D', 'F', 'G', 'H', 'J', 'K', 'L', ';', "'"],
  'Top Row': ['Q', 'W', 'E', 'R', 'T', 'Y', 'U', 'I', 'O', 'P', '[', ']'],
  'Bottom Row': ['Z', 'X', 'C', 'V', 'B', 'N', 'M', ',', '.', '/'],
  'Left Hand': ['Q', 'W', 'E', 'R', 'T', 'A', 'S', 'D', 'F', 'G', 'Z', 'X', 'C', 'V', 'B'],
  'Right Hand': ['Y', 'U', 'I', 'O', 'P', 'H', 'J', 'K', 'L', ';', 'N', 'M', ',', '.', '/'],
  Numbers: ['1', '2', '3', '4', '5', '6', '7', '8', '9', '0'],
  Punctuation: [',', '.', ';', "'", '/', '-'],
  Symbols: ['[', ']', '\\', '=', '`', ';', "'", '/'],
};

export const CustomPracticeStudio: React.FC = () => {
  const {
    account,
    activeKeyboard,
    launchPractice,
    saveCustomPreset,
    deleteCustomPreset,
    showToast,
  } = useApp();

  const [selectedKeys, setSelectedKeys] = useState<string[]>(['A', 'S', 'D', 'F']);
  const [unlockedOnly, setUnlockedOnly] = useState(false);
  const [length, setLength] = useState(140);
  const [difficulty, setDifficulty] = useState<'easy' | 'medium' | 'hard'>('medium');
  const [randomness, setRandomness] = useState(55);
  const [wordCombinations, setWordCombinations] = useState(true);
  const [durationSec, setDurationSec] = useState(0);
  const [targetWpm, setTargetWpm] = useState(35);
  const [presetName, setPresetName] = useState('');
  const [seedTick, setSeedTick] = useState(0);

  const effectiveKeys = useMemo(() => {
    if (!unlockedOnly) return selectedKeys;
    const unlockedSet = new Set(account.progress.unlockedKeys.map((k) => k.toUpperCase()));
    return selectedKeys.filter((k) => unlockedSet.has(k.toUpperCase()));
  }, [account.progress.unlockedKeys, selectedKeys, unlockedOnly]);

  const generatedPreview = useMemo(() => {
    void seedTick;
    return generateCustomKeyExercise(effectiveKeys, {
      length,
      difficulty,
      randomness,
      wordCombinations,
    });
  }, [difficulty, effectiveKeys, length, randomness, seedTick, wordCombinations]);

  const toggleKey = (charKey: string) => {
    const upper = charKey.toUpperCase();
    if (upper.trim().length !== 1) return;
    setSelectedKeys((prev) =>
      prev.includes(upper) ? prev.filter((k) => k !== upper) : [...prev, upper]
    );
  };

  const handleKeyboardClick = (keyDef: KeyDefinition) => {
    if (keyDef.isModifier || !keyDef.charKey || keyDef.charKey === ' ') return;
    toggleKey(keyDef.charKey);
  };

  const handleSelectGroup = (keys: string[]) => {
    setSelectedKeys((prev) => Array.from(new Set([...prev, ...keys])));
  };

  const handleSavePreset = () => {
    const name = presetName.trim() || `Custom Drill (${effectiveKeys.slice(0, 4).join('')})`;
    const preset: CustomPracticePreset = {
      id: `preset-${Date.now()}`,
      name,
      selectedKeys,
      unlockedOnly,
      length,
      difficulty,
      randomness,
      wordCombinations,
      durationSec,
      targetWpm,
    };
    saveCustomPreset(preset);
    setPresetName('');
  };

  const loadPreset = (preset: CustomPracticePreset) => {
    setSelectedKeys(preset.selectedKeys);
    setUnlockedOnly(preset.unlockedOnly);
    setLength(preset.length);
    setDifficulty(preset.difficulty);
    setRandomness(preset.randomness);
    setWordCombinations(preset.wordCombinations);
    setDurationSec(preset.durationSec);
    setTargetWpm(preset.targetWpm);
    showToast(`Loaded "${preset.name}".`, 'info');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight">
            Custom Key Practice Studio
          </h1>
          <p className="text-sm text-[var(--km-text-muted)] mt-1">
            Click individual keys on the mechanical keyboard or choose key groups to generate targeted drills without altering your unlocked roadmap.
          </p>
        </div>
        <Button
          size="lg"
          onClick={() =>
            launchPractice({
              mode: 'words',
              title: `Custom Practice (${effectiveKeys.slice(0, 6).join(' ')})`,
              customText: generatedPreview,
              durationSec: durationSec > 0 ? durationSec : undefined,
              targetWpm,
            })
          }
        >
          <Play className="w-4 h-4" />
          Start Custom Practice
        </Button>
      </div>

      {/* Interactive Mechanical Keyboard Key Picker */}
      <Card className="p-4 sm:p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="text-sm font-medium">
            Selected Keys ({effectiveKeys.length}):{' '}
            <span className="font-mono-km text-cyan-400">
              {effectiveKeys.length > 0 ? effectiveKeys.join(' ') : 'None (fallback active)'}
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Button
              variant="secondary"
              size="sm"
              onClick={() => setSelectedKeys([...ALL_TYPING_KEYS])}
            >
              Select All
            </Button>
            <Button
              variant="secondary"
              size="sm"
              onClick={() =>
                setSelectedKeys(
                  account.progress.unlockedKeys.filter((k) => k.trim().length === 1)
                )
              }
            >
              Unlocked Keys Only
            </Button>
            <Button variant="ghost" size="sm" onClick={() => setSelectedKeys([])}>
              Clear
            </Button>
          </div>
        </div>

        <MechanicalKeyboard
          config={activeKeyboard}
          selectedKeys={effectiveKeys}
          unlockedKeys={unlockedOnly ? account.progress.unlockedKeys : undefined}
          showUnlockOverlay={unlockedOnly}
          onKeyClick={handleKeyboardClick}
        />

        {/* Quick Row / Hand Group Buttons */}
        <div className="flex flex-wrap items-center gap-2 pt-1">
          {Object.entries(QUICK_GROUPS).map(([label, keys]) => (
            <Button
              key={label}
              variant="secondary"
              size="sm"
              onClick={() => handleSelectGroup(keys)}
            >
              + {label}
            </Button>
          ))}
        </div>
      </Card>

      {/* Exercise Parameters & Live Preview */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <Card className="lg:col-span-5 p-5 space-y-4">
          <h2 className="font-display text-base font-semibold">Exercise Settings</h2>

          <div className="flex items-center justify-between text-sm">
            <div>
              <div className="font-medium">Unlocked Keys Only</div>
              <div className="text-xs text-[var(--km-text-muted)]">
                Restrict generation to keys unlocked in your roadmap
              </div>
            </div>
            <Switch checked={unlockedOnly} onCheckedChange={setUnlockedOnly} label="Unlocked keys only" />
          </div>

          <div className="flex items-center justify-between text-sm">
            <div>
              <div className="font-medium">Word Combinations</div>
              <div className="text-xs text-[var(--km-text-muted)]">
                Include real English words matching your selected keys
              </div>
            </div>
            <Switch
              checked={wordCombinations}
              onCheckedChange={setWordCombinations}
              label="Word combinations"
            />
          </div>

          <Slider
            label="Exercise Length"
            value={length}
            min={60}
            max={400}
            step={20}
            unit=" chars"
            onChange={setLength}
          />

          <Slider
            label="Randomness"
            value={randomness}
            min={0}
            max={100}
            step={5}
            unit="%"
            onChange={setRandomness}
          />

          <div className="grid grid-cols-3 gap-3">
            <div className="space-y-1">
              <label className="text-xs text-[var(--km-text-muted)]">Difficulty</label>
              <Select
                value={difficulty}
                onChange={(e) => setDifficulty(e.target.value as 'easy' | 'medium' | 'hard')}
                className="w-full"
              >
                <option value="easy">Easy</option>
                <option value="medium">Medium</option>
                <option value="hard">Hard</option>
              </Select>
            </div>
            <div className="space-y-1">
              <label className="text-xs text-[var(--km-text-muted)]">Duration</label>
              <Select
                value={durationSec}
                onChange={(e) => setDurationSec(Number(e.target.value))}
                className="w-full"
              >
                <option value={0}>Untimed</option>
                <option value={30}>30 sec</option>
                <option value={60}>60 sec</option>
                <option value={120}>120 sec</option>
              </Select>
            </div>
            <div className="space-y-1">
              <label className="text-xs text-[var(--km-text-muted)]">Target WPM</label>
              <Input
                type="number"
                min={10}
                max={150}
                value={targetWpm}
                onChange={(e) => setTargetWpm(Number(e.target.value) || 35)}
              />
            </div>
          </div>
        </Card>

        <Card className="lg:col-span-7 p-5 flex flex-col justify-between gap-4">
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-base font-semibold">Generated Exercise Preview</h2>
              <Button variant="ghost" size="sm" onClick={() => setSeedTick((t) => t + 1)}>
                <RefreshCw className="w-3.5 h-3.5" />
                Regenerate
              </Button>
            </div>
            <div
              className="rounded-xl border p-4 font-mono-km text-sm leading-relaxed min-h-[120px]"
              style={{ backgroundColor: 'var(--km-bg)', borderColor: 'var(--km-border)' }}
            >
              {generatedPreview}
            </div>
          </div>

          <div className="space-y-3 pt-3 border-t" style={{ borderColor: 'var(--km-border)' }}>
            <div className="flex items-center gap-2">
              <Input
                value={presetName}
                onChange={(e) => setPresetName(e.target.value)}
                placeholder="Preset name (e.g. Left Pinky Warmup)"
              />
              <Button variant="secondary" onClick={handleSavePreset}>
                <Bookmark className="w-4 h-4" />
                Save Preset
              </Button>
            </div>

            {account.customPresets.length > 0 && (
              <div className="flex flex-wrap gap-2">
                {account.customPresets.map((p) => (
                  <div
                    key={p.id}
                    style={{ backgroundColor: 'var(--km-surface-alt)', borderColor: 'var(--km-border)' }}
                    className="inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs"
                  >
                    <button
                      type="button"
                      onClick={() => loadPreset(p)}
                      className="font-medium hover:text-cyan-400 cursor-pointer"
                    >
                      {p.name}
                    </button>
                    <button
                      type="button"
                      onClick={() => deleteCustomPreset(p.id)}
                      aria-label={`Delete ${p.name}`}
                      className="text-[var(--km-text-muted)] hover:text-rose-400 cursor-pointer"
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </Card>
      </div>
    </div>
  );
};
