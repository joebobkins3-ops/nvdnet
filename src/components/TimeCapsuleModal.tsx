import { Clock, Trophy, X } from 'lucide-react';
import type { DailyPoll, GameLeaderboardEntry, Message } from '../types/nvd';
import { computePollPercentages } from '../utils/nvdLogic';

interface TimeCapsuleModalProps {
  messages: Message[];
  poll: DailyPoll;
  leaderboard: GameLeaderboardEntry[];
  onClose: () => void;
}

export function TimeCapsuleModal({
  messages,
  poll,
  leaderboard,
  onClose,
}: TimeCapsuleModalProps) {
  const topSnaps = [...messages]
    .filter((m) => m.kind === 'doodle' || m.kind === 'meme' || m.kind === 'flipbook')
    .map((m) => ({
      ...m,
      totalReactions: m.reactions.reduce((acc, r) => acc + r.count, 0),
    }))
    .sort((a, b) => b.totalReactions - a.totalReactions)
    .slice(0, 3);

  const pollRows = computePollPercentages(poll);
  const topWinner = [...leaderboard].sort((a, b) => b.totalPoints - a.totalPoints)[0];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-4"
      role="dialog"
      aria-modal="true"
      aria-label="End-of-Day Time Capsule"
    >
      <div className="w-full max-w-[660px] rounded-xl border border-slate-200 dark:border-[#2A3245] bg-white dark:bg-[#141824] text-slate-900 dark:text-slate-100 shadow-2xl overflow-hidden flex flex-col max-h-[88vh]">
        <div className="px-5 h-14 flex items-center justify-between border-b border-slate-200 dark:border-[#252C3E] shrink-0">
          <div className="flex items-center gap-2">
            <Clock className="w-4 h-4 text-amber-500" />
            <h2 className="text-[15px] font-bold">2:45 PM Time Capsule · Daily Recap</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Time Capsule"
            className="p-1.5 rounded-md text-slate-500 hover:bg-slate-100 dark:hover:bg-[#212839]"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto pane-scroll p-5 space-y-5">
          {/* Top-reacted doodles & snaps */}
          <section className="space-y-3">
            <h3 className="text-xs font-semibold text-slate-600 dark:text-slate-300">
              Top-Reacted Doodles &amp; Snaps
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {topSnaps.map((snap) => (
                <div
                  key={snap.id}
                  className="rounded-lg border border-slate-200 dark:border-[#262E40] overflow-hidden bg-slate-50 dark:bg-[#191F2E] flex flex-col"
                >
                  <div className="aspect-[4/3] bg-[#121622] overflow-hidden">
                    {snap.doodleDataUrl ? (
                      <img src={snap.doodleDataUrl} alt={snap.text} className="w-full h-full object-cover" />
                    ) : snap.meme?.imageSrc ? (
                      <img src={snap.meme.imageSrc} alt={snap.text} className="w-full h-full object-cover" />
                    ) : snap.flipbookFrames?.[0] ? (
                      <img src={snap.flipbookFrames[0]} alt={snap.text} className="w-full h-full object-cover" />
                    ) : null}
                  </div>
                  <div className="p-2.5 text-xs space-y-0.5">
                    <div className="font-semibold truncate">{snap.senderName}</div>
                    <div className="text-slate-500 dark:text-slate-400 truncate">
                      {snap.text || 'Class snap'}
                    </div>
                    <div className="font-mono text-[11px] text-amber-600 dark:text-amber-400 tabular-nums pt-0.5">
                      {snap.totalReactions} reactions
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </section>

          {/* Daily poll snapshot */}
          <section className="pt-4 border-t border-slate-200 dark:border-[#252C3E] space-y-2.5">
            <h3 className="text-xs font-semibold text-slate-600 dark:text-slate-300">
              Daily Poll Results · {poll.question}
            </h3>
            <div className="space-y-2">
              {pollRows.map((opt) => (
                <div key={opt.id} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium">{opt.label}</span>
                    <span className="font-mono tabular-nums text-slate-500 dark:text-slate-400">
                      {opt.pct}% · {opt.votes}
                    </span>
                  </div>
                  <div className="h-2 rounded-full bg-slate-100 dark:bg-[#22293A] overflow-hidden">
                    <div className="h-full rounded-full bg-blue-600" style={{ width: `${opt.pct}%` }} />
                  </div>
                </div>
              ))}
            </div>
          </section>

          {/* Game champion */}
          {topWinner && (
            <section className="pt-4 border-t border-slate-200 dark:border-[#252C3E] flex items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-lg bg-amber-400/20 text-amber-500 flex items-center justify-center shrink-0">
                  <Trophy className="w-5 h-5" />
                </div>
                <div>
                  <div className="text-xs text-slate-500 dark:text-slate-400">Passing-Time Arcade Leader</div>
                  <div className="text-sm font-bold">
                    {topWinner.name} · {topWinner.flair}
                  </div>
                </div>
              </div>
              <div className="text-right font-mono tabular-nums">
                <div className="text-lg font-bold text-amber-600 dark:text-amber-400">
                  {topWinner.totalPoints} pts
                </div>
                <div className="text-[11px] text-slate-500 dark:text-slate-400">
                  {topWinner.wordStreak}d word streak
                </div>
              </div>
            </section>
          )}
        </div>
      </div>
    </div>
  );
}
