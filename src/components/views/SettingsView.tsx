import React from 'react';
import { Cloud, RefreshCw, Volume2 } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { soundEngine } from '../../lib/audioEngine';
import { cn } from '../../lib/utils';
import { SoundProfile } from '../../types/keymaster';
import { Button, Card, Slider, Switch } from '../ui/primitives';

const SOUND_PROFILES: Array<{ id: SoundProfile; name: string; desc: string }> = [
  { id: 'blue', name: 'Blue Switch – Clicky', desc: 'Crisp tactile click-jacket snap and bright housing pop' },
  { id: 'red', name: 'Red Switch – Linear', desc: 'Smooth, deep, uninterrupted bottom-out thock' },
  { id: 'brown', name: 'Brown Switch – Tactile', desc: 'Balanced office-friendly bump with warm resonance' },
  { id: 'silent', name: 'Silent Linear', desc: 'Dampened low-frequency thud for quiet late-night sessions' },
  { id: 'retro', name: 'Retro Keyboard', desc: 'Vintage buckling-spring metallic snap and crisp ping' },
  { id: 'custom', name: 'Custom Mechanical', desc: 'Tune custom stem pitch and crispness harmonics' },
];

export const SettingsView: React.FC = () => {
  const {
    account,
    soundSettings,
    updateSoundSettings,
    setOnboardingOpen,
    syncStatus,
    syncNow,
    openAuthModal,
  } = {
    account: useApp().account,
    soundSettings: useApp().account.soundSettings,
    updateSoundSettings: useApp().updateSoundSettings,
    setOnboardingOpen: useApp().setOnboardingOpen,
    syncStatus: useApp().syncStatus,
    syncNow: useApp().syncNow,
    openAuthModal: useApp().openAuthModal,
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold tracking-tight">
          Audio &amp; Academy Settings
        </h1>
        <p className="text-sm text-[var(--km-text-muted)] mt-1">
          Configure mechanical switch acoustics, UI sound cues, onboarding level calibration, and synchronization.
        </p>
      </div>

      {/* Mechanical Keyboard Sound Engine */}
      <Card className="p-5 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <Volume2 className="w-5 h-5 text-cyan-400" />
            <div>
              <h2 className="font-display text-base font-semibold">Mechanical Keyboard Sound Engine</h2>
              <p className="text-xs text-[var(--km-text-muted)]">
                Low-latency Web Audio synthesis with distinct Spacebar, Enter, Backspace, and key-release acoustics.
              </p>
            </div>
          </div>
          <Switch
            checked={soundSettings.enabled}
            onCheckedChange={(v) => updateSoundSettings({ enabled: v })}
            label="Enable mechanical switch sounds"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {SOUND_PROFILES.map((p) => {
            const active = soundSettings.profile === p.id;
            return (
              <div
                key={p.id}
                style={{
                  backgroundColor: active ? 'var(--km-surface-alt)' : 'var(--km-bg)',
                  borderColor: active ? 'var(--km-primary)' : 'var(--km-border)',
                }}
                className={cn('rounded-xl border p-3.5 flex flex-col justify-between gap-3')}
              >
                <button
                  type="button"
                  onClick={() => {
                    soundEngine.unlock();
                    updateSoundSettings({ profile: p.id });
                    soundEngine.previewProfile(p.id, soundSettings);
                  }}
                  className="text-left cursor-pointer"
                >
                  <div className="font-display text-sm font-semibold">{p.name}</div>
                  <p className="text-xs text-[var(--km-text-muted)] mt-1">{p.desc}</p>
                </button>
                <div className="flex items-center justify-between pt-2 border-t text-xs" style={{ borderColor: 'var(--km-border)' }}>
                  <span className={active ? 'text-cyan-400 font-medium' : 'text-[var(--km-text-muted)]'}>
                    {active ? 'Selected' : 'Click to select'}
                  </span>
                  <Button
                    size="sm"
                    variant="secondary"
                    onClick={() => {
                      soundEngine.unlock();
                      soundEngine.previewProfile(p.id, soundSettings);
                    }}
                  >
                    Preview
                  </Button>
                </div>
              </div>
            );
          })}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5 pt-2">
          <div className="space-y-4">
            <Slider
              label="Master Volume"
              value={Math.round(soundSettings.volume * 100)}
              min={0}
              max={100}
              unit="%"
              onChange={(v) => updateSoundSettings({ volume: v / 100 })}
            />
            {soundSettings.profile === 'custom' && (
              <>
                <Slider
                  label="Custom Switch Pitch"
                  value={Math.round(soundSettings.customPitch * 100)}
                  min={60}
                  max={160}
                  unit="%"
                  onChange={(v) => updateSoundSettings({ customPitch: v / 100 })}
                />
                <Slider
                  label="Custom Switch Crispness"
                  value={Math.round(soundSettings.customCrispness * 100)}
                  min={20}
                  max={150}
                  unit="%"
                  onChange={(v) => updateSoundSettings({ customCrispness: v / 100 })}
                />
              </>
            )}
          </div>

          <div className="space-y-3">
            <div className="flex items-center justify-between text-sm">
              <div>
                <div className="font-medium">Key Release Upstroke Sound</div>
                <div className="text-xs text-[var(--km-text-muted)]">Subtle return sound on keyup</div>
              </div>
              <Switch
                checked={soundSettings.releaseSound}
                onCheckedChange={(v) => updateSoundSettings({ releaseSound: v })}
                label="Key release sound"
              />
            </div>
            <div className="flex items-center justify-between text-sm">
              <div>
                <div className="font-medium">UI Milestone &amp; Unlock Cues</div>
                <div className="text-xs text-[var(--km-text-muted)]">Chimes for key unlocks and achievements</div>
              </div>
              <Switch
                checked={soundSettings.uiSoundsEnabled}
                onCheckedChange={(v) => updateSoundSettings({ uiSoundsEnabled: v })}
                label="UI sounds"
              />
            </div>
          </div>
        </div>
      </Card>

      {/* Learning Level & Cloud Synchronization */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        <Card className="p-5 space-y-3">
          <h2 className="font-display text-base font-semibold">Learning Track &amp; Placement</h2>
          <p className="text-xs text-[var(--km-text-muted)]">
            Current starting level: <strong className="capitalize text-[var(--km-text)]">{account.profile.learningLevel}</strong>. Re-open onboarding or retake the placement test at any time without erasing progress.
          </p>
          <Button variant="secondary" size="sm" onClick={() => setOnboardingOpen(true)}>
            Open Onboarding &amp; Placement Test
          </Button>
        </Card>

        <Card className="p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-base font-semibold">Cloud Save &amp; Offline Sync</h2>
            <span className="inline-flex items-center gap-1.5 text-xs text-cyan-400 capitalize">
              <Cloud className="w-3.5 h-3.5" />
              {syncStatus}
            </span>
          </div>
          <p className="text-xs text-[var(--km-text-muted)]">
            {account.isGuest
              ? 'Guest progress is saved locally in IndexedDB and localStorage. Create an account to sync across devices.'
              : 'Your sessions, missions, themes, and keyboard presets synchronize automatically and queue safely when offline.'}
          </p>
          {account.isGuest ? (
            <Button size="sm" onClick={() => openAuthModal('register')}>
              Create Account &amp; Sync
            </Button>
          ) : (
            <Button variant="secondary" size="sm" onClick={() => void syncNow()}>
              <RefreshCw className="w-3.5 h-3.5" />
              Sync Now
            </Button>
          )}
        </Card>
      </div>
    </div>
  );
};
