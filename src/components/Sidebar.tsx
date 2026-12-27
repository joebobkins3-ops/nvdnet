import React, { useState } from 'react';
import {
  BookOpen,
  Clock,
  Hash,
  MapPin,
  Search,
  Sparkles,
  Users,
  Check,
  Pencil,
  Cloud,
  GraduationCap,
  LogOut,
  UserPlus,
} from 'lucide-react';
import type { Channel, PeriodStatus, StudentProfile } from '../types/nvd';
import { clampVibeCheck, filterProfilesByGrade } from '../utils/nvdLogic';
import { NvdMark, StreakIcon } from './SchoolIcons';

interface SidebarProps {
  currentUser: StudentProfile;
  channels: Channel[];
  friends: StudentProfile[];
  activeChannelId: string;
  onSelectChannel: (channelId: string) => void;
  onUpdateVibeCheck: (next: string) => void;
  onOpenTimeCapsule: () => void;
  onOpenLibraryMap: () => void;
  onOpenDirectory: () => void;
  onOpenAddFriends: () => void;
  onEditProfile: () => void;
  isLiveSync: boolean;
  onOpenAuth: () => void;
  onSignOut: () => void;
}

const STATUS_DOT_COLOR: Record<PeriodStatus, string> = {
  'In Class': 'bg-amber-400',
  'Free Pd': 'bg-emerald-400',
  Library: 'bg-sky-400',
  'Unit Lunch': 'bg-violet-400',
};

