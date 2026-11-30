import { LearningLevel, Mission } from '../types/keymaster';

export const INITIAL_UNLOCKED_KEYS_BY_LEVEL: Record<LearningLevel, string[]> = {
  beginner: ['F', 'J', ' '],
  intermediate: [
    'A', 'S', 'D', 'F', 'G', 'H', 'J', 'K', 'L', ';',
    'Q', 'W', 'E', 'R', 'T', 'Y', 'U', 'I', 'O', 'P',
    'Z', 'X', 'C', 'V', 'B', 'N', 'M', ',', '.', ' ',
  ],
  advanced: [
    'A', 'S', 'D', 'F', 'G', 'H', 'J', 'K', 'L', ';', "'",
    'Q', 'W', 'E', 'R', 'T', 'Y', 'U', 'I', 'O', 'P',
    'Z', 'X', 'C', 'V', 'B', 'N', 'M', ',', '.', '/',
    '1', '2', '3', '4', '5', '6', '7', '8', '9', '0', '-', '=', ' ',
  ],
  expert: [
    'A', 'S', 'D', 'F', 'G', 'H', 'J', 'K', 'L', ';', "'",
    'Q', 'W', 'E', 'R', 'T', 'Y', 'U', 'I', 'O', 'P', '[', ']', '\\',
    'Z', 'X', 'C', 'V', 'B', 'N', 'M', ',', '.', '/',
    '`', '1', '2', '3', '4', '5', '6', '7', '8', '9', '0', '-', '=', ' ',
  ],
};

export const ALL_TYPING_KEYS = [
  'A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I', 'J', 'K', 'L', 'M',
  'N', 'O', 'P', 'Q', 'R', 'S', 'T', 'U', 'V', 'W', 'X', 'Y', 'Z',
  '0', '1', '2', '3', '4', '5', '6', '7', '8', '9',
  ';', "'", ',', '.', '/', '[', ']', '\\', '-', '=', '`',
];

