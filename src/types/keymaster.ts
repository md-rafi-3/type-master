export type LearningLevel = 'beginner' | 'intermediate' | 'advanced' | 'expert';

export type KeyboardSize = '60' | '65' | '75' | 'tkl' | 'full';

export type KeyboardLayoutStandard = 'ansi' | 'iso';

export type KeycapProfile = 'oem' | 'cherry' | 'sa' | 'xda';

export type KeycapShape = 'sculpted' | 'flat' | 'rounded';

export type KeyboardBodyStyle =
  | 'black-aluminum'
  | 'white-aluminum'
  | 'transparent-acrylic'
  | 'minimal-plastic'
  | 'dark-metallic';

export type RgbMode =
  | 'static'
  | 'rainbow-wave'
  | 'breathing'
  | 'reactive'
  | 'ripple'
  | 'spectrum'
  | 'single'
  | 'off';

export type RgbDirection = 'ltr' | 'rtl' | 'radial';

export type SoundProfile = 'blue' | 'red' | 'brown' | 'silent' | 'retro' | 'custom';

export type FingerId =
  | 'left-pinky'
  | 'left-ring'
  | 'left-middle'
  | 'left-index'
  | 'right-index'
  | 'right-middle'
  | 'right-ring'
  | 'right-pinky'
  | 'thumb';

export type KeyboardRowName =
  | 'function'
  | 'number'
  | 'top'
  | 'home'
  | 'bottom'
  | 'modifier'
  | 'nav'
  | 'numpad';

export interface KeyDefinition {
  code: string;
  label: string;
  shiftLabel?: string;
  subLabel?: string;
  widthU: number;
  heightU?: number;
  finger: FingerId;
  hand: 'left' | 'right' | 'both';
  row: KeyboardRowName;
  charKey?: string;
  shiftCharKey?: string;
  isModifier?: boolean;
  isIsoOnly?: boolean;
  isAnsiOnly?: boolean;
  col?: number;
  rowIndex?: number;
  gapAfterU?: number;
}

export interface KeyboardConfig {
  id: string;
  name: string;
  size: KeyboardSize;
  layoutStandard: KeyboardLayoutStandard;
  bodyStyle: KeyboardBodyStyle;
  frameColor: string;
  keycapColor: string;
  modifierColor: string;
  accentKeyColor: string;
  legendColor: string;
  keycapShape: KeycapShape;
  keycapProfile: KeycapProfile;
  legendFont: 'JetBrains Mono' | 'Outfit' | 'Plus Jakarta Sans' | 'Poppins';
  keyBorderColor: string;
  keySpacing: number; // px: 2..8
  keyHeightScale: number; // 0.85..1.2
  keyboardAngle: number; // deg: 0..14
  shadowIntensity: number; // 0..100
  rgbMode: RgbMode;
  rgbColor: string;
  rgbSecondaryColor: string;
  rgbBrightness: number; // 0..100
  rgbSpeed: number; // 1..10
  rgbDirection: RgbDirection;
  rgbGlowIntensity: number; // 0..100
  perKeyColors: Record<string, string>;
  backdropStyle: 'slate' | 'deskmat-dark' | 'deskmat-cyan' | 'studio-gradient' | 'minimal';
}

export interface SoundSettings {
  enabled: boolean;
  uiSoundsEnabled: boolean;
  profile: SoundProfile;
  volume: number; // 0..1
  releaseSound: boolean;
  customPitch: number; // 0.6..1.6
  customCrispness: number; // 0.2..1.5
}

export interface ThemeColors {
  background: string;
  surface: string;
  surfaceAlt: string;
  primary: string;
  secondary: string;
  accent: string;
  text: string;
  textMuted: string;
  border: string;
  button: string;
  keyboardBg: string;
  correctKey: string;
  incorrectKey: string;
  lockedKey: string;
  highlight: string;
}

export interface ThemeConfig {
  id: string;
  name: string;
  isDark: boolean;
  isCustom?: boolean;
  colors: ThemeColors;
}

export type BackgroundStyleType =
  | 'solid'
  | 'gradient'
  | 'animated-gradient'
  | 'pattern-grid'
  | 'geometric'
  | 'particles'
  | 'custom-image';

export interface BackgroundSettings {
  type: BackgroundStyleType;
  primaryColor: string;
  secondaryColor: string;
  customImageUrl?: string;
  blur: number; // 0..20
  opacity: number; // 10..100
}

export interface UiCustomization {
  fontFamily: 'Plus Jakarta Sans' | 'Outfit' | 'DM Sans' | 'Poppins' | 'Roboto' | 'Inter' | 'JetBrains Mono';
  fontSize: 'sm' | 'md' | 'lg';
  density: 'compact' | 'comfortable' | 'spacious';
  borderRadius: 'sharp' | 'medium' | 'rounded';
  cardStyle: 'flat' | 'elevated' | 'glass';
  buttonStyle: 'solid' | 'outline' | 'soft';
  shadowIntensity: number; // 0..100
  glassmorphism: boolean;
  animationIntensity: 'full' | 'subtle' | 'minimal';
  reduceMotion: boolean;
  sidebarCollapsed: boolean;
  dashboardBg: BackgroundSettings;
  practiceBg: BackgroundSettings;
}

