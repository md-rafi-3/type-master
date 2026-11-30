import express from 'express';
import type { Request, Response, NextFunction } from 'express';
import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import dotenv from 'dotenv';
import {
  AVATARS_DIR,
  computeUserLeaderboardEntry,
  createInitialUserRecord,
  getDb,
  hashPassword,
  hashToken,
  persistDatabase,
  sanitizeUserAccount,
  verifyPassword,
  type StoredUserRecord,
} from './server/store.ts';
import {
  ACHIEVEMENTS_CATALOG,
  BUILTIN_KEYBOARD_PRESETS,
  BUILTIN_THEMES,
  computeRankFromXp,
  DEFAULT_CUSTOM_PRESETS,
  DEFAULT_DAILY_GOAL,
  DEFAULT_SOUND_SETTINGS,
  DEFAULT_UI_CUSTOMIZATION,
} from './src/data/presets.ts';
import { INITIAL_UNLOCKED_KEYS_BY_LEVEL, MISSIONS } from './src/data/missions.ts';
import { getPreviousDateString } from './src/lib/typingEngine.ts';
import type { TypingSession } from './src/types/keymaster.ts';

dotenv.config();

const PORT = Number(process.env.PORT || 3000);
const COOKIE_NAME = 'km_session';
const TOKEN_TTL_MS = 30 * 24 * 60 * 60 * 1000;

declare global {
  // eslint-disable-next-line no-var
  var _kmSessionSecret: string | undefined;
}
if (!globalThis._kmSessionSecret) {
  globalThis._kmSessionSecret = process.env.SESSION_SECRET || crypto.randomBytes(32).toString('hex');
}

interface AuthedRequest extends Request {
  authUser?: StoredUserRecord;
  authTokenHash?: string;
}

function parseCookies(cookieHeader: string | undefined): Record<string, string> {
  if (!cookieHeader) return {};
  const result: Record<string, string> = {};
  for (const part of cookieHeader.split(';')) {
    const idx = part.indexOf('=');
    if (idx > 0) {
      const k = part.slice(0, idx).trim();
      const v = part.slice(idx + 1).trim();
      result[k] = decodeURIComponent(v);
    }
  }
  return result;
}

function setSessionCookie(req: Request, res: Response, token: string) {
  const isHttps =
    req.secure ||
    req.headers['x-forwarded-proto'] === 'https' ||
    (req.headers.origin && req.headers.origin.startsWith('https://'));

  const parts = [
    `${COOKIE_NAME}=${encodeURIComponent(token)}`,
    'Path=/',
    'HttpOnly',
    `Max-Age=${Math.floor(TOKEN_TTL_MS / 1000)}`,
  ];

  if (isHttps) {
    parts.push('SameSite=None', 'Secure', 'Partitioned');
  } else {
    parts.push('SameSite=Lax');
  }
  res.setHeader('Set-Cookie', parts.join('; '));
}

function clearSessionCookie(req: Request, res: Response) {
  const isHttps =
    req.secure ||
    req.headers['x-forwarded-proto'] === 'https' ||
    (req.headers.origin && req.headers.origin.startsWith('https://'));
  const parts = [`${COOKIE_NAME}=`, 'Path=/', 'HttpOnly', 'Max-Age=0'];
  if (isHttps) {
    parts.push('SameSite=None', 'Secure', 'Partitioned');
  } else {
    parts.push('SameSite=Lax');
  }
  res.setHeader('Set-Cookie', parts.join('; '));
}

function verifyCsrfIfCookieAuth(req: Request, res: Response, next: NextFunction) {
  if (['GET', 'HEAD', 'OPTIONS'].includes(req.method)) return next();
  const hasBearer = req.headers.authorization?.startsWith('Bearer ');
  if (hasBearer) return next();
  // Require custom header or matching origin on cookie-authenticated mutations
  const customHeader = req.headers['x-requested-with'];
  if (customHeader === 'XMLHttpRequest') return next();

  const origin = req.headers.origin;
  const host = (req.headers['x-forwarded-host'] || req.headers.host || '') as string;
  if (origin && host) {
    try {
      const originHost = new URL(origin).host;
      if (originHost === host) return next();
    } catch {
      // fall through
    }
  }
  return res.status(403).json({ error: 'Forbidden: Missing CSRF verification header' });
}

