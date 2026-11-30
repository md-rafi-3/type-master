import {
  FingerId,
  KeyboardLayoutStandard,
  KeyboardSize,
  KeyDefinition,
} from '../types/keymaster';

export const FINGER_META: Record<
  FingerId,
  { label: string; short: string; hand: 'Left' | 'Right' | 'Thumbs'; color: string; homeKey: string }
> = {
  'left-pinky': { label: 'Left Pinky', short: 'L Pinky', hand: 'Left', color: '#F43F5E', homeKey: 'A' },
  'left-ring': { label: 'Left Ring', short: 'L Ring', hand: 'Left', color: '#F59E0B', homeKey: 'S' },
  'left-middle': { label: 'Left Middle', short: 'L Middle', hand: 'Left', color: '#10B981', homeKey: 'D' },
  'left-index': { label: 'Left Index', short: 'L Index', hand: 'Left', color: '#06B6D4', homeKey: 'F' },
  'right-index': { label: 'Right Index', short: 'R Index', hand: 'Right', color: '#3B82F6', homeKey: 'J' },
  'right-middle': { label: 'Right Middle', short: 'R Middle', hand: 'Right', color: '#8B5CF6', homeKey: 'K' },
  'right-ring': { label: 'Right Ring', short: 'R Ring', hand: 'Right', color: '#EC4899', homeKey: 'L' },
  'right-pinky': { label: 'Right Pinky', short: 'R Pinky', hand: 'Right', color: '#FB7185', homeKey: ';' },
  thumb: { label: 'Thumbs', short: 'Thumb', hand: 'Thumbs', color: '#94A3B8', homeKey: 'Space' },
};

export const KEY_FINGER_MAP: Record<string, FingerId> = {
  // Number row
  '`': 'left-pinky', '~': 'left-pinky', '1': 'left-pinky', '!': 'left-pinky',
  '2': 'left-ring', '@': 'left-ring', '3': 'left-middle', '#': 'left-middle',
  '4': 'left-index', '$': 'left-index', '5': 'left-index', '%': 'left-index',
  '6': 'right-index', '^': 'right-index', '7': 'right-index', '&': 'right-index',
  '8': 'right-middle', '*': 'right-middle', '9': 'right-ring', '(': 'right-ring',
  '0': 'right-pinky', ')': 'right-pinky', '-': 'right-pinky', '_': 'right-pinky',
  '=': 'right-pinky', '+': 'right-pinky',
  // Top row
  q: 'left-pinky', w: 'left-ring', e: 'left-middle', r: 'left-index', t: 'left-index',
  y: 'right-index', u: 'right-index', i: 'right-middle', o: 'right-ring', p: 'right-pinky',
  '[': 'right-pinky', '{': 'right-pinky', ']': 'right-pinky', '}': 'right-pinky',
  '\\': 'right-pinky', '|': 'right-pinky',
  // Home row
  a: 'left-pinky', s: 'left-ring', d: 'left-middle', f: 'left-index', g: 'left-index',
  h: 'right-index', j: 'right-index', k: 'right-middle', l: 'right-ring', ';': 'right-pinky', ':': 'right-pinky',
  "'": 'right-pinky', '"': 'right-pinky',
  // Bottom row
  z: 'left-pinky', x: 'left-ring', c: 'left-middle', v: 'left-index', b: 'left-index',
  n: 'right-index', m: 'right-index', ',': 'right-middle', '<': 'right-middle',
  '.': 'right-ring', '>': 'right-ring', '/': 'right-pinky', '?': 'right-pinky',
  ' ': 'thumb',
};

export function getFingerForChar(char: string): FingerId {
  if (!char) return 'thumb';
  const lower = char.toLowerCase();
  return KEY_FINGER_MAP[lower] || KEY_FINGER_MAP[char] || 'right-pinky';
}

