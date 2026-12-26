import React, { useState } from 'react';
import { ArrowLeft, CheckSquare, Plus, Square, Trash2 } from 'lucide-react';
import type { HomeworkItem, RotatingDay } from '../types/nvd';
import {
  ROTATING_SCHEDULES,
  computeBellSnapshot,
  formatCountdown,
  formatMinutesToClock,
} from '../utils/nvdLogic';

interface StudyDashboardProps {
  rotatingDay: RotatingDay;
  schoolSeconds: number;
  homework: HomeworkItem[];
  onChangeDay: (day: RotatingDay) => void;
  onToggleHomework: (id: string) => void;
  onAddHomework: (course: string, task: string, dueLabel: string) => void;
  onDeleteHomework: (id: string) => void;
  onExit: () => void;
}

export function StudyDashboard({
  rotatingDay,
  schoolSeconds,
  homework,
  onChangeDay,
  onToggleHomework,
  onAddHomework,
  onDeleteHomework,
  onExit,
}: StudyDashboardProps) {
  const [course, setCourse] = useState('AP Calc AB');
  const [task, setTask] = useState('');
  const [due, setDue] = useState('Tomorrow');

  const schedule = ROTATING_SCHEDULES[rotatingDay];
  const bell = computeBellSnapshot(rotatingDay, schoolSeconds);
  const remaining = homework.filter((h) => !h.done).length;

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!task.trim()) return;
    onAddHomework(course.trim() || 'Class', task.trim(), due.trim() || 'Soon');
    setTask('');
  };

  return (
    <div className="h-screen w-screen overflow-y-auto bg-[#F8F9FA] dark:bg-[#0E1117] text-slate-900 dark:text-slate-100">
      <header className="h-14 border-b border-slate-200 dark:border-[#222836] bg-white dark:bg-[#131720] px-6 flex items-center justify-between gap-4">
        <div className="flex items-center gap-3 min-w-0">
          <span className="text-[15px] font-bold tracking-tight whitespace-nowrap">
            NVD Study Dashboard
          </span>
          <span aria-hidden="true" className="text-slate-300 dark:text-slate-600">|</span>
          <span className="text-xs text-slate-500 dark:text-slate-400 font-mono tabular-nums whitespace-nowrap">
            {rotatingDay} Day · {formatCountdown(bell.secondsRemaining)} left
          </span>
        </div>
        <button
          type="button"
          onClick={onExit}
          className="px-3 py-1.5 rounded-md border border-slate-200 dark:border-[#2B3345] text-xs font-medium hover:bg-slate-100 dark:hover:bg-[#1E2534] inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          Return to Hub (Esc)
        </button>
      </header>

      <main className="max-w-5xl mx-auto p-6 grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* A-D Day Schedule */}
        <section className="space-y-4">
          <div className="flex items-center justify-between">
            <h1 className="text-lg font-bold tracking-tight">Daily Schedule</h1>
            <div className="flex items-center gap-1 p-0.5 rounded-md bg-slate-200/70 dark:bg-[#1A202D]">
              {(['A', 'B', 'C', 'D'] as RotatingDay[]).map((d) => (
                <button
                  key={d}
                  type="button"
                  onClick={() => onChangeDay(d)}
                  className={`px-2.5 py-1 rounded text-xs font-mono font-semibold ${
                    rotatingDay === d
                      ? 'bg-white dark:bg-[#2A3347] text-blue-600 dark:text-blue-300'
                      : 'text-slate-500 dark:text-slate-400'
                  }`}
                >
                  {d}
                </button>
              ))}
            </div>
          </div>

          <div className="rounded-lg border border-slate-200 dark:border-[#222836] bg-white dark:bg-[#131720] overflow-hidden">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 dark:border-[#222836] text-[11px] text-slate-500 dark:text-slate-400">
                  <th className="py-2.5 px-4 font-medium">Period</th>
                  <th className="py-2.5 px-3 font-medium">Course</th>
                  <th className="py-2.5 px-3 font-medium">Room</th>
                  <th className="py-2.5 px-4 font-medium text-right">Time</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200/70 dark:divide-[#1E2433] text-xs">
                {schedule.map((block) => {
                  const isCurrent = bell.currentBlock?.period === block.period;
                  return (
                    <tr
                      key={block.period}
                      className={isCurrent ? 'bg-blue-50/80 dark:bg-blue-950/35' : ''}
                    >
                      <td className="py-3 px-4 font-mono font-semibold whitespace-nowrap">
                        {block.period}
                      </td>
                      <td className="py-3 px-3 font-medium">
                        {block.label}
                        {isCurrent && (
                          <>
                            {' '}
                            <span className="ml-1.5 text-[11px] font-normal text-blue-600 dark:text-blue-400">
                              Now
                            </span>
                          </>
                        )}
                      </td>
                      <td className="py-3 px-3 text-slate-500 dark:text-slate-400 font-mono">
                        {block.room}
                      </td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-500 dark:text-slate-400 whitespace-nowrap">
                        {formatMinutesToClock(block.startMinutes)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>

        {/* Homework Checklist */}
        <section className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold tracking-tight">Homework Checklist</h2>
            <span className="text-xs font-mono tabular-nums text-slate-500 dark:text-slate-400">
              {remaining} remaining
            </span>
          </div>

          <div className="rounded-lg border border-slate-200 dark:border-[#222836] bg-white dark:bg-[#131720] divide-y divide-slate-200/70 dark:divide-[#1E2433]">
            {homework.length === 0 ? (
              <p className="p-4 text-xs text-slate-500 dark:text-slate-400">
                All caught up! Add an assignment below.
              </p>
            ) : (
              homework.map((item) => (
                <div key={item.id} className="px-4 py-3 flex items-start gap-3">
                  <button
                    type="button"
                    onClick={() => onToggleHomework(item.id)}
                    aria-label={item.done ? `Mark ${item.task} incomplete` : `Mark ${item.task} done`}
                    className="mt-0.5 text-blue-600 dark:text-blue-400 shrink-0"
                  >
                    {item.done ? <CheckSquare className="w-4 h-4" /> : <Square className="w-4 h-4 text-slate-400" />}
                  </button>
                  <div className="min-w-0 flex-1">
                    <div
                      className={`text-sm ${
                        item.done ? 'line-through text-slate-400' : 'text-slate-900 dark:text-slate-100'
                      }`}
                    >
                      {item.task}
                    </div>
                    <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                      {item.course} · Due {item.dueLabel}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => onDeleteHomework(item.id)}
                    aria-label={`Delete assignment ${item.task}`}
                    className="p-1 text-slate-400 hover:text-red-500 shrink-0"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))
            )}
          </div>

          <form onSubmit={handleAdd} className="rounded-lg border border-slate-200 dark:border-[#222836] bg-white dark:bg-[#131720] p-3.5 space-y-2.5">
            <div className="grid grid-cols-2 gap-2">
              <input
                type="text"
                value={course}
                onChange={(e) => setCourse(e.target.value)}
                aria-label="Course name"
                placeholder="Course"
                className="px-2.5 py-1.5 rounded-md text-xs bg-slate-50 dark:bg-[#1A202D] border border-slate-200 dark:border-[#2A3346]"
              />
              <input
                type="text"
                value={due}
                onChange={(e) => setDue(e.target.value)}
                aria-label="Due date"
                placeholder="Due date"
                className="px-2.5 py-1.5 rounded-md text-xs bg-slate-50 dark:bg-[#1A202D] border border-slate-200 dark:border-[#2A3346]"
              />
            </div>
            <div className="flex items-center gap-2">
              <input
                type="text"
                value={task}
                onChange={(e) => setTask(e.target.value)}
                aria-label="New homework assignment"
                placeholder="Add assignment..."
                className="flex-1 px-2.5 py-1.5 rounded-md text-xs bg-slate-50 dark:bg-[#1A202D] border border-slate-200 dark:border-[#2A3346]"
              />
              <button
                type="submit"
                className="px-3 py-1.5 rounded-md bg-blue-600 text-white text-xs font-semibold hover:bg-blue-500 inline-flex items-center gap-1 whitespace-nowrap"
              >
                <Plus className="w-3.5 h-3.5" /> Add
              </button>
            </div>
          </form>
        </section>
      </main>
    </div>
  );
}
