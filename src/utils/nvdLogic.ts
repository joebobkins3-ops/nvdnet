import type { DailyPoll, RotatingDay, ScheduleBlock, WordGuessRow } from '../types/nvd';

/**
 * Northern Valley Regional High School at Demarest — A–D Rotating Day Schedules.
 * All times in minutes since midnight for deterministic countdown math.
 */
export const ROTATING_SCHEDULES: Record<RotatingDay, ScheduleBlock[]> = {
  A: [
    { period: 'Per 1', label: 'AP Lang & Comp', startMinutes: 480, endMinutes: 536, room: 'B-214' },
    { period: 'Per 2', label: 'US History I Honors', startMinutes: 541, endMinutes: 597, room: 'C-108' },
    { period: 'Per 3', label: 'AP Calculus AB', startMinutes: 602, endMinutes: 658, room: 'A-304' },
    { period: 'Lunch', label: 'Unit Lunch', startMinutes: 658, endMinutes: 713, room: 'Commons / Campus', isLunch: true },
    { period: 'Per 4', label: 'AP Biology', startMinutes: 718, endMinutes: 774, room: 'S-112' },
    { period: 'Per 5', label: 'Spanish III Honors', startMinutes: 779, endMinutes: 835, room: 'D-206' },
    { period: 'Per 6', label: 'Debate Seminar', startMinutes: 840, endMinutes: 896, room: 'B-102' },
  ],
  B: [
    { period: 'Per 2', label: 'US History I Honors', startMinutes: 480, endMinutes: 536, room: 'C-108' },
    { period: 'Per 3', label: 'AP Calculus AB', startMinutes: 541, endMinutes: 597, room: 'A-304' },
    { period: 'Per 4', label: 'AP Biology Lab', startMinutes: 602, endMinutes: 658, room: 'S-112' },
    { period: 'Lunch', label: 'Unit Lunch', startMinutes: 658, endMinutes: 713, room: 'Commons / Campus', isLunch: true },
    { period: 'Per 6', label: 'Debate Seminar', startMinutes: 718, endMinutes: 774, room: 'B-102' },
    { period: 'Per 7', label: 'Graphic Design', startMinutes: 779, endMinutes: 835, room: 'F-104' },
    { period: 'Per 8', label: 'PE / Health', startMinutes: 840, endMinutes: 896, room: 'North Gym' },
  ],
  C: [
    { period: 'Per 3', label: 'AP Calculus AB', startMinutes: 480, endMinutes: 536, room: 'A-304' },
    { period: 'Per 4', label: 'AP Biology', startMinutes: 541, endMinutes: 597, room: 'S-112' },
    { period: 'Per 1', label: 'AP Lang & Comp', startMinutes: 602, endMinutes: 658, room: 'B-214' },
    { period: 'Lunch', label: 'Unit Lunch', startMinutes: 658, endMinutes: 713, room: 'Commons / Campus', isLunch: true },
    { period: 'Per 7', label: 'Graphic Design', startMinutes: 718, endMinutes: 774, room: 'F-104' },
    { period: 'Per 8', label: 'PE / Health', startMinutes: 779, endMinutes: 835, room: 'North Gym' },
    { period: 'Per 5', label: 'Spanish III Honors', startMinutes: 840, endMinutes: 896, room: 'D-206' },
  ],
  D: [
    { period: 'Per 4', label: 'AP Biology', startMinutes: 480, endMinutes: 536, room: 'S-112' },
    { period: 'Per 1', label: 'AP Lang & Comp', startMinutes: 541, endMinutes: 597, room: 'B-214' },
    { period: 'Per 2', label: 'US History I Honors', startMinutes: 602, endMinutes: 658, room: 'C-108' },
    { period: 'Lunch', label: 'Unit Lunch', startMinutes: 658, endMinutes: 713, room: 'Commons / Campus', isLunch: true },
    { period: 'Per 8', label: 'Free / Library', startMinutes: 718, endMinutes: 774, room: 'Media Center' },
    { period: 'Per 5', label: 'Spanish III Honors', startMinutes: 779, endMinutes: 835, room: 'D-206' },
    { period: 'Per 6', label: 'Debate Seminar', startMinutes: 840, endMinutes: 896, room: 'B-102' },
  ],
};

