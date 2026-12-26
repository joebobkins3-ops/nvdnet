import { useState } from 'react';
import { Gamepad2, RotateCcw, Trophy, X } from 'lucide-react';
import type { GameLeaderboardEntry, WordGuessRow } from '../types/nvd';
import {
  TODAY_WORD_TARGET,
  checkTicTacToeWinner,
  evaluateWordGuess,
  pickTicTacToeBotMove,
  type TicTacToeCell,
} from '../utils/nvdLogic';

interface MiniGamesModalProps {
  leaderboard: GameLeaderboardEntry[];
  ticTacToeScore: { wins: number; losses: number; draws: number };
  wordleGuesses: WordGuessRow[];
  wordleSolved: boolean;
  onTicTacToeFinish: (result: 'win' | 'loss' | 'draw') => void;
  onSubmitWordGuess: (row: WordGuessRow, solved: boolean) => void;
  onClose: () => void;
}

type GameTab = 'ttt' | 'wordle' | 'more' | 'leaderboard';

const KB_ROWS = ['QWERTYUIOP', 'ASDFGHJKL', 'ZXCVBNM'];

export function MiniGamesModal({
  leaderboard,
  ticTacToeScore,
  wordleGuesses,
  wordleSolved,
  onTicTacToeFinish,
  onSubmitWordGuess,
  onClose,
}: MiniGamesModalProps) {
  const [tab, setTab] = useState<GameTab>('ttt');

  // Tic-Tac-Toe state
  const [board, setBoard] = useState<TicTacToeCell[]>(Array(9).fill(null));
  const [tttStatus, setTttStatus] = useState<'playing' | 'X' | 'O' | 'draw'>('playing');
  const [winLine, setWinLine] = useState<number[]>([]);

  // Word Challenge state
  const [draftWord, setDraftWord] = useState('');
  const [wordError, setWordError] = useState('');

  const handleCellClick = (idx: number) => {
    if (board[idx] !== null || tttStatus !== 'playing') return;
    const next = [...board];
    next[idx] = 'X';
    const check = checkTicTacToeWinner(next);
    if (check.winner) {
      setBoard(next);
      setTttStatus(check.winner);
      setWinLine(check.line);
      onTicTacToeFinish(check.winner === 'X' ? 'win' : 'draw');
      return;
    }

    const botIdx = pickTicTacToeBotMove(next);
    if (botIdx >= 0) next[botIdx] = 'O';
    const botCheck = checkTicTacToeWinner(next);
    setBoard(next);
    if (botCheck.winner) {
      setTttStatus(botCheck.winner);
      setWinLine(botCheck.line);
      onTicTacToeFinish(botCheck.winner === 'O' ? 'loss' : 'draw');
    }
  };

  const resetTtt = () => {
    setBoard(Array(9).fill(null));
    setTttStatus('playing');
    setWinLine([]);
  };

  const submitWord = () => {
    if (wordleSolved || wordleGuesses.length >= 6) return;
    const cleaned = draftWord.trim().toUpperCase();
    if (!/^[A-Z]{5}$/.test(cleaned)) {
      setWordError('Enter exactly 5 letters.');
      return;
    }
    setWordError('');
    const row = evaluateWordGuess(cleaned, TODAY_WORD_TARGET);
    const solved = cleaned === TODAY_WORD_TARGET;
    onSubmitWordGuess(row, solved);
    setDraftWord('');
  };

  const letterStateMap: Record<string, 'correct' | 'present' | 'absent'> = {};
  for (const row of wordleGuesses) {
    row.guess.split('').forEach((ch, idx) => {
      const st = row.statuses[idx];
      if (st === 'correct') letterStateMap[ch] = 'correct';
      else if (st === 'present' && letterStateMap[ch] !== 'correct') letterStateMap[ch] = 'present';
      else if (!letterStateMap[ch]) letterStateMap[ch] = 'absent';
    });
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-4"
      role="dialog"
      aria-modal="true"
      aria-label="NVD Mini-Games"
    >
      <div className="w-full max-w-[680px] rounded-xl border border-slate-200 dark:border-[#2A3245] bg-white dark:bg-[#141824] text-slate-900 dark:text-slate-100 shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        <div className="px-5 h-14 flex items-center justify-between border-b border-slate-200 dark:border-[#252C3E] shrink-0">
          <div className="flex items-center gap-2">
            <Gamepad2 className="w-4 h-4 text-amber-500" />
            <h2 className="text-[15px] font-bold">Passing-Time Arcade</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Mini-Games"
            className="p-1.5 rounded-md text-slate-500 hover:bg-slate-100 dark:hover:bg-[#212839]"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="px-5 py-2.5 border-b border-slate-200 dark:border-[#252C3E] flex items-center gap-1.5 overflow-x-auto shrink-0">
          {(
            [
              { id: 'ttt', label: 'Tic-Tac-Toe' },
              { id: 'wordle', label: 'Daily 5-Letter Word' },
              { id: 'more', label: 'Chess & Connect 4' },
              { id: 'leaderboard', label: 'Leaderboard' },
            ] as Array<{ id: GameTab; label: string }>
          ).map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              className={`px-3 py-1.5 rounded-md text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
                tab === item.id
                  ? 'bg-blue-600 text-white'
                  : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-[#1E2536]'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>

        <div className="flex-1 overflow-y-auto pane-scroll p-5">
          {tab === 'ttt' && (
            <div className="flex flex-col items-center gap-4">
              <div className="w-full max-w-[300px] flex items-center justify-between text-xs font-mono tabular-nums text-slate-600 dark:text-slate-300">
                <span>Wins: {ticTacToeScore.wins}</span>
                <span>Draws: {ticTacToeScore.draws}</span>
                <span>Losses: {ticTacToeScore.losses}</span>
              </div>
              <div className="grid grid-cols-3 gap-2 w-full max-w-[260px]" role="grid" aria-label="Tic-Tac-Toe board">
                {board.map((cell, idx) => {
                  const isWin = winLine.includes(idx);
                  return (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => handleCellClick(idx)}
                      aria-label={`Square ${idx + 1}${cell ? ` ${cell}` : ' empty'}`}
                      className={`aspect-square rounded-lg border text-3xl font-bold font-mono flex items-center justify-center transition-colors ${
                        isWin
                          ? 'bg-amber-400/25 border-amber-400 text-amber-500'
                          : 'bg-slate-50 dark:bg-[#1A202E] border-slate-200 dark:border-[#2C3548] hover:border-blue-400'
                      } ${cell === 'X' ? 'text-blue-500' : cell === 'O' ? 'text-violet-400' : ''}`}
                    >
                      {cell}
                    </button>
                  );
                })}
              </div>
              <div className="flex items-center gap-3">
                <span className="text-sm font-semibold">
                  {tttStatus === 'playing'
                    ? 'Your turn (X)'
                    : tttStatus === 'X'
                    ? 'You win!'
                    : tttStatus === 'O'
                    ? 'Bot wins — rematch?'
                    : 'Draw game'}
                </span>
                <button
                  type="button"
                  onClick={resetTtt}
                  className="px-3 py-1.5 rounded-md border border-slate-200 dark:border-[#2C3548] text-xs font-medium inline-flex items-center gap-1 hover:bg-slate-100 dark:hover:bg-[#1E2536]"
                >
                  <RotateCcw className="w-3.5 h-3.5" /> New Game
                </button>
              </div>
            </div>
          )}

          {tab === 'wordle' && (
            <div className="flex flex-col items-center gap-4">
              <div className="text-center">
                <h3 className="text-sm font-semibold">Daily NVD 5-Letter Challenge</h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  Hint: Demarest school mascot spirit word · {6 - wordleGuesses.length} tries left
                </p>
              </div>

              <div className="space-y-1.5">
                {Array.from({ length: 6 }).map((_, rowIdx) => {
                  const submitted = wordleGuesses[rowIdx];
                  const isCurrent = rowIdx === wordleGuesses.length && !wordleSolved;
                  return (
                    <div key={rowIdx} className="grid grid-cols-5 gap-1.5">
                      {Array.from({ length: 5 }).map((__, colIdx) => {
                        const letter = submitted
                          ? submitted.guess[colIdx]
                          : isCurrent
                          ? draftWord[colIdx] || ''
                          : '';
                        const st = submitted?.statuses[colIdx];
                        const cls =
                          st === 'correct'
                            ? 'bg-emerald-600 border-emerald-600 text-white'
                            : st === 'present'
                            ? 'bg-amber-500 border-amber-500 text-slate-950'
                            : st === 'absent'
                            ? 'bg-slate-300 dark:bg-[#272F41] border-slate-300 dark:border-[#272F41] text-slate-700 dark:text-slate-300'
                            : 'bg-slate-50 dark:bg-[#1A202E] border-slate-300 dark:border-[#2C3548]';
                        return (
                          <div
                            key={colIdx}
                            className={`w-11 h-11 rounded-md border flex items-center justify-center font-mono text-lg font-bold ${cls}`}
                          >
                            {letter}
                          </div>
                        );
                      })}
                    </div>
                  );
                })}
              </div>

              {wordleSolved ? (
                <div className="text-sm font-semibold text-emerald-600 dark:text-emerald-400">
                  Solved in {wordleGuesses.length}/6 tries — NORSE!
                </div>
              ) : wordleGuesses.length >= 6 ? (
                <div className="text-sm font-semibold text-amber-600 dark:text-amber-400">
                  Answer was {TODAY_WORD_TARGET}. Reset tomorrow!
                </div>
              ) : (
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    submitWord();
                  }}
                  className="flex items-center gap-2"
                >
                  <input
                    type="text"
                    value={draftWord}
                    maxLength={5}
                    onChange={(e) => setDraftWord(e.target.value.toUpperCase().replace(/[^A-Z]/g, ''))}
                    placeholder="Type 5 letters"
                    aria-label="5-letter word guess"
                    className="w-40 px-3 py-1.5 rounded-md font-mono uppercase tracking-widest text-sm bg-slate-50 dark:bg-[#1A202E] border border-slate-300 dark:border-[#2C3548] focus:outline-none focus:ring-2 focus:ring-blue-500/40"
                  />
                  <button
                    type="submit"
                    className="px-3.5 py-1.5 rounded-md bg-blue-600 text-white text-xs font-semibold hover:bg-blue-500"
                  >
                    Guess
                  </button>
                </form>
              )}
              {wordError && <p className="text-xs text-red-500">{wordError}</p>}

              <div className="space-y-1">
                {KB_ROWS.map((row) => (
                  <div key={row} className="flex justify-center gap-1">
                    {row.split('').map((ch) => {
                      const st = letterStateMap[ch];
                      const cls =
                        st === 'correct'
                          ? 'bg-emerald-600 text-white'
                          : st === 'present'
                          ? 'bg-amber-500 text-slate-950'
                          : st === 'absent'
                          ? 'bg-slate-300 dark:bg-[#242B3C] text-slate-500'
                          : 'bg-slate-100 dark:bg-[#1D2434] text-slate-800 dark:text-slate-200';
                      return (
                        <button
                          key={ch}
                          type="button"
                          onClick={() => {
                            if (!wordleSolved && draftWord.length < 5) {
                              setDraftWord((w) => (w + ch).slice(0, 5));
                            }
                          }}
                          className={`w-7 h-8 rounded text-[11px] font-mono font-semibold ${cls}`}
                        >
                          {ch}
                        </button>
                      );
                    })}
                  </div>
                ))}
              </div>
            </div>
          )}

          {tab === 'more' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="rounded-lg border border-slate-200 dark:border-[#283044] p-4 bg-slate-50 dark:bg-[#181E2C] space-y-2">
                <div className="text-sm font-semibold">Blitz Chess (Preview)</div>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  3-minute unit lunch matches wired for future Firestore real-time move sync.
                </p>
                <div className="grid grid-cols-4 w-28 h-28 rounded overflow-hidden border border-slate-300 dark:border-[#2C3548] mt-2">
                  {Array.from({ length: 16 }).map((_, i) => {
                    const dark = (Math.floor(i / 4) + (i % 4)) % 2 === 1;
                    return <div key={i} className={dark ? 'bg-slate-700' : 'bg-slate-200'} />;
                  })}
                </div>
                <div className="text-[11px] text-amber-600 dark:text-amber-400 font-medium pt-1">
                  Arriving with live @nvnet.org lobbies
                </div>
              </div>

              <div className="rounded-lg border border-slate-200 dark:border-[#283044] p-4 bg-slate-50 dark:bg-[#181E2C] space-y-2">
                <div className="text-sm font-semibold">Connect 4 (Preview)</div>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Quick passing-time blue vs. gold drops right inside any squad thread.
                </p>
                <div className="grid grid-cols-4 gap-1.5 w-32 p-2 rounded bg-blue-700 mt-2">
                  {Array.from({ length: 12 }).map((_, i) => (
                    <div
                      key={i}
                      className={`w-5 h-5 rounded-full ${
                        i === 9 || i === 10
                          ? 'bg-amber-400'
                          : i === 6 || i === 11
                          ? 'bg-rose-400'
                          : 'bg-slate-900/70'
                      }`}
                    />
                  ))}
                </div>
                <div className="text-[11px] text-amber-600 dark:text-amber-400 font-medium pt-1">
                  Arriving with live @nvnet.org lobbies
                </div>
              </div>
            </div>
          )}

          {tab === 'leaderboard' && (
            <div className="space-y-3">
              <div className="flex items-center gap-2 text-xs font-semibold text-slate-600 dark:text-slate-300">
                <Trophy className="w-4 h-4 text-amber-500" />
                <span>Squad Leaderboard (This Week)</span>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-slate-200 dark:border-[#252C3E] text-[11px] text-slate-500 dark:text-slate-400">
                      <th className="py-2 pr-3 font-medium">Student</th>
                      <th className="py-2 px-2 font-medium text-right">TTT Wins</th>
                      <th className="py-2 px-2 font-medium text-right">Word Streak</th>
                      <th className="py-2 pl-2 font-medium text-right">Points</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200/70 dark:divide-[#232A3B] text-xs">
                    {[...leaderboard]
                      .sort((a, b) => b.totalPoints - a.totalPoints)
                      .map((entry, idx) => (
                        <tr key={entry.id} className={entry.id === 'me' ? 'bg-blue-500/8' : ''}>
                          <td className="py-2.5 pr-3">
                            <span className="font-mono text-slate-400 mr-2 tabular-nums">
                              {idx + 1}.
                            </span>
                            <span className="font-semibold">{entry.name}</span>
                            <span className="text-slate-500 dark:text-slate-400 ml-1.5">
                              {entry.flair}
                            </span>
                          </td>
                          <td className="py-2.5 px-2 text-right font-mono tabular-nums">
                            {entry.ticTacToeWins}
                          </td>
                          <td className="py-2.5 px-2 text-right font-mono tabular-nums">
                            {entry.wordStreak}d
                          </td>
                          <td className="py-2.5 pl-2 text-right font-mono font-semibold text-amber-600 dark:text-amber-400 tabular-nums">
                            {entry.totalPoints}
                          </td>
                        </tr>
                      ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
