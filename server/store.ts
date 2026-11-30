import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import type {
  CustomPracticePreset,
  DailyGoal,
  KeyboardConfig,
  LeaderboardEntry,
  LearningLevel,
  MissionCompletion,
  SoundSettings,
  ThemeConfig,
  TypingSession,
  UiCustomization,
  UserAccountState,
  UserProfile,
  UserProgress,
} from '../src/types/keymaster.ts';

export interface StoredUserRecord {
  id: string;
  email: string;
  emailNormalized: string;
  passwordHash: string; // salt:hash
  emailVerified: boolean;
  verificationCode: string | null;
  resetCode: string | null;
  resetCodeExpiresAt: number | null;
  profile: UserProfile;
  progress: UserProgress;
  sessions: TypingSession[];
  activeThemeId: string;
  customThemes: ThemeConfig[];
  activeKeyboardId: string;
  savedKeyboards: KeyboardConfig[];
  soundSettings: SoundSettings;
  uiCustomization: UiCustomization;
  dailyGoal: DailyGoal;
  customPresets: CustomPracticePreset[];
  updatedAt: string;
}

export interface StoredSessionToken {
  tokenHash: string;
  userId: string;
  createdAt: number;
  expiresAt: number;
}

interface KeyMasterDatabase {
  users: Record<string, StoredUserRecord>;
  tokens: Record<string, StoredSessionToken>;
  communitySeeds: LeaderboardEntry[];
}

const DATA_DIR = path.resolve(process.cwd(), 'data');
export const AVATARS_DIR = path.resolve(DATA_DIR, 'avatars');
const DB_FILE = path.resolve(DATA_DIR, 'keymaster_db.json');

const SEEDED_COMMUNITY: LeaderboardEntry[] = [
  {
    userId: 'seed-1',
    username: 'elena_vance',
    displayName: 'Elena Vance',
    avatarUrl: '/src/assets/images/avatar_default_master_1796045106054.jpg',
    rank: 'KeyMaster',
    xp: 26400,
    dailyWpm: 118,
    weeklyWpm: 115,
    monthlyWpm: 112,
    verifiedBestWpm: 121,
    highestAccuracy: 99.4,
    longestStreak: 42,
    isVerified: true,
  },
  {
    userId: 'seed-2',
    username: 'kaito_tactile',
    displayName: 'Kaito Sato',
    avatarUrl: '/src/assets/images/emblem_keymaster_rank_1796045106916.jpg',
    rank: 'Grandmaster',
    xp: 18900,
    dailyWpm: 104,
    weeklyWpm: 102,
    monthlyWpm: 99,
    verifiedBestWpm: 108,
    highestAccuracy: 98.8,
    longestStreak: 31,
    isVerified: true,
  },
  {
    userId: 'seed-3',
    username: 'marcus_linear',
    displayName: 'Marcus Chen',
    avatarUrl: '/src/assets/images/avatar_default_master_1796045106054.jpg',
    rank: 'Virtuoso',
    xp: 11200,
    dailyWpm: 91,
    weeklyWpm: 88,
    monthlyWpm: 86,
    verifiedBestWpm: 94,
    highestAccuracy: 97.9,
    longestStreak: 19,
    isVerified: true,
  },
  {
    userId: 'seed-4',
    username: 'sofia_cadence',
    displayName: 'Sofia Alvarez',
    avatarUrl: '/src/assets/images/emblem_keymaster_rank_1796045106916.jpg',
    rank: 'Velocity',
    xp: 6750,
    dailyWpm: 76,
    weeklyWpm: 74,
    monthlyWpm: 72,
    verifiedBestWpm: 79,
    highestAccuracy: 98.2,
    longestStreak: 14,
    isVerified: true,
  },
  {
    userId: 'seed-5',
    username: 'devon_keys',
    displayName: 'Devon Brooks',
    avatarUrl: '/src/assets/images/avatar_default_master_1796045106054.jpg',
    rank: 'Precisionist',
    xp: 3400,
    dailyWpm: 58,
    weeklyWpm: 56,
    monthlyWpm: 54,
    verifiedBestWpm: 61,
    highestAccuracy: 96.5,
    longestStreak: 9,
    isVerified: false,
  },
];

function ensureDirs() {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  if (!fs.existsSync(AVATARS_DIR)) {
    fs.mkdirSync(AVATARS_DIR, { recursive: true });
  }
}