function requireAuth(req: AuthedRequest, res: Response, next: NextFunction) {
  let rawToken: string | undefined;
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    rawToken = authHeader.slice(7).trim();
  }
  if (!rawToken) {
    const cookies = parseCookies(req.headers.cookie);
    rawToken = cookies[COOKIE_NAME];
  }
  if (!rawToken) {
    return res.status(401).json({ error: 'Authentication required' });
  }

  const tokenHash = hashToken(rawToken);
  const db = getDb();
  const tokenEntry = db.tokens[tokenHash];
  if (!tokenEntry || tokenEntry.expiresAt < Date.now()) {
    if (tokenEntry) {
      delete db.tokens[tokenHash];
      persistDatabase();
    }
    return res.status(401).json({ error: 'Session expired or invalid' });
  }

  const user = db.users[tokenEntry.userId];
  if (!user) {
    return res.status(401).json({ error: 'Account not found' });
  }

  req.authUser = user;
  req.authTokenHash = tokenHash;
  next();
}

function applySessionToUser(user: StoredUserRecord, session: TypingSession) {
  // Prevent duplicate session ID
  if (user.sessions.some((s) => s.id === session.id)) {
    return { newlyUnlockedAchievements: [] as string[] };
  }

  user.sessions.push(session);
  if (user.sessions.length > 500) {
    user.sessions = user.sessions.slice(-500);
  }

  const p = user.progress;
  p.totalSessions += 1;
  p.totalPracticeSeconds += Math.max(1, Math.round(session.durationSec));
  if (session.netWpm > p.bestWpm) p.bestWpm = session.netWpm;
  if (session.isVerifiedTest && session.netWpm > p.bestVerifiedWpm) {
    p.bestVerifiedWpm = session.netWpm;
  }
  if (session.accuracy > p.bestAccuracy) p.bestAccuracy = session.accuracy;

  // Update averages across stored sessions
  const totalWpm = user.sessions.reduce((acc, s) => acc + s.netWpm, 0);
  const totalAcc = user.sessions.reduce((acc, s) => acc + s.accuracy, 0);
  p.avgWpm = Math.round((totalWpm / user.sessions.length) * 10) / 10;
  p.avgAccuracy = Math.round((totalAcc / user.sessions.length) * 10) / 10;

  // Ghost personal best
  if (session.ghostTimeline && session.ghostTimeline.length > 5) {
    if (!p.bestGhostWpm || session.netWpm >= p.bestGhostWpm) {
      p.bestGhostWpm = session.netWpm;
      p.bestGhostTimeline = session.ghostTimeline;
    }
  }

  // Merge per-key stats
  for (const [k, st] of Object.entries(session.perKeyStats || {})) {
    if (!p.keyStats[k]) {
      p.keyStats[k] = { attempts: 0, errors: 0, totalLatencyMs: 0 };
    }
    p.keyStats[k].attempts += st.attempts || 0;
    p.keyStats[k].errors += st.errors || 0;
    p.keyStats[k].totalLatencyMs += st.totalLatencyMs || 0;
  }

  // Update daily streak using session.localDate (YYYY-MM-DD)
  const localDate = session.localDate;
  if (/^\d{4}-\d{2}-\d{2}$/.test(localDate)) {
    const mins = Math.max(0.2, Math.round((session.durationSec / 60) * 10) / 10);
    p.activeDates[localDate] = Math.round(((p.activeDates[localDate] || 0) + mins) * 10) / 10;
    if (p.lastPracticeDate !== localDate) {
      const yesterday = getPreviousDateString(localDate);
      if (p.lastPracticeDate === yesterday) {
        p.dailyStreak += 1;
      } else if (!p.lastPracticeDate || p.lastPracticeDate < localDate) {
        p.dailyStreak = 1;
      }
      p.lastPracticeDate = localDate;
      if (p.dailyStreak > p.longestStreak) {
        p.longestStreak = p.dailyStreak;
      }
    }
  }

  if (session.mode === 'daily-word') {
    p.dailyChallengeCompletedDate = localDate;
  }
  p.weeklyChallengeSessions += 1;

  // Base session XP (bounded)
  const xpGain = Math.min(250, Math.max(10, Math.round(session.xpEarned || 25)));
  p.xp += xpGain;

  // Check Achievements (no duplicates)
  const newlyUnlockedAchievements: string[] = [];
  const unlockAch = (id: string) => {
    if (!p.unlockedAchievements[id]) {
      p.unlockedAchievements[id] = new Date().toISOString();
      const def = ACHIEVEMENTS_CATALOG.find((a) => a.id === id);
      if (def) p.xp += def.xpBonus;
      newlyUnlockedAchievements.push(id);
    }
  };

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
  user.updatedAt = new Date().toISOString();

  return { newlyUnlockedAchievements };
}