export function getCodeForChar(char: string): string {
  if (char === ' ') return 'Space';
  if (char === '\n') return 'Enter';
  const map: Record<string, string> = {
    '`': 'Backquote', '~': 'Backquote',
    '1': 'Digit1', '!': 'Digit1', '2': 'Digit2', '@': 'Digit2',
    '3': 'Digit3', '#': 'Digit3', '4': 'Digit4', '$': 'Digit4',
    '5': 'Digit5', '%': 'Digit5', '6': 'Digit6', '^': 'Digit6',
    '7': 'Digit7', '&': 'Digit7', '8': 'Digit8', '*': 'Digit8',
    '9': 'Digit9', '(': 'Digit9', '0': 'Digit0', ')': 'Digit0',
    '-': 'Minus', '_': 'Minus', '=': 'Equal', '+': 'Equal',
    '[': 'BracketLeft', '{': 'BracketLeft', ']': 'BracketRight', '}': 'BracketRight',
    '\\': 'Backslash', '|': 'Backslash', ';': 'Semicolon', ':': 'Semicolon',
    "'": 'Quote', '"': 'Quote', ',': 'Comma', '<': 'Comma',
    '.': 'Period', '>': 'Period', '/': 'Slash', '?': 'Slash',
  };
  if (map[char]) return map[char];
  const upper = char.toUpperCase();
  if (/^[A-Z]$/.test(upper)) return `Key${upper}`;
  return '';
}

export function charNeedsShift(char: string): 'left' | 'right' | null {
  const shiftedSymbols = new Set('~!@#$%^&*()_+{}|:"<>?');
  const isUpper = /^[A-Z]$/.test(char);
  if (!isUpper && !shiftedSymbols.has(char)) return null;
  const finger = getFingerForChar(char);
  // Opposite hand presses Shift
  return finger.startsWith('left') ? 'right' : 'left';
}

// Core ANSI/ISO main 60% / 65% / 75% / TKL / Full key rows
const MAIN_FUNCTION_ROW_75: KeyDefinition[] = [
  { code: 'Escape', label: 'ESC', widthU: 1, finger: 'left-pinky', hand: 'left', row: 'function', isModifier: true },
  { code: 'F1', label: 'F1', widthU: 1, finger: 'left-pinky', hand: 'left', row: 'function', isModifier: true },
  { code: 'F2', label: 'F2', widthU: 1, finger: 'left-ring', hand: 'left', row: 'function', isModifier: true },
  { code: 'F3', label: 'F3', widthU: 1, finger: 'left-middle', hand: 'left', row: 'function', isModifier: true },
  { code: 'F4', label: 'F4', widthU: 1, finger: 'left-index', hand: 'left', row: 'function', isModifier: true },
  { code: 'F5', label: 'F5', widthU: 1, finger: 'left-index', hand: 'left', row: 'function', isModifier: true },
  { code: 'F6', label: 'F6', widthU: 1, finger: 'right-index', hand: 'right', row: 'function', isModifier: true },
  { code: 'F7', label: 'F7', widthU: 1, finger: 'right-index', hand: 'right', row: 'function', isModifier: true },
  { code: 'F8', label: 'F8', widthU: 1, finger: 'right-middle', hand: 'right', row: 'function', isModifier: true },
  { code: 'F9', label: 'F9', widthU: 1, finger: 'right-ring', hand: 'right', row: 'function', isModifier: true },
  { code: 'F10', label: 'F10', widthU: 1, finger: 'right-pinky', hand: 'right', row: 'function', isModifier: true },
  { code: 'F11', label: 'F11', widthU: 1, finger: 'right-pinky', hand: 'right', row: 'function', isModifier: true },
  { code: 'F12', label: 'F12', widthU: 1, finger: 'right-pinky', hand: 'right', row: 'function', isModifier: true },
  { code: 'Delete', label: 'DEL', widthU: 1, finger: 'right-pinky', hand: 'right', row: 'nav', isModifier: true },
];

