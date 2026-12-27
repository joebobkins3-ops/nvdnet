import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut, type User } from 'firebase/auth';
import {
  BookOpen,
  Cloud,
  Footprints,
  Gamepad2,
  LogOut,
  Moon,
  PanelRightOpen,
  PenTool,
  Pin,
  Send,
  ShieldCheck,
  Sun,
  Users,
  WifiOff,
} from 'lucide-react';
import type {
  Channel,
  DailyPoll,
  GameLeaderboardEntry,
  HomeworkItem,
  InviteCodeRecord,
  LibraryZone,
  LunchLocation,
  Message,
  MessageTier,
  NvdHubState,
  RotatingDay,
  StudentProfile,
  WordGuessRow,
} from './types/nvd';
import { createSeedState, getTodayKey } from './data/seedData';
import { nvdStorage } from './services/storageAdapter';
import { auth, googleProvider } from './services/firebaseClient';
import {
  addHomeworkLive,
  castPollVoteLive,
  castSosVoteLive,
  completeOnboardingWithCodeLive,
  createInviteCodeLive,
  deleteHomeworkLive,
  ensureDirectThread,
  ensureStarterCampusData,
  ensureUserAccount,
  makeDmThreadId,
  revokeInviteCodeLive,
  sendMessageLive,
  subscribeChannels,
  subscribeHomeworkLive,
  subscribeMessages,
  subscribeMyInviteCodes,
  subscribeMyProfile,
  subscribePoll,
  subscribePollVotes,
  subscribeProfiles,
  subscribeSosVotes,
  toggleHomeworkLive,
  toggleMessageTierLive,
  updateProfilePatchLive,
  type LiveProfileRecord,
} from './services/nvdFirestore';
import {
  computeInitials,
  DEMO_SCHOOL_START_SECONDS,
  formatAuthErrorMessage,
  generateVerificationCode,
  INVITE_CODE_TTL_MS,
} from './utils/nvdLogic';
import { Sidebar } from './components/Sidebar';
import { ChannelTopWidgets } from './components/ChannelTopWidgets';
import { MessageBubble } from './components/MessageBubble';
import { RightRail } from './components/RightRail';
import { SnapStudioModal } from './components/SnapStudioModal';
import { MiniGamesModal } from './components/MiniGamesModal';
import { LibraryMapModal } from './components/LibraryMapModal';
import { TimeCapsuleModal } from './components/TimeCapsuleModal';
import { StudyDashboard } from './components/StudyDashboard';
import { HoldToViewOverlay } from './components/HoldToViewOverlay';
import { AuthGateModal } from './components/AuthGateModal';
import { SignInScreen } from './components/SignInScreen';
import { GradeSetupModal } from './components/GradeSetupModal';
import { GradeDirectoryModal } from './components/GradeDirectoryModal';
import { AddFriendsModal } from './components/AddFriendsModal';

function loadInitialState(): NvdHubState {
  const saved = nvdStorage.load();
  if (saved) {
    if (saved.wordleDateKey !== getTodayKey()) {
      return {
        ...saved,
        wordleDateKey: getTodayKey(),
        wordleGuesses: [],
        wordleSolved: false,
      };
    }
    return saved;
  }
  return createSeedState();
}

