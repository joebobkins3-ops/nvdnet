import { useMemo, useState } from 'react';
import { GraduationCap, MessageSquare, Search, Users, X } from 'lucide-react';
import type { PeriodStatus, StudentProfile } from '../types/nvd';
import {
  countProfilesByGrade,
  filterProfilesByGrade,
  getGradeShortLabel,
  NVD_GRADE_OPTIONS,
} from '../utils/nvdLogic';
import { StreakIcon } from './SchoolIcons';

interface GradeDirectoryModalProps {
  currentUser: StudentProfile;
  students: StudentProfile[];
  isLiveSync: boolean;
  initialGradeFilter?: string;
  onMessageStudent: (student: StudentProfile) => void;
  onClose: () => void;
}

const STATUS_DOT: Record<PeriodStatus, string> = {
  'In Class': 'bg-amber-400',
  'Free Pd': 'bg-emerald-400',
  Library: 'bg-sky-400',
  'Unit Lunch': 'bg-violet-400',
};

export function GradeDirectoryModal({
  currentUser,
  students,
  isLiveSync,
  initialGradeFilter,
  onMessageStudent,
  onClose,
}: GradeDirectoryModalProps) {
  const [gradeFilter, setGradeFilter] = useState<string>(initialGradeFilter || currentUser.grade);
  const [search, setSearch] = useState('');

  const gradeCounts = useMemo(() => countProfilesByGrade(students), [students]);

  const filtered = useMemo(() => {
    const byGrade = filterProfilesByGrade(students, gradeFilter);
    const q = search.trim().toLowerCase();
    if (!q) return byGrade;
    return byGrade.filter(
      (s) =>
        s.name.toLowerCase().includes(q) ||
        s.club.toLowerCase().includes(q) ||
        s.vibeCheck.toLowerCase().includes(q) ||
        s.periodStatus.toLowerCase().includes(q)
    );
  }, [students, gradeFilter, search]);

  const tabs = useMemo(
    () => [
      { value: currentUser.grade, label: `My Grade (${currentUser.grade})`, count: gradeCounts[currentUser.grade] || 0 },
      ...NVD_GRADE_OPTIONS.filter((g) => g.value !== currentUser.grade).map((g) => ({
        value: g.value,
        label: `${g.shortLabel} (${g.value})`,
        count: gradeCounts[g.value] || 0,
      })),
      { value: 'all', label: 'All Grades', count: gradeCounts.all || 0 },
    ],
    [currentUser.grade, gradeCounts]
  );

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Classmates by Grade Directory"
    >
      <div className="w-full max-w-[720px] max-h-[82vh] flex flex-col rounded-xl border border-slate-200 dark:border-[#2A3245] bg-white dark:bg-[#141824] text-slate-900 dark:text-slate-100 shadow-2xl overflow-hidden">
        <div className="px-5 h-14 flex items-center justify-between border-b border-slate-200 dark:border-[#252C3E] shrink-0">
          <div className="flex items-center gap-2.5">
            <GraduationCap className="w-5 h-5 text-blue-500" />
            <div>
              <h2 className="text-[15px] font-bold leading-tight">Classmates Directory</h2>
              <div className="text-[11px] text-slate-500 dark:text-slate-400">
                {isLiveSync ? 'Synced live across signed-in devices' : 'Showing sample classmates in preview'}
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close classmates directory"
            className="p-1.5 rounded-md text-slate-500 hover:bg-slate-100 dark:hover:bg-[#212839]"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Grade filter tabs + search */}
        <div className="px-5 py-3 border-b border-slate-200 dark:border-[#252C3E] space-y-3 shrink-0 bg-slate-50/70 dark:bg-[#111520]">
          <div className="flex flex-wrap items-center gap-1.5" role="tablist" aria-label="Filter classmates by grade">
            {tabs.map((tab) => {
              const active = gradeFilter === tab.value;
              return (
                <button
                  key={tab.value}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setGradeFilter(tab.value)}
                  className={`px-2.5 py-1.5 rounded-md text-xs font-medium inline-flex items-center gap-1.5 whitespace-nowrap transition-colors ${
                    active
                      ? 'bg-blue-600 text-white'
                      : 'bg-white dark:bg-[#1A202F] border border-slate-200 dark:border-[#2A3347] text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-[#222A3D]'
                  }`}
                >
                  <span>{tab.label}</span>
                  <span className={`font-mono text-[11px] tabular-nums ${active ? 'text-blue-100' : 'text-slate-400'}`}>
                    {tab.count}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by name, club, status, or vibe check..."
              aria-label="Search classmates"
              className="w-full pl-9 pr-3 py-2 rounded-lg text-xs border border-slate-200 dark:border-[#2A3347] bg-white dark:bg-[#191F2E] text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/40"
            />
          </div>
        </div>

        {/* Classmates grid */}
        <div className="flex-1 overflow-y-auto pane-scroll p-5">
          {filtered.length === 0 ? (
            <div className="py-12 text-center space-y-2">
              <Users className="w-8 h-8 text-slate-400 mx-auto" />
              <p className="text-sm font-semibold text-slate-700 dark:text-slate-200">
                {search.trim()
                  ? `No classmates match "${search.trim()}"`
                  : gradeFilter === 'all'
                    ? 'No other students have signed in yet'
                    : `No other ${getGradeShortLabel(gradeFilter)}s (${gradeFilter}) here yet`}
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400 max-w-sm mx-auto">
                {isLiveSync
                  ? 'Share the link with friends in your grade on their laptop or phone — as soon as they sign in and pick this class year, they appear here automatically.'
                  : 'Try switching to All Grades or change your own grade by clicking your profile in the sidebar.'}
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {filtered.map((student) => (
                <div
                  key={student.id}
                  className="p-3.5 rounded-xl border border-slate-200 dark:border-[#262F43] bg-slate-50/70 dark:bg-[#181E2C] flex flex-col gap-3"
                >
                  <div className="flex items-start gap-3">
                    <div className="relative shrink-0">
                      <div
                        className="w-10 h-10 rounded-lg flex items-center justify-center text-xs font-bold text-white"
                        style={{ backgroundColor: student.accentColor }}
                      >
                        {student.initials}
                      </div>
                      <span
                        className={`w-2.5 h-2.5 rounded-full absolute -bottom-0.5 -right-0.5 ring-2 ring-slate-50 dark:ring-[#181E2C] ${STATUS_DOT[student.periodStatus]}`}
                        title={student.periodStatus}
                      />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <div className="text-sm font-semibold truncate">{student.name}</div>
                        <span className="font-mono text-[11px] font-semibold text-amber-600 dark:text-amber-400 inline-flex items-center gap-0.5 tabular-nums shrink-0">
                          <StreakIcon symbol={student.streakSymbol} className="w-3 h-3" />
                          {student.streak}
                        </span>
                      </div>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                        {getGradeShortLabel(student.grade)} ({student.grade}) · {student.club}
                      </div>
                    </div>
                  </div>

                  <div className="text-xs text-slate-600 dark:text-slate-300 truncate">
                    &ldquo;{student.vibeCheck}&rdquo;
                  </div>

                  <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-200/80 dark:border-[#252E42]">
                    <span className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                      {student.periodStatus} · {student.lunchLocation}
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        onMessageStudent(student);
                        onClose();
                      }}
                      className="px-2.5 py-1.5 rounded-md bg-blue-600 hover:bg-blue-500 text-white text-[11px] font-semibold inline-flex items-center gap-1 whitespace-nowrap shrink-0 transition-colors"
                    >
                      <MessageSquare className="w-3 h-3" />
                      Message
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