export interface BellSnapshot {
  status: 'in-period' | 'passing' | 'before-school' | 'after-school';
  currentBlock: ScheduleBlock | null;
  nextBlock: ScheduleBlock | null;
  secondsRemaining: number;
  progressPct: number;
  statusText: string;
}

/**
 * Pure bell countdown computation. Supports simulating an in-school clock time
 * so the countdown is always lively even outside 8:00 AM - 2:56 PM.
 */
export function computeBellSnapshot(
  day: RotatingDay,
  totalSecondsSinceMidnight: number
): BellSnapshot {
  const schedule = ROTATING_SCHEDULES[day];
  const firstStartSec = schedule[0].startMinutes * 60;
  const lastEndSec = schedule[schedule.length - 1].endMinutes * 60;

  if (totalSecondsSinceMidnight < firstStartSec) {
    return {
      status: 'before-school',
      currentBlock: null,
      nextBlock: schedule[0],
      secondsRemaining: firstStartSec - totalSecondsSinceMidnight,
      progressPct: 0,
      statusText: `Before ${schedule[0].period}`,
    };
  }

  if (totalSecondsSinceMidnight >= lastEndSec) {
    return {
      status: 'after-school',
      currentBlock: null,
      nextBlock: null,
      secondsRemaining: 0,
      progressPct: 100,
      statusText: 'Dismissal complete · 2:56 PM',
    };
  }

  for (let i = 0; i < schedule.length; i++) {
    const block = schedule[i];
    const startSec = block.startMinutes * 60;
    const endSec = block.endMinutes * 60;
    const nextBlock = i + 1 < schedule.length ? schedule[i + 1] : null;

    if (totalSecondsSinceMidnight >= startSec && totalSecondsSinceMidnight < endSec) {
      const duration = endSec - startSec;
      const elapsed = totalSecondsSinceMidnight - startSec;
      return {
        status: 'in-period',
        currentBlock: block,
        nextBlock,
        secondsRemaining: endSec - totalSecondsSinceMidnight,
        progressPct: Math.min(100, Math.max(0, Math.round((elapsed / duration) * 100))),
        statusText: `${block.period} · ${block.label}`,
      };
    }

    if (nextBlock) {
      const nextStartSec = nextBlock.startMinutes * 60;
      if (totalSecondsSinceMidnight >= endSec && totalSecondsSinceMidnight < nextStartSec) {
        const duration = nextStartSec - endSec;
        const elapsed = totalSecondsSinceMidnight - endSec;
        return {
          status: 'passing',
          currentBlock: null,
          nextBlock,
          secondsRemaining: nextStartSec - totalSecondsSinceMidnight,
          progressPct: Math.min(100, Math.max(0, Math.round((elapsed / duration) * 100))),
          statusText: `Passing to ${nextBlock.period}`,
        };
      }
    }
  }

  return {
    status: 'after-school',
    currentBlock: null,
    nextBlock: null,
    secondsRemaining: 0,
    progressPct: 100,
    statusText: 'Dismissal complete',
  };
}

export function formatMinutesToClock(minutes: number): string {
  const h24 = Math.floor(minutes / 60);
  const m = minutes % 60;
  const period = h24 >= 12 ? 'PM' : 'AM';
  const h12 = h24 % 12 === 0 ? 12 : h24 % 12;
  return `${h12}:${String(m).padStart(2, '0')} ${period}`;
}

