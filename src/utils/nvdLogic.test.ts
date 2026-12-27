import test from 'node:test';
import assert from 'node:assert/strict';
import {
  checkTicTacToeWinner,
  clampVibeCheck,
  computeBellSnapshot,
  computeInitials,
  computePollPercentages,
  countProfilesByGrade,
  evaluateWordGuess,
  filterProfilesByGrade,
  formatAuthErrorMessage,
  formatCodeExpiry,
  formatCountdown,
  generateVerificationCode,
  getGradeShortLabel,
  getInviteCodeStatus,
  INVITE_CODE_TTL_MS,
  isValidNvnetEmail,
  isValidVerificationCodeFormat,
  normalizeVerificationCode,
  pickTicTacToeBotMove,
} from './nvdLogic';

test('computeBellSnapshot identifies active period and countdown accurately', () => {
  // 10:38 AM (638 min) on A Day is inside Per 3 (602..658 -> 10:02..10:58)
  const snap = computeBellSnapshot('A', 638 * 60);
  assert.equal(snap.status, 'in-period');
  assert.equal(snap.currentBlock?.period, 'Per 3');
  assert.equal(snap.nextBlock?.period, 'Lunch');
  assert.equal(snap.secondsRemaining, 20 * 60);
});

test('computeBellSnapshot identifies passing period correctly', () => {
  // 9:59 AM (599 min) on A Day is passing between Per 2 (ends 597) and Per 3 (starts 602)
  const snap = computeBellSnapshot('A', 599 * 60);
  assert.equal(snap.status, 'passing');
  assert.equal(snap.nextBlock?.period, 'Per 3');
  assert.equal(snap.secondsRemaining, 3 * 60);
});

test('formatCountdown formats mm:ss and hh:mm:ss cleanly', () => {
  assert.equal(formatCountdown(65), '01:05');
  assert.equal(formatCountdown(3661), '1:01:01');
  assert.equal(formatCountdown(-10), '00:00');
});

test('clampVibeCheck enforces 5-word maximum', () => {
  assert.equal(
    clampVibeCheck('Locked in for AP Calc today definitely'),
    'Locked in for AP Calc'
  );
  assert.equal(clampVibeCheck('  Study  mode  '), 'Study mode');
});

test('computePollPercentages computes accurate shares and handles zero votes', () => {
  const zero = computePollPercentages({
    id: 'p1',
    question: 'Test',
    closesLabel: '2:45 PM',
    userOptionId: null,
    options: [
      { id: 'a', label: 'A', votes: 0 },
      { id: 'b', label: 'B', votes: 0 },
    ],
  });
  assert.deepEqual(
    zero.map((o) => o.pct),
    [0, 0]
  );

  const live = computePollPercentages({
    id: 'p2',
    question: 'Test',
    closesLabel: '2:45 PM',
    userOptionId: 'a',
    options: [
      { id: 'a', label: 'A', votes: 3 },
      { id: 'b', label: 'B', votes: 1 },
    ],
  });
  assert.deepEqual(
    live.map((o) => o.pct),
    [75, 25]
  );
});

test('Tic-Tac-Toe detects wins, draws, and blocks threats', () => {
  const win = checkTicTacToeWinner(['X', 'X', 'X', 'O', 'O', null, null, null, null]);
  assert.equal(win.winner, 'X');
  assert.deepEqual(win.line, [0, 1, 2]);

  const draw = checkTicTacToeWinner(['X', 'O', 'X', 'X', 'O', 'O', 'O', 'X', 'X']);
  assert.equal(draw.winner, 'draw');

  // Bot must block X from completing row 0
  const move = pickTicTacToeBotMove(['X', 'X', null, null, 'O', null, null, null, null]);
  assert.equal(move, 2);
});

test('evaluateWordGuess handles duplicate letters accurately', () => {
  const row = evaluateWordGuess('NONCE', 'NORSE');
  assert.deepEqual(row.statuses, ['correct', 'correct', 'absent', 'absent', 'correct']);

  const exact = evaluateWordGuess('norse', 'NORSE');
  assert.deepEqual(exact.statuses, ['correct', 'correct', 'correct', 'correct', 'correct']);
});

test('isValidNvnetEmail validates @nvnet.org school domain', () => {
  assert.equal(isValidNvnetEmail('maya.lin@nvnet.org'), true);
  assert.equal(isValidNvnetEmail('student@gmail.com'), false);
});

test('grade filtering and counting separate classmates by graduation year', () => {
  const sample = [
    { id: '1', grade: "'28" },
    { id: '2', grade: "'27" },
    { id: '3', grade: "'28" },
    { id: '4', grade: "'29" },
  ];
  assert.equal(filterProfilesByGrade(sample, "'28").length, 2);
  assert.equal(filterProfilesByGrade(sample, "'30").length, 0);
  assert.equal(filterProfilesByGrade(sample, 'all').length, 4);

  const counts = countProfilesByGrade(sample);
  assert.equal(counts.all, 4);
  assert.equal(counts["'28"], 2);
  assert.equal(counts["'27"], 1);
  assert.equal(counts["'29"], 1);
  assert.equal(getGradeShortLabel("'28"), 'Junior');
});

test('computeInitials and formatAuthErrorMessage handle edge cases cleanly', () => {
  assert.equal(computeInitials('Maya Lin'), 'ML');
  assert.equal(computeInitials('David'), 'DA');
  assert.equal(computeInitials('   '), 'NV');

  assert.match(
    formatAuthErrorMessage(new Error('Firebase: Error (auth/unauthorized-domain).')),
    /Authorized domains/
  );
  assert.match(
    formatAuthErrorMessage(new Error('Firebase: Error (auth/popup-blocked).')),
    /blocked/
  );
});

test('generateVerificationCode produces unique well-formatted codes', () => {
  const seen = new Set<string>();
  for (let i = 0; i < 100; i++) {
    const code = generateVerificationCode();
    assert.match(code, /^NVD-[A-HJ-NP-Z2-9]{4}-[A-HJ-NP-Z2-9]{4}$/);
    seen.add(code);
  }
  assert.equal(seen.size, 100);
});

test('verification code normalization and format validation work cleanly', () => {
  assert.equal(normalizeVerificationCode('  nvd-7k4m-9p2q  '), 'NVD-7K4M-9P2Q');
  assert.equal(isValidVerificationCodeFormat('nvd-7k4m-9p2q'), true);
  assert.equal(isValidVerificationCodeFormat('abc'), false);
  assert.equal(isValidVerificationCodeFormat('NVD_INVALID!'), false);
});

test('getInviteCodeStatus enforces single-use and exact 24-hour expiry', () => {
  const created = 1_000_000;
  assert.equal(getInviteCodeStatus({ used: false, createdAtMs: created }, created + 1000), 'active');
  assert.equal(
    getInviteCodeStatus({ used: false, createdAtMs: created }, created + INVITE_CODE_TTL_MS - 1),
    'active'
  );
  assert.equal(
    getInviteCodeStatus({ used: false, createdAtMs: created }, created + INVITE_CODE_TTL_MS),
    'expired'
  );
  assert.equal(getInviteCodeStatus({ used: true, createdAtMs: created }, created + 1000), 'used');

  assert.equal(formatCodeExpiry(created + INVITE_CODE_TTL_MS, created + 30 * 60000), '23h 30m left');
  assert.equal(formatCodeExpiry(created + 15 * 60000, created), '15m left');
  assert.equal(formatCodeExpiry(created - 1000, created), 'Expired');
});