const MAIN_FUNCTION_ROW_TKL: KeyDefinition[] = [
  { code: 'Escape', label: 'ESC', widthU: 1, finger: 'left-pinky', hand: 'left', row: 'function', isModifier: true, gapAfterU: 1 },
  { code: 'F1', label: 'F1', widthU: 1, finger: 'left-pinky', hand: 'left', row: 'function', isModifier: true },
  { code: 'F2', label: 'F2', widthU: 1, finger: 'left-ring', hand: 'left', row: 'function', isModifier: true },
  { code: 'F3', label: 'F3', widthU: 1, finger: 'left-middle', hand: 'left', row: 'function', isModifier: true },
  { code: 'F4', label: 'F4', widthU: 1, finger: 'left-index', hand: 'left', row: 'function', isModifier: true, gapAfterU: 0.5 },
  { code: 'F5', label: 'F5', widthU: 1, finger: 'left-index', hand: 'left', row: 'function', isModifier: true },
  { code: 'F6', label: 'F6', widthU: 1, finger: 'right-index', hand: 'right', row: 'function', isModifier: true },
  { code: 'F7', label: 'F7', widthU: 1, finger: 'right-index', hand: 'right', row: 'function', isModifier: true },
  { code: 'F8', label: 'F8', widthU: 1, finger: 'right-middle', hand: 'right', row: 'function', isModifier: true, gapAfterU: 0.5 },
  { code: 'F9', label: 'F9', widthU: 1, finger: 'right-ring', hand: 'right', row: 'function', isModifier: true },
  { code: 'F10', label: 'F10', widthU: 1, finger: 'right-pinky', hand: 'right', row: 'function', isModifier: true },
  { code: 'F11', label: 'F11', widthU: 1, finger: 'right-pinky', hand: 'right', row: 'function', isModifier: true },
  { code: 'F12', label: 'F12', widthU: 1, finger: 'right-pinky', hand: 'right', row: 'function', isModifier: true },
];

const NUMBER_ROW_CORE: KeyDefinition[] = [
  { code: 'Backquote', label: '`', shiftLabel: '~', widthU: 1, finger: 'left-pinky', hand: 'left', row: 'number', charKey: '`', shiftCharKey: '~' },
  { code: 'Digit1', label: '1', shiftLabel: '!', widthU: 1, finger: 'left-pinky', hand: 'left', row: 'number', charKey: '1', shiftCharKey: '!' },
  { code: 'Digit2', label: '2', shiftLabel: '@', widthU: 1, finger: 'left-ring', hand: 'left', row: 'number', charKey: '2', shiftCharKey: '@' },
  { code: 'Digit3', label: '3', shiftLabel: '#', widthU: 1, finger: 'left-middle', hand: 'left', row: 'number', charKey: '3', shiftCharKey: '#' },
  { code: 'Digit4', label: '4', shiftLabel: '$', widthU: 1, finger: 'left-index', hand: 'left', row: 'number', charKey: '4', shiftCharKey: '$' },
  { code: 'Digit5', label: '5', shiftLabel: '%', widthU: 1, finger: 'left-index', hand: 'left', row: 'number', charKey: '5', shiftCharKey: '%' },
  { code: 'Digit6', label: '6', shiftLabel: '^', widthU: 1, finger: 'right-index', hand: 'right', row: 'number', charKey: '6', shiftCharKey: '^' },
  { code: 'Digit7', label: '7', shiftLabel: '&', widthU: 1, finger: 'right-index', hand: 'right', row: 'number', charKey: '7', shiftCharKey: '&' },
  { code: 'Digit8', label: '8', shiftLabel: '*', widthU: 1, finger: 'right-middle', hand: 'right', row: 'number', charKey: '8', shiftCharKey: '*' },
  { code: 'Digit9', label: '9', shiftLabel: '(', widthU: 1, finger: 'right-ring', hand: 'right', row: 'number', charKey: '9', shiftCharKey: '(' },
  { code: 'Digit0', label: '0', shiftLabel: ')', widthU: 1, finger: 'right-pinky', hand: 'right', row: 'number', charKey: '0', shiftCharKey: ')' },
  { code: 'Minus', label: '-', shiftLabel: '_', widthU: 1, finger: 'right-pinky', hand: 'right', row: 'number', charKey: '-', shiftCharKey: '_' },
  { code: 'Equal', label: '=', shiftLabel: '+', widthU: 1, finger: 'right-pinky', hand: 'right', row: 'number', charKey: '=', shiftCharKey: '+' },
  { code: 'Backspace', label: 'BKSP', widthU: 2, finger: 'right-pinky', hand: 'right', row: 'number', isModifier: true },
];