function loadDatabase(): KeyMasterDatabase {
  ensureDirs();
  if (!fs.existsSync(DB_FILE)) {
    const initial: KeyMasterDatabase = {
      users: {},
      tokens: {},
      communitySeeds: SEEDED_COMMUNITY,
    };
    fs.writeFileSync(DB_FILE, JSON.stringify(initial, null, 2), 'utf8');
    return initial;
  }
  try {
    const raw = fs.readFileSync(DB_FILE, 'utf8');
    const parsed = JSON.parse(raw) as Partial<KeyMasterDatabase>;
    return {
      users: parsed.users || {},
      tokens: parsed.tokens || {},
      communitySeeds:
        Array.isArray(parsed.communitySeeds) && parsed.communitySeeds.length > 0
          ? parsed.communitySeeds
          : SEEDED_COMMUNITY,
    };
  } catch {
    return {
      users: {},
      tokens: {},
      communitySeeds: SEEDED_COMMUNITY,
    };
  }
}

let dbCache: KeyMasterDatabase = loadDatabase();

export function persistDatabase() {
  ensureDirs();
  const tmpFile = `${DB_FILE}.tmp`;
  fs.writeFileSync(tmpFile, JSON.stringify(dbCache, null, 2), 'utf8');
  fs.renameSync(tmpFile, DB_FILE);
}

export function getDb(): KeyMasterDatabase {
  return dbCache;
}

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

export function verifyPassword(password: string, stored: string): boolean {
  const parts = stored.split(':');
  if (parts.length !== 2) return false;
  const [salt, keyHex] = parts;
  const derived = crypto.scryptSync(password, salt, 64);
  const keyBuf = Buffer.from(keyHex, 'hex');
  if (derived.length !== keyBuf.length) return false;
  return crypto.timingSafeEqual(derived, keyBuf);
}

export function hashToken(token: string): string {
  return crypto.createHash('sha256').update(token).digest('hex');
}

export function sanitizeUserAccount(record: StoredUserRecord): UserAccountState {
  return {
    isGuest: false,
    profile: {
      ...record.profile,
      emailVerified: record.emailVerified,
    },
    progress: record.progress,
    sessions: record.sessions,
    activeThemeId: record.activeThemeId,
    customThemes: record.customThemes,
    activeKeyboardId: record.activeKeyboardId,
    savedKeyboards: record.savedKeyboards,
    soundSettings: record.soundSettings,
    uiCustomization: record.uiCustomization,
    dailyGoal: record.dailyGoal,
    customPresets: record.customPresets,
    updatedAt: record.updatedAt,
  };
}

export function computeUserLeaderboardEntry(record: StoredUserRecord): LeaderboardEntry | null {
  if (!record.profile.isPublic || !record.profile.leaderboardOptIn) {
    return null;
  }
  const now = Date.now();
  const oneDayAgo = now - 24 * 60 * 60 * 1000;
  const sevenDaysAgo = now - 7 * 24 * 60 * 60 * 1000;
  const thirtyDaysAgo = now - 30 * 24 * 60 * 60 * 1000;

  let dailyWpm = 0;
  let weeklyWpm = 0;
  let monthlyWpm = 0;
  for (const s of record.sessions) {
    const t = new Date(s.createdAt).getTime();
    if (t >= oneDayAgo && s.netWpm > dailyWpm) dailyWpm = s.netWpm;
    if (t >= sevenDaysAgo && s.netWpm > weeklyWpm) weeklyWpm = s.netWpm;
    if (t >= thirtyDaysAgo && s.netWpm > monthlyWpm) monthlyWpm = s.netWpm;
  }

  return {
    userId: record.id,
    username: record.profile.username,
    displayName: record.profile.displayName,
    avatarUrl: record.profile.avatarUrl,
    rank: record.progress.rank,
    xp: record.progress.xp,
    dailyWpm: dailyWpm || record.progress.bestWpm,
    weeklyWpm: weeklyWpm || record.progress.bestWpm,
    monthlyWpm: monthlyWpm || record.progress.bestWpm,
    verifiedBestWpm: record.progress.bestVerifiedWpm,
    highestAccuracy: record.progress.bestAccuracy,
    longestStreak: record.progress.longestStreak,
    isVerified: record.progress.bestVerifiedWpm > 0,
  };
}