export const MISSIONS: Mission[] = [
  // ======================== BEGINNER ========================
  {
    id: 'beg-1-fj',
    level: 'beginner',
    stage: 1,
    stageTitle: 'Home Row Foundations',
    order: 1,
    title: 'F and J Anchors',
    description: 'Build index-finger muscle memory on the tactile homing bumps F and J.',
    difficulty: 'Foundation',
    requiredKeys: ['F', 'J'],
    unlockKeys: ['A', 'S', 'D', 'K', 'L'],
    targetWpm: 15,
    minAccuracy: 90,
    estimatedMinutes: 2,
    xpReward: 100,
    mode: 'mission',
    practiceText: 'fff jjj fff jjj fjf jfj ff jj fj jf ffjj jjff fjfj jfjf fff jjj fjf jfj',
  },
  {
    id: 'beg-2-asdf',
    level: 'beginner',
    stage: 1,
    stageTitle: 'Home Row Foundations',
    order: 2,
    title: 'ASDF Left Hand',
    description: 'Coordinate left pinky, ring, middle, and index fingers smoothly.',
    difficulty: 'Foundation',
    requiredKeys: ['A', 'S', 'D', 'F'],
    unlockKeys: [';'],
    targetWpm: 18,
    minAccuracy: 90,
    estimatedMinutes: 2,
    xpReward: 120,
    mode: 'mission',
    practiceText: 'asdf fdsa aass ddff sad dad fad add fads asks dads fast asdf fdsa asdf',
  },
  {
    id: 'beg-3-jkl',
    level: 'beginner',
    stage: 1,
    stageTitle: 'Home Row Foundations',
    order: 3,
    title: 'JKL; Right Hand',
    description: 'Anchor your right-hand home position across J, K, L, and semicolon.',
    difficulty: 'Foundation',
    requiredKeys: ['J', 'K', 'L', ';'],
    unlockKeys: ['G', 'H'],
    targetWpm: 18,
    minAccuracy: 90,
    estimatedMinutes: 2,
    xpReward: 120,
    mode: 'mission',
    practiceText: 'jkl; ;lkj jjkk ll;; jk kl l; ;l jk; kl; jkl; ;lkj jkl; jkl; ;lkj',
  },
  {
    id: 'beg-4-homerow-full',
    level: 'beginner',
    stage: 1,
    stageTitle: 'Home Row Foundations',
    order: 4,
    title: 'Complete Home Row & G/H',
    description: 'Master inner index reaches for G and H alongside full home-row words.',
    difficulty: 'Foundation',
    requiredKeys: ['A', 'S', 'D', 'F', 'G', 'H', 'J', 'K', 'L', ';'],
    unlockKeys: ['E', 'I'],
    targetWpm: 22,
    minAccuracy: 92,
    estimatedMinutes: 3,
    xpReward: 150,
    mode: 'mission',
    practiceText: 'glad half dash flash shall fall hall glass salad flag hag ask had; ask dad; half glass;',
  },
  {
    id: 'beg-5-top-ei-ru',
    level: 'beginner',
    stage: 2,
    stageTitle: 'Top Row Expansion',
    order: 5,
    title: 'E, I, R, and U Reaches',
    description: 'Unlock upper vowels E and I and strengthen index reaches to R and U.',
    difficulty: 'Standard',
    requiredKeys: ['E', 'I', 'F', 'J', 'A', 'S', 'D', 'K', 'L'],
    unlockKeys: ['R', 'U', 'T', 'Y'],
    targetWpm: 24,
    minAccuracy: 92,
    estimatedMinutes: 3,
    xpReward: 170,
    mode: 'mission',
    practiceText: 'like side ride life file slide hide silk deal seal feel heal lead read desk',
  },
  {
    id: 'beg-6-qwerty',
    level: 'beginner',
    stage: 2,
    stageTitle: 'Top Row Expansion',
    order: 6,
    title: 'QWERTY Left Top Row',
    description: 'Add Q, W, E, R, T to your active vocabulary with fluid finger returns.',
    difficulty: 'Standard',
    requiredKeys: ['Q', 'W', 'E', 'R', 'T', 'A', 'S', 'D', 'F'],
    unlockKeys: ['Q', 'W', 'O', 'P'],
    targetWpm: 25,
    minAccuracy: 92,
    estimatedMinutes: 3,
    xpReward: 180,
    mode: 'mission',
    practiceText: 'west rest test tree free rate water wear tear start treat star after quest',
  },
  {
    id: 'beg-7-uiop',
    level: 'beginner',
    stage: 2,
    stageTitle: 'Top Row Expansion',
    order: 7,
    title: 'UIOP & Home+Top Mastery',
    description: 'Combine the entire top row and home row into effortless everyday words.',
    difficulty: 'Standard',
    requiredKeys: ['Q', 'W', 'E', 'R', 'T', 'Y', 'U', 'I', 'O', 'P', 'A', 'S', 'D', 'F', 'G', 'H', 'J', 'K', 'L'],
    unlockKeys: ['Z', 'X', 'C', 'V'],
    targetWpm: 28,
    minAccuracy: 92,
    estimatedMinutes: 3,
    xpReward: 200,
    mode: 'mission',
    practiceText: 'type your high quality words with proper posture; quiet power flows with steady rhythm',
  },
  {
    id: 'beg-8-bottom-zxcv',
    level: 'beginner',
    stage: 3,
    stageTitle: 'Bottom Row Precision',
    order: 8,
    title: 'ZXCV Left Bottom Row',
    description: 'Develop downward finger curl accuracy on Z, X, C, and V.',
    difficulty: 'Standard',
    requiredKeys: ['Z', 'X', 'C', 'V'],
    unlockKeys: ['B', 'N', 'M'],
    targetWpm: 26,
    minAccuracy: 92,
    estimatedMinutes: 3,
    xpReward: 190,
    mode: 'mission',
    practiceText: 'exact voice zero extra cave wave save jazz size face pace race value civic',
  },
  {
    id: 'beg-9-bottom-bnm',
    level: 'beginner',
    stage: 3,
    stageTitle: 'Bottom Row Precision',
    order: 9,
    title: 'BNM & All Three Rows',
    description: 'Unify every letter key across all three alphabet rows seamlessly.',
    difficulty: 'Challenging',
    requiredKeys: ['B', 'N', 'M', 'Z', 'X', 'C', 'V'],
    unlockKeys: [',', '.', '/', "'"],
    targetWpm: 30,
    minAccuracy: 93,
    estimatedMinutes: 3,
    xpReward: 220,
    mode: 'mission',
    practiceText: 'bright morning sunbeams climb above calm mountain valleys and quiet timber cabins',
  },
  {
    id: 'beg-10-basic-sentences',
    level: 'beginner',
    stage: 4,
    stageTitle: 'Basic Typing Fluency',
    order: 10,
    title: 'Sentences, Capitals & Punctuation',
    description: 'Apply Shift capitals and clean sentence punctuation at steady cadence.',
    difficulty: 'Mastery',
    requiredKeys: ['A', 'S', 'D', 'F', 'J', 'K', 'L', ',', '.'],
    unlockKeys: ['1', '2', '3', '4', '5', '6', '7', '8', '9', '0'],
    targetWpm: 32,
    minAccuracy: 93,
    estimatedMinutes: 4,
    xpReward: 280,
    mode: 'sentences',
    practiceText: 'Keep your wrists level and your eyes on the screen. Accurate typing builds lasting speed every single day.',
  },

  // ======================== INTERMEDIATE ========================
  {
    id: 'int-1-numbers',
    level: 'intermediate',
    stage: 1,
    stageTitle: 'Numbers & Shift Control',
    order: 1,
    title: 'Number Row Mastery',
    description: 'Reach cleanly to digits 0 through 9 without glancing down at the keyboard.',
    difficulty: 'Standard',
    requiredKeys: ['1', '2', '3', '4', '5', '6', '7', '8', '9', '0'],
    unlockKeys: ['-', '=', '[', ']'],
    targetWpm: 34,
    minAccuracy: 93,
    estimatedMinutes: 3,
    xpReward: 240,
    mode: 'numbers',
    practiceText: 'Order 482 shipped on 2026-11-30 with 95 items in box 17 and 360 units in rack 08.',
  },
  {
    id: 'int-2-shift-symbols',
    level: 'intermediate',
    stage: 1,
    stageTitle: 'Numbers & Shift Control',
    order: 2,
    title: 'Shift & Special Characters',
    description: 'Practice opposite-hand Shift coordination with quotes, colons, and symbols.',
    difficulty: 'Standard',
    requiredKeys: ['"', ':', '?', '!', '-', "'"],
    unlockKeys: ['`', '\\'],
    targetWpm: 36,
    minAccuracy: 93,
    estimatedMinutes: 3,
    xpReward: 260,
    mode: 'symbols',
    practiceText: 'Wait: did Maya say "Ready at 08:30?" Yes! Check items #14, #29, and #80 (50% complete).',
  },
  {
    id: 'int-3-paragraphs',
    level: 'intermediate',
    stage: 2,
    stageTitle: 'Fluid Paragraph Endurance',
    order: 3,
    title: 'Longer Sentences & Paragraphs',
    description: 'Maintain rhythm across multi-sentence paragraphs without losing accuracy.',
    difficulty: 'Challenging',
    requiredKeys: ['A', 'E', 'I', 'O', 'U', ',', '.'],
    unlockKeys: [],
    targetWpm: 40,
    minAccuracy: 94,
    estimatedMinutes: 4,
    xpReward: 300,
    mode: 'paragraphs',
    practiceText: 'Touch typing relies on consistent finger paths rather than visual confirmation. When each finger returns automatically to the home row, your hands stay relaxed and your mental focus stays entirely on your ideas.',
  },
  {
    id: 'int-4-blind',
    level: 'intermediate',
    stage: 2,
    stageTitle: 'Fluid Paragraph Endurance',
    order: 4,
    title: 'Blind Typing Confidence',
    description: 'Type with upcoming preview dimmed to build genuine muscle-memory recall.',
    difficulty: 'Challenging',
    requiredKeys: ['A', 'S', 'D', 'F', 'J', 'K', 'L'],
    unlockKeys: [],
    targetWpm: 38,
    minAccuracy: 94,
    estimatedMinutes: 3,
    xpReward: 320,
    mode: 'blind',
    practiceText: 'Trust the distance from the home row to every key around it. Rhythm beats rushing when training deep finger memory.',
  },
  {
    id: 'int-5-45wpm',
    level: 'intermediate',
    stage: 3,
    stageTitle: 'Intermediate Speed Gate',
    order: 5,
    title: '45 WPM Fluency Challenge',
    description: 'Cross the 45 WPM benchmark on natural English prose with high precision.',
    difficulty: 'Mastery',
    requiredKeys: ['E', 'T', 'A', 'O', 'I', 'N'],
    unlockKeys: [],
    targetWpm: 45,
    minAccuracy: 95,
    estimatedMinutes: 4,
    xpReward: 400,
    mode: 'sentences',
    practiceText: 'Great craft comes from deliberate repetition. Every smooth transition between common letter pairs shaves milliseconds off your cadence while keeping error rates low.',
  },

  // ======================== ADVANCED ========================
  {
    id: 'adv-1-vocab',
    level: 'advanced',
    stage: 1,
    stageTitle: 'Complex Vocabulary & Rhythm',
    order: 1,
    title: 'Complex Vocabulary & Bigrams',
    description: 'Tackle multi-syllable words and awkward finger-crossing letter sequences.',
    difficulty: 'Challenging',
    requiredKeys: ['Q', 'X', 'Z', 'P'],
    unlockKeys: [],
    targetWpm: 52,
    minAccuracy: 95,
    estimatedMinutes: 4,
    xpReward: 420,
    mode: 'paragraphs',
    practiceText: 'Synchronizing mechanical actuation with cognitive anticipation requires extraordinary dexterity, disciplined ergonomics, and unwavering concentration across complex rhythmic sequences.',
  },
  {
    id: 'adv-2-coding',
    level: 'advanced',
    stage: 2,
    stageTitle: 'Technical & Code Fluency',
    order: 2,
    title: 'HTML, CSS & JavaScript Syntax',
    description: 'Master brackets, semicolons, arrows, and camelCase in real TypeScript code.',
    difficulty: 'Challenging',
    requiredKeys: ['{', '}', '(', ')', '[', ']', ';', '='],
    unlockKeys: [],
    targetWpm: 48,
    minAccuracy: 94,
    estimatedMinutes: 4,
    xpReward: 450,
    mode: 'coding',
    practiceText: 'const calculateNetWpm = (chars: number, errors: number, sec: number): number => Math.max(0, Math.round(((chars / 5) - errors) / (sec / 60)));',
  },
  {
    id: 'adv-3-symbols-mix',
    level: 'advanced',
    stage: 2,
    stageTitle: 'Technical & Code Fluency',
    order: 3,
    title: 'Numbers & Dense Symbols',
    description: 'Navigate mixed numeric payloads, operators, and punctuation smoothly.',
    difficulty: 'Challenging',
    requiredKeys: ['$', '%', '&', '*', '@', '#'],
    unlockKeys: [],
    targetWpm: 50,
    minAccuracy: 94,
    estimatedMinutes: 4,
    xpReward: 460,
    mode: 'symbols',
    practiceText: 'API_KEY_v2 = "km_9481"; rate = $49.95 * (1 - 0.15); // ~85% net yield @ 60Hz!',
  },
  {
    id: 'adv-4-70wpm',
    level: 'advanced',
    stage: 3,
    stageTitle: 'Advanced Speed Gate',
    order: 4,
    title: '70 WPM Precision Sprint',
    description: 'Push into professional velocity while holding 95%+ character accuracy.',
    difficulty: 'Mastery',
    requiredKeys: ['A', 'S', 'D', 'F', 'J', 'K', 'L'],
    unlockKeys: [],
    targetWpm: 70,
    minAccuracy: 95,
    estimatedMinutes: 4,
    xpReward: 600,
    mode: 'paragraphs',
    practiceText: 'High-speed typists read two or three words ahead of their fingers. By chunking familiar syllables into single fluid bursts, your hands glide effortlessly across the entire board without hesitation.',
  },

  // ======================== EXPERT ========================
  {
    id: 'exp-1-80wpm',
    level: 'expert',
    stage: 1,
    stageTitle: 'Velocity Conditioning',
    order: 1,
    title: '80+ WPM Pro Burst',
    description: 'Sustain 80+ net WPM through dense editorial prose with minimal corrections.',
    difficulty: 'Challenging',
    requiredKeys: ['A', 'E', 'I', 'O', 'U'],
    unlockKeys: [],
    targetWpm: 80,
    minAccuracy: 96,
    estimatedMinutes: 3,
    xpReward: 700,
    mode: 'paragraphs',
    practiceText: 'Precision engineering demands both velocity and composure. When every keystroke lands with intentional lightness, fatigue vanishes and sustained eighty-word-per-minute output feels natural and composed.',
  },
  {
    id: 'exp-2-coding-pro',
    level: 'expert',
    stage: 1,
    stageTitle: 'Velocity Conditioning',
    order: 2,
    title: 'Expert Code & Generics Drill',
    description: 'Execute complex TypeScript interfaces, destructuring, and async hooks at speed.',
    difficulty: 'Challenging',
    requiredKeys: ['<', '>', '{', '}', ':', ';'],
    unlockKeys: [],
    targetWpm: 72,
    minAccuracy: 95,
    estimatedMinutes: 4,
    xpReward: 750,
    mode: 'coding',
    practiceText: 'export async function syncRecords<T extends { updatedAt: string }>(items: T[]): Promise<{ synced: number; skipped: number }> { return { synced: items.length, skipped: 0 }; }',
  },
  {
    id: 'exp-3-accuracy-100',
    level: 'expert',
    stage: 2,
    stageTitle: 'Zero-Defect Mastery',
    order: 3,
    title: '98% Accuracy Surgical Test',
    description: 'Eliminate micro-slips across rare letters, punctuation, and numeric shifts.',
    difficulty: 'Mastery',
    requiredKeys: ['Q', 'Z', 'X', 'J', 'K'],
    unlockKeys: [],
    targetWpm: 75,
    minAccuracy: 98,
    estimatedMinutes: 4,
    xpReward: 850,
    mode: 'sentences',
    practiceText: 'Juxtaposing crisp mechanical acoustics with zero-defect execution maximizes throughput. Every corrected typo costs far more time than a calm, deliberate keystroke.',
  },
  {
    id: 'exp-4-100wpm',
    level: 'expert',
    stage: 3,
    stageTitle: 'KeyMaster Championship',
    order: 4,
    title: '100+ WPM Grandmaster Trial',
    description: 'The ultimate velocity benchmark: break 100 net WPM with 96%+ verified accuracy.',
    difficulty: 'Mastery',
    requiredKeys: ['A', 'S', 'D', 'F', 'J', 'K', 'L'],
    unlockKeys: [],
    targetWpm: 100,
    minAccuracy: 96,
    estimatedMinutes: 5,
    xpReward: 1200,
    mode: 'paragraphs',
    practiceText: 'Crossing the hundred-word-per-minute threshold transforms typing from a mechanical chore into transparent thought. Your fingers anticipate phrasing, balance left-right alternation, and sustain elite cadence from the first keystroke to the final period.',
  },
];