const TOP_ROW_CORE: KeyDefinition[] = [
  { code: 'Tab', label: 'TAB', widthU: 1.5, finger: 'left-pinky', hand: 'left', row: 'top', isModifier: true },
  { code: 'KeyQ', label: 'Q', widthU: 1, finger: 'left-pinky', hand: 'left', row: 'top', charKey: 'Q' },
  { code: 'KeyW', label: 'W', widthU: 1, finger: 'left-ring', hand: 'left', row: 'top', charKey: 'W' },
  { code: 'KeyE', label: 'E', widthU: 1, finger: 'left-middle', hand: 'left', row: 'top', charKey: 'E' },
  { code: 'KeyR', label: 'R', widthU: 1, finger: 'left-index', hand: 'left', row: 'top', charKey: 'R' },
  { code: 'KeyT', label: 'T', widthU: 1, finger: 'left-index', hand: 'left', row: 'top', charKey: 'T' },
  { code: 'KeyY', label: 'Y', widthU: 1, finger: 'right-index', hand: 'right', row: 'top', charKey: 'Y' },
  { code: 'KeyU', label: 'U', widthU: 1, finger: 'right-index', hand: 'right', row: 'top', charKey: 'U' },
  { code: 'KeyI', label: 'I', widthU: 1, finger: 'right-middle', hand: 'right', row: 'top', charKey: 'I' },
  { code: 'KeyO', label: 'O', widthU: 1, finger: 'right-ring', hand: 'right', row: 'top', charKey: 'O' },
  { code: 'KeyP', label: 'P', widthU: 1, finger: 'right-pinky', hand: 'right', row: 'top', charKey: 'P' },
  { code: 'BracketLeft', label: '[', shiftLabel: '{', widthU: 1, finger: 'right-pinky', hand: 'right', row: 'top', charKey: '[', shiftCharKey: '{' },
  { code: 'BracketRight', label: ']', shiftLabel: '}', widthU: 1, finger: 'right-pinky', hand: 'right', row: 'top', charKey: ']', shiftCharKey: '}' },
  { code: 'Backslash', label: '\\', shiftLabel: '|', widthU: 1.5, finger: 'right-pinky', hand: 'right', row: 'top', charKey: '\\', shiftCharKey: '|', isAnsiOnly: true },
];

const HOME_ROW_CORE = (std: KeyboardLayoutStandard): KeyDefinition[] => [
  { code: 'CapsLock', label: 'CAPS', widthU: 1.75, finger: 'left-pinky', hand: 'left', row: 'home', isModifier: true },
  { code: 'KeyA', label: 'A', widthU: 1, finger: 'left-pinky', hand: 'left', row: 'home', charKey: 'A' },
  { code: 'KeyS', label: 'S', widthU: 1, finger: 'left-ring', hand: 'left', row: 'home', charKey: 'S' },
  { code: 'KeyD', label: 'D', widthU: 1, finger: 'left-middle', hand: 'left', row: 'home', charKey: 'D' },
  { code: 'KeyF', label: 'F', widthU: 1, finger: 'left-index', hand: 'left', row: 'home', charKey: 'F' },
  { code: 'KeyG', label: 'G', widthU: 1, finger: 'left-index', hand: 'left', row: 'home', charKey: 'G' },
  { code: 'KeyH', label: 'H', widthU: 1, finger: 'right-index', hand: 'right', row: 'home', charKey: 'H' },
  { code: 'KeyJ', label: 'J', widthU: 1, finger: 'right-index', hand: 'right', row: 'home', charKey: 'J' },
  { code: 'KeyK', label: 'K', widthU: 1, finger: 'right-middle', hand: 'right', row: 'home', charKey: 'K' },
  { code: 'KeyL', label: 'L', widthU: 1, finger: 'right-ring', hand: 'right', row: 'home', charKey: 'L' },
  { code: 'Semicolon', label: ';', shiftLabel: ':', widthU: 1, finger: 'right-pinky', hand: 'right', row: 'home', charKey: ';', shiftCharKey: ':' },
  { code: 'Quote', label: "'", shiftLabel: '"', widthU: 1, finger: 'right-pinky', hand: 'right', row: 'home', charKey: "'", shiftCharKey: '"' },
  ...(std === 'iso'
    ? [{ code: 'Backslash', label: '#', shiftLabel: '~', widthU: 1, finger: 'right-pinky' as FingerId, hand: 'right' as const, row: 'home' as const, charKey: '#', shiftCharKey: '~' }]
    : []),
  { code: 'Enter', label: 'ENTER', widthU: std === 'iso' ? 1.25 : 2.25, finger: 'right-pinky', hand: 'right', row: 'home', isModifier: true },
];