export interface Mission {
  id: string;
  level: LearningLevel;
  stage: number;
  stageTitle: string;
  order: number;
  title: string;
  description: string;
  difficulty: 'Foundation' | 'Standard' | 'Challenging' | 'Mastery';
  requiredKeys: string[];
  unlockKeys: string[];
  targetWpm: number;
  minAccuracy: number;
  estimatedMinutes: number;
  xpReward: number;
  practiceText: string;
  mode: PracticeMode;
}

export type PracticeMode =
  | 'mission'
  | 'words'
  | 'sentences'
  | 'paragraphs'
  | 'random'
  | 'numbers'
  | 'symbols'
  | 'coding'
  | 'custom-text'
  | 'blind'
  | 'focus'
  | 'test'
  | 'race-ai'
  | 'ghost'
  | 'daily-word'
  | 'quote'
  | 'shortcuts';

export interface KeyErrorStat {
  attempts: number;
  errors: number;
  totalLatencyMs: number;
}

export interface KeystrokeEventRecord {
  t: number; // ms since start
  idx: number;
  correct: boolean;
}

export interface TypingSession {
  id: string;
  createdAt: string;
  localDate: string; // YYYY-MM-DD
  mode: PracticeMode;
  missionId?: string;
  missionTitle?: string;
  durationSec: number;
  grossWpm: number;
  netWpm: number;
  cpm: number;
  accuracy: number;
  correctChars: number;
  incorrectChars: number;
  correctedErrors: number;
  uncorrectedErrors: number;
  totalChars: number;
  xpEarned: number;
  isVerifiedTest: boolean;
  perKeyStats: Record<string, KeyErrorStat>;
  ghostTimeline?: KeystrokeEventRecord[];
  passedMission?: boolean;
}

export interface MissionCompletion {
  missionId: string;
  completedAt: string;
  bestWpm: number;
  bestAccuracy: number;
  attempts: number;
  progressPercent: number;
}

export interface DailyGoal {
  practiceMinutesTarget: number;
  missionsTarget: number;
  wpmGoal: number;
  accuracyGoal: number;
  remindersEnabled: boolean;
}

export interface CustomPracticePreset {
  id: string;
  name: string;
  selectedKeys: string[];
  unlockedOnly: boolean;
  length: number;
  difficulty: 'easy' | 'medium' | 'hard';
  randomness: number; // 0..100
  wordCombinations: boolean;
  durationSec: number;
  targetWpm: number;
}

export interface AchievementDefinition {
  id: string;
  title: string;
  description: string;
  xpBonus: number;
  category: 'milestone' | 'speed' | 'accuracy' | 'consistency';
  metricLabel: string;
}

export interface UserProfile {
  id: string;
  email: string;
  emailVerified: boolean;
  username: string;
  displayName: string;
  bio: string;
  avatarUrl: string;
  createdAt: string;
  learningLevel: LearningLevel;
  onboardingCompleted: boolean;
  isPublic: boolean;
  leaderboardOptIn: boolean;
}

export interface UserProgress {
  xp: number;
  rank: string;
  unlockedKeys: string[];
  missionCompletions: Record<string, MissionCompletion>;
  unlockedAchievements: Record<string, string>; // id -> isoDate
  dailyStreak: number;
  longestStreak: number;
  lastPracticeDate: string | null;
  activeDates: Record<string, number>; // YYYY-MM-DD -> minutes practiced
  totalPracticeSeconds: number;
  bestWpm: number;
  bestVerifiedWpm: number;
  bestAccuracy: number;
  avgWpm: number;
  avgAccuracy: number;
  totalSessions: number;
  keyStats: Record<string, KeyErrorStat>;
  bestGhostTimeline?: KeystrokeEventRecord[];
  bestGhostWpm?: number;
  dailyChallengeCompletedDate?: string | null;
  weeklyChallengeSessions: number;
}

export interface UserAccountState {
  isGuest: boolean;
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

export interface LeaderboardEntry {
  userId: string;
  username: string;
  displayName: string;
  avatarUrl: string;
  rank: string;
  xp: number;
  dailyWpm: number;
  weeklyWpm: number;
  monthlyWpm: number;
  verifiedBestWpm: number;
  highestAccuracy: number;
  longestStreak: number;
  isVerified: boolean;
}

export type AppView =
  | 'dashboard'
  | 'roadmap'
  | 'missions'
  | 'custom-practice'
  | 'typing-test'
  | 'analytics'
  | 'achievements'
  | 'streak'
  | 'leaderboard'
  | 'profile'
  | 'keyboard-studio'
  | 'theme-studio'
  | 'settings';