// Word banks & content generators for all modes
const COMMON_WORDS = [
  'time', 'year', 'people', 'way', 'day', 'man', 'thing', 'woman', 'life', 'child',
  'world', 'school', 'state', 'family', 'student', 'group', 'country', 'problem', 'hand', 'part',
  'place', 'case', 'week', 'company', 'system', 'program', 'question', 'work', 'number', 'night',
  'point', 'home', 'water', 'room', 'mother', 'area', 'money', 'story', 'fact', 'month',
  'right', 'study', 'book', 'eye', 'job', 'word', 'business', 'issue', 'side', 'kind',
  'head', 'house', 'service', 'friend', 'father', 'power', 'hour', 'game', 'line', 'end',
  'member', 'law', 'car', 'city', 'name', 'team', 'minute', 'idea', 'body', 'back',
  'parent', 'face', 'others', 'level', 'office', 'door', 'health', 'person', 'art', 'war',
  'history', 'party', 'result', 'change', 'morning', 'reason', 'research', 'girl', 'guy', 'moment',
  'air', 'teacher', 'force', 'education', 'focus', 'speed', 'rhythm', 'motion', 'craft', 'skill',
  'stream', 'signal', 'carbon', 'bright', 'silent', 'smooth', 'steady', 'anchor', 'matrix', 'vector',
];