export function createInitialUserRecord(params: {
  email: string;
  password: string;
  username: string;
  displayName: string;
  learningLevel?: LearningLevel;
  guestMigrate?: Partial<UserAccountState> | null;
  defaults: {
    unlockedKeys: string[];
    activeThemeId: string;
    activeKeyboardId: string;
    savedKeyboards: KeyboardConfig[];
    soundSettings: SoundSettings;
    uiCustomization: UiCustomization;
    dailyGoal: DailyGoal;
    customPresets: CustomPracticePreset[];
  };
}): StoredUserRecord {
  const id = crypto.randomUUID();
  const now = new Date().toISOString();
  const verificationCode = String(Math.floor(100000 + Math.random() * 900000));
  const guest = params.guestMigrate;

  const baseProgress: UserProgress = {
    xp: guest?.progress?.xp || 0,
    rank: guest?.progress?.rank || 'Novice',
    unlockedKeys:
      guest?.progress?.unlockedKeys && guest.progress.unlockedKeys.length > 0
        ? guest.progress.unlockedKeys
        : params.defaults.unlockedKeys,
    missionCompletions: (guest?.progress?.missionCompletions || {}) as Record<string, MissionCompletion>,
    unlockedAchievements: guest?.progress?.unlockedAchievements || {},
    dailyStreak: guest?.progress?.dailyStreak || 0,
    longestStreak: guest?.progress?.longestStreak || 0,
    lastPracticeDate: guest?.progress?.lastPracticeDate || null,
    activeDates: guest?.progress?.activeDates || {},
    totalPracticeSeconds: guest?.progress?.totalPracticeSeconds || 0,
    bestWpm: guest?.progress?.bestWpm || 0,
    bestVerifiedWpm: guest?.progress?.bestVerifiedWpm || 0,
    bestAccuracy: guest?.progress?.bestAccuracy || 0,
    avgWpm: guest?.progress?.avgWpm || 0,
    avgAccuracy: guest?.progress?.avgAccuracy || 0,
    totalSessions: guest?.progress?.totalSessions || 0,
    keyStats: guest?.progress?.keyStats || {},
    bestGhostTimeline: guest?.progress?.bestGhostTimeline,
    bestGhostWpm: guest?.progress?.bestGhostWpm,
    dailyChallengeCompletedDate: guest?.progress?.dailyChallengeCompletedDate || null,
    weeklyChallengeSessions: guest?.progress?.weeklyChallengeSessions || 0,
  };

  return {
    id,
    email: params.email.trim(),
    emailNormalized: params.email.trim().toLowerCase(),
    passwordHash: hashPassword(params.password),
    emailVerified: false,
    verificationCode,
    resetCode: null,
    resetCodeExpiresAt: null,
    profile: {
      id,
      email: params.email.trim(),
      emailVerified: false,
      username: params.username.trim().toLowerCase(),
      displayName: params.displayName.trim(),
      bio: guest?.profile?.bio || 'Touch-typing practitioner on KeyMaster.',
      avatarUrl: guest?.profile?.avatarUrl || '/src/assets/images/avatar_default_master_1796045106054.jpg',
      createdAt: now,
      learningLevel: guest?.profile?.learningLevel || params.learningLevel || 'beginner',
      onboardingCompleted: guest?.profile?.onboardingCompleted ?? true,
      isPublic: true,
      leaderboardOptIn: true,
    },
    progress: baseProgress,
    sessions: Array.isArray(guest?.sessions) ? guest.sessions.slice(-300) : [],
    activeThemeId: guest?.activeThemeId || params.defaults.activeThemeId,
    customThemes: Array.isArray(guest?.customThemes) ? guest.customThemes : [],
    activeKeyboardId: guest?.activeKeyboardId || params.defaults.activeKeyboardId,
    savedKeyboards:
      Array.isArray(guest?.savedKeyboards) && guest.savedKeyboards.length > 0
        ? guest.savedKeyboards
        : params.defaults.savedKeyboards,
    soundSettings: guest?.soundSettings || params.defaults.soundSettings,
    uiCustomization: guest?.uiCustomization || params.defaults.uiCustomization,
    dailyGoal: guest?.dailyGoal || params.defaults.dailyGoal,
    customPresets:
      Array.isArray(guest?.customPresets) && guest.customPresets.length > 0
        ? guest.customPresets
        : params.defaults.customPresets,
    updatedAt: now,
  };
}
