import { INITIAL_UNLOCKED_KEYS_BY_LEVEL } from '../data/missions';
import {
  BUILTIN_KEYBOARD_PRESETS,
  BUILTIN_THEMES,
  DEFAULT_AVATAR_URL,
  DEFAULT_CUSTOM_PRESETS,
  DEFAULT_DAILY_GOAL,
  DEFAULT_SOUND_SETTINGS,
  DEFAULT_UI_CUSTOMIZATION,
} from '../data/presets';
import { LearningLevel, UserAccountState } from '../types/keymaster';

const GUEST_STATE_KEY = 'keymaster_guest_state_v1';
const PENDING_QUEUE_KEY = 'keymaster_pending_sync_v1';
const IDB_NAME = 'keymaster_offline_db';
const IDB_STORE = 'sync_state';

export interface PendingSyncItem {
  id: string;
  type: 'session' | 'mission' | 'preferences';
  payload: unknown;
  createdAt: string;
}

export function createDefaultGuestState(level: LearningLevel = 'beginner'): UserAccountState {
  const now = new Date().toISOString();
  return {
    isGuest: true,
    profile: {
      id: 'guest-local',
      email: '',
      emailVerified: false,
      username: 'guest_typist',
      displayName: 'Guest Typist',
      bio: 'Practicing touch typing on KeyMaster.',
      avatarUrl: DEFAULT_AVATAR_URL,
      createdAt: now,
      learningLevel: level,
      onboardingCompleted: false,
      isPublic: false,
      leaderboardOptIn: false,
    },
    progress: {
      xp: 0,
      rank: 'Novice',
      unlockedKeys: [...INITIAL_UNLOCKED_KEYS_BY_LEVEL[level]],
      missionCompletions: {},
      unlockedAchievements: {},
      dailyStreak: 0,
      longestStreak: 0,
      lastPracticeDate: null,
      activeDates: {},
      totalPracticeSeconds: 0,
      bestWpm: 0,
      bestVerifiedWpm: 0,
      bestAccuracy: 0,
      avgWpm: 0,
      avgAccuracy: 0,
      totalSessions: 0,
      keyStats: {},
      weeklyChallengeSessions: 0,
    },
    sessions: [],
    activeThemeId: BUILTIN_THEMES[0].id,
    customThemes: [],
    activeKeyboardId: BUILTIN_KEYBOARD_PRESETS[0].id,
    savedKeyboards: [...BUILTIN_KEYBOARD_PRESETS],
    soundSettings: { ...DEFAULT_SOUND_SETTINGS },
    uiCustomization: { ...DEFAULT_UI_CUSTOMIZATION },
    dailyGoal: { ...DEFAULT_DAILY_GOAL },
    customPresets: [...DEFAULT_CUSTOM_PRESETS],
    updatedAt: now,
  };
}

export function loadGuestState(): UserAccountState {
  try {
    const raw = localStorage.getItem(GUEST_STATE_KEY);
    if (!raw) return createDefaultGuestState();
    const parsed = JSON.parse(raw) as UserAccountState;
    return mergeAccountWithDefaults(parsed);
  } catch {
    return createDefaultGuestState();
  }
}

export function saveGuestState(state: UserAccountState) {
  try {
    localStorage.setItem(GUEST_STATE_KEY, JSON.stringify(state));
    void writeIdbMirror('guest_state', state);
  } catch {
    // Ignore storage quota errors gracefully
  }
}

export function clearGuestState() {
  try {
    localStorage.removeItem(GUEST_STATE_KEY);
  } catch {
    // ignore
  }
}

export function mergeAccountWithDefaults(state: Partial<UserAccountState>): UserAccountState {
  const base = createDefaultGuestState(state.profile?.learningLevel || 'beginner');
  return {
    ...base,
    ...state,
    profile: { ...base.profile, ...(state.profile || {}) },
    progress: { ...base.progress, ...(state.progress || {}) },
    sessions: Array.isArray(state.sessions) ? state.sessions : [],
    customThemes: Array.isArray(state.customThemes) ? state.customThemes : [],
    savedKeyboards:
      Array.isArray(state.savedKeyboards) && state.savedKeyboards.length > 0
        ? state.savedKeyboards
        : base.savedKeyboards,
    soundSettings: { ...base.soundSettings, ...(state.soundSettings || {}) },
    uiCustomization: {
      ...base.uiCustomization,
      ...(state.uiCustomization || {}),
      dashboardBg: {
        ...base.uiCustomization.dashboardBg,
        ...(state.uiCustomization?.dashboardBg || {}),
      },
      practiceBg: {
        ...base.uiCustomization.practiceBg,
        ...(state.uiCustomization?.practiceBg || {}),
      },
    },
    dailyGoal: { ...base.dailyGoal, ...(state.dailyGoal || {}) },
    customPresets:
      Array.isArray(state.customPresets) && state.customPresets.length > 0
        ? state.customPresets
        : base.customPresets,
  };
}

export function enqueuePendingSync(item: PendingSyncItem) {
  try {
    const existing = getPendingSyncQueue();
    existing.push(item);
    localStorage.setItem(PENDING_QUEUE_KEY, JSON.stringify(existing));
  } catch {
    // ignore
  }
}

export function getPendingSyncQueue(): PendingSyncItem[] {
  try {
    const raw = localStorage.getItem(PENDING_QUEUE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function clearPendingSyncQueue() {
  try {
    localStorage.removeItem(PENDING_QUEUE_KEY);
  } catch {
    // ignore
  }
}

function openIdb(): Promise<IDBDatabase | null> {
  if (typeof indexedDB === 'undefined') return Promise.resolve(null);
  return new Promise((resolve) => {
    try {
      const req = indexedDB.open(IDB_NAME, 1);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(IDB_STORE)) {
          db.createObjectStore(IDB_STORE);
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

async function writeIdbMirror(key: string, val: unknown): Promise<void> {
  const db = await openIdb();
  if (!db) return;
  try {
    const tx = db.transaction(IDB_STORE, 'readwrite');
    tx.objectStore(IDB_STORE).put(val, key);
  } catch {
    // ignore
  }
}