const SENTENCES = [
  'Consistent posture keeps your wrists neutral and prevents fatigue during long sessions.',
  'Look directly at the upcoming word so your brain prepares the next sequence of keystrokes.',
  'Mechanical switches reward light, confident actuation instead of heavy bottoming out.',
  'Every accurate minute of practice strengthens neural pathways between vision and finger motion.',
  'Balanced hand alternation creates natural rhythm and dramatically reduces awkward finger hops.',
  'Small reductions in backspace frequency immediately raise both your net speed and focus.',
  'True mastery means staying composed when punctuation, numbers, and capital letters appear.',
];

const PARAGRAPHS = [
  'Touch typing is not simply about moving your fingers faster; it is about eliminating hesitation. When each key lives at a known spatial offset from the home row, your visual cortex can read ahead by several words while your hands execute smooth, parallel motor chunks.',
  'Great keyboard ergonomics begin with relaxed shoulders, neutral forearms, and fingertips resting lightly over the tactile homing bumps on F and J. Over weeks of deliberate practice, rare combinations like awkward pinky stretches become just as effortless as common vowels.',
  'In professional software engineering and technical writing, accuracy matters far more than raw burst speed. A single mistyped bracket or transposed character breaks flow and forces costly backtracking, whereas ninety-seven percent precision keeps momentum unbroken.',
];