async function startServer() {
  const app = express();
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '4mb' }));
  app.use('/api', verifyCsrfIfCookieAuth);

  // Serve uploaded avatars safely
  app.get('/api/avatars/:filename', (req, res) => {
    const filename = String(req.params.filename || '');
    if (!/^[a-zA-Z0-9_.-]+\.(png|jpg|jpeg|webp)$/.test(filename)) {
      return res.status(400).json({ error: 'Invalid filename' });
    }
    const resolved = path.resolve(AVATARS_DIR, filename);
    if (!resolved.startsWith(AVATARS_DIR + path.sep) || !fs.existsSync(resolved)) {
      return res.status(404).json({ error: 'Not found' });
    }
    res.sendFile(resolved);
  });

  // Auth: Register
  app.post('/api/auth/register', (req, res) => {
    const { email, password, username, displayName, learningLevel, guestMigrate } = req.body || {};
    if (typeof email !== 'string' || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      return res.status(400).json({ error: 'Please enter a valid email address.' });
    }
    if (typeof password !== 'string' || password.length < 6) {
      return res.status(400).json({ error: 'Password must be at least 6 characters.' });
    }
    const cleanUsername = String(username || email.split('@')[0])
      .toLowerCase()
      .replace(/[^a-z0-9_]/g, '')
      .slice(0, 24);
    if (cleanUsername.length < 3) {
      return res.status(400).json({ error: 'Username must be at least 3 alphanumeric characters.' });
    }

    const db = getDb();
    const emailNorm = email.trim().toLowerCase();
    for (const u of Object.values(db.users)) {
      if (u.emailNormalized === emailNorm) {
        return res.status(409).json({ error: 'An account with this email already exists.' });
      }
      if (u.profile.username === cleanUsername) {
        return res.status(409).json({ error: 'That username is already taken.' });
      }
    }

    const level: 'beginner' | 'intermediate' | 'advanced' | 'expert' =
      ['beginner', 'intermediate', 'advanced', 'expert'].includes(learningLevel)
        ? learningLevel
        : 'beginner';

    const user = createInitialUserRecord({
      email,
      password,
      username: cleanUsername,
      displayName: typeof displayName === 'string' && displayName.trim() ? displayName.trim().slice(0, 40) : cleanUsername,
      learningLevel: level,
      guestMigrate: guestMigrate || null,
      defaults: {
        unlockedKeys: [...INITIAL_UNLOCKED_KEYS_BY_LEVEL[level]],
        activeThemeId: BUILTIN_THEMES[0].id,
        activeKeyboardId: BUILTIN_KEYBOARD_PRESETS[0].id,
        savedKeyboards: [...BUILTIN_KEYBOARD_PRESETS],
        soundSettings: { ...DEFAULT_SOUND_SETTINGS },
        uiCustomization: { ...DEFAULT_UI_CUSTOMIZATION },
        dailyGoal: { ...DEFAULT_DAILY_GOAL },
        customPresets: [...DEFAULT_CUSTOM_PRESETS],
      },
    });

    const rawToken = crypto.randomBytes(32).toString('hex');
    const tokenHash = hashToken(rawToken);
    db.users[user.id] = user;
    db.tokens[tokenHash] = {
      tokenHash,
      userId: user.id,
      createdAt: Date.now(),
      expiresAt: Date.now() + TOKEN_TTL_MS,
    };
    persistDatabase();

    setSessionCookie(req, res, rawToken);
    res.status(201).json({
      token: rawToken,
      verificationCodePreview: user.verificationCode,
      account: sanitizeUserAccount(user),
    });
  });

  // Auth: Login
  app.post('/api/auth/login', (req, res) => {
    const { emailOrUsername, password } = req.body || {};
    if (typeof emailOrUsername !== 'string' || typeof password !== 'string') {
      return res.status(400).json({ error: 'Email/username and password are required.' });
    }
    const needle = emailOrUsername.trim().toLowerCase();
    const db = getDb();
    const user = Object.values(db.users).find(
      (u) => u.emailNormalized === needle || u.profile.username === needle
    );

    if (!user || !verifyPassword(password, user.passwordHash)) {
      return res.status(401).json({ error: 'Invalid credentials. Please check your email and password.' });
    }

    const rawToken = crypto.randomBytes(32).toString('hex');
    const tokenHash = hashToken(rawToken);
    db.tokens[tokenHash] = {
      tokenHash,
      userId: user.id,
      createdAt: Date.now(),
      expiresAt: Date.now() + TOKEN_TTL_MS,
    };
    persistDatabase();

    setSessionCookie(req, res, rawToken);
    res.json({
      token: rawToken,
      account: sanitizeUserAccount(user),
    });
  });

  // Auth: Logout
  app.post('/api/auth/logout', (req: AuthedRequest, res) => {
    const authHeader = req.headers.authorization;
    const rawToken =
      (authHeader?.startsWith('Bearer ') ? authHeader.slice(7).trim() : undefined) ||
      parseCookies(req.headers.cookie)[COOKIE_NAME];
    if (rawToken) {
      const db = getDb();
      delete db.tokens[hashToken(rawToken)];
      persistDatabase();
    }
    clearSessionCookie(req, res);
    res.json({ ok: true });
  });

  // Auth: Me
  app.get('/api/auth/me', requireAuth, (req: AuthedRequest, res) => {
    res.json({ account: sanitizeUserAccount(req.authUser!) });
  });

  // Auth: Verify Email
  app.post('/api/auth/verify-email', requireAuth, (req: AuthedRequest, res) => {
    const { code } = req.body || {};
    const user = req.authUser!;
    if (user.emailVerified) {
      return res.json({ verified: true, account: sanitizeUserAccount(user) });
    }
    if (String(code || '').trim() !== user.verificationCode) {
      return res.status(400).json({ error: 'Invalid verification code.' });
    }
    user.emailVerified = true;
    user.profile.emailVerified = true;
    user.verificationCode = null;
    user.updatedAt = new Date().toISOString();
    persistDatabase();
    res.json({ verified: true, account: sanitizeUserAccount(user) });
  });

  // Auth: Forgot Password
  app.post('/api/auth/forgot-password', (req, res) => {
    const { email } = req.body || {};
    if (typeof email !== 'string') {
      return res.status(400).json({ error: 'Email is required.' });
    }
    const db = getDb();
    const user = Object.values(db.users).find((u) => u.emailNormalized === email.trim().toLowerCase());
    if (!user) {
      return res.json({ ok: true, message: 'If an account matches that email, a reset code was generated.' });
    }
    const resetCode = String(Math.floor(100000 + Math.random() * 900000));
    user.resetCode = resetCode;
    user.resetCodeExpiresAt = Date.now() + 15 * 60 * 1000;
    persistDatabase();
    res.json({
      ok: true,
      resetCodePreview: resetCode,
      message: 'Password reset code generated.',
    });
  });

  // Auth: Reset Password
  app.post('/api/auth/reset-password', (req, res) => {
    const { email, code, newPassword } = req.body || {};
    if (typeof email !== 'string' || typeof code !== 'string' || typeof newPassword !== 'string' || newPassword.length < 6) {
      return res.status(400).json({ error: 'Valid email, 6-digit code, and password (min 6 chars) are required.' });
    }
    const db = getDb();
    const user = Object.values(db.users).find((u) => u.emailNormalized === email.trim().toLowerCase());
    if (!user || !user.resetCode || user.resetCode !== code.trim() || !user.resetCodeExpiresAt || user.resetCodeExpiresAt < Date.now()) {
      return res.status(400).json({ error: 'Invalid or expired reset code.' });
    }
    user.passwordHash = hashPassword(newPassword);
    user.resetCode = null;
    user.resetCodeExpiresAt = null;
    user.updatedAt = new Date().toISOString();
    persistDatabase();
    res.json({ ok: true });
  });

  // Auth: Change Password
  app.post('/api/auth/change-password', requireAuth, (req: AuthedRequest, res) => {
    const { currentPassword, newPassword } = req.body || {};
    const user = req.authUser!;
    if (typeof currentPassword !== 'string' || !verifyPassword(currentPassword, user.passwordHash)) {
      return res.status(400).json({ error: 'Current password is incorrect.' });
    }
    if (typeof newPassword !== 'string' || newPassword.length < 6) {
      return res.status(400).json({ error: 'New password must be at least 6 characters.' });
    }
    user.passwordHash = hashPassword(newPassword);
    user.updatedAt = new Date().toISOString();
    persistDatabase();
    res.json({ ok: true });
  });

  // Profile Update
  app.put('/api/profile', requireAuth, (req: AuthedRequest, res) => {
    const user = req.authUser!;
    const db = getDb();
    const { displayName, username, bio, learningLevel, onboardingCompleted, isPublic, leaderboardOptIn } = req.body || {};

    if (typeof username === 'string') {
      const clean = username.trim().toLowerCase().replace(/[^a-z0-9_]/g, '').slice(0, 24);
      if (clean.length < 3) {
        return res.status(400).json({ error: 'Username must be at least 3 characters.' });
      }
      const conflict = Object.values(db.users).find((u) => u.id !== user.id && u.profile.username === clean);
      if (conflict) {
        return res.status(409).json({ error: 'Username is already taken.' });
      }
      user.profile.username = clean;
    }

    if (typeof displayName === 'string' && displayName.trim()) {
      user.profile.displayName = displayName.trim().slice(0, 40);
    }
    if (typeof bio === 'string') {
      user.profile.bio = bio.trim().slice(0, 280);
    }
    if (['beginner', 'intermediate', 'advanced', 'expert'].includes(learningLevel)) {
      user.profile.learningLevel = learningLevel;
      // Ensure keys for selected level are available without erasing existing keys
      const levelKeys = INITIAL_UNLOCKED_KEYS_BY_LEVEL[learningLevel as 'beginner' | 'intermediate' | 'advanced' | 'expert'];
      user.progress.unlockedKeys = Array.from(new Set([...user.progress.unlockedKeys, ...levelKeys]));
    }
    if (typeof onboardingCompleted === 'boolean') {
      user.profile.onboardingCompleted = onboardingCompleted;
    }
    if (typeof isPublic === 'boolean') {
      user.profile.isPublic = isPublic;
    }
    if (typeof leaderboardOptIn === 'boolean') {
      user.profile.leaderboardOptIn = leaderboardOptIn;
    }

    user.updatedAt = new Date().toISOString();
    persistDatabase();
    res.json({ account: sanitizeUserAccount(user) });
  });

  // Upload Avatar (base64 data URL)
  app.post('/api/uploads/avatar', requireAuth, (req: AuthedRequest, res) => {
    const { dataUrl } = req.body || {};
    if (typeof dataUrl !== 'string') {
      return res.status(400).json({ error: 'Image payload required.' });
    }
    const match = /^data:image\/(png|jpeg|jpg|webp);base64,([A-Za-z0-9+/=]+)$/.exec(dataUrl);
    if (!match) {
      return res.status(400).json({ error: 'Only PNG, JPEG, or WebP images are supported.' });
    }
    const ext = match[1] === 'jpeg' ? 'jpg' : match[1];
    const buffer = Buffer.from(match[2], 'base64');
    if (buffer.length > 2 * 1024 * 1024) {
      return res.status(400).json({ error: 'Avatar image must be 2 MB or smaller.' });
    }

    const user = req.authUser!;
    const filename = `${user.id}_${Date.now()}.${ext}`;
    const targetPath = path.resolve(AVATARS_DIR, filename);
    if (!targetPath.startsWith(AVATARS_DIR + path.sep)) {
      return res.status(400).json({ error: 'Invalid upload path.' });
    }
    fs.writeFileSync(targetPath, buffer);

    user.profile.avatarUrl = `/api/avatars/${filename}`;
    user.updatedAt = new Date().toISOString();
    persistDatabase();
    res.json({ avatarUrl: user.profile.avatarUrl, account: sanitizeUserAccount(user) });
  });

  // Record Typing Session
  app.post('/api/sessions', requireAuth, (req: AuthedRequest, res) => {
    const user = req.authUser!;
    const session = req.body?.session as TypingSession | undefined;
    if (!session || typeof session.id !== 'string' || typeof session.netWpm !== 'number') {
      return res.status(400).json({ error: 'Invalid session payload.' });
    }
    const { newlyUnlockedAchievements } = applySessionToUser(user, session);
    persistDatabase();
    res.json({
      account: sanitizeUserAccount(user),
      newlyUnlockedAchievements,
    });
  });

  // Complete Mission (Idempotent XP & Key Unlocking)
  app.post('/api/missions/complete', requireAuth, (req: AuthedRequest, res) => {
    const user = req.authUser!;
    const { missionId, wpm, accuracy } = req.body || {};
    const mission = MISSIONS.find((m) => m.id === missionId);
    if (!mission) {
      return res.status(404).json({ error: 'Mission not found.' });
    }
    const passed = Number(wpm) >= mission.targetWpm && Number(accuracy) >= mission.minAccuracy;
    const existing = user.progress.missionCompletions[mission.id];
    let xpAwarded = 0;
    const newlyUnlockedKeys: string[] = [];

    if (passed) {
      if (!existing) {
        xpAwarded = mission.xpReward;
        user.progress.xp += xpAwarded;
      }
      user.progress.missionCompletions[mission.id] = {
        missionId: mission.id,
        completedAt: existing?.completedAt || new Date().toISOString(),
        bestWpm: Math.max(existing?.bestWpm || 0, Number(wpm)),
        bestAccuracy: Math.max(existing?.bestAccuracy || 0, Number(accuracy)),
        attempts: (existing?.attempts || 0) + 1,
        progressPercent: 100,
      };
      for (const k of mission.unlockKeys) {
        if (!user.progress.unlockedKeys.includes(k)) {
          user.progress.unlockedKeys.push(k);
          newlyUnlockedKeys.push(k);
        }
      }

      const completedCount = Object.keys(user.progress.missionCompletions).length;
      if (completedCount >= 1 && !user.progress.unlockedAchievements['first-mission']) {
        user.progress.unlockedAchievements['first-mission'] = new Date().toISOString();
        user.progress.xp += 100;
      }
      if (completedCount >= 10 && !user.progress.unlockedAchievements['ten-missions']) {
        user.progress.unlockedAchievements['ten-missions'] = new Date().toISOString();
        user.progress.xp += 450;
      }
      user.progress.rank = computeRankFromXp(user.progress.xp);
    }

    user.updatedAt = new Date().toISOString();
    persistDatabase();
    res.json({
      passed,
      xpAwarded,
      newlyUnlockedKeys,
      account: sanitizeUserAccount(user),
    });
  });

  // Sync Preferences (Themes, Keyboards, Sound, UI, Daily Goal, Custom Presets)
  app.put('/api/sync/preferences', requireAuth, (req: AuthedRequest, res) => {
    const user = req.authUser!;
    const body = req.body || {};
    if (typeof body.activeThemeId === 'string') user.activeThemeId = body.activeThemeId;
    if (Array.isArray(body.customThemes)) user.customThemes = body.customThemes.slice(0, 30);
    if (typeof body.activeKeyboardId === 'string') user.activeKeyboardId = body.activeKeyboardId;
    if (Array.isArray(body.savedKeyboards)) user.savedKeyboards = body.savedKeyboards.slice(0, 30);
    if (body.soundSettings && typeof body.soundSettings === 'object') {
      user.soundSettings = { ...user.soundSettings, ...body.soundSettings };
    }
    if (body.uiCustomization && typeof body.uiCustomization === 'object') {
      user.uiCustomization = { ...user.uiCustomization, ...body.uiCustomization };
    }
    if (body.dailyGoal && typeof body.dailyGoal === 'object') {
      user.dailyGoal = { ...user.dailyGoal, ...body.dailyGoal };
    }
    if (Array.isArray(body.customPresets)) user.customPresets = body.customPresets.slice(0, 30);

    user.updatedAt = new Date().toISOString();
    persistDatabase();
    res.json({ account: sanitizeUserAccount(user) });
  });

  // Batch Offline Sync
  app.post('/api/sync/batch', requireAuth, (req: AuthedRequest, res) => {
    const user = req.authUser!;
    const items = Array.isArray(req.body?.items) ? req.body.items : [];
    for (const item of items) {
      if (item.type === 'session' && item.payload) {
        applySessionToUser(user, item.payload as TypingSession);
      }
    }
    user.updatedAt = new Date().toISOString();
    persistDatabase();
    res.json({ account: sanitizeUserAccount(user) });
  });

  // Public Leaderboard
  app.get('/api/leaderboard', (_req, res) => {
    const db = getDb();
    const realEntries = Object.values(db.users)
      .map(computeUserLeaderboardEntry)
      .filter((e): e is NonNullable<typeof e> => e !== null);
    const combined = [...realEntries, ...db.communitySeeds];
    res.json({ entries: combined });
  });

  // Export Account Records
  app.get('/api/account/export', requireAuth, (req: AuthedRequest, res) => {
    const account = sanitizeUserAccount(req.authUser!);
    res.setHeader('Content-Disposition', `attachment; filename="keymaster-${account.profile.username}.json"`);
    res.json(account);
  });

  // Delete Account
  app.delete('/api/account', requireAuth, (req: AuthedRequest, res) => {
    const user = req.authUser!;
    const db = getDb();
    delete db.users[user.id];
    for (const [k, tok] of Object.entries(db.tokens)) {
      if (tok.userId === user.id) delete db.tokens[k];
    }
    persistDatabase();
    clearSessionCookie(req, res);
    res.json({ ok: true });
  });

  // Frontend serving: Vite middleware in dev, static dist in production
  const isProd = process.env.NODE_ENV === 'production';
  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.resolve(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`KeyMaster server running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start KeyMaster server:', err);
  process.exit(1);
});
