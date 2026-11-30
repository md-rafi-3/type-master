import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import {
  ACHIEVEMENTS_CATALOG,
  BUILTIN_THEMES,
  computeRankFromXp,
} from '../data/presets';
import { INITIAL_UNLOCKED_KEYS_BY_LEVEL, MISSIONS } from '../data/missions';
import { soundEngine } from '../lib/audioEngine';
import {
  clearGuestState,
  clearPendingSyncQueue,
  createDefaultGuestState,
  enqueuePendingSync,
  getPendingSyncQueue,
  loadGuestState,
  mergeAccountWithDefaults,
  saveGuestState,
} from '../lib/offlineSync';
import { getPreviousDateString } from '../lib/typingEngine';
import {
  AppView,
  CustomPracticePreset,
  DailyGoal,
  KeyboardConfig,
  LearningLevel,
  Mission,
  PracticeMode,
  SoundSettings,
  ThemeConfig,
  TypingSession,
  UiCustomization,
  UserAccountState,
  UserProfile,
} from '../types/keymaster';

export interface ActivePracticeLaunch {
  mode: PracticeMode;
  mission?: Mission;
  customText?: string;
  title?: string;
  durationSec?: number;
  targetWpm?: number;
  minAccuracy?: number;
  isVerifiedTest?: boolean;
  aiWpm?: number;
}

export interface UnlockCelebration {
  missionTitle: string;
  xpEarned: number;
  unlockedKeys: string[];
  newAchievements: string[];
  nextMission?: Mission;
}

export interface AppNotification {
  id: string;
  title: string;
  message: string;
  createdAt: string;
  read: boolean;
}

interface AppContextValue {
  account: UserAccountState;
  activeTheme: ThemeConfig;
  activeKeyboard: KeyboardConfig;
  activeView: AppView;
  setActiveView: (view: AppView) => void;
  activePractice: ActivePracticeLaunch | null;
  launchPractice: (launch: ActivePracticeLaunch) => void;
  closePractice: () => void;
  authModalOpen: boolean;
  authModalMode: 'login' | 'register' | 'forgot';
  openAuthModal: (mode?: 'login' | 'register' | 'forgot') => void;
  closeAuthModal: () => void;
  onboardingOpen: boolean;
  setOnboardingOpen: (open: boolean) => void;
  unlockCelebration: UnlockCelebration | null;
  dismissUnlockCelebration: () => void;
  syncStatus: 'synced' | 'syncing' | 'offline' | 'guest';
  notifications: AppNotification[];
  markNotificationsRead: () => void;
  toastMessage: { text: string; type: 'info' | 'success' | 'error' } | null;
  showToast: (text: string, type?: 'info' | 'success' | 'error') => void;
  // Auth actions
  login: (emailOrUsername: string, password: string) => Promise<void>;
  register: (params: {
    email: string;
    password: string;
    username: string;
    displayName: string;
    migrateGuest: boolean;
  }) => Promise<{ verificationCodePreview?: string }>;
  logout: () => Promise<void>;
  verifyEmail: (code: string) => Promise<void>;
  changePassword: (currentPassword: string, newPassword: string) => Promise<void>;
  // Account & Progress actions
  updateProfile: (patch: Partial<UserProfile>) => Promise<void>;
  uploadAvatar: (dataUrl: string) => Promise<void>;
  exportRecords: () => void;
  deleteAccount: () => Promise<void>;
  setLearningLevel: (level: LearningLevel) => Promise<void>;
  recordSession: (session: TypingSession, mission?: Mission) => Promise<{
    passedMission?: boolean;
    newlyUnlockedKeys: string[];
    newlyUnlockedAchievements: string[];
    xpEarned: number;
  }>;
  // Preferences & Studios
  setActiveTheme: (themeId: string) => void;
  saveCustomTheme: (theme: ThemeConfig) => void;
  deleteCustomTheme: (themeId: string) => void;
  setActiveKeyboard: (kbId: string) => void;
  saveKeyboardConfig: (kb: KeyboardConfig) => void;
  deleteKeyboardConfig: (kbId: string) => void;
  updateSoundSettings: (patch: Partial<SoundSettings>) => void;
  updateUiCustomization: (patch: Partial<UiCustomization>) => void;
  updateDailyGoal: (patch: Partial<DailyGoal>) => void;
  saveCustomPreset: (preset: CustomPracticePreset) => void;
  deleteCustomPreset: (id: string) => void;
  syncNow: () => Promise<void>;
}