const QUOTES = [
  'We are what we repeatedly do. Excellence, then, is not an act, but a habit. - Will Durant',
  'Simplicity is prerequisite for reliability, and clarity follows disciplined craft. - Edsger Dijkstra',
  'Slow is smooth, and smooth becomes fast once every movement wastes zero energy.',
  'Precision is the quiet foundation underneath every effortless display of speed.',
];

const CODING_SNIPPETS = [
  'const [metrics, setMetrics] = useState<{ wpm: number; acc: number }>({ wpm: 0, acc: 100 });',
  'export function computeAccuracy(correct: number, total: number): number { return total === 0 ? 100 : Math.round((correct / total) * 1000) / 10; }',
  'interface KeystrokeFrame { code: string; key: string; timestamp: number; isCorrect: boolean; }',
  'const weakKeys = Object.entries(stats).filter(([, s]) => s.errors > 2).sort((a, b) => b[1].errors - a[1].errors);',
  '<button type="button" onClick={() => handleReset()} className="px-4 py-2 rounded-lg font-medium">Restart</button>',
];

const SHORTCUTS_LIST = [
  'Ctrl+C Copy  Ctrl+V Paste  Ctrl+X Cut  Ctrl+Z Undo  Ctrl+Y Redo  Ctrl+A Select All',
  'Ctrl+S Save  Ctrl+F Find  Ctrl+H Replace  Ctrl+P Quick Open  Ctrl+K Command Palette',
  'Alt+Tab Switch Window  Ctrl+W Close Tab  Ctrl+T New Tab  Ctrl+Shift+T Reopen Closed Tab',
];

