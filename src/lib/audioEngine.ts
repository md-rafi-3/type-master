import { SoundProfile, SoundSettings } from '../types/keymaster';

class MechanicalAudioEngine {
  private ctx: AudioContext | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  private activeVoices = 0;
  private readonly maxVoices = 12;

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
      this.buildNoiseBuffer();
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    return this.ctx;
  }

  private buildNoiseBuffer() {
    if (!this.ctx) return;
    const sampleRate = this.ctx.sampleRate;
    const length = Math.floor(sampleRate * 0.12);
    const buffer = this.ctx.createBuffer(1, length, sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    this.noiseBuffer = buffer;
  }

  public unlock() {
    this.ensureContext();
  }

  public playKeyPress(code: string, settings: SoundSettings) {
    if (!settings.enabled || settings.volume <= 0) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.noiseBuffer) return;
    if (this.activeVoices >= this.maxVoices) return;

    const now = ctx.currentTime;
    const vol = Math.min(1, Math.max(0.02, settings.volume));
    const isSpace = code === 'Space';
    const isEnter = code === 'Enter' || code === 'NumpadEnter';
    const isBackspace = code === 'Backspace';
    const isModifier =
      code.startsWith('Shift') ||
      code.startsWith('Control') ||
      code.startsWith('Alt') ||
      code === 'Tab' ||
      code === 'CapsLock';

    const profile = settings.profile;
    const pitchMod =
      profile === 'custom'
        ? settings.customPitch
        : isSpace
        ? 0.72
        : isEnter
        ? 0.84
        : isBackspace
        ? 0.9
        : isModifier
        ? 0.88
        : 0.96 + Math.random() * 0.08;

    const crispMod = profile === 'custom' ? settings.customCrispness : 1.0;

    this.activeVoices++;
    setTimeout(() => {
      this.activeVoices = Math.max(0, this.activeVoices - 1);
    }, 65);

    // 1. Housing bottom-out thock (low-mid sine/triangle transient)
    const bodyOsc = ctx.createOscillator();
    const bodyGain = ctx.createGain();
    bodyOsc.type = profile === 'retro' ? 'sawtooth' : 'triangle';

    let baseFreq = 165 * pitchMod;
    let bodyDecay = 0.038;
    let bodyLevel = 0.36 * vol;

    if (profile === 'blue') {
      baseFreq = 220 * pitchMod;
      bodyDecay = 0.032;
      bodyLevel = 0.32 * vol;
    } else if (profile === 'red') {
      baseFreq = 145 * pitchMod;
      bodyDecay = 0.042;
      bodyLevel = 0.34 * vol;
    } else if (profile === 'brown') {
      baseFreq = 175 * pitchMod;
      bodyDecay = 0.036;
      bodyLevel = 0.35 * vol;
    } else if (profile === 'silent') {
      baseFreq = 105 * pitchMod;
      bodyDecay = 0.028;
      bodyLevel = 0.16 * vol;
    } else if (profile === 'retro') {
      baseFreq = 260 * pitchMod;
      bodyDecay = 0.045;
      bodyLevel = 0.34 * vol;
    }

    if (isSpace) {
      baseFreq *= 0.74;
      bodyLevel *= 1.18;
      bodyDecay += 0.012;
    } else if (isEnter) {
      baseFreq *= 0.86;
      bodyLevel *= 1.1;
    }

    bodyOsc.frequency.setValueAtTime(baseFreq * 1.45, now);
    bodyOsc.frequency.exponentialRampToValueAtTime(Math.max(40, baseFreq * 0.45), now + bodyDecay);

    bodyGain.gain.setValueAtTime(0.001, now);
    bodyGain.gain.linearRampToValueAtTime(bodyLevel, now + 0.002);
    bodyGain.gain.exponentialRampToValueAtTime(0.0008, now + bodyDecay);

    bodyOsc.connect(bodyGain);
    bodyGain.connect(ctx.destination);
    bodyOsc.start(now);
    bodyOsc.stop(now + bodyDecay + 0.01);

    // 2. Switch stem / click-jacket transient (filtered noise burst)
    const noise = ctx.createBufferSource();
    noise.buffer = this.noiseBuffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    const filterFreq =
      profile === 'blue'
        ? 3400 * crispMod
        : profile === 'retro'
        ? 2900 * crispMod
        : profile === 'brown'
        ? 1850 * crispMod
        : profile === 'red'
        ? 1250 * crispMod
        : profile === 'silent'
        ? 750 * crispMod
        : 2200 * crispMod;

    filter.frequency.setValueAtTime(filterFreq, now);
    filter.Q.setValueAtTime(profile === 'blue' || profile === 'retro' ? 2.4 : 1.1, now);

    const noiseGain = ctx.createGain();
    const clickAmp =
      profile === 'blue'
        ? 0.42 * vol
        : profile === 'retro'
        ? 0.46 * vol
        : profile === 'brown'
        ? 0.24 * vol
        : profile === 'red'
        ? 0.14 * vol
        : profile === 'silent'
        ? 0.06 * vol
        : 0.28 * vol * crispMod;

    const clickLen = profile === 'blue' || profile === 'retro' ? 0.022 : 0.016;
    noiseGain.gain.setValueAtTime(clickAmp, now);
    noiseGain.gain.exponentialRampToValueAtTime(0.0008, now + clickLen);

    noise.connect(filter);
    filter.connect(noiseGain);
    noiseGain.connect(ctx.destination);
    noise.start(now);
    noise.stop(now + clickLen + 0.01);

    // 3. Double click-jacket snap for Blue & Retro switches
    if (profile === 'blue' || profile === 'retro') {
      const snapOsc = ctx.createOscillator();
      const snapGain = ctx.createGain();
      snapOsc.type = 'square';
      snapOsc.frequency.setValueAtTime(profile === 'retro' ? 1900 : 2550, now);
      snapOsc.frequency.exponentialRampToValueAtTime(750, now + 0.01);
      snapGain.gain.setValueAtTime(0.11 * vol, now);
      snapGain.gain.exponentialRampToValueAtTime(0.0005, now + 0.011);
      snapOsc.connect(snapGain);
      snapGain.connect(ctx.destination);
      snapOsc.start(now);
      snapOsc.stop(now + 0.014);
    }
  }

  public playKeyRelease(code: string, settings: SoundSettings) {
    if (!settings.enabled || !settings.releaseSound || settings.volume <= 0) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.noiseBuffer) return;
    if (this.activeVoices >= this.maxVoices) return;

    const now = ctx.currentTime;
    const vol = settings.volume * (settings.profile === 'silent' ? 0.06 : 0.14);
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    const base = code === 'Space' ? 210 : 310;
    osc.frequency.setValueAtTime(base, now);
    osc.frequency.exponentialRampToValueAtTime(120, now + 0.016);
    gain.gain.setValueAtTime(vol, now);
    gain.gain.exponentialRampToValueAtTime(0.0005, now + 0.018);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.02);
  }

  public playUiCue(type: 'unlock' | 'complete' | 'error' | 'click', settings: SoundSettings) {
    if (!settings.uiSoundsEnabled || settings.volume <= 0) return;
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const vol = Math.min(0.35, settings.volume * 0.45);

    if (type === 'error') {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(160, now);
      osc.frequency.linearRampToValueAtTime(115, now + 0.09);
      gain.gain.setValueAtTime(vol * 0.45, now);
      gain.gain.exponentialRampToValueAtTime(0.0008, now + 0.1);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.11);
      return;
    }

    const notes =
      type === 'unlock'
        ? [523.25, 659.25, 783.99, 1046.5]
        : type === 'complete'
        ? [440, 554.37, 659.25]
        : [680];

    notes.forEach((freq, idx) => {
      const start = now + idx * 0.065;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, start);
      gain.gain.setValueAtTime(0.001, start);
      gain.gain.linearRampToValueAtTime(vol * 0.55, start + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.0008, start + 0.18);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + 0.2);
    });
  }

  public previewProfile(profile: SoundProfile, settings: SoundSettings) {
    const previewSettings: SoundSettings = { ...settings, enabled: true, profile };
    const sequence = ['KeyF', 'KeyJ', 'KeyD', 'KeyK', 'Space', 'Enter'];
    sequence.forEach((code, idx) => {
      setTimeout(() => {
        this.playKeyPress(code, previewSettings);
      }, idx * 105);
    });
  }
}

export const soundEngine = new MechanicalAudioEngine();
