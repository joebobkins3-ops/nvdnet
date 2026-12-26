import { useEffect, useState } from 'react';
import {
  BarChart3,
  Clock,
  MapPin,
  Pause,
  Play,
  RotateCcw,
  Timer,
  X,
} from 'lucide-react';
import type { DailyPoll, LunchLocation, RotatingDay, StudentProfile } from '../types/nvd';
import {
  computeBellSnapshot,
  computePollPercentages,
  formatCountdown,
  formatMinutesToClock,
} from '../utils/nvdLogic';

interface RightRailProps {
  rotatingDay: RotatingDay;
  schoolSeconds: number;
  onChangeDay: (day: RotatingDay) => void;
  currentUser: StudentProfile;
  friends: StudentProfile[];
  onSetLunchLocation: (loc: LunchLocation) => void;
  poll: DailyPoll;
  onVotePoll: (optionId: string) => void;
  onClose: () => void;
}

const LUNCH_LOCATIONS: LunchLocation[] = [
  'Commons',
  'Gym',
  'Library',
  'Outside Courtyard',
  'Club Meeting',
  'Extra Help',
];

export function RightRail({
  rotatingDay,
  schoolSeconds,
  onChangeDay,
  currentUser,
  friends,
  onSetLunchLocation,
  poll,
  onVotePoll,
  onClose,
}: RightRailProps) {
  const bell = computeBellSnapshot(rotatingDay, schoolSeconds);
  const pollRows = computePollPercentages(poll);
  const totalVotes = poll.options.reduce((sum, o) => sum + o.votes, 0);

  // Pomodoro "Lock-In" Timer (25m focus / 5m break)
  const [pomoMode, setPomoMode] = useState<'focus' | 'break'>('focus');
  const [pomoRemaining, setPomoRemaining] = useState(25 * 60);
  const [pomoRunning, setPomoRunning] = useState(false);

  useEffect(() => {
    if (!pomoRunning) return;
    const id = window.setInterval(() => {
      setPomoRemaining((prev) => {
        if (prev <= 1) {
          const nextMode = pomoMode === 'focus' ? 'break' : 'focus';
          setPomoMode(nextMode);
          setPomoRunning(false);
          return nextMode === 'focus' ? 25 * 60 : 5 * 60;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [pomoRunning, pomoMode]);

  const switchPomoMode = (mode: 'focus' | 'break') => {
    setPomoRunning(false);
    setPomoMode(mode);
    setPomoRemaining(mode === 'focus' ? 25 * 60 : 5 * 60);
  };

  return (
    <aside
      aria-label="My Day utility rail"
      className="w-[300px] shrink-0 h-full flex flex-col border-l border-slate-200 dark:border-[#232938] bg-[#F1F3F7] dark:bg-[#11151E] text-slate-900 dark:text-slate-100"
    >
      {/* Header */}
      <div className="px-4 h-14 flex items-center justify-between border-b border-slate-200 dark:border-[#232938] shrink-0">
        <div className="flex items-center gap-2">
          <Clock className="w-4 h-4 text-blue-500" />
          <h2 className="text-sm font-semibold">My Day</h2>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Collapse My Day panel"
          className="p-1.5 rounded-md text-slate-500 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-200/70 dark:hover:bg-[#1D2433] transition-colors"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      <div className="flex-1 overflow-y-auto pane-scroll p-4 space-y-5">
        {/* A-D Rotating Day Bell Countdown */}
        <section className="space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-xs font-semibold text-slate-600 dark:text-slate-300">
              Bell Countdown
            </h3>
            <div className="flex items-center gap-0.5 p-0.5 rounded-md bg-slate-200/80 dark:bg-[#191F2C]" role="group" aria-label="Select rotating day">
              {(['A', 'B', 'C', 'D'] as RotatingDay[]).map((day) => (
                <button
                  key={day}
                  type="button"
                  onClick={() => onChangeDay(day)}
                  className={`px-2 py-0.5 text-[11px] font-mono font-semibold rounded transition-colors ${
                    rotatingDay === day
                      ? 'bg-white dark:bg-[#283247] text-blue-600 dark:text-blue-300 shadow-xs'
                      : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
                  }`}
                >
                  {day}
                </button>
              ))}
            </div>
          </div>

          <div className="rounded-lg p-3.5 bg-white dark:bg-[#171C28] border border-slate-200 dark:border-[#262E40]">
            <div className="flex items-baseline justify-between gap-2">
              <span className="font-mono text-3xl font-semibold tracking-tight tabular-nums text-slate-900 dark:text-white">
                {formatCountdown(bell.secondsRemaining)}
              </span>
              <span className="text-xs font-medium text-amber-600 dark:text-amber-400 whitespace-nowrap">
                {rotatingDay} Day
              </span>
            </div>
            <div className="mt-1 text-xs font-medium text-slate-700 dark:text-slate-200">
              {bell.statusText}
            </div>
            <div className="mt-2.5 h-1.5 w-full rounded-full bg-slate-100 dark:bg-[#232A3B] overflow-hidden">
              <div
                className="h-full bg-blue-600 dark:bg-blue-500 rounded-full transition-all duration-300"
                style={{ width: `${bell.progressPct}%` }}
              />
            </div>
            {bell.nextBlock && (
              <div className="mt-2 text-[11px] text-slate-500 dark:text-slate-400 flex items-center justify-between gap-2">
                <span className="truncate">Next: {bell.nextBlock.label}</span>
                <span className="font-mono tabular-nums shrink-0">
                  {formatMinutesToClock(bell.nextBlock.startMinutes)}
                </span>
              </div>
            )}
          </div>
        </section>

        {/* Unit Lunch Radar */}
        <section className="space-y-2.5 pt-4 border-t border-slate-200 dark:border-[#232938]">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-semibold text-slate-600 dark:text-slate-300 flex items-center gap-1.5">
              <MapPin className="w-3.5 h-3.5 text-violet-500" />
              Unit Lunch Radar
            </h3>
            <span className="text-[11px] text-slate-500 dark:text-slate-400">10:58 AM</span>
          </div>

          <div className="grid grid-cols-2 gap-1.5">
            {LUNCH_LOCATIONS.map((loc) => {
              const isSelected = currentUser.lunchLocation === loc;
              const friendsHere = friends.filter((f) => f.lunchLocation === loc).length;
              return (
                <button
                  key={loc}
                  type="button"
                  onClick={() => onSetLunchLocation(loc)}
                  className={`px-2.5 py-2 rounded-md text-left border transition-colors ${
                    isSelected
                      ? 'bg-violet-600/90 dark:bg-violet-500/25 border-violet-600 dark:border-violet-400/70 text-white dark:text-violet-100'
                      : 'bg-white dark:bg-[#171C28] border-slate-200 dark:border-[#262E40] text-slate-700 dark:text-slate-200 hover:border-slate-300 dark:hover:border-[#394359]'
                  }`}
                >
                  <div className="text-xs font-medium truncate leading-tight">{loc}</div>
                  <div
                    className={`text-[11px] mt-0.5 tabular-nums ${
                      isSelected ? 'text-violet-100 dark:text-violet-200/85' : 'text-slate-500 dark:text-slate-400'
                    }`}
                  >
                    {friendsHere + (isSelected ? 1 : 0)} going
                  </div>
                </button>
              );
            })}
          </div>
        </section>

        {/* Daily School-Wide Poll */}
        <section className="space-y-2.5 pt-4 border-t border-slate-200 dark:border-[#232938]">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-xs font-semibold text-slate-600 dark:text-slate-300 flex items-center gap-1.5">
              <BarChart3 className="w-3.5 h-3.5 text-amber-500" />
              Daily NVD Poll
            </h3>
            <span className="text-[11px] text-slate-500 dark:text-slate-400 font-mono tabular-nums">
              {totalVotes} votes
            </span>
          </div>
          <p className="text-xs font-medium text-slate-800 dark:text-slate-100 leading-snug">
            {poll.question}
          </p>
          <div className="space-y-1.5">
            {pollRows.map((opt) => {
              const selected = poll.userOptionId === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => onVotePoll(opt.id)}
                  className={`w-full relative overflow-hidden rounded-md px-2.5 py-2 text-left border transition-colors ${
                    selected
                      ? 'border-blue-500 bg-blue-50/70 dark:bg-blue-950/35'
                      : 'border-slate-200 dark:border-[#262E40] bg-white dark:bg-[#171C28] hover:border-slate-300 dark:hover:border-[#394359]'
                  }`}
                >
                  <div
                    className={`absolute inset-y-0 left-0 transition-all duration-300 ${
                      selected
                        ? 'bg-blue-500/20 dark:bg-blue-500/25'
                        : 'bg-slate-100 dark:bg-[#22293A]'
                    }`}
                    style={{ width: `${opt.pct}%` }}
                  />
                  <div className="relative flex items-center justify-between gap-2 text-xs">
                    <span className="font-medium text-slate-800 dark:text-slate-100 truncate">
                      {opt.label}
                    </span>
                    <span className="font-mono font-semibold tabular-nums text-slate-700 dark:text-slate-200 shrink-0">
                      {opt.pct}%
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        </section>

        {/* Pomodoro "Lock-In" Timer */}
        <section className="space-y-2.5 pt-4 border-t border-slate-200 dark:border-[#232938]">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-semibold text-slate-600 dark:text-slate-300 flex items-center gap-1.5">
              <Timer className="w-3.5 h-3.5 text-emerald-500" />
              Lock-In Timer
            </h3>
            <div className="flex items-center gap-1 p-0.5 rounded-md bg-slate-200/80 dark:bg-[#191F2C]">
              <button
                type="button"
                onClick={() => switchPomoMode('focus')}
                className={`px-2 py-0.5 text-[11px] font-medium rounded transition-colors ${
                  pomoMode === 'focus'
                    ? 'bg-white dark:bg-[#283247] text-slate-900 dark:text-white'
                    : 'text-slate-500 dark:text-slate-400'
                }`}
              >
                25m
              </button>
              <button
                type="button"
                onClick={() => switchPomoMode('break')}
                className={`px-2 py-0.5 text-[11px] font-medium rounded transition-colors ${
                  pomoMode === 'break'
                    ? 'bg-white dark:bg-[#283247] text-slate-900 dark:text-white'
                    : 'text-slate-500 dark:text-slate-400'
                }`}
              >
                5m
              </button>
            </div>
          </div>

          <div className="rounded-lg p-3 bg-white dark:bg-[#171C28] border border-slate-200 dark:border-[#262E40] flex items-center justify-between gap-2">
            <div>
              <div className="font-mono text-2xl font-semibold tabular-nums text-slate-900 dark:text-white leading-none">
                {formatCountdown(pomoRemaining)}
              </div>
              <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">
                {pomoMode === 'focus' ? 'Deep study session' : 'Short break'}
              </div>
            </div>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setPomoRunning((r) => !r)}
                aria-label={pomoRunning ? 'Pause timer' : 'Start timer'}
                className="px-3 py-1.5 rounded-md bg-blue-600 text-white text-xs font-semibold hover:bg-blue-500 transition-colors inline-flex items-center gap-1 whitespace-nowrap"
              >
                {pomoRunning ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                {pomoRunning ? 'Pause' : 'Start'}
              </button>
              <button
                type="button"
                onClick={() => switchPomoMode(pomoMode)}
                aria-label="Reset timer"
                className="p-1.5 rounded-md border border-slate-200 dark:border-[#2C3548] text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-[#222A3B] transition-colors"
              >
                <RotateCcw className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </section>
      </div>
    </aside>
  );
}