export function getDailyWordChallengeText(dateStr: string): string {
  // Deterministic daily challenge seeded by YYYY-MM-DD
  let hash = 0;
  for (let i = 0; i < dateStr.length; i++) {
    hash = (hash * 31 + dateStr.charCodeAt(i)) >>> 0;
  }
  const picked: string[] = [];
  for (let i = 0; i < 28; i++) {
    hash = (hash * 1664525 + 1013904223) >>> 0;
    picked.push(COMMON_WORDS[hash % COMMON_WORDS.length]);
  }
  return picked.join(' ');
}

export function generatePracticeTextForMode(mode: string, targetChars = 220): string {
  if (mode === 'numbers') {
    const chunks: string[] = [];
    while (chunks.join(' ').length < targetChars) {
      const a = Math.floor(10 + Math.random() * 989);
      const b = Math.floor(1000 + Math.random() * 8999);
      chunks.push(`${a} ${b} ${Math.floor(Math.random() * 99)}.${Math.floor(10 + Math.random() * 89)}`);
    }
    return chunks.join(' ').slice(0, targetChars).trim();
  }
  if (mode === 'symbols') {
    const syms = [
      'user@domain.io', 'price=$49.95', '[index:0]', '{valid:true}', '#tag_01',
      '(a+b)*c', '100%!', 'path/to/file', 'a!=b', 'key:val;', 'v2.4-beta', '&& ||',
    ];
    const out: string[] = [];
    while (out.join(' ').length < targetChars) {
      out.push(syms[Math.floor(Math.random() * syms.length)]);
    }
    return out.join(' ');
  }
  if (mode === 'coding') {
    const out: string[] = [];
    while (out.join(' ').length < targetChars) {
      out.push(CODING_SNIPPETS[Math.floor(Math.random() * CODING_SNIPPETS.length)]);
    }
    return out.join(' ');
  }
  if (mode === 'quote') {
    return QUOTES[Math.floor(Math.random() * QUOTES.length)];
  }
  if (mode === 'shortcuts') {
    return SHORTCUTS_LIST.join('  ');
  }
  if (mode === 'paragraphs') {
    return PARAGRAPHS[Math.floor(Math.random() * PARAGRAPHS.length)];
  }
  if (mode === 'sentences' || mode === 'blind' || mode === 'focus' || mode === 'test' || mode === 'race-ai' || mode === 'ghost') {
    const out: string[] = [];
    while (out.join(' ').length < Math.max(targetChars, 260)) {
      out.push(SENTENCES[Math.floor(Math.random() * SENTENCES.length)]);
    }
    return out.join(' ');
  }
  if (mode === 'random') {
    const chars = 'asdfjkl;qwertyuiopzxcvbnm,.';
    const words: string[] = [];
    while (words.join(' ').length < targetChars) {
      const len = 3 + Math.floor(Math.random() * 4);
      let w = '';
      for (let i = 0; i < len; i++) {
        w += chars[Math.floor(Math.random() * chars.length)];
      }
      words.push(w);
    }
    return words.join(' ');
  }
  // Default: 'words'
  const words: string[] = [];
  while (words.join(' ').length < targetChars) {
    words.push(COMMON_WORDS[Math.floor(Math.random() * COMMON_WORDS.length)]);
  }
  return words.join(' ');
}

