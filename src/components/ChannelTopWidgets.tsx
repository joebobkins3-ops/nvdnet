import { CalendarClock, HelpCircle } from 'lucide-react';
import type { Channel } from '../types/nvd';

interface ChannelTopWidgetsProps {
  channel: Channel;
  onVoteSos: (channelId: string, vote: 'yes' | 'no' | 'unsure') => void;
}

export function ChannelTopWidgets({ channel, onVoteSos }: ChannelTopWidgetsProps) {
  if (!channel.sosVote && !channel.quiz) return null;

  const sos = channel.sosVote;
  const total = sos ? sos.yesCount + sos.noCount + sos.unsureCount : 0;
  const pct = (n: number) => (total === 0 ? 0 : Math.round((n / total) * 100));

  return (
    <div className="px-5 py-2.5 border-b border-slate-200 dark:border-[#232938] bg-slate-50/80 dark:bg-[#131722] flex flex-wrap items-center justify-between gap-3 shrink-0">
      {sos && (
        <div className="flex items-center gap-3 flex-wrap min-w-0">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-800 dark:text-slate-200 whitespace-nowrap">
            <HelpCircle className="w-3.5 h-3.5 text-amber-500 shrink-0" />
            <span>{sos.question}</span>
          </div>
          <div className="flex items-center gap-1.5" role="group" aria-label="Homework SOS vote">
            {(
              [
                { key: 'yes', label: 'Yes', count: sos.yesCount },
                { key: 'no', label: 'No', count: sos.noCount },
                { key: 'unsure', label: 'Not sure', count: sos.unsureCount },
              ] as const
            ).map((opt) => {
              const active = sos.userVote === opt.key;
              return (
                <button
                  key={opt.key}
                  type="button"
                  onClick={() => onVoteSos(channel.id, opt.key)}
                  className={`px-2.5 py-1 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 tabular-nums border ${
                    active
                      ? 'bg-blue-600 border-blue-600 text-white'
                      : 'bg-white dark:bg-[#1A202E] border-slate-200 dark:border-[#2A3245] text-slate-700 dark:text-slate-200 hover:border-slate-300 dark:hover:border-[#3A455E]'
                  }`}
                >
                  {opt.label} · {pct(opt.count)}%
                </button>
              );
            })}
          </div>
        </div>
      )}

      {channel.quiz && (
        <div className="flex items-center gap-2 text-xs text-slate-700 dark:text-slate-300 whitespace-nowrap shrink-0">
          <CalendarClock className="w-3.5 h-3.5 text-blue-500 shrink-0" />
          <span className="font-semibold text-slate-900 dark:text-slate-100">
            {channel.quiz.title}
          </span>
          <span aria-hidden="true" className="text-slate-400">·</span>
          <span className="font-mono text-amber-600 dark:text-amber-400 font-semibold tabular-nums">
            {channel.quiz.daysLeft}d left
          </span>
        </div>
      )}
    </div>
  );
}