export function Sidebar({
  currentUser,
  channels,
  friends,
  activeChannelId,
  onSelectChannel,
  onUpdateVibeCheck,
  onOpenTimeCapsule,
  onOpenLibraryMap,
  onOpenDirectory,
  onOpenAddFriends,
  onEditProfile,
  isLiveSync,
  onOpenAuth,
  onSignOut,
}: SidebarProps) {
  const [query, setQuery] = useState('');
  const [editingVibe, setEditingVibe] = useState(false);
  const [vibeDraft, setVibeDraft] = useState(currentUser.vibeCheck);
  const [gradeScope, setGradeScope] = useState<'mine' | 'all'>('mine');

  const normalized = query.trim().toLowerCase();
  const matchesQuery = (text: string) => !normalized || text.toLowerCase().includes(normalized);

  const classAndClubChannels = channels.filter(
    (c) => (c.kind === 'class' || c.kind === 'club' || c.kind === 'squad') && matchesQuery(c.name)
  );
  const gradeScopedFriends =
    gradeScope === 'mine' ? filterProfilesByGrade(friends, currentUser.grade) : friends;
  const sameGradeCount = filterProfilesByGrade(friends, currentUser.grade).length;
  const filteredFriends = gradeScopedFriends.filter(
    (f) => matchesQuery(f.name) || matchesQuery(f.periodStatus) || matchesQuery(f.club)
  );

  const handleSaveVibe = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = clampVibeCheck(vibeDraft) || 'Ready for next bell';
    onUpdateVibeCheck(cleaned);
    setVibeDraft(cleaned);
    setEditingVibe(false);
  };

  return (
    <aside
      aria-label="Workspace navigation"
      className="w-[260px] shrink-0 h-full flex flex-col border-r border-slate-200 dark:border-[#232938] bg-[#F1F3F7] dark:bg-[#11151E] text-slate-900 dark:text-slate-100 select-none"
    >
      {/* Brand header */}
      <div className="px-4 h-14 flex items-center justify-between border-b border-slate-200 dark:border-[#232938] shrink-0">
        <div className="flex items-center gap-2.5 min-w-0">
          <NvdMark className="w-7 h-7 shrink-0" />
          <div className="min-w-0 leading-tight">
            <div className="text-[15px] font-bold tracking-tight truncate">NVD Hub</div>
            <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
              Demarest · @nvnet.org
            </div>
          </div>
        </div>
        <span className="font-mono text-[11px] font-semibold text-amber-600 dark:text-amber-400 flex items-center gap-1 tabular-nums shrink-0" title="Your NVD streak">
          <StreakIcon symbol={currentUser.streakSymbol} className="w-3.5 h-3.5" />
          {currentUser.streak}
        </span>
      </div>

      {/* User profile & 5-word Vibe Check */}
      <div className="p-3 border-b border-slate-200 dark:border-[#232938] shrink-0">
        <button
          type="button"
          onClick={onEditProfile}
          className="w-full flex items-center gap-2.5 text-left rounded-lg p-1 -m-1 hover:bg-slate-200/70 dark:hover:bg-[#191F2C] transition-colors group"
          title="Edit your display name, grade, and club"
          aria-label={`Edit profile for ${currentUser.name}, ${currentUser.grade}`}
        >
          <div
            className="w-9 h-9 rounded-lg flex items-center justify-center text-xs font-bold text-white shrink-0"
            style={{ backgroundColor: currentUser.accentColor }}
          >
            {currentUser.initials}
          </div>
          <div className="min-w-0 flex-1">
            <div className="text-sm font-semibold truncate leading-snug">
              {currentUser.name}
            </div>
            <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
              {currentUser.grade} · {currentUser.club}
            </div>
          </div>
          <Pencil className="w-3.5 h-3.5 text-slate-400 opacity-60 group-hover:opacity-100 shrink-0 mr-1" />
        </button>

        <div className="mt-2.5">
          {editingVibe ? (
            <form onSubmit={handleSaveVibe} className="flex items-center gap-1.5">
              <input
                type="text"
                value={vibeDraft}
                onChange={(e) => setVibeDraft(e.target.value)}
                aria-label="5-word Vibe Check status"
                maxLength={48}
                placeholder="5-word vibe check..."
                autoFocus
                className="flex-1 min-w-0 text-xs px-2 py-1.5 rounded-md bg-white dark:bg-[#191F2C] border border-slate-300 dark:border-[#2E364A] text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500/50"
              />
              <button
                type="submit"
                aria-label="Save vibe check"
                className="p-1.5 rounded-md bg-blue-600 text-white hover:bg-blue-500 transition-colors shrink-0"
              >
                <Check className="w-3.5 h-3.5" />
              </button>
            </form>
          ) : (
            <button
              type="button"
              onClick={() => {
                setVibeDraft(currentUser.vibeCheck);
                setEditingVibe(true);
              }}
              className="w-full group flex items-center justify-between gap-2 text-left px-2.5 py-1.5 rounded-md bg-white/80 dark:bg-[#191F2C] border border-slate-200 dark:border-[#252C3D] hover:border-slate-300 dark:hover:border-[#343E55] transition-colors"
              title="Edit your 5-word daily vibe check"
            >
              <span className="text-xs text-slate-600 dark:text-slate-300 truncate">
                {currentUser.vibeCheck}
              </span>
              <Pencil className="w-3 h-3 text-slate-400 opacity-70 group-hover:opacity-100 shrink-0" />
            </button>
          )}
        </div>
      </div>

      {/* Quick search filter */}
      <div className="px-3 pt-3 pb-2 shrink-0">
        <div className="relative">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Filter classes or friends..."
            aria-label="Filter classes or friends"
            className="w-full text-xs pl-8 pr-2.5 py-1.5 rounded-md bg-white dark:bg-[#191F2C] border border-slate-200 dark:border-[#252C3D] text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/40"
          />
        </div>
      </div>

      {/* Scrollable navigation sections */}
      <div className="flex-1 overflow-y-auto pane-scroll px-2 pb-3 space-y-4">
        {/* Pinned Class & Club Channels */}
        <section>
          <div className="px-2 pb-1.5 flex items-center justify-between text-[11px] font-semibold text-slate-500 dark:text-slate-400">
            <span>Classes &amp; Clubs</span>
            <span className="tabular-nums font-mono">{classAndClubChannels.length}</span>
          </div>
          {classAndClubChannels.length === 0 ? (
            <p className="px-2 py-2 text-xs text-slate-500 dark:text-slate-400">
              No matching channels.
            </p>
          ) : (
            <ul className="space-y-0.5">
              {classAndClubChannels.map((channel) => {
                const isActive = channel.id === activeChannelId;
                const Icon =
                  channel.kind === 'class' ? BookOpen : channel.kind === 'squad' ? Users : Hash;
                return (
                  <li key={channel.id}>
                    <button
                      type="button"
                      onClick={() => onSelectChannel(channel.id)}
                      className={`w-full flex items-center gap-2 px-2.5 py-1.5 rounded-md text-left transition-colors ${
                        isActive
                          ? 'bg-blue-600/12 dark:bg-blue-500/18 text-blue-700 dark:text-blue-300 font-semibold'
                          : 'text-slate-700 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-[#1A202E]'
                      }`}
                    >
                      <Icon className="w-3.5 h-3.5 shrink-0 opacity-75" />
                      <span className="text-[13px] truncate flex-1">{channel.name}</span>
                      {channel.unreadCount > 0 && !isActive && (
                        <span className="font-mono text-[11px] font-semibold text-amber-600 dark:text-amber-400 tabular-nums shrink-0">
                          {channel.unreadCount}
                        </span>
                      )}
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        {/* Classmates with grade filter & live period-synced status dots */}
        <section>
          <div className="px-2 pb-1.5 flex items-center justify-between text-[11px] font-semibold text-slate-500 dark:text-slate-400">
            <span>{gradeScope === 'mine' ? `Classmates · ${currentUser.grade}` : 'All Grades'}</span>
            <button
              type="button"
              onClick={onOpenAddFriends}
              aria-label="Add friends with verification code"
              className="inline-flex items-center gap-1 text-[11px] font-semibold text-blue-600 dark:text-blue-400 hover:text-blue-500 transition-colors"
            >
              <UserPlus className="w-3 h-3" />
              Add Friends
            </button>
          </div>
          <div className="px-1 pb-2 flex items-center gap-1" role="tablist" aria-label="Filter sidebar classmates">
            <button
              type="button"
              role="tab"
              aria-selected={gradeScope === 'mine'}
              onClick={() => setGradeScope('mine')}
              className={`flex-1 py-1 px-1.5 rounded text-[11px] font-medium whitespace-nowrap transition-colors ${
                gradeScope === 'mine'
                  ? 'bg-blue-600/15 text-blue-700 dark:text-blue-300 font-semibold'
                  : 'text-slate-500 dark:text-slate-400 hover:bg-slate-200/70 dark:hover:bg-[#1A202E]'
              }`}
            >
              My Grade ({sameGradeCount})
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={gradeScope === 'all'}
              onClick={() => setGradeScope('all')}
              className={`flex-1 py-1 px-1.5 rounded text-[11px] font-medium whitespace-nowrap transition-colors ${
                gradeScope === 'all'
                  ? 'bg-blue-600/15 text-blue-700 dark:text-blue-300 font-semibold'
                  : 'text-slate-500 dark:text-slate-400 hover:bg-slate-200/70 dark:hover:bg-[#1A202E]'
              }`}
            >
              All ({friends.length})
            </button>
          </div>
          {filteredFriends.length === 0 ? (
            <div className="px-2 py-2 space-y-1.5">
              <p className="text-xs text-slate-500 dark:text-slate-400 leading-snug">
                {normalized
                  ? `No classmates match "${query}".`
                  : gradeScope === 'mine'
                    ? `No one else in ${currentUser.grade} has joined yet.`
                    : 'No other students have signed in yet.'}
              </p>
              {!normalized && gradeScope === 'mine' && friends.length > 0 && (
                <button
                  type="button"
                  onClick={() => setGradeScope('all')}
                  className="text-[11px] font-semibold text-blue-600 dark:text-blue-400 hover:underline"
                >
                  View all {friends.length} students
                </button>
              )}
            </div>
          ) : (
            <ul className="space-y-0.5">
              {filteredFriends.map((friend) => {
                const dmChannel = channels.find((c) => c.friendId === friend.id);
                const isActive = dmChannel?.id === activeChannelId;
                return (
                  <li key={friend.id}>
                    <button
                      type="button"
                      onClick={() => dmChannel && onSelectChannel(dmChannel.id)}
                      disabled={!dmChannel}
                      className={`w-full flex items-center gap-2.5 px-2 py-1.5 rounded-md text-left transition-colors ${
                        isActive
                          ? 'bg-blue-600/12 dark:bg-blue-500/18 text-blue-700 dark:text-blue-300'
                          : 'text-slate-700 dark:text-slate-200 hover:bg-slate-200/70 dark:hover:bg-[#1A202E]'
                      } ${!dmChannel ? 'opacity-80 cursor-default' : ''}`}
                    >
                      <div className="relative shrink-0">
                        <div
                          className="w-7 h-7 rounded-md flex items-center justify-center text-[11px] font-bold text-white"
                          style={{ backgroundColor: friend.accentColor }}
                        >
                          {friend.initials}
                        </div>
                        <span
                          className={`w-2.5 h-2.5 rounded-full absolute -bottom-0.5 -right-0.5 ring-2 ring-[#F1F3F7] dark:ring-[#11151E] ${STATUS_DOT_COLOR[friend.periodStatus]}`}
                          title={friend.periodStatus}
                          aria-label={friend.periodStatus}
                        />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-1">
                          <span className="text-[13px] font-medium truncate">{friend.name}</span>
                          <span
                            className="font-mono text-[11px] text-amber-600 dark:text-amber-400 flex items-center gap-0.5 tabular-nums shrink-0"
                            title={`${friend.streak}-day streak`}
                          >
                            <StreakIcon symbol={friend.streakSymbol} className="w-3 h-3" />
                            {friend.streak}
                          </span>
                        </div>
                        <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                          {friend.periodStatus} · {friend.grade}
                        </div>
                      </div>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        {/* Campus Utilities quick launchers */}
        <section className="pt-2 border-t border-slate-200 dark:border-[#232938]">
          <div className="px-2 pb-1.5 text-[11px] font-semibold text-slate-500 dark:text-slate-400">
            Campus Tools
          </div>
          <div className="space-y-0.5">
            <button
              type="button"
              onClick={onOpenAddFriends}
              className="w-full flex items-center gap-2 px-2.5 py-1.5 rounded-md text-[13px] text-slate-700 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-[#1A202E] transition-colors whitespace-nowrap"
            >
              <UserPlus className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
              <span>Add Friends</span>
            </button>
            <button
              type="button"
              onClick={onOpenDirectory}
              className="w-full flex items-center gap-2 px-2.5 py-1.5 rounded-md text-[13px] text-slate-700 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-[#1A202E] transition-colors whitespace-nowrap"
            >
              <GraduationCap className="w-3.5 h-3.5 text-blue-500 shrink-0" />
              <span>Classmates by Grade</span>
            </button>
            <button
              type="button"
              onClick={onOpenLibraryMap}
              className="w-full flex items-center gap-2 px-2.5 py-1.5 rounded-md text-[13px] text-slate-700 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-[#1A202E] transition-colors whitespace-nowrap"
            >
              <MapPin className="w-3.5 h-3.5 text-sky-500 shrink-0" />
              <span>Library Seat Map</span>
            </button>
            <button
              type="button"
              onClick={onOpenTimeCapsule}
              className="w-full flex items-center gap-2 px-2.5 py-1.5 rounded-md text-[13px] text-slate-700 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-[#1A202E] transition-colors whitespace-nowrap"
            >
              <Clock className="w-3.5 h-3.5 text-amber-500 shrink-0" />
              <span>2:45 PM Time Capsule</span>
            </button>
          </div>
        </section>
      </div>

      {/* Sync status & shortcut bar */}
      <div className="px-3 py-2.5 border-t border-slate-200 dark:border-[#232938] space-y-2 shrink-0">
        {isLiveSync ? (
          <div className="flex items-center justify-between gap-2 text-[11px]">
            <span className="inline-flex items-center gap-1.5 font-medium text-emerald-600 dark:text-emerald-400 whitespace-nowrap">
              <Cloud className="w-3.5 h-3.5 shrink-0" />
              Live Sync Active
            </span>
            <button
              type="button"
              onClick={onSignOut}
              className="inline-flex items-center gap-1 text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 whitespace-nowrap"
            >
              <LogOut className="w-3 h-3" />
              Sign out
            </button>
          </div>
        ) : (
          <button
            type="button"
            onClick={onOpenAuth}
            className="w-full py-1.5 px-2.5 rounded-md bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap"
          >
            <Cloud className="w-3.5 h-3.5" />
            Sign in for Live Sync
          </button>
        )}
        <div className="text-[11px] text-slate-500 dark:text-slate-400 flex items-center justify-between">
          <span className="flex items-center gap-1 whitespace-nowrap">
            <Sparkles className="w-3 h-3 text-violet-500" />
            Hold Space · Snap
          </span>
          <span className="font-mono whitespace-nowrap">Esc · Study</span>
        </div>
      </div>
    </aside>
  );
}