const BOTTOM_ROW_CORE = (std: KeyboardLayoutStandard, compactRightShift: boolean): KeyDefinition[] => [
  { code: 'ShiftLeft', label: 'SHIFT', widthU: std === 'iso' ? 1.25 : 2.25, finger: 'left-pinky', hand: 'left', row: 'bottom', isModifier: true },
  ...(std === 'iso'
    ? [{ code: 'IntlBackslash', label: '\\', shiftLabel: '|', widthU: 1, finger: 'left-pinky' as FingerId, hand: 'left' as const, row: 'bottom' as const, charKey: '\\', shiftCharKey: '|' }]
    : []),
  { code: 'KeyZ', label: 'Z', widthU: 1, finger: 'left-pinky', hand: 'left', row: 'bottom', charKey: 'Z' },
  { code: 'KeyX', label: 'X', widthU: 1, finger: 'left-ring', hand: 'left', row: 'bottom', charKey: 'X' },
  { code: 'KeyC', label: 'C', widthU: 1, finger: 'left-middle', hand: 'left', row: 'bottom', charKey: 'C' },
  { code: 'KeyV', label: 'V', widthU: 1, finger: 'left-index', hand: 'left', row: 'bottom', charKey: 'V' },
  { code: 'KeyB', label: 'B', widthU: 1, finger: 'left-index', hand: 'left', row: 'bottom', charKey: 'B' },
  { code: 'KeyN', label: 'N', widthU: 1, finger: 'right-index', hand: 'right', row: 'bottom', charKey: 'N' },
  { code: 'KeyM', label: 'M', widthU: 1, finger: 'right-index', hand: 'right', row: 'bottom', charKey: 'M' },
  { code: 'Comma', label: ',', shiftLabel: '<', widthU: 1, finger: 'right-middle', hand: 'right', row: 'bottom', charKey: ',', shiftCharKey: '<' },
  { code: 'Period', label: '.', shiftLabel: '>', widthU: 1, finger: 'right-ring', hand: 'right', row: 'bottom', charKey: '.', shiftCharKey: '>' },
  { code: 'Slash', label: '/', shiftLabel: '?', widthU: 1, finger: 'right-pinky', hand: 'right', row: 'bottom', charKey: '/', shiftCharKey: '?' },
  { code: 'ShiftRight', label: 'SHIFT', widthU: compactRightShift ? 1.75 : 2.75, finger: 'right-pinky', hand: 'right', row: 'bottom', isModifier: true },
];