export function generateCustomKeyExercise(
  keys: string[],
  options: {
    length: number;
    difficulty: 'easy' | 'medium' | 'hard';
    randomness: number;
    wordCombinations: boolean;
  }
): string {
  const cleanKeys = keys
    .map((k) => k.trim())
    .filter((k) => k.length === 1);
  if (cleanKeys.length === 0) {
    return 'asdf jkl; fdsa ;lkj asdf jkl;';
  }

  const lowerSet = new Set(cleanKeys.map((k) => k.toLowerCase()));
  const matchingWords = COMMON_WORDS.filter((w) =>
    [...w.toLowerCase()].every((ch) => lowerSet.has(ch))
  );

  const tokens: string[] = [];
  const wordLenMin = options.difficulty === 'easy' ? 3 : options.difficulty === 'medium' ? 4 : 5;
  const wordLenMax = options.difficulty === 'easy' ? 4 : options.difficulty === 'medium' ? 6 : 7;

  while (tokens.join(' ').length < options.length) {
    const useRealWord =
      options.wordCombinations &&
      matchingWords.length > 0 &&
      Math.random() * 100 >= options.randomness * 0.5;

    if (useRealWord) {
      tokens.push(matchingWords[Math.floor(Math.random() * matchingWords.length)]);
    } else {
      const len = wordLenMin + Math.floor(Math.random() * (wordLenMax - wordLenMin + 1));
      let group = '';
      for (let i = 0; i < len; i++) {
        const ch = cleanKeys[Math.floor(Math.random() * cleanKeys.length)];
        group += options.difficulty === 'hard' && Math.random() > 0.72 ? ch.toUpperCase() : ch.toLowerCase();
      }
      tokens.push(group);
    }
  }

  return tokens.join(' ').slice(0, options.length).trim();
}