const AppContext = createContext<AppContextValue | null>(null);

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [account, setAccount] = useState<UserAccountState>(() => loadGuestState());
  const [activeView, setActiveView] = useState<AppView>('dashboard');
  const [activePractice, setActivePractice] = useState<ActivePracticeLaunch | null>(null);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [authModalMode, setAuthModalMode] = useState<'login' | 'register' | 'forgot'>('login');
  const [onboardingOpen, setOnboardingOpen] = useState(() => !loadGuestState().profile.onboardingCompleted);
  const [unlockCelebration, setUnlockCelebration] = useState<UnlockCelebration | null>(null);
  const [syncStatus, setSyncStatus] = useState<'synced' | 'syncing' | 'offline' | 'guest'>('guest');
  const [notifications, setNotifications] = useState<AppNotification[]>([
    {
      id: 'welcome-1',
      title: 'Welcome to KeyMaster',
      message: 'Select your starting level or take the 30-second placement test to unlock your roadmap.',
      createdAt: new Date().toISOString(),
      read: false,
    },
  ]);
  const [toastMessage, setToastMessage] = useState<{ text: string; type: 'info' | 'success' | 'error' } | null>(null);

  const authTokenRef = useRef<string | null>(null);
  const prefSyncTimerRef = useRef<number | null>(null);

  const showToast = useCallback((text: string, type: 'info' | 'success' | 'error' = 'info') => {
    setToastMessage({ text, type });
    window.setTimeout(() => {
      setToastMessage((curr) => (curr?.text === text ? null : curr));
    }, 3600);
  }, []);

  const pushNotification = useCallback((title: string, message: string) => {
    setNotifications((prev) => [
      { id: `${Date.now()}-${Math.random()}`, title, message, createdAt: new Date().toISOString(), read: false },
      ...prev.slice(0, 19),
    ]);
  }, []);

  const apiFetch = useCallback(async (url: string, init: RequestInit = {}) => {
    const headers = new Headers(init.headers || {});
    headers.set('X-Requested-With', 'XMLHttpRequest');
    if (init.body && !headers.has('Content-Type')) {
      headers.set('Content-Type', 'application/json');
    }
    if (authTokenRef.current) {
      headers.set('Authorization', `Bearer ${authTokenRef.current}`);
    }
    const res = await fetch(url, { ...init, headers, credentials: 'include' });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      throw new Error(data.error || `Request failed (${res.status})`);
    }
    return data;
  }, []);

  // Restore authenticated session on boot if cookie exists
  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const data = await apiFetch('/api/auth/me');
        if (!cancelled && data.account) {
          const merged = mergeAccountWithDefaults({ ...data.account, isGuest: false });
          setAccount(merged);
          setOnboardingOpen(!merged.profile.onboardingCompleted);
          setSyncStatus(navigator.onLine ? 'synced' : 'offline');
        }
      } catch {
        // Stay in guest mode silently
        setSyncStatus('guest');
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [apiFetch]);

  // Persist guest changes locally
  useEffect(() => {
    if (account.isGuest) {
      saveGuestState(account);
      setSyncStatus('guest');
    }
  }, [account]);

  // Flush pending offline queue when online
  const syncNow = useCallback(async () => {
    if (account.isGuest) return;
    if (!navigator.onLine) {
      setSyncStatus('offline');
      return;
    }
    setSyncStatus('syncing');
    try {
      const queue = getPendingSyncQueue();
      if (queue.length > 0) {
        const res = await apiFetch('/api/sync/batch', {
          method: 'POST',
          body: JSON.stringify({ items: queue }),
        });
        clearPendingSyncQueue();
        if (res.account) {
          setAccount(mergeAccountWithDefaults({ ...res.account, isGuest: false }));
        }
      }
      await apiFetch('/api/sync/preferences', {
        method: 'PUT',
        body: JSON.stringify({
          activeThemeId: account.activeThemeId,
          customThemes: account.customThemes,
          activeKeyboardId: account.activeKeyboardId,
          savedKeyboards: account.savedKeyboards,
          soundSettings: account.soundSettings,
          uiCustomization: account.uiCustomization,
          dailyGoal: account.dailyGoal,
          customPresets: account.customPresets,
        }),
      });
      setSyncStatus('synced');
    } catch {
      setSyncStatus(navigator.onLine ? 'synced' : 'offline');
    }
  }, [account, apiFetch]);

  useEffect(() => {
    const onOnline = () => {
      void syncNow();
    };
    const onOffline = () => {
      if (!account.isGuest) setSyncStatus('offline');
    };
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, [account.isGuest, syncNow]);

  const activeTheme = useMemo(() => {
    const all = [...BUILTIN_THEMES, ...account.customThemes];
    return all.find((t) => t.id === account.activeThemeId) || BUILTIN_THEMES[0];
  }, [account.activeThemeId, account.customThemes]);

  const activeKeyboard = useMemo(() => {
    return (
      account.savedKeyboards.find((k) => k.id === account.activeKeyboardId) ||
      account.savedKeyboards[0]
    );
  }, [account.activeKeyboardId, account.savedKeyboards]);

  // Apply Theme & UI Customization CSS variables globally
  useEffect(() => {
    const root = document.documentElement;
    const c = activeTheme.colors;
    root.style.setProperty('--km-bg', c.background);
    root.style.setProperty('--km-surface', c.surface);
    root.style.setProperty('--km-surface-alt', c.surfaceAlt);
    root.style.setProperty('--km-primary', c.primary);
    root.style.setProperty('--km-secondary', c.secondary);
    root.style.setProperty('--km-accent', c.accent);
    root.style.setProperty('--km-text', c.text);
    root.style.setProperty('--km-text-muted', c.textMuted);
    root.style.setProperty('--km-border', c.border);
    root.style.setProperty('--km-btn', c.button);
    root.style.setProperty('--km-key-bg', c.keyboardBg);
    root.style.setProperty('--km-key-correct', c.correctKey);
    root.style.setProperty('--km-key-incorrect', c.incorrectKey);
    root.style.setProperty('--km-key-locked', c.lockedKey);
    root.style.setProperty('--km-highlight', c.highlight);

    if (activeTheme.isDark) {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }

    const ui = account.uiCustomization;
    const radiusMap = { sharp: '6px', medium: '10px', rounded: '16px' };
    root.style.setProperty('--km-radius', radiusMap[ui.borderRadius]);
    root.style.setProperty('--km-font-sans', `'${ui.fontFamily}', system-ui, sans-serif`);
    root.style.fontSize = ui.fontSize === 'sm' ? '14px' : ui.fontSize === 'lg' ? '17px' : '15.5px';

    if (ui.reduceMotion) {
      root.classList.add('km-reduce-motion');
    } else {
      root.classList.remove('km-reduce-motion');
    }
  }, [activeTheme, account.uiCustomization]);

  const schedulePreferenceSync = useCallback(
    (nextState: UserAccountState) => {
      if (nextState.isGuest) return;
      if (prefSyncTimerRef.current) {
        window.clearTimeout(prefSyncTimerRef.current);
      }
      prefSyncTimerRef.current = window.setTimeout(async () => {
        if (!navigator.onLine) {
          setSyncStatus('offline');
          return;
        }
        setSyncStatus('syncing');
        try {
          await apiFetch('/api/sync/preferences', {
            method: 'PUT',
            body: JSON.stringify({
              activeThemeId: nextState.activeThemeId,
              customThemes: nextState.customThemes,
              activeKeyboardId: nextState.activeKeyboardId,
              savedKeyboards: nextState.savedKeyboards,
              soundSettings: nextState.soundSettings,
              uiCustomization: nextState.uiCustomization,
              dailyGoal: nextState.dailyGoal,
              customPresets: nextState.customPresets,
            }),
          });
          setSyncStatus('synced');
        } catch {
          setSyncStatus('offline');
        }
      }, 600);
    },
    [apiFetch]
  );

  const openAuthModal = useCallback((mode: 'login' | 'register' | 'forgot' = 'login') => {
    setAuthModalMode(mode);
    setAuthModalOpen(true);
  }, []);

  const closeAuthModal = useCallback(() => setAuthModalOpen(false), []);

  const login = useCallback(
    async (emailOrUsername: string, password: string) => {
      const res = await apiFetch('/api/auth/login', {
        method: 'POST',
        body: JSON.stringify({ emailOrUsername, password }),
      });
      if (res.token) authTokenRef.current = res.token;
      const merged = mergeAccountWithDefaults({ ...res.account, isGuest: false });
      setAccount(merged);
      setOnboardingOpen(!merged.profile.onboardingCompleted);
      setSyncStatus('synced');
      setAuthModalOpen(false);
      showToast(`Welcome back, ${merged.profile.displayName}.`, 'success');
    },
    [apiFetch, showToast]
  );

  const register = useCallback(
    async (params: {
      email: string;
      password: string;
      username: string;
      displayName: string;
      migrateGuest: boolean;
    }) => {
      const res = await apiFetch('/api/auth/register', {
        method: 'POST',
        body: JSON.stringify({
          email: params.email,
          password: params.password,
          username: params.username,
          displayName: params.displayName,
          learningLevel: account.profile.learningLevel,
          guestMigrate: params.migrateGuest ? account : null,
        }),
      });
      if (res.token) authTokenRef.current = res.token;
      const merged = mergeAccountWithDefaults({ ...res.account, isGuest: false });
      if (params.migrateGuest) {
        clearGuestState();
      }
      setAccount(merged);
      setSyncStatus('synced');
      setAuthModalOpen(false);
      showToast('Account created and cloud sync active.', 'success');
      pushNotification(
        'Verify your email',
        res.verificationCodePreview
          ? `Use verification code ${res.verificationCodePreview} in My Profile to verify your email.`
          : 'Check your profile settings to verify your email.'
      );
      return { verificationCodePreview: res.verificationCodePreview };
    },
    [account, apiFetch, pushNotification, showToast]
  );

  const logout = useCallback(async () => {
    try {
      await apiFetch('/api/auth/logout', { method: 'POST' });
    } catch {
      // ignore
    }
    authTokenRef.current = null;
    const guest = createDefaultGuestState('beginner');
    guest.profile.onboardingCompleted = true;
    setAccount(guest);
    setSyncStatus('guest');
    showToast('Signed out. Switched to local guest mode.', 'info');
  }, [apiFetch, showToast]);

  const verifyEmail = useCallback(
    async (code: string) => {
      const res = await apiFetch('/api/auth/verify-email', {
        method: 'POST',
        body: JSON.stringify({ code }),
      });
      if (res.account) {
        setAccount(mergeAccountWithDefaults({ ...res.account, isGuest: false }));
      }
      showToast('Email verified successfully.', 'success');
    },
    [apiFetch, showToast]
  );

  const changePassword = useCallback(
    async (currentPassword: string, newPassword: string) => {
      await apiFetch('/api/auth/change-password', {
        method: 'POST',
        body: JSON.stringify({ currentPassword, newPassword }),
      });
      showToast('Password updated successfully.', 'success');
    },
    [apiFetch, showToast]
  );

  const updateProfile = useCallback(
    async (patch: Partial<UserProfile>) => {
      if (account.isGuest) {
        setAccount((prev) => ({
          ...prev,
          profile: { ...prev.profile, ...patch },
          updatedAt: new Date().toISOString(),
        }));
        return;
      }
      const res = await apiFetch('/api/profile', {
        method: 'PUT',
        body: JSON.stringify(patch),
      });
      if (res.account) {
        setAccount(mergeAccountWithDefaults({ ...res.account, isGuest: false }));
      }
      showToast('Profile saved.', 'success');
    },
    [account.isGuest, apiFetch, showToast]
  );

  const uploadAvatar = useCallback(
    async (dataUrl: string) => {
      if (account.isGuest) {
        setAccount((prev) => ({
          ...prev,
          profile: { ...prev.profile, avatarUrl: dataUrl },
        }));
        showToast('Avatar updated locally.', 'success');
        return;
      }
      const res = await apiFetch('/api/uploads/avatar', {
        method: 'POST',
        body: JSON.stringify({ dataUrl }),
      });
      if (res.account) {
        setAccount(mergeAccountWithDefaults({ ...res.account, isGuest: false }));
      }
      showToast('Profile picture uploaded.', 'success');
    },
    [account.isGuest, apiFetch, showToast]
  );

  const exportRecords = useCallback(() => {
    const dataStr = JSON.stringify(account, null, 2);
    const blob = new Blob([dataStr], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `keymaster-${account.profile.username}-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    showToast('Typing records exported as JSON.', 'success');
  }, [account, showToast]);

  const deleteAccount = useCallback(async () => {
    if (!account.isGuest) {
      await apiFetch('/api/account', { method: 'DELETE' });
    }
    authTokenRef.current = null;
    clearGuestState();
    const fresh = createDefaultGuestState('beginner');
    setAccount(fresh);
    setSyncStatus('guest');
    showToast('Account deleted permanently.', 'info');
  }, [account.isGuest, apiFetch, showToast]);

  const setLearningLevel = useCallback(
    async (level: LearningLevel) => {
      const levelKeys = INITIAL_UNLOCKED_KEYS_BY_LEVEL[level];
      setAccount((prev) => ({
        ...prev,
        profile: { ...prev.profile, learningLevel: level, onboardingCompleted: true },
        progress: {
          ...prev.progress,
          unlockedKeys: Array.from(new Set([...prev.progress.unlockedKeys, ...levelKeys])),
        },
        updatedAt: new Date().toISOString(),
      }));
      if (!account.isGuest) {
        try {
          const res = await apiFetch('/api/profile', {
            method: 'PUT',
            body: JSON.stringify({ learningLevel: level, onboardingCompleted: true }),
          });
          if (res.account) {
            setAccount(mergeAccountWithDefaults({ ...res.account, isGuest: false }));
          }
        } catch {
          // keep local update
        }
      }
    },
    [account.isGuest, apiFetch]
  );

  const recordSession = useCallback(
    async (session: TypingSession, mission?: Mission) => {
      let passedMission = false;
      const newlyUnlockedKeys: string[] = [];
      const newlyUnlockedAchievements: string[] = [];
      let xpEarned = session.xpEarned;

      // Apply locally right away so UI updates instantaneously
      setAccount((prev) => {
        const next = structuredClone(prev) as UserAccountState;
        next.sessions = [...next.sessions, session].slice(-500);
        const p = next.progress;
        p.totalSessions += 1;
        p.totalPracticeSeconds += Math.max(1, Math.round(session.durationSec));
        if (session.netWpm > p.bestWpm) p.bestWpm = session.netWpm;
        if (session.isVerifiedTest && session.netWpm > p.bestVerifiedWpm) {
          p.bestVerifiedWpm = session.netWpm;
        }
        if (session.accuracy > p.bestAccuracy) p.bestAccuracy = session.accuracy;

        const totalWpm = next.sessions.reduce((a, s) => a + s.netWpm, 0);
        const totalAcc = next.sessions.reduce((a, s) => a + s.accuracy, 0);
        p.avgWpm = Math.round((totalWpm / next.sessions.length) * 10) / 10;
        p.avgAccuracy = Math.round((totalAcc / next.sessions.length) * 10) / 10;

        if (session.ghostTimeline && session.ghostTimeline.length > 5) {
          if (!p.bestGhostWpm || session.netWpm >= p.bestGhostWpm) {
            p.bestGhostWpm = session.netWpm;
            p.bestGhostTimeline = session.ghostTimeline;
          }
        }

        for (const [k, st] of Object.entries(session.perKeyStats || {})) {
          if (!p.keyStats[k]) p.keyStats[k] = { attempts: 0, errors: 0, totalLatencyMs: 0 };
          p.keyStats[k].attempts += st.attempts;
          p.keyStats[k].errors += st.errors;
          p.keyStats[k].totalLatencyMs += st.totalLatencyMs;
        }

        const localDate = session.localDate;
        const mins = Math.max(0.2, Math.round((session.durationSec / 60) * 10) / 10);
        p.activeDates[localDate] = Math.round(((p.activeDates[localDate] || 0) + mins) * 10) / 10;
        if (p.lastPracticeDate !== localDate) {
          const yesterday = getPreviousDateString(localDate);
          if (p.lastPracticeDate === yesterday) p.dailyStreak += 1;
          else if (!p.lastPracticeDate || p.lastPracticeDate < localDate) p.dailyStreak = 1;
          p.lastPracticeDate = localDate;
          if (p.dailyStreak > p.longestStreak) p.longestStreak = p.dailyStreak;
        }

        if (session.mode === 'daily-word') p.dailyChallengeCompletedDate = localDate;
        p.weeklyChallengeSessions += 1;
        p.xp += session.xpEarned;

        if (mission) {
          passedMission = session.netWpm >= mission.targetWpm && session.accuracy >= mission.minAccuracy;
          if (passedMission) {
            const existing = p.missionCompletions[mission.id];
            if (!existing) {
              p.xp += mission.xpReward;
              xpEarned += mission.xpReward;
            }
            p.missionCompletions[mission.id] = {
              missionId: mission.id,
              completedAt: existing?.completedAt || new Date().toISOString(),
              bestWpm: Math.max(existing?.bestWpm || 0, session.netWpm),
              bestAccuracy: Math.max(existing?.bestAccuracy || 0, session.accuracy),
              attempts: (existing?.attempts || 0) + 1,
              progressPercent: 100,
            };
            for (const uk of mission.unlockKeys) {
              if (!p.unlockedKeys.includes(uk)) {
                p.unlockedKeys.push(uk);
                newlyUnlockedKeys.push(uk);
              }
            }
          }
        }

        const unlockAch = (id: string) => {
          if (!p.unlockedAchievements[id]) {
            p.unlockedAchievements[id] = new Date().toISOString();
            const def = ACHIEVEMENTS_CATALOG.find((a) => a.id === id);
            if (def) p.xp += def.xpBonus;
            newlyUnlockedAchievements.push(id);
          }
        };

        const completedCount = Object.keys(p.missionCompletions).length;
        if (completedCount >= 1) unlockAch('first-mission');
        if (completedCount >= 10) unlockAch('ten-missions');
        if (session.netWpm >= 30 && session.accuracy >= 90) unlockAch('wpm-30');
        if (session.netWpm >= 50 && session.accuracy >= 92) unlockAch('wpm-50');
        if (session.netWpm >= 80 && session.accuracy >= 94) unlockAch('wpm-80');
        if (session.netWpm >= 100 && session.accuracy >= 95) unlockAch('wpm-100');
        if (session.totalChars >= 60 && session.accuracy >= 95) unlockAch('acc-95');
        if (session.totalChars >= 40 && session.accuracy === 100 && session.incorrectChars === 0 && session.correctedErrors === 0) {
          unlockAch('acc-100');
        }
        if (p.dailyStreak >= 7) unlockAch('streak-7');
        if (p.dailyStreak >= 30) unlockAch('streak-30');
        if (p.totalPracticeSeconds >= 36000) unlockAch('hours-10');

        p.rank = computeRankFromXp(p.xp);
        next.updatedAt = new Date().toISOString();
        return next;
      });

      if (mission && passedMission) {
        const levelMissions = MISSIONS.filter((m) => m.level === mission.level);
        const idx = levelMissions.findIndex((m) => m.id === mission.id);
        const nextMission = idx >= 0 && idx + 1 < levelMissions.length ? levelMissions[idx + 1] : undefined;
        setUnlockCelebration({
          missionTitle: mission.title,
          xpEarned,
          unlockedKeys: newlyUnlockedKeys,
          newAchievements: newlyUnlockedAchievements,
          nextMission,
        });
        soundEngine.playUiCue(newlyUnlockedKeys.length > 0 ? 'unlock' : 'complete', account.soundSettings);
      } else if (newlyUnlockedAchievements.length > 0) {
        soundEngine.playUiCue('unlock', account.soundSettings);
        pushNotification(
          'Achievement Unlocked',
          newlyUnlockedAchievements
            .map((id) => ACHIEVEMENTS_CATALOG.find((a) => a.id === id)?.title || id)
            .join(', ')
        );
      }

      if (!account.isGuest) {
        if (!navigator.onLine) {
          enqueuePendingSync({ id: session.id, type: 'session', payload: session, createdAt: session.createdAt });
          setSyncStatus('offline');
        } else {
          try {
            setSyncStatus('syncing');
            await apiFetch('/api/sessions', {
              method: 'POST',
              body: JSON.stringify({ session }),
            });
            if (mission && passedMission) {
              await apiFetch('/api/missions/complete', {
                method: 'POST',
                body: JSON.stringify({ missionId: mission.id, wpm: session.netWpm, accuracy: session.accuracy }),
              });
            }
            setSyncStatus('synced');
          } catch {
            enqueuePendingSync({ id: session.id, type: 'session', payload: session, createdAt: session.createdAt });
            setSyncStatus('offline');
          }
        }
      }

      return { passedMission, newlyUnlockedKeys, newlyUnlockedAchievements, xpEarned };
    },
    [account.isGuest, account.soundSettings, apiFetch, pushNotification]
  );

  const mutateWithPrefSync = useCallback(
    (updater: (prev: UserAccountState) => UserAccountState) => {
      setAccount((prev) => {
        const next = updater(prev);
        schedulePreferenceSync(next);
        return next;
      });
    },
    [schedulePreferenceSync]
  );

  const setActiveTheme = useCallback(
    (themeId: string) => {
      mutateWithPrefSync((prev) => ({ ...prev, activeThemeId: themeId, updatedAt: new Date().toISOString() }));
    },
    [mutateWithPrefSync]
  );

  const saveCustomTheme = useCallback(
    (theme: ThemeConfig) => {
      mutateWithPrefSync((prev) => {
        const exists = prev.customThemes.some((t) => t.id === theme.id);
        const customThemes = exists
          ? prev.customThemes.map((t) => (t.id === theme.id ? theme : t))
          : [...prev.customThemes, theme];
        return { ...prev, customThemes, activeThemeId: theme.id, updatedAt: new Date().toISOString() };
      });
      showToast(`Theme "${theme.name}" saved.`, 'success');
    },
    [mutateWithPrefSync, showToast]
  );

  const deleteCustomTheme = useCallback(
    (themeId: string) => {
      mutateWithPrefSync((prev) => ({
        ...prev,
        customThemes: prev.customThemes.filter((t) => t.id !== themeId),
        activeThemeId: prev.activeThemeId === themeId ? BUILTIN_THEMES[0].id : prev.activeThemeId,
        updatedAt: new Date().toISOString(),
      }));
    },
    [mutateWithPrefSync]
  );

  const setActiveKeyboard = useCallback(
    (kbId: string) => {
      mutateWithPrefSync((prev) => ({ ...prev, activeKeyboardId: kbId, updatedAt: new Date().toISOString() }));
    },
    [mutateWithPrefSync]
  );

  const saveKeyboardConfig = useCallback(
    (kb: KeyboardConfig) => {
      mutateWithPrefSync((prev) => {
        const exists = prev.savedKeyboards.some((k) => k.id === kb.id);
        const savedKeyboards = exists
          ? prev.savedKeyboards.map((k) => (k.id === kb.id ? kb : k))
          : [...prev.savedKeyboards, kb];
        return { ...prev, savedKeyboards, activeKeyboardId: kb.id, updatedAt: new Date().toISOString() };
      });
    },
    [mutateWithPrefSync]
  );

  const deleteKeyboardConfig = useCallback(
    (kbId: string) => {
      mutateWithPrefSync((prev) => {
        if (prev.savedKeyboards.length <= 1) return prev;
        const remaining = prev.savedKeyboards.filter((k) => k.id !== kbId);
        return {
          ...prev,
          savedKeyboards: remaining,
          activeKeyboardId: prev.activeKeyboardId === kbId ? remaining[0].id : prev.activeKeyboardId,
          updatedAt: new Date().toISOString(),
        };
      });
    },
    [mutateWithPrefSync]
  );

  const updateSoundSettings = useCallback(
    (patch: Partial<SoundSettings>) => {
      mutateWithPrefSync((prev) => ({
        ...prev,
        soundSettings: { ...prev.soundSettings, ...patch },
        updatedAt: new Date().toISOString(),
      }));
    },
    [mutateWithPrefSync]
  );

  const updateUiCustomization = useCallback(
    (patch: Partial<UiCustomization>) => {
      mutateWithPrefSync((prev) => ({
        ...prev,
        uiCustomization: { ...prev.uiCustomization, ...patch },
        updatedAt: new Date().toISOString(),
      }));
    },
    [mutateWithPrefSync]
  );

  const updateDailyGoal = useCallback(
    (patch: Partial<DailyGoal>) => {
      mutateWithPrefSync((prev) => ({
        ...prev,
        dailyGoal: { ...prev.dailyGoal, ...patch },
        updatedAt: new Date().toISOString(),
      }));
    },
    [mutateWithPrefSync]
  );

  const saveCustomPreset = useCallback(
    (preset: CustomPracticePreset) => {
      mutateWithPrefSync((prev) => {
        const exists = prev.customPresets.some((p) => p.id === preset.id);
        const customPresets = exists
          ? prev.customPresets.map((p) => (p.id === preset.id ? preset : p))
          : [...prev.customPresets, preset];
        return { ...prev, customPresets, updatedAt: new Date().toISOString() };
      });
      showToast(`Preset "${preset.name}" saved.`, 'success');
    },
    [mutateWithPrefSync, showToast]
  );

  const deleteCustomPreset = useCallback(
    (id: string) => {
      mutateWithPrefSync((prev) => ({
        ...prev,
        customPresets: prev.customPresets.filter((p) => p.id !== id),
        updatedAt: new Date().toISOString(),
      }));
    },
    [mutateWithPrefSync]
  );

  const launchPractice = useCallback((launch: ActivePracticeLaunch) => {
    setActivePractice(launch);
  }, []);

  const closePractice = useCallback(() => {
    setActivePractice(null);
  }, []);

  const dismissUnlockCelebration = useCallback(() => setUnlockCelebration(null), []);
  const markNotificationsRead = useCallback(
    () => setNotifications((prev) => prev.map((n) => ({ ...n, read: true }))),
    []
  );

  const value: AppContextValue = {
    account,
    activeTheme,
    activeKeyboard,
    activeView,
    setActiveView,
    activePractice,
    launchPractice,
    closePractice,
    authModalOpen,
    authModalMode,
    openAuthModal,
    closeAuthModal,
    onboardingOpen,
    setOnboardingOpen,
    unlockCelebration,
    dismissUnlockCelebration,
    syncStatus,
    notifications,
    markNotificationsRead,
    toastMessage,
    showToast,
    login,
    register,
    logout,
    verifyEmail,
    changePassword,
    updateProfile,
    uploadAvatar,
    exportRecords,
    deleteAccount,
    setLearningLevel,
    recordSession,
    setActiveTheme,
    saveCustomTheme,
    deleteCustomTheme,
    setActiveKeyboard,
    saveKeyboardConfig,
    deleteKeyboardConfig,
    updateSoundSettings,
    updateUiCustomization,
    updateDailyGoal,
    saveCustomPreset,
    deleteCustomPreset,
    syncNow,
  };

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}