export function buildKeyboardRows(size: KeyboardSize, std: KeyboardLayoutStandard): {
  mainRows: KeyDefinition[][];
  navCluster?: KeyDefinition[][];
  numpadCluster?: KeyDefinition[][];
} {
  const isCompactArrows = size === '65' || size === '75';

  // Top row (adjust backslash for ISO)
  const topRow = TOP_ROW_CORE.filter((k) => !(std === 'iso' && k.isAnsiOnly));
  if (std === 'iso') {
    topRow.push({ code: 'EnterTopISO', label: 'ISO', widthU: 1.5, finger: 'right-pinky', hand: 'right', row: 'top', isModifier: true });
  }

  const numberRow = [...NUMBER_ROW_CORE];
  if (size === '60') {
    // 60% uses Esc on top-left or Backquote
    numberRow[0] = { ...numberRow[0], subLabel: 'ESC' };
  }

  const homeRow = HOME_ROW_CORE(std);
  const bottomRow = BOTTOM_ROW_CORE(std, isCompactArrows);

  // Modifier bottom row
  let modifierRow: KeyDefinition[];
  if (size === '60' || size === 'tkl' || size === 'full') {
    modifierRow = [
      { code: 'ControlLeft', label: 'CTRL', widthU: 1.25, finger: 'left-pinky', hand: 'left', row: 'modifier', isModifier: true },
      { code: 'MetaLeft', label: 'WIN', widthU: 1.25, finger: 'left-pinky', hand: 'left', row: 'modifier', isModifier: true },
      { code: 'AltLeft', label: 'ALT', widthU: 1.25, finger: 'thumb', hand: 'left', row: 'modifier', isModifier: true },
      { code: 'Space', label: '', widthU: 6.25, finger: 'thumb', hand: 'both', row: 'modifier', charKey: ' ' },
      { code: 'AltRight', label: 'ALT', widthU: 1.25, finger: 'thumb', hand: 'right', row: 'modifier', isModifier: true },
      { code: 'MetaRight', label: 'FN', widthU: 1.25, finger: 'right-pinky', hand: 'right', row: 'modifier', isModifier: true },
      { code: 'ContextMenu', label: 'MENU', widthU: 1.25, finger: 'right-pinky', hand: 'right', row: 'modifier', isModifier: true },
      { code: 'ControlRight', label: 'CTRL', widthU: 1.25, finger: 'right-pinky', hand: 'right', row: 'modifier', isModifier: true },
    ];
  } else {
    // 65% and 75% include compact arrow cluster on bottom-right
    modifierRow = [
      { code: 'ControlLeft', label: 'CTRL', widthU: 1.25, finger: 'left-pinky', hand: 'left', row: 'modifier', isModifier: true },
      { code: 'MetaLeft', label: 'WIN', widthU: 1.25, finger: 'left-pinky', hand: 'left', row: 'modifier', isModifier: true },
      { code: 'AltLeft', label: 'ALT', widthU: 1.25, finger: 'thumb', hand: 'left', row: 'modifier', isModifier: true },
      { code: 'Space', label: '', widthU: 6.25, finger: 'thumb', hand: 'both', row: 'modifier', charKey: ' ' },
      { code: 'AltRight', label: 'ALT', widthU: 1, finger: 'thumb', hand: 'right', row: 'modifier', isModifier: true },
      { code: 'MetaRight', label: 'FN', widthU: 1, finger: 'right-pinky', hand: 'right', row: 'modifier', isModifier: true },
      { code: 'ControlRight', label: 'CTRL', widthU: 1, finger: 'right-pinky', hand: 'right', row: 'modifier', isModifier: true },
      { code: 'ArrowLeft', label: '←', widthU: 1, finger: 'right-pinky', hand: 'right', row: 'nav', isModifier: true },
      { code: 'ArrowDown', label: '↓', widthU: 1, finger: 'right-pinky', hand: 'right', row: 'nav', isModifier: true },
      { code: 'ArrowRight', label: '→', widthU: 1, finger: 'right-pinky', hand: 'right', row: 'nav', isModifier: true },
    ];
  }

  // Add right-hand nav column for 65% and 75%
  if (size === '65' || size === '75') {
    numberRow.push({ code: 'Home', label: 'HOME', widthU: 1, finger: 'right-pinky', hand: 'right', row: 'nav', isModifier: true });
    topRow.push({ code: 'PageUp', label: 'PGUP', widthU: 1, finger: 'right-pinky', hand: 'right', row: 'nav', isModifier: true });
    homeRow.push({ code: 'PageDown', label: 'PGDN', widthU: 1, finger: 'right-pinky', hand: 'right', row: 'nav', isModifier: true });
    bottomRow.push({ code: 'ArrowUp', label: '↑', widthU: 1, finger: 'right-pinky', hand: 'right', row: 'nav', isModifier: true });
  }

  const mainRows: KeyDefinition[][] = [];
  if (size === '75') {
    mainRows.push(MAIN_FUNCTION_ROW_75);
  } else if (size === 'tkl' || size === 'full') {
    mainRows.push(MAIN_FUNCTION_ROW_TKL);
  }

  mainRows.push(numberRow, topRow, homeRow, bottomRow, modifierRow);

  if (size === '60' || size === '65' || size === '75') {
    return { mainRows };
  }

  // TKL & Full-Size Navigation Cluster (3 columns x 6 rows aligned)
  const navCluster: KeyDefinition[][] = [
    [
      { code: 'PrintScreen', label: 'PRTSC', widthU: 1, finger: 'right-pinky', hand: 'right', row: 'nav', isModifier: true },
      { code: 'ScrollLock', label: 'SCRLK', widthU: 1, finger: 'right-pinky', hand: 'right', row: 'nav', isModifier: true },
      { code: 'Pause', label: 'PAUSE', widthU: 1, finger: 'right-pinky', hand: 'right', row: 'nav', isModifier: true },
    ],
    [
      { code: 'Insert', label: 'INS', widthU: 1, finger: 'right-pinky', hand: 'right', row: 'nav', isModifier: true },
      { code: 'Home', label: 'HOME', widthU: 1, finger: 'right-pinky', hand: 'right', row: 'nav', isModifier: true },
      { code: 'PageUp', label: 'PGUP', widthU: 1, finger: 'right-pinky', hand: 'right', row: 'nav', isModifier: true },
    ],
    [
      { code: 'Delete', label: 'DEL', widthU: 1, finger: 'right-pinky', hand: 'right', row: 'nav', isModifier: true },
      { code: 'End', label: 'END', widthU: 1, finger: 'right-pinky', hand: 'right', row: 'nav', isModifier: true },
      { code: 'PageDown', label: 'PGDN', widthU: 1, finger: 'right-pinky', hand: 'right', row: 'nav', isModifier: true },
    ],
    [], // empty spacer row aligning with Home row
    [
      { code: 'SpacerL', label: '', widthU: 1, finger: 'right-pinky', hand: 'right', row: 'nav', isModifier: true },
      { code: 'ArrowUp', label: '↑', widthU: 1, finger: 'right-pinky', hand: 'right', row: 'nav', isModifier: true },
      { code: 'SpacerR', label: '', widthU: 1, finger: 'right-pinky', hand: 'right', row: 'nav', isModifier: true },
    ],
    [
      { code: 'ArrowLeft', label: '←', widthU: 1, finger: 'right-pinky', hand: 'right', row: 'nav', isModifier: true },
      { code: 'ArrowDown', label: '↓', widthU: 1, finger: 'right-pinky', hand: 'right', row: 'nav', isModifier: true },
      { code: 'ArrowRight', label: '→', widthU: 1, finger: 'right-pinky', hand: 'right', row: 'nav', isModifier: true },
    ],
  ];

  if (size === 'tkl') {
    return { mainRows, navCluster };
  }

  // Full-Size Numpad Cluster (4 columns)
  const numpadCluster: KeyDefinition[][] = [
    [], // aligns with F-row
    [
      { code: 'NumLock', label: 'NUM', widthU: 1, finger: 'right-index', hand: 'right', row: 'numpad', isModifier: true },
      { code: 'NumpadDivide', label: '/', widthU: 1, finger: 'right-middle', hand: 'right', row: 'numpad', charKey: '/' },
      { code: 'NumpadMultiply', label: '*', widthU: 1, finger: 'right-ring', hand: 'right', row: 'numpad', charKey: '*' },
      { code: 'NumpadSubtract', label: '-', widthU: 1, finger: 'right-pinky', hand: 'right', row: 'numpad', charKey: '-' },
    ],
    [
      { code: 'Numpad7', label: '7', widthU: 1, finger: 'right-index', hand: 'right', row: 'numpad', charKey: '7' },
      { code: 'Numpad8', label: '8', widthU: 1, finger: 'right-middle', hand: 'right', row: 'numpad', charKey: '8' },
      { code: 'Numpad9', label: '9', widthU: 1, finger: 'right-ring', hand: 'right', row: 'numpad', charKey: '9' },
      { code: 'NumpadAdd', label: '+', widthU: 1, heightU: 2, finger: 'right-pinky', hand: 'right', row: 'numpad', charKey: '+' },
    ],
    [
      { code: 'Numpad4', label: '4', widthU: 1, finger: 'right-index', hand: 'right', row: 'numpad', charKey: '4' },
      { code: 'Numpad5', label: '5', widthU: 1, finger: 'right-middle', hand: 'right', row: 'numpad', charKey: '5' },
      { code: 'Numpad6', label: '6', widthU: 1, finger: 'right-ring', hand: 'right', row: 'numpad', charKey: '6' },
    ],
    [
      { code: 'Numpad1', label: '1', widthU: 1, finger: 'right-index', hand: 'right', row: 'numpad', charKey: '1' },
      { code: 'Numpad2', label: '2', widthU: 1, finger: 'right-middle', hand: 'right', row: 'numpad', charKey: '2' },
      { code: 'Numpad3', label: '3', widthU: 1, finger: 'right-ring', hand: 'right', row: 'numpad', charKey: '3' },
      { code: 'NumpadEnter', label: 'ENT', widthU: 1, heightU: 2, finger: 'right-pinky', hand: 'right', row: 'numpad', isModifier: true },
    ],
    [
      { code: 'Numpad0', label: '0', widthU: 2, finger: 'thumb', hand: 'right', row: 'numpad', charKey: '0' },
      { code: 'NumpadDecimal', label: '.', widthU: 1, finger: 'right-ring', hand: 'right', row: 'numpad', charKey: '.' },
    ],
  ];

  return { mainRows, navCluster, numpadCluster };
}