export default function App() {
  const [state, setState] = useState<NvdHubState>(loadInitialState);

  // Firebase Auth readiness state
  const [authReady, setAuthReady] = useState(false);
  const [fbUser, setFbUser] = useState<User | null>(null);
  const [previewEntered, setPreviewEntered] = useState(() => {
    try {
      return new URLSearchParams(window.location.search).get('autostart') === '1';
    } catch {
      return false;
    }
  });
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [authBusy, setAuthBusy] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [profileSaving, setProfileSaving] = useState(false);
  const [onboardingError, setOnboardingError] = useState<string | null>(null);
  const [editProfileOpen, setEditProfileOpen] = useState(false);
  const [directoryOpen, setDirectoryOpen] = useState(false);
  const [addFriendsOpen, setAddFriendsOpen] = useState(false);
  const [inviteBusy, setInviteBusy] = useState(false);
  const [inviteError, setInviteError] = useState<string | null>(null);
  const [previewInviteCodes, setPreviewInviteCodes] = useState<InviteCodeRecord[]>([]);

  // Live Firestore state (active only when signed in via Google)
  const [liveMyProfile, setLiveMyProfile] = useState<LiveProfileRecord | null>(null);
  const [liveMyProfileLoaded, setLiveMyProfileLoaded] = useState(false);
  const [liveInviteCodes, setLiveInviteCodes] = useState<InviteCodeRecord[]>([]);
  const [liveProfiles, setLiveProfiles] = useState<LiveProfileRecord[]>([]);
  const [liveChannels, setLiveChannels] = useState<Channel[]>([]);
  const [liveMessages, setLiveMessages] = useState<Message[]>([]);
  const [liveSos, setLiveSos] = useState<{ yes: number; no: number; unsure: number; userVote: 'yes' | 'no' | 'unsure' | null }>({
    yes: 0,
    no: 0,
    unsure: 0,
    userVote: null,
  });
  const [livePollMeta, setLivePollMeta] = useState<{
    id: string;
    question: string;
    closesLabel: string;
    optionIds: string[];
    optionLabels: string[];
  } | null>(null);
  const [livePollCounts, setLivePollCounts] = useState<Record<string, number>>({});
  const [livePollUserChoice, setLivePollUserChoice] = useState<string | null>(null);
  const [liveHomework, setLiveHomework] = useState<HomeworkItem[]>([]);
  const [liveActiveId, setLiveActiveId] = useState<string>('ch-ap-calc');
  const [liveTargetType, setLiveTargetType] = useState<'channel' | 'dm'>('channel');
  const [viewedLocalSnapIds, setViewedLocalSnapIds] = useState<Record<string, number>>({});

  // UI state
  const [composerText, setComposerText] = useState('');
  const [composerTier, setComposerTier] = useState<MessageTier>('ephemeral');
  const [studyMode, setStudyMode] = useState(false);
  const [schoolSeconds, setSchoolSeconds] = useState(DEMO_SCHOOL_START_SECONDS);
  const [snapStudioOpen, setSnapStudioOpen] = useState(false);
  const [snapStudioTab, setSnapStudioTab] = useState<'doodle' | 'flipbook' | 'meme' | 'webcam' | 'whisper'>('doodle');
  const [pastedNotice, setPastedNotice] = useState<string | null>(null);
  const [gamesOpen, setGamesOpen] = useState(false);
  const [libraryOpen, setLibraryOpen] = useState(false);
  const [capsuleOpen, setCapsuleOpen] = useState(false);
  const [viewingSnap, setViewingSnap] = useState<Message | null>(null);
  const [hallwayBanner, setHallwayBanner] = useState<string | null>(null);

  const feedEndRef = useRef<HTMLDivElement | null>(null);
  const isLive = Boolean(authReady && fbUser);
  const liveUid = fbUser?.uid ?? null;
  const isVerifiedLive = Boolean(isLive && liveMyProfile?.onboardingComplete);
  const isBootstrapOwner = (fbUser?.email || '').toLowerCase() === 'joebobkins3@gmail.com';

  // Listen to Firebase Auth state (only bootstrap the user's own account stub here)
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (user) => {
      setFbUser(user);
      if (user) {
        setLiveMyProfileLoaded(false);
        try {
          await ensureUserAccount(user);
        } catch (err) {
          console.error('Failed to bootstrap account:', err);
        }
      } else {
        setLiveMyProfile(null);
        setLiveMyProfileLoaded(false);
        setLiveInviteCodes([]);
      }
      setAuthReady(true);
    });
    return unsub;
  }, []);

  // Subscribe to the signed-in user's own profile document (allowed prior to code redemption)
  useEffect(() => {
    if (!isLive || !liveUid) return;
    setLiveMyProfileLoaded(false);
    const unsub = subscribeMyProfile(liveUid, (profile) => {
      setLiveMyProfile(profile);
      setLiveMyProfileLoaded(true);
    });
    return unsub;
  }, [isLive, liveUid]);

  // Persist local preview state & theme preferences
  useEffect(() => {
    nvdStorage.save(state);
  }, [state]);

  // Apply Tailwind v4 dark mode class
  useEffect(() => {
    document.documentElement.classList.toggle('dark', state.theme === 'dark');
  }, [state.theme]);

  // Apply low-bandwidth class
  useEffect(() => {
    document.documentElement.classList.toggle('low-bandwidth', state.lowBandwidth);
  }, [state.lowBandwidth]);

  // Subscribe to campus-wide live collections strictly AFTER verification code onboarding
  useEffect(() => {
    if (!isVerifiedLive || !liveUid) return;
    void ensureStarterCampusData(liveUid).catch((err) => {
      console.error('Failed to ensure starter campus data:', err);
    });
    const unsubProfiles = subscribeProfiles((rows) => {
      setLiveProfiles(rows);
    });
    const unsubChannels = subscribeChannels(setLiveChannels);
    const unsubPoll = subscribePoll('poll-daily-1', setLivePollMeta);
    const unsubPollVotes = subscribePollVotes('poll-daily-1', liveUid, (counts, userOpt) => {
      setLivePollCounts(counts);
      setLivePollUserChoice(userOpt);
    });
    const unsubHomework = subscribeHomeworkLive(liveUid, setLiveHomework);
    const unsubInvites = subscribeMyInviteCodes(liveUid, setLiveInviteCodes);
    return () => {
      unsubProfiles();
      unsubChannels();
      unsubPoll();
      unsubPollVotes();
      unsubHomework();
      unsubInvites();
    };
  }, [isVerifiedLive, liveUid]);

  // Subscribe to active channel or DM thread messages
  useEffect(() => {
    if (!isVerifiedLive || !liveActiveId) return;
    const unsubMsgs = subscribeMessages(liveTargetType, liveActiveId, setLiveMessages);
    return unsubMsgs;
  }, [isVerifiedLive, liveTargetType, liveActiveId]);

  // Subscribe to active channel's HW SOS votes (when viewing a class channel)
  useEffect(() => {
    if (!isVerifiedLive || !liveUid || liveTargetType !== 'channel' || !liveActiveId) return;
    const unsubSos = subscribeSosVotes(liveActiveId, liveUid, setLiveSos);
    return unsubSos;
  }, [isVerifiedLive, liveUid, liveTargetType, liveActiveId]);

  // Tick simulated in-school clock every second
  useEffect(() => {
    const id = window.setInterval(() => {
      setSchoolSeconds((s) => (s >= 24 * 3600 ? DEMO_SCHOOL_START_SECONDS : s + 1));
    }, 1000);
    return () => window.clearInterval(id);
  }, []);

  // Derive active profiles, channels, poll, homework, library zones, and leaderboard
  const liveMe = liveMyProfile;

  const currentUser: StudentProfile = useMemo(() => {
    if (isLive && liveMe) return liveMe;
    if (isLive && fbUser) {
      return {
        ...state.currentUser,
        id: fbUser.uid,
        name: fbUser.displayName || 'NVD Student',
        initials: (fbUser.displayName || 'NS').slice(0, 2).toUpperCase(),
      };
    }
    return state.currentUser;
  }, [isLive, liveMe, fbUser, state.currentUser]);

  const friends: StudentProfile[] = useMemo(() => {
    if (!isLive) return state.friends;
    return liveProfiles.filter((p) => p.uid !== liveUid);
  }, [isLive, liveProfiles, liveUid, state.friends]);

  const channels: Channel[] = useMemo(() => {
    if (!isLive) return state.channels;
    const baseChannels: Channel[] = (liveChannels.length > 0 ? liveChannels : state.channels.filter((c) => c.kind !== 'dm')).map(
      (ch) => {
        const isCurrentSos = liveTargetType === 'channel' && ch.id === liveActiveId;
        return {
          ...ch,
          memberCount: Math.max(1, liveProfiles.length),
          unreadCount: 0,
          sosVote:
            ch.sosVote && isCurrentSos
              ? {
                  ...ch.sosVote,
                  yesCount: liveSos.yes,
                  noCount: liveSos.no,
                  unsureCount: liveSos.unsure,
                  userVote: liveSos.userVote,
                }
              : ch.sosVote,
        };
      }
    );
    const dmChannels: Channel[] = friends.map((f) => ({
      id: makeDmThreadId(liveUid || '', f.id),
      name: f.name,
      kind: 'dm',
      subtitle: `Direct Snap · ${f.grade} • ${f.club}`,
      memberCount: 2,
      unreadCount: 0,
      friendId: f.id,
    }));
    return [...baseChannels, ...dmChannels];
  }, [isLive, liveChannels, liveProfiles.length, liveSos, liveTargetType, liveActiveId, friends, liveUid, state.channels]);

  const activeChannel = useMemo(() => {
    const targetId = isLive ? liveActiveId : state.activeChannelId;
    return channels.find((c) => c.id === targetId) || channels[0];
  }, [isLive, liveActiveId, state.activeChannelId, channels]);

  const activeMessages: Message[] = useMemo(() => {
    if (!isLive) {
      return state.messages.filter((m) => m.channelId === activeChannel.id);
    }
    return liveMessages.map((m) =>
      viewedLocalSnapIds[m.id] ? { ...m, viewedAt: viewedLocalSnapIds[m.id] } : m
    );
  }, [isLive, state.messages, activeChannel.id, liveMessages, viewedLocalSnapIds]);

  const poll: DailyPoll = useMemo(() => {
    if (!isLive || !livePollMeta) return state.poll;
    return {
      id: livePollMeta.id,
      question: livePollMeta.question,
      closesLabel: livePollMeta.closesLabel,
      userOptionId: livePollUserChoice,
      options: livePollMeta.optionIds.map((id, i) => ({
        id,
        label: livePollMeta.optionLabels[i] || id,
        votes: livePollCounts[id] || 0,
      })),
    };
  }, [isLive, livePollMeta, livePollCounts, livePollUserChoice, state.poll]);

  const homework: HomeworkItem[] = isLive ? liveHomework : state.homework;

  const libraryZones: LibraryZone[] = useMemo(() => {
    if (!isLive) return state.libraryZones;
    return state.libraryZones.map((z) => ({
      ...z,
      occupants: liveProfiles
        .filter((p) => p.uid !== liveUid && p.libraryZoneId === z.id)
        .map((p, idx) => ({
          id: p.uid,
          initials: p.initials,
          name: p.name,
          color: p.accentColor,
          x: 24 + (idx % 4) * 20,
          y: 74,
        })),
    }));
  }, [isLive, state.libraryZones, liveProfiles, liveUid]);

  const userLibraryZoneId = isLive ? liveMe?.libraryZoneId || null : state.userLibraryZoneId;

  const leaderboard: GameLeaderboardEntry[] = useMemo(() => {
    if (!isLive) return state.leaderboard;
    return liveProfiles.map((p) => ({
      id: p.uid === liveUid ? 'me' : p.uid,
      name: p.name,
      flair: `${p.grade} • ${p.club}`,
      ticTacToeWins: p.ticTacToeWins,
      wordStreak: p.wordStreak,
      bestGuess: 3,
      totalPoints: p.totalPoints,
    }));
  }, [isLive, liveProfiles, liveUid, state.leaderboard]);

  // Subtle tab-title flashing notification for unread messages
  const totalUnread = useMemo(
    () => channels.reduce((sum, ch) => sum + ch.unreadCount, 0),
    [channels]
  );

  useEffect(() => {
    if (studyMode) {
      document.title = 'Class Schedule — NVD';
      return;
    }
    if (totalUnread === 0) {
      document.title = isLive ? 'NVD Hub — Live Sync' : 'NVD Hub — Demarest Student Workspace';
      return;
    }
    let flip = false;
    const base = 'NVD Hub — Demarest';
    const alertTitle = `(${totalUnread}) Schedule • NVD Hub`;
    document.title = alertTitle;
    const id = window.setInterval(() => {
      flip = !flip;
      document.title = flip ? base : alertTitle;
    }, 2800);
    return () => {
      window.clearInterval(id);
      document.title = base;
    };
  }, [totalUnread, studyMode, isLive]);

  // Auto-scroll chat only when a new message is added
  const prevMsgCountRef = useRef(activeMessages.length);
  useEffect(() => {
    if (activeMessages.length > prevMsgCountRef.current) {
      feedEndRef.current?.scrollIntoView({ behavior: state.lowBandwidth ? 'auto' : 'smooth' });
    }
    prevMsgCountRef.current = activeMessages.length;
  }, [activeMessages.length, state.lowBandwidth]);

  const handleSignIn = async () => {
    setAuthBusy(true);
    setAuthError(null);
    try {
      await signInWithPopup(auth, googleProvider);
      setAuthModalOpen(false);
      setPreviewEntered(false);
    } catch (err) {
      setAuthError(formatAuthErrorMessage(err));
    } finally {
      setAuthBusy(false);
    }
  };

  const handleSignOut = async () => {
    await signOut(auth);
    setLiveMyProfile(null);
    setLiveMyProfileLoaded(false);
    setLiveInviteCodes([]);
    setLiveProfiles([]);
    setLiveMessages([]);
    setLiveHomework([]);
    setLiveTargetType('channel');
    setLiveActiveId('ch-ap-calc');
    setPreviewEntered(false);
    setEditProfileOpen(false);
    setDirectoryOpen(false);
    setAddFriendsOpen(false);
    setOnboardingError(null);
    setInviteError(null);
  };

  const handleGenerateInviteCode = async (): Promise<InviteCodeRecord | null> => {
    setInviteError(null);
    if (isVerifiedLive && liveUid) {
      setInviteBusy(true);
      try {
        return await createInviteCodeLive({
          uid: liveUid,
          name: currentUser.name,
          grade: currentUser.grade,
        });
      } catch (err) {
        setInviteError(err instanceof Error ? err.message : 'Failed to generate verification code.');
        return null;
      } finally {
        setInviteBusy(false);
      }
    }
    // Local preview mode: produce a fresh unique code each click
    const nowMs = Date.now();
    const existingSet = new Set(previewInviteCodes.map((c) => c.code));
    let code = generateVerificationCode();
    while (existingSet.has(code)) {
      code = generateVerificationCode();
    }
    const created: InviteCodeRecord = {
      code,
      createdByUid: currentUser.id,
      createdByName: currentUser.name,
      createdByGrade: currentUser.grade,
      used: false,
      usedByUid: '',
      usedByName: '',
      createdAtMs: nowMs,
      expiresAtMs: nowMs + INVITE_CODE_TTL_MS,
    };
    setPreviewInviteCodes((prev) => [created, ...prev]);
    return created;
  };

  const handleRevokeInviteCode = (code: string) => {
    setInviteError(null);
    if (isVerifiedLive) {
      void revokeInviteCodeLive(code).catch((err) => {
        setInviteError(err instanceof Error ? err.message : 'Failed to revoke verification code.');
      });
      return;
    }
    setPreviewInviteCodes((prev) => prev.filter((item) => item.code !== code));
  };

  const handleSaveProfileSetup = async (next: {
    name: string;
    grade: string;
    club: string;
    accentColor: string;
    verificationCode: string;
  }) => {
    const initials = computeInitials(next.name);
    if (isLive && liveUid) {
      setProfileSaving(true);
      setOnboardingError(null);
      try {
        if (!liveMyProfile?.onboardingComplete) {
          const result = await completeOnboardingWithCodeLive({
            uid: liveUid,
            userEmail: fbUser?.email ?? null,
            name: next.name,
            initials,
            grade: next.grade,
            club: next.club,
            accentColor: next.accentColor,
            verificationCode: next.verificationCode,
          });
          if (!result.ok) {
            setOnboardingError(result.error);
          }
        } else {
          await updateProfilePatchLive(liveUid, {
            name: next.name,
            initials,
            grade: next.grade,
            club: next.club,
            accentColor: next.accentColor,
          });
          setEditProfileOpen(false);
        }
      } catch (err) {
        setOnboardingError(err instanceof Error ? err.message : 'Could not complete sign-up.');
      } finally {
        setProfileSaving(false);
      }
      return;
    }
    setState((prev) => ({
      ...prev,
      currentUser: {
        ...prev.currentUser,
        name: next.name,
        initials,
        grade: next.grade,
        club: next.club,
        accentColor: next.accentColor,
      },
    }));
    setEditProfileOpen(false);
  };

  const handleMessageStudent = async (student: StudentProfile) => {
    if (isLive && liveUid) {
      const dmId = await ensureDirectThread(liveUid, student.id);
      setLiveTargetType('dm');
      setLiveActiveId(dmId);
      return;
    }
    const existingDm = channels.find((c) => c.kind === 'dm' && c.friendId === student.id);
    if (existingDm) {
      await handleSelectChannel(existingDm.id);
    }
  };

  const appendMessage = useCallback(
    (payload: Partial<Message> & { tier: MessageTier; kind: Message['kind']; text: string }) => {
      if (isLive && liveUid) {
        void sendMessageLive(liveTargetType, liveActiveId, currentUser, payload);
        return;
      }
      const now = Date.now();
      const timeLabel = new Date().toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
      const newMsg: Message = {
        id: `m-${now}-${Math.random().toString(36).slice(2, 6)}`,
        channelId: activeChannel.id,
        senderId: currentUser.id,
        senderName: currentUser.name,
        senderInitials: currentUser.initials,
        senderColor: currentUser.accentColor,
        senderFlair: `${currentUser.grade} • ${currentUser.club}`,
        timestampLabel: timeLabel,
        createdAt: now,
        tier: payload.tier,
        kind: payload.kind,
        text: payload.text,
        viewDurationSec: payload.viewDurationSec ?? 10,
        expiresAt: payload.tier === 'ephemeral' ? now + 4 * 3600 * 1000 : undefined,
        keepUntilLabel: payload.tier === 'keep' ? 'Sun 11:59 PM' : undefined,
        doodleDataUrl: payload.doodleDataUrl,
        flipbookFrames: payload.flipbookFrames,
        meme: payload.meme,
        whisper: payload.whisper,
        hallway: payload.hallway,
        reactions: [],
      };
      setState((prev) => ({
        ...prev,
        messages: [...prev.messages, newMsg],
      }));
    },
    [isLive, liveUid, liveTargetType, liveActiveId, activeChannel.id, currentUser]
  );

  // Global keyboard shortcuts
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (viewingSnap) return setViewingSnap(null);
        if (authModalOpen) return setAuthModalOpen(false);
        if (addFriendsOpen) return setAddFriendsOpen(false);
        if (directoryOpen) return setDirectoryOpen(false);
        if (editProfileOpen) return setEditProfileOpen(false);
        if (snapStudioOpen) {
          setSnapStudioOpen(false);
          setPastedNotice(null);
          return;
        }
        if (gamesOpen) return setGamesOpen(false);
        if (libraryOpen) return setLibraryOpen(false);
        if (capsuleOpen) return setCapsuleOpen(false);
        setStudyMode((prev) => !prev);
        return;
      }

      const tag = (e.target as HTMLElement | null)?.tagName;
      const typing = tag === 'INPUT' || tag === 'TEXTAREA' || (e.target as HTMLElement | null)?.isContentEditable;

      if (e.code === 'Space' && !typing && !studyMode && !snapStudioOpen && !gamesOpen && !libraryOpen && !capsuleOpen && !authModalOpen && !directoryOpen && !addFriendsOpen && !editProfileOpen) {
        const latestEphemeral = [...activeMessages]
          .reverse()
          .find((m) => m.tier === 'ephemeral' && !m.viewedAt);
        if (latestEphemeral && !viewingSnap) {
          e.preventDefault();
          setViewingSnap(latestEphemeral);
        }
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      if (e.code === 'Space' && viewingSnap) setViewingSnap(null);
    };

    const onPaste = (e: ClipboardEvent) => {
      if (studyMode) return;
      const hasImage = Array.from(e.clipboardData?.items || []).some((it) =>
        it.type.startsWith('image/')
      );
      if (hasImage) {
        setPastedNotice('Image detected from clipboard — ready to caption with NVD stickers.');
        setSnapStudioTab('meme');
        setSnapStudioOpen(true);
      }
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('paste', onPaste);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('paste', onPaste);
    };
  }, [activeMessages, addFriendsOpen, authModalOpen, capsuleOpen, directoryOpen, editProfileOpen, gamesOpen, libraryOpen, snapStudioOpen, studyMode, viewingSnap]);

  const handleSelectChannel = async (channelId: string) => {
    const target = channels.find((c) => c.id === channelId);
    if (isLive && liveUid) {
      if (target?.kind === 'dm' && target.friendId) {
        const dmId = await ensureDirectThread(liveUid, target.friendId);
        setLiveTargetType('dm');
        setLiveActiveId(dmId);
      } else {
        setLiveTargetType('channel');
        setLiveActiveId(channelId);
      }
      return;
    }
    setState((prev) => ({
      ...prev,
      activeChannelId: channelId,
      channels: prev.channels.map((ch) => (ch.id === channelId ? { ...ch, unreadCount: 0 } : ch)),
    }));
  };

  const handleSendComposer = (overrideTier?: MessageTier) => {
    const trimmed = composerText.trim();
    if (!trimmed) return;
    appendMessage({
      tier: overrideTier ?? composerTier,
      kind: 'text',
      text: trimmed,
      viewDurationSec: 10,
    });
    setComposerText('');
  };

  const handleSendHallwayPing = () => {
    appendMessage({
      tier: 'ephemeral',
      kind: 'hallway',
      text: 'Walk with me ping',
      hallway: {
        fromSpot: 'Room A-304 Door',
        toSpot: 'Commons Courtyard Exit',
        note: 'Walking down right after the bell — meet me by the stairs!',
        passingWindow: 'Next Passing Bell',
      },
      viewDurationSec: 12,
    });
    setHallwayBanner(`Sent "Walk With Me" ping to ${activeChannel.name}`);
    window.setTimeout(() => setHallwayBanner(null), 2600);
  };

  const handleVoteSos = (channelId: string, vote: 'yes' | 'no' | 'unsure') => {
    if (isLive && liveUid) {
      void castSosVoteLive(channelId, liveUid, vote);
      return;
    }
    setState((prev) => ({
      ...prev,
      channels: prev.channels.map((ch) => {
        if (ch.id !== channelId || !ch.sosVote) return ch;
        const next = { ...ch.sosVote };
        if (next.userVote === vote) return ch;
        if (next.userVote === 'yes') next.yesCount = Math.max(0, next.yesCount - 1);
        if (next.userVote === 'no') next.noCount = Math.max(0, next.noCount - 1);
        if (next.userVote === 'unsure') next.unsureCount = Math.max(0, next.unsureCount - 1);
        if (vote === 'yes') next.yesCount += 1;
        if (vote === 'no') next.noCount += 1;
        if (vote === 'unsure') next.unsureCount += 1;
        next.userVote = vote;
        return { ...ch, sosVote: next };
      }),
    }));
  };

  const handleReact = (messageId: string, emoji: string) => {
    if (isLive) {
      // Optimistic local emoji counter inside live feed
      setLiveMessages((prev) =>
        prev.map((m) => {
          if (m.id !== messageId) return m;
          const existing = m.reactions.find((r) => r.emoji === emoji);
          if (existing) {
            const toggled = !existing.reacted;
            const nextCount = toggled ? existing.count + 1 : Math.max(0, existing.count - 1);
            return {
              ...m,
              reactions:
                nextCount === 0
                  ? m.reactions.filter((r) => r.emoji !== emoji)
                  : m.reactions.map((r) => (r.emoji === emoji ? { ...r, count: nextCount, reacted: toggled } : r)),
            };
          }
          return { ...m, reactions: [...m.reactions, { emoji, count: 1, reacted: true }] };
        })
      );
      return;
    }
    setState((prev) => ({
      ...prev,
      messages: prev.messages.map((m) => {
        if (m.id !== messageId) return m;
        const existing = m.reactions.find((r) => r.emoji === emoji);
        if (existing) {
          const toggled = !existing.reacted;
          const nextCount = toggled ? existing.count + 1 : Math.max(0, existing.count - 1);
          const reactions =
            nextCount === 0
              ? m.reactions.filter((r) => r.emoji !== emoji)
              : m.reactions.map((r) => (r.emoji === emoji ? { ...r, count: nextCount, reacted: toggled } : r));
          return { ...m, reactions };
        }
        return { ...m, reactions: [...m.reactions, { emoji, count: 1, reacted: true }] };
      }),
    }));
  };

  const handleCompleteSnapView = (messageId: string) => {
    setViewingSnap(null);
    if (isLive) {
      setViewedLocalSnapIds((prev) => ({ ...prev, [messageId]: Date.now() }));
      return;
    }
    setState((prev) => ({
      ...prev,
      messages: prev.messages.map((m) => (m.id === messageId ? { ...m, viewedAt: Date.now() } : m)),
    }));
  };

  const handleTogglePinTier = (messageId: string) => {
    if (isLive && liveUid) {
      const target = liveMessages.find((m) => m.id === messageId);
      if (target && target.senderId === liveUid) {
        const nextTier: MessageTier = target.tier === 'keep' ? 'ephemeral' : 'keep';
        void toggleMessageTierLive(liveTargetType, liveActiveId, messageId, nextTier);
      }
      return;
    }
    setState((prev) => ({
      ...prev,
      messages: prev.messages.map((m) => {
        if (m.id !== messageId) return m;
        const nextTier: MessageTier = m.tier === 'keep' ? 'ephemeral' : 'keep';
        return {
          ...m,
          tier: nextTier,
          viewedAt: undefined,
          keepUntilLabel: nextTier === 'keep' ? 'Sun 11:59 PM' : undefined,
        };
      }),
    }));
  };

  const handleVotePoll = (optionId: string) => {
    if (isLive && liveUid) {
      void castPollVoteLive('poll-daily-1', liveUid, optionId);
      return;
    }
    setState((prev) => {
      const p = prev.poll;
      if (p.userOptionId === optionId) return prev;
      const options = p.options.map((o) => {
        let votes = o.votes;
        if (p.userOptionId === o.id) votes = Math.max(0, votes - 1);
        if (o.id === optionId) votes += 1;
        return { ...o, votes };
      });
      return { ...prev, poll: { ...p, userOptionId: optionId, options } };
    });
  };

  const handleChangeDay = (day: RotatingDay) => {
    setState((prev) => ({ ...prev, rotatingDay: day }));
  };

  const handleSetLunchLocation = (loc: LunchLocation) => {
    if (isLive && liveUid) {
      void updateProfilePatchLive(liveUid, { lunchLocation: loc });
      return;
    }
    setState((prev) => ({
      ...prev,
      currentUser: { ...prev.currentUser, lunchLocation: loc },
    }));
  };

  const handleTicTacToeFinish = (result: 'win' | 'loss' | 'draw') => {
    if (isLive && liveUid && liveMe) {
      void updateProfilePatchLive(liveUid, {
        ticTacToeWins: liveMe.ticTacToeWins + (result === 'win' ? 1 : 0),
        ticTacToeLosses: liveMe.ticTacToeLosses + (result === 'loss' ? 1 : 0),
        ticTacToeDraws: liveMe.ticTacToeDraws + (result === 'draw' ? 1 : 0),
        totalPoints: liveMe.totalPoints + (result === 'win' ? 15 : result === 'draw' ? 5 : 0),
      });
      return;
    }
    setState((prev) => {
      const score = { ...prev.ticTacToeScore };
      if (result === 'win') score.wins += 1;
      if (result === 'loss') score.losses += 1;
      if (result === 'draw') score.draws += 1;
      const lb = prev.leaderboard.map((entry) =>
        entry.id === 'me'
          ? {
              ...entry,
              ticTacToeWins: result === 'win' ? entry.ticTacToeWins + 1 : entry.ticTacToeWins,
              totalPoints: entry.totalPoints + (result === 'win' ? 15 : result === 'draw' ? 5 : 0),
            }
          : entry
      );
      return { ...prev, ticTacToeScore: score, leaderboard: lb };
    });
  };

  const handleSubmitWordGuess = (row: WordGuessRow, solved: boolean) => {
    setState((prev) => ({
      ...prev,
      wordleGuesses: [...prev.wordleGuesses, row],
      wordleSolved: solved,
      leaderboard:
        !isLive && solved
          ? prev.leaderboard.map((entry) =>
              entry.id === 'me'
                ? { ...entry, wordStreak: entry.wordStreak + 1, totalPoints: entry.totalPoints + 40 }
                : entry
            )
          : prev.leaderboard,
    }));
    if (isLive && liveUid && liveMe && solved) {
      void updateProfilePatchLive(liveUid, {
        wordStreak: liveMe.wordStreak + 1,
        wordleDateKey: getTodayKey(),
        wordleSolved: true,
        totalPoints: liveMe.totalPoints + 40,
      });
    }
  };

  const needsOnboarding = Boolean(isLive && liveMyProfileLoaded && !liveMyProfile?.onboardingComplete);

  if (!authReady) {
    return (
      <div className="h-screen w-screen flex items-center justify-center bg-white dark:bg-[#0D1016] text-slate-500 dark:text-slate-400 text-sm">
        Loading NVD Hub...
      </div>
    );
  }

  if (!isLive && !previewEntered) {
    return (
      <SignInScreen
        busy={authBusy}
        error={authError}
        theme={state.theme}
        onToggleTheme={() =>
          setState((prev) => ({ ...prev, theme: prev.theme === 'dark' ? 'light' : 'dark' }))
        }
        onSignIn={() => void handleSignIn()}
        onEnterPreview={() => {
          setAuthError(null);
          setPreviewEntered(true);
        }}
      />
    );
  }

  if (isLive && !liveMyProfileLoaded) {
    return (
      <div className="h-screen w-screen flex items-center justify-center bg-white dark:bg-[#0D1016] text-slate-500 dark:text-slate-400 text-sm">
        Verifying your NVD Hub account...
      </div>
    );
  }

  if (needsOnboarding) {
    return (
      <div className="h-screen w-screen flex flex-col bg-slate-50 dark:bg-[#0D1016] text-slate-900 dark:text-slate-100">
        <header className="h-14 px-6 border-b border-slate-200 dark:border-[#232938] bg-white dark:bg-[#10141D] flex items-center justify-between">
          <div className="text-sm font-bold tracking-tight">NVD Hub · Verification Required</div>
          <div className="flex items-center gap-3">
            <span className="text-xs text-slate-500 dark:text-slate-400 hidden sm:inline">
              {fbUser?.email}
            </span>
            <button
              type="button"
              onClick={() => void handleSignOut()}
              className="px-2.5 py-1.5 rounded-md border border-slate-200 dark:border-[#283145] text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-[#1B2232] inline-flex items-center gap-1.5"
            >
              <LogOut className="w-3.5 h-3.5" />
              Sign out
            </button>
          </div>
        </header>
        <div className="flex-1">
          <GradeSetupModal
            mode="onboarding"
            initialName={currentUser.name}
            initialGrade={currentUser.grade}
            initialClub={currentUser.club}
            initialColor={currentUser.accentColor}
            requireVerificationCode
            isBootstrapOwner={isBootstrapOwner}
            busy={profileSaving}
            serverError={onboardingError}
            onSave={(profile) => void handleSaveProfileSetup(profile)}
          />
        </div>
      </div>
    );
  }

  if (studyMode) {
    return (
      <StudyDashboard
        rotatingDay={state.rotatingDay}
        schoolSeconds={schoolSeconds}
        homework={homework}
        onChangeDay={handleChangeDay}
        onToggleHomework={(id) => {
          if (isLive && liveUid) {
            const item = liveHomework.find((h) => h.id === id);
            if (item) void toggleHomeworkLive(liveUid, item);
            return;
          }
          setState((prev) => ({
            ...prev,
            homework: prev.homework.map((h) => (h.id === id ? { ...h, done: !h.done } : h)),
          }));
        }}
        onAddHomework={(course, task, dueLabel) => {
          if (isLive && liveUid) {
            void addHomeworkLive(liveUid, course, task, dueLabel);
            return;
          }
          setState((prev) => ({
            ...prev,
            homework: [{ id: `hw-${Date.now()}`, course, task, dueLabel, done: false }, ...prev.homework],
          }));
        }}
        onDeleteHomework={(id) => {
          if (isLive && liveUid) {
            void deleteHomeworkLive(liveUid, id);
            return;
          }
          setState((prev) => ({
            ...prev,
            homework: prev.homework.filter((h) => h.id !== id),
          }));
        }}
        onExit={() => setStudyMode(false)}
      />
    );
  }

  return (
    <div className="h-screen w-screen flex overflow-hidden bg-white dark:bg-[#0D1016] text-slate-900 dark:text-slate-100">
      <Sidebar
        currentUser={currentUser}
        channels={channels}
        friends={friends}
        activeChannelId={activeChannel.id}
        onSelectChannel={(id) => void handleSelectChannel(id)}
        onUpdateVibeCheck={(next) => {
          if (isLive && liveUid) {
            void updateProfilePatchLive(liveUid, { vibeCheck: next });
            return;
          }
          setState((prev) => ({
            ...prev,
            currentUser: { ...prev.currentUser, vibeCheck: next },
          }));
        }}
        onOpenLibraryMap={() => setLibraryOpen(true)}
        onOpenTimeCapsule={() => setCapsuleOpen(true)}
        onOpenDirectory={() => setDirectoryOpen(true)}
        onOpenAddFriends={() => {
          setInviteError(null);
          setAddFriendsOpen(true);
        }}
        onEditProfile={() => setEditProfileOpen(true)}
        isLiveSync={isLive}
        onOpenAuth={() => setAuthModalOpen(true)}
        onSignOut={() => void handleSignOut()}
      />

      <main className="flex-1 min-w-0 h-full flex flex-col">
        <header className="h-14 px-5 border-b border-slate-200 dark:border-[#232938] bg-white dark:bg-[#10141D] flex items-center justify-between gap-4 shrink-0">
          <div className="min-w-0 flex items-center gap-2.5">
            <BookOpen className="w-4 h-4 text-blue-500 shrink-0" />
            <div className="min-w-0">
              <h1 className="text-[15px] font-bold tracking-tight truncate leading-tight">
                {activeChannel.name}
              </h1>
              <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                {activeChannel.subtitle} · {activeChannel.memberCount}{' '}
                {activeChannel.memberCount === 1 ? 'student' : 'students'}
                {isLive ? ' · Live' : ' · Preview'}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => setDirectoryOpen(true)}
              className="px-2.5 py-1.5 rounded-md border border-slate-200 dark:border-[#283145] text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-[#1B2232] inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors"
              title="Browse classmates in your grade"
            >
              <Users className="w-3.5 h-3.5 text-blue-500" />
              {currentUser.grade}
            </button>
            {!isLive && (
              <button
                type="button"
                onClick={() => setAuthModalOpen(true)}
                className="px-2.5 py-1.5 rounded-md border border-blue-500/40 bg-blue-500/10 text-xs font-medium text-blue-600 dark:text-blue-300 hover:bg-blue-500/20 inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors"
              >
                <Cloud className="w-3.5 h-3.5" />
                Go Live
              </button>
            )}
            <button
              type="button"
              onClick={handleSendHallwayPing}
              className="px-2.5 py-1.5 rounded-md border border-slate-200 dark:border-[#283145] text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-[#1B2232] inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors"
              title="Send a passing-time meetup alert"
            >
              <Footprints className="w-3.5 h-3.5 text-amber-500" />
              Walk With Me
            </button>
            <button
              type="button"
              onClick={() => setGamesOpen(true)}
              className="px-2.5 py-1.5 rounded-md border border-slate-200 dark:border-[#283145] text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-[#1B2232] inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors"
            >
              <Gamepad2 className="w-3.5 h-3.5 text-violet-500" />
              Games
            </button>
            <button
              type="button"
              onClick={() => setState((prev) => ({ ...prev, lowBandwidth: !prev.lowBandwidth }))}
              aria-label={state.lowBandwidth ? 'Disable low-bandwidth mode' : 'Enable low-bandwidth mode'}
              title="Low-Bandwidth Mode for crowded school Wi-Fi"
              className={`px-2.5 py-1.5 rounded-md border text-xs font-medium inline-flex items-center gap-1.5 whitespace-nowrap transition-colors shrink-0 ${
                state.lowBandwidth
                  ? 'bg-amber-400/20 border-amber-400 text-amber-600 dark:text-amber-300'
                  : 'border-slate-200 dark:border-[#283145] text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-[#1B2232]'
              }`}
            >
              <WifiOff className="w-3.5 h-3.5" />
              Lite
            </button>
            <button
              type="button"
              onClick={() =>
                setState((prev) => ({ ...prev, theme: prev.theme === 'dark' ? 'light' : 'dark' }))
              }
              aria-label={state.theme === 'dark' ? 'Switch to Minimal Workspace light mode' : 'Switch to Sleek Dark mode'}
              title="Toggle Sleek Dark / Minimal Workspace theme"
              className="p-1.5 rounded-md border border-slate-200 dark:border-[#283145] text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-[#1B2232] transition-colors shrink-0"
            >
              {state.theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>
            <button
              type="button"
              onClick={() => setStudyMode(true)}
              className="px-2.5 py-1.5 rounded-md bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors"
              title="Panic / Clean Study Dashboard (Esc)"
            >
              <ShieldCheck className="w-3.5 h-3.5" />
              Study View
            </button>
            {!state.rightRailOpen && (
              <button
                type="button"
                onClick={() => setState((prev) => ({ ...prev, rightRailOpen: true }))}
                aria-label="Open My Day panel"
                className="p-1.5 rounded-md border border-slate-200 dark:border-[#283145] text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-[#1B2232] shrink-0"
              >
                <PanelRightOpen className="w-4 h-4" />
              </button>
            )}
          </div>
        </header>

        <ChannelTopWidgets channel={activeChannel} onVoteSos={handleVoteSos} />

        {hallwayBanner && (
          <div className="px-5 py-1.5 text-xs font-medium bg-amber-400/15 text-amber-700 dark:text-amber-300 border-b border-amber-400/30">
            {hallwayBanner}
          </div>
        )}

        <div className="flex-1 overflow-y-auto pane-scroll px-5 py-5 space-y-5 bg-white dark:bg-[#0D1016]">
          {activeMessages.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center gap-2 py-12">
              <p className="text-sm font-semibold text-slate-700 dark:text-slate-200">
                Quiet in {activeChannel.name}
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400 max-w-xs">
                {isLive
                  ? 'Send the first live message or sketch a doodle — anyone signed in will see it right away.'
                  : 'Drop a quick note below or open Snap Studio to sketch a doodle for class.'}
              </p>
            </div>
          ) : (
            activeMessages.map((msg) => (
              <MessageBubble
                key={msg.id}
                message={msg}
                isOwn={msg.senderId === currentUser.id}
                lowBandwidth={state.lowBandwidth}
                onReact={handleReact}
                onViewSnap={(m) => setViewingSnap(m)}
                onTogglePinTier={handleTogglePinTier}
              />
            ))
          )}
          <div ref={feedEndRef} />
        </div>

        <div className="px-5 py-3 border-t border-slate-200 dark:border-[#232938] bg-slate-50/70 dark:bg-[#10141D] shrink-0">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setPastedNotice(null);
                setSnapStudioTab('doodle');
                setSnapStudioOpen(true);
              }}
              aria-label="Open Snap Studio"
              className="px-3 py-2.5 rounded-lg border border-slate-200 dark:border-[#2B3447] bg-white dark:bg-[#171D2A] text-xs font-semibold text-slate-800 dark:text-slate-100 hover:border-violet-500/60 transition-colors inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
            >
              <PenTool className="w-3.5 h-3.5 text-violet-500" />
              Snap Studio
            </button>

            <div className="flex-1 flex items-center rounded-lg border border-slate-200 dark:border-[#2B3447] bg-white dark:bg-[#171D2A] px-3 focus-within:ring-2 focus-within:ring-blue-500/40">
              <input
                type="text"
                value={composerText}
                onChange={(e) => setComposerText(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && e.shiftKey) {
                    e.preventDefault();
                    handleSendComposer('keep');
                  } else if (e.key === 'Enter') {
                    e.preventDefault();
                    handleSendComposer();
                  }
                }}
                placeholder={`Message ${activeChannel.name}... (Enter: Snap · Shift+Enter: Keep)`}
                aria-label={`Message ${activeChannel.name}`}
                className="w-full py-2.5 text-sm bg-transparent text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none"
              />
              <button
                type="button"
                onClick={() => setComposerTier((t) => (t === 'ephemeral' ? 'keep' : 'ephemeral'))}
                className={`ml-2 px-2 py-1 rounded text-[11px] font-medium whitespace-nowrap shrink-0 transition-colors ${
                  composerTier === 'keep'
                    ? 'bg-blue-600/15 text-blue-600 dark:text-blue-400'
                    : 'bg-violet-600/15 text-violet-600 dark:text-violet-300'
                }`}
                title="Toggle default send tier"
              >
                {composerTier === 'keep' ? 'Keep' : 'Snap'}
              </button>
            </div>

            <button
              type="button"
              onClick={() => handleSendComposer('keep')}
              title="Send as pinned Keep message (Shift+Enter)"
              aria-label="Send pinned Keep message"
              className="p-2.5 rounded-lg border border-blue-200 dark:border-blue-800/70 bg-blue-50 dark:bg-blue-950/40 text-blue-600 dark:text-blue-400 hover:bg-blue-100 dark:hover:bg-blue-900/50 transition-colors shrink-0"
            >
              <Pin className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={() => handleSendComposer()}
              aria-label="Send message"
              className="px-3.5 py-2.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors"
            >
              <Send className="w-3.5 h-3.5" />
              Send
            </button>
          </div>
        </div>
      </main>

      {state.rightRailOpen && (
        <RightRail
          rotatingDay={state.rotatingDay}
          schoolSeconds={schoolSeconds}
          onChangeDay={handleChangeDay}
          currentUser={currentUser}
          friends={friends}
          onSetLunchLocation={handleSetLunchLocation}
          poll={poll}
          onVotePoll={handleVotePoll}
          onClose={() => setState((prev) => ({ ...prev, rightRailOpen: false }))}
        />
      )}

      {snapStudioOpen && (
        <SnapStudioModal
          channelName={activeChannel.name}
          initialTab={snapStudioTab}
          pastedNotice={pastedNotice}
          onClose={() => {
            setSnapStudioOpen(false);
            setPastedNotice(null);
          }}
          onSendSnap={appendMessage}
        />
      )}

      {gamesOpen && (
        <MiniGamesModal
          leaderboard={leaderboard}
          ticTacToeScore={
            isLive && liveMe
              ? {
                  wins: liveMe.ticTacToeWins,
                  losses: liveMe.ticTacToeLosses,
                  draws: liveMe.ticTacToeDraws,
                }
              : state.ticTacToeScore
          }
          wordleGuesses={state.wordleGuesses}
          wordleSolved={state.wordleSolved}
          onTicTacToeFinish={handleTicTacToeFinish}
          onSubmitWordGuess={handleSubmitWordGuess}
          onClose={() => setGamesOpen(false)}
        />
      )}

      {libraryOpen && (
        <LibraryMapModal
          zones={libraryZones}
          userZoneId={userLibraryZoneId}
          currentUser={currentUser}
          onSelectZone={(zoneId) => {
            if (isLive && liveUid) {
              void updateProfilePatchLive(liveUid, { libraryZoneId: zoneId });
              return;
            }
            setState((prev) => ({ ...prev, userLibraryZoneId: zoneId }));
          }}
          onClose={() => setLibraryOpen(false)}
        />
      )}

      {capsuleOpen && (
        <TimeCapsuleModal
          messages={isLive ? liveMessages : state.messages}
          poll={poll}
          leaderboard={leaderboard}
          onClose={() => setCapsuleOpen(false)}
        />
      )}

      {viewingSnap && (
        <HoldToViewOverlay
          message={viewingSnap}
          lowBandwidth={state.lowBandwidth}
          onComplete={handleCompleteSnapView}
          onClose={() => setViewingSnap(null)}
        />
      )}

      {authModalOpen && (
        <AuthGateModal
          busy={authBusy}
          error={authError}
          onSignIn={() => void handleSignIn()}
          onClose={() => setAuthModalOpen(false)}
        />
      )}

      {directoryOpen && (
        <GradeDirectoryModal
          currentUser={currentUser}
          students={friends}
          isLiveSync={isLive}
          onMessageStudent={(student) => void handleMessageStudent(student)}
          onClose={() => setDirectoryOpen(false)}
        />
      )}

      {addFriendsOpen && (
        <AddFriendsModal
          codes={isVerifiedLive ? liveInviteCodes : previewInviteCodes}
          isLiveSync={isVerifiedLive}
          busy={inviteBusy}
          error={inviteError}
          onGenerateCode={handleGenerateInviteCode}
          onRevokeCode={handleRevokeInviteCode}
          onOpenDirectory={() => setDirectoryOpen(true)}
          onClose={() => setAddFriendsOpen(false)}
        />
      )}

      {editProfileOpen && (
        <GradeSetupModal
          mode="edit"
          initialName={currentUser.name}
          initialGrade={currentUser.grade}
          initialClub={currentUser.club}
          initialColor={currentUser.accentColor}
          busy={profileSaving}
          serverError={onboardingError}
          onSave={(profile) => void handleSaveProfileSetup(profile)}
          onClose={() => setEditProfileOpen(false)}
        />
      )}
    </div>
  );
}