export function formatCountdown(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const hrs = Math.floor(safe / 3600);
  const mins = Math.floor((safe % 3600) / 60);
  const secs = safe % 60;
  if (hrs > 0) {
    return `${hrs}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  }
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function clampVibeCheck(raw: string): string {
  const words = raw.trim().split(/\s+/).filter(Boolean);
  return words.slice(0, 5).join(' ');
}

export function computePollPercentages(poll: DailyPoll): Array<{ id: string; label: string; votes: number; pct: number }> {
  const total = poll.options.reduce((sum, opt) => sum + opt.votes, 0);
  if (total === 0) {
    return poll.options.map((o) => ({ id: o.id, label: o.label, votes: o.votes, pct: 0 }));
  }
  return poll.options.map((o) => ({
    id: o.id,
    label: o.label,
    votes: o.votes,
    pct: Math.round((o.votes / total) * 100),
  }));
}

/**
 * Tic-Tac-Toe winner checker and smart computer move picker.
 */
export type TicTacToeCell = 'X' | 'O' | null;

const WIN_LINES = [
  [0, 1, 2],
  [3, 4, 5],
  [6, 7, 8],
  [0, 3, 6],
  [1, 4, 7],
  [2, 5, 8],
  [0, 4, 8],
  [2, 4, 6],
];

export function checkTicTacToeWinner(board: TicTacToeCell[]): { winner: 'X' | 'O' | 'draw' | null; line: number[] } {
  for (const line of WIN_LINES) {
    const [a, b, c] = line;
    if (board[a] && board[a] === board[b] && board[a] === board[c]) {
      return { winner: board[a], line };
    }
  }
  if (board.every((cell) => cell !== null)) {
    return { winner: 'draw', line: [] };
  }
  return { winner: null, line: [] };
}

export function pickTicTacToeBotMove(board: TicTacToeCell[]): number {
  const empty = board.map((c, idx) => (c === null ? idx : -1)).filter((i) => i >= 0);
  if (empty.length === 0) return -1;

  // Win if possible
  for (const idx of empty) {
    const copy = [...board];
    copy[idx] = 'O';
    if (checkTicTacToeWinner(copy).winner === 'O') return idx;
  }
  // Block player win
  for (const idx of empty) {
    const copy = [...board];
    copy[idx] = 'X';
    if (checkTicTacToeWinner(copy).winner === 'X') return idx;
  }
  // Center, then corners, then edges
  if (board[4] === null) return 4;
  const corners = [0, 2, 6, 8].filter((i) => board[i] === null);
  if (corners.length > 0) return corners[0];
  return empty[0];
}

/**
 * Daily NVD 5-Letter Word Challenge evaluator with exact duplicate-letter accounting.
 */
export const NVD_DAILY_WORDS = ['NORSE', 'LUNCH', 'CHALK', 'DEBATE'.slice(0, 5), 'STUDY', 'LOCKS', 'BELLS', 'GRAPH'];
export const TODAY_WORD_TARGET = 'NORSE';

export function evaluateWordGuess(guessInput: string, targetInput: string): WordGuessRow {
  const guess = guessInput.toUpperCase().slice(0, 5);
  const target = targetInput.toUpperCase().slice(0, 5);
  const statuses: Array<'correct' | 'present' | 'absent'> = Array(5).fill('absent');
  const remainingTarget: Record<string, number> = {};

  for (let i = 0; i < 5; i++) {
    if (guess[i] === target[i]) {
      statuses[i] = 'correct';
    } else {
      const ch = target[i];
      remainingTarget[ch] = (remainingTarget[ch] || 0) + 1;
    }
  }

  for (let i = 0; i < 5; i++) {
    if (statuses[i] === 'correct') continue;
    const ch = guess[i];
    if ((remainingTarget[ch] || 0) > 0) {
      statuses[i] = 'present';
      remainingTarget[ch] -= 1;
    }
  }

  return { guess, statuses };
}

export function isValidNvnetEmail(email: string): boolean {
  return /^[a-z0-9._-]+@nvnet\.org$/i.test(email.trim());
}

export interface GradeOption {
  value: string;
  label: string;
  shortLabel: string;
}

/**
 * Current NVD graduating classes for the 2026–2027 school year.
 */
export const NVD_GRADE_OPTIONS: GradeOption[] = [
  { value: "'27", label: "Class of '27 · Senior", shortLabel: 'Senior' },
  { value: "'28", label: "Class of '28 · Junior", shortLabel: 'Junior' },
  { value: "'29", label: "Class of '29 · Sophomore", shortLabel: 'Sophomore' },
  { value: "'30", label: "Class of '30 · Freshman", shortLabel: 'Freshman' },
];

export const CLUB_PRESETS = [
  'Debate',
  'Robotics',
  'Mock Trial',
  'Track',
  'Orchestra',
  'SciOly',
  'NHS',
  'Norsemen',
] as const;

export const AVATAR_COLORS = [
  '#3b82f6',
  '#6366f1',
  '#a855f7',
  '#06b6d4',
  '#ec4899',
  '#eab308',
] as const;

export function getGradeLabel(grade: string): string {
  const match = NVD_GRADE_OPTIONS.find((g) => g.value === grade);
  return match ? match.label : `Class of ${grade}`;
}

export function getGradeShortLabel(grade: string): string {
  const match = NVD_GRADE_OPTIONS.find((g) => g.value === grade);
  return match ? match.shortLabel : grade;
}

export function computeInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'NV';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase().slice(0, 4);
}

export function filterProfilesByGrade<T extends { grade: string }>(
  profiles: T[],
  gradeFilter: string
): T[] {
  if (!gradeFilter || gradeFilter === 'all') return profiles;
  return profiles.filter((p) => p.grade === gradeFilter);
}

export function countProfilesByGrade<T extends { grade: string }>(
  profiles: T[]
): Record<string, number> {
  const counts: Record<string, number> = { all: profiles.length };
  for (const p of profiles) {
    counts[p.grade] = (counts[p.grade] || 0) + 1;
  }
  return counts;
}

export function formatAuthErrorMessage(rawError: unknown): string {
  const message =
    rawError instanceof Error ? rawError.message : String(rawError ?? 'Sign-in failed.');
  if (message.includes('auth/unauthorized-domain')) {
    return 'This domain is not authorized for Google Sign-In yet. Add it in Firebase Console → Authentication → Settings → Authorized domains.';
  }
  if (message.includes('auth/popup-blocked')) {
    return 'Your browser blocked the Google sign-in popup. Allow popups for this site and try again.';
  }
  if (message.includes('auth/popup-closed-by-user') || message.includes('auth/cancelled-popup-request')) {
    return 'Sign-in popup was closed before finishing. Click "Sign in with Google" to try again.';
  }
  if (message.includes('auth/network-request-failed')) {
    return 'Network error during sign-in. Check your school Wi-Fi or connection and retry.';
  }
  return message;
}

export const INVITE_CODE_TTL_MS = 24 * 60 * 60 * 1000;
const INVITE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

/**
 * Generates a unique, human-readable single-use verification code (e.g. NVD-7K4M-9P2Q).
 * Uses Web Crypto when available for strong unpredictability.
 */
export function generateVerificationCode(randomBytes?: Uint8Array): string {
  let bytes: Uint8Array;
  if (randomBytes) {
    bytes = randomBytes;
  } else {
    const generated = new Uint8Array(8);
    if (typeof globalThis.crypto !== 'undefined' && globalThis.crypto.getRandomValues) {
      globalThis.crypto.getRandomValues(generated);
    } else {
      for (let i = 0; i < generated.length; i++) {
        generated[i] = Math.floor(Math.random() * 256);
      }
    }
    bytes = generated;
  }
  let chars = '';
  for (let i = 0; i < 8; i++) {
    chars += INVITE_ALPHABET[bytes[i] % INVITE_ALPHABET.length];
  }
  return `NVD-${chars.slice(0, 4)}-${chars.slice(4, 8)}`;
}

export function normalizeVerificationCode(raw: string): string {
  return raw.trim().toUpperCase().replace(/\s+/g, '');
}

export function isValidVerificationCodeFormat(raw: string): boolean {
  const norm = normalizeVerificationCode(raw);
  return /^[A-Z0-9-]{8,24}$/.test(norm) && norm.replace(/-/g, '').length >= 8;
}

export type InviteCodeStatus = 'active' | 'used' | 'expired';

export function getInviteCodeStatus(
  record: { used: boolean; createdAtMs: number; expiresAtMs?: number },
  nowMs: number = Date.now()
): InviteCodeStatus {
  if (record.used) return 'used';
  const effectiveExpiry = record.createdAtMs + INVITE_CODE_TTL_MS;
  if (nowMs >= effectiveExpiry) return 'expired';
  return 'active';
}

export function formatCodeExpiry(expiresAtMs: number, nowMs: number = Date.now()): string {
  const diffMs = expiresAtMs - nowMs;
  if (diffMs <= 0) return 'Expired';
  const totalMinutes = Math.floor(diffMs / 60000);
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  if (hours > 0) {
    return `${hours}h ${minutes}m left`;
  }
  if (minutes > 0) {
    return `${minutes}m left`;
  }
  return 'Less than 1m left';
}

/**
 * Simulated in-school clock starting during Period 3 (10:38 AM) so countdowns
 * and period-synced statuses feel alive regardless of when the preview runs.
 */
export const DEMO_SCHOOL_START_SECONDS = 10 * 3600 + 38 * 60 + 15;
