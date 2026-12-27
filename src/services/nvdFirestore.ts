import type { User } from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
  writeBatch,
  type Unsubscribe,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from './firebaseClient';
import type {
  Channel,
  DailyPoll,
  HomeworkItem,
  InviteCodeRecord,
  LunchLocation,
  Message,
  MessageTier,
  PeriodStatus,
  StudentProfile,
} from '../types/nvd';
import { getTodayKey } from '../data/seedData';
import {
  clampVibeCheck,
  generateVerificationCode,
  INVITE_CODE_TTL_MS,
  isValidNvnetEmail,
  isValidVerificationCodeFormat,
  normalizeVerificationCode,
} from '../utils/nvdLogic';

// Verbatim constraints mirrored from firebase-blueprint.json
const LIMITS = {
  NAME: 80,
  INITIALS: 4,
  GRADE: 12,
  CLUB: 40,
  VIBE: 64,
  TEXT: 1200,
  DATA_URL: 180000,
  FRAME_URL: 75000,
  COURSE: 60,
  TASK: 240,
  DUE: 40,
} as const;

const ACCENT_PALETTE = ['#3b82f6', '#6366f1', '#a855f7', '#06b6d4', '#ec4899', '#eab308'];

function pickAccent(uid: string): string {
  let hash = 0;
  for (let i = 0; i < uid.length; i++) hash = (hash * 31 + uid.charCodeAt(i)) >>> 0;
  return ACCENT_PALETTE[hash % ACCENT_PALETTE.length];
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'NV';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase().slice(0, LIMITS.INITIALS);
}

function clampStr(value: string | undefined, max: number): string {
  return (value ?? '').slice(0, max);
}

export function makeSafeId(prefix: string): string {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`.replace(
    /[^a-zA-Z0-9_-]/g,
    ''
  );
}

export function makeDmThreadId(uidA: string, uidB: string): string {
  const sorted = [uidA, uidB].sort();
  return `dm_${sorted[0]}_${sorted[1]}`.slice(0, 175).replace(/[^a-zA-Z0-9_-]/g, '_');
}

function timestampToMs(val: unknown): number {
  if (val instanceof Timestamp) return val.toMillis();
  return Date.now();
}

function timestampToLabel(val: unknown): string {
  const ms = timestampToMs(val);
  return new Date(ms).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
}

export async function compressDataUrl(dataUrl: string, maxLen: number, maxWidth = 420): Promise<string> {
  if (!dataUrl || dataUrl.length <= maxLen || !dataUrl.startsWith('data:image/')) {
    return dataUrl.slice(0, maxLen);
  }
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      const scale = Math.min(1, maxWidth / (img.width || maxWidth));
      const canvas = document.createElement('canvas');
      canvas.width = Math.max(1, Math.round(img.width * scale));
      canvas.height = Math.max(1, Math.round(img.height * scale));
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        resolve(dataUrl.slice(0, maxLen));
        return;
      }
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      const compressed = canvas.toDataURL('image/jpeg', 0.62);
      resolve(compressed.length <= maxLen ? compressed : canvas.toDataURL('image/jpeg', 0.4).slice(0, maxLen));
    };
    img.onerror = () => resolve(dataUrl.slice(0, maxLen));
    img.src = dataUrl;
  });
}

export interface LiveProfileRecord extends StudentProfile {
  uid: string;
  libraryZoneId: string;
  ticTacToeWins: number;
  ticTacToeLosses: number;
  ticTacToeDraws: number;
  wordStreak: number;
  wordleDateKey: string;
  wordleSolved: boolean;
  onboardingComplete: boolean;
  verifiedByCode?: string;
  invitedByUid?: string;
  totalPoints: number;
}

export async function ensureUserAccount(user: User): Promise<void> {
  const uid = user.uid;
  const email = (user.email || 'student@example.com').slice(0, 160);
  const displayName = clampStr(user.displayName || email.split('@')[0] || 'NVD Student', LIMITS.NAME);
  const initials = getInitials(displayName);
  const isNvnet = isValidNvnetEmail(email);

  const privateRef = doc(db, 'users', uid, 'private', 'account');
  try {
    const existingPrivate = await getDoc(privateRef);
    if (!existingPrivate.exists()) {
      await setDoc(privateRef, {
        uid,
        email,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `users/${uid}/private/account`);
  }

  const profileRef = doc(db, 'profiles', uid);
  try {
    const existingProfile = await getDoc(profileRef);
    if (!existingProfile.exists()) {
      await setDoc(profileRef, {
        uid,
        visibility: 'campus',
        name: displayName,
        initials,
        grade: "'28",
        club: 'Norsemen',
        accentColor: pickAccent(uid),
        vibeCheck: 'Online on NVD Hub',
        periodStatus: 'In Class' as PeriodStatus,
        lunchLocation: 'Commons' as LunchLocation,
        libraryZoneId: '',
        streak: 1,
        streakSymbol: 'helmet',
        isNvnet,
        ticTacToeWins: 0,
        ticTacToeLosses: 0,
        ticTacToeDraws: 0,
        wordStreak: 0,
        wordleDateKey: getTodayKey(),
        wordleSolved: false,
        onboardingComplete: false,
        verifiedByCode: '',
        invitedByUid: '',
        totalPoints: 0,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `profiles/${uid}`);
  }
}

function mapProfileDoc(data: Record<string, unknown>): LiveProfileRecord {
  return {
    id: String(data.uid || ''),
    uid: String(data.uid || ''),
    name: String(data.name || 'Student'),
    handle: String(data.name || 'student').toLowerCase().replace(/\s+/g, '.'),
    email: '',
    grade: String(data.grade || "'28"),
    club: String(data.club || 'Norsemen'),
    initials: String(data.initials || 'NV'),
    accentColor: String(data.accentColor || '#3b82f6'),
    vibeCheck: String(data.vibeCheck || 'Online on NVD Hub'),
    periodStatus: (data.periodStatus as PeriodStatus) || 'In Class',
    lunchLocation: (data.lunchLocation as LunchLocation) || 'Commons',
    libraryZoneId: String(data.libraryZoneId || ''),
    streak: Number(data.streak ?? 1),
    streakSymbol: (data.streakSymbol as StudentProfile['streakSymbol']) || 'helmet',
    ticTacToeWins: Number(data.ticTacToeWins ?? 0),
    ticTacToeLosses: Number(data.ticTacToeLosses ?? 0),
    ticTacToeDraws: Number(data.ticTacToeDraws ?? 0),
    wordStreak: Number(data.wordStreak ?? 0),
    wordleDateKey: String(data.wordleDateKey || getTodayKey()),
    wordleSolved: Boolean(data.wordleSolved),
    onboardingComplete: Boolean(data.onboardingComplete),
    verifiedByCode: typeof data.verifiedByCode === 'string' ? data.verifiedByCode : '',
    invitedByUid: typeof data.invitedByUid === 'string' ? data.invitedByUid : '',
    totalPoints: Number(data.totalPoints ?? 0),
  };
}

export function subscribeMyProfile(
  uid: string,
  onData: (profile: LiveProfileRecord | null) => void
): Unsubscribe {
  const path = `profiles/${uid}`;
  return onSnapshot(
    doc(db, 'profiles', uid),
    (snap) => {
      if (!snap.exists()) {
        onData(null);
        return;
      }
      onData(mapProfileDoc(snap.data()));
    },
    (error) => handleFirestoreError(error, OperationType.GET, path)
  );
}

const STARTER_CHANNELS = [
  {
    id: 'ch-ap-calc',
    name: 'Per 3 AP Calc',
    kind: 'class' as const,
    subtitle: 'Room A-304 · A–D Rotation',
    periodLabel: 'Per 3',
    quizTitle: 'Derivatives & Chain Rule Quiz',
    quizDateLabel: 'Thu · Per 3',
    quizDaysLeft: 2,
    sosQuestion: 'Did we have HW tonight?',
  },
  {
    id: 'ch-us1',
    name: 'US1 Honors',
    kind: 'class' as const,
    subtitle: 'Room C-108 · Period 2',
    periodLabel: 'Per 2',
    quizTitle: 'Antebellum Reforms Essay Check',
    quizDateLabel: 'Fri · Per 2',
    quizDaysLeft: 3,
    sosQuestion: 'Is the reading guide graded tomorrow?',
  },
  {
    id: 'ch-bio',
    name: 'AP Bio Lab',
    kind: 'class' as const,
    subtitle: 'Room S-112 · Period 4',
    periodLabel: 'Per 4',
    quizTitle: 'Cellular Respiration Lab Report',
    quizDateLabel: 'Mon · Drop B',
    quizDaysLeft: 5,
    sosQuestion: 'Did we finish part 2 data?',
  },
  {
    id: 'ch-lunch',
    name: 'Unit Lunch Squad',
    kind: 'squad' as const,
    subtitle: 'Commons · Courtyard · Gym',
  },
  {
    id: 'ch-debate',
    name: 'Debate Club',
    kind: 'club' as const,
    subtitle: 'Room B-102 · Tuesdays',
  },
];

export async function ensureStarterCampusData(uid: string): Promise<void> {
  // Check a single sentinel channel first to avoid redundant writes
  const sentinelRef = doc(db, 'channels', 'ch-ap-calc');
  try {
    const sentinel = await getDoc(sentinelRef);
    if (!sentinel.exists()) {
      for (const ch of STARTER_CHANNELS) {
        const ref = doc(db, 'channels', ch.id);
        await setDoc(ref, {
          ...ch,
          visibility: 'campus',
          createdBy: uid,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'channels');
  }

  const pollRef = doc(db, 'polls', 'poll-daily-1');
  try {
    const existingPoll = await getDoc(pollRef);
    if (!existingPoll.exists()) {
      await setDoc(pollRef, {
        id: 'poll-daily-1',
        visibility: 'campus',
        question: 'Best NVD Unit Lunch spot on a sunny A-Day?',
        closesLabel: 'Closes 2:45 PM',
        optionIds: ['opt-courtyard', 'opt-commons', 'opt-library', 'opt-gym'],
        optionLabels: [
          'Outside Courtyard tables',
          'Commons main booth',
          'Library charging wall',
          'Open gym pickup',
        ],
        createdBy: uid,
        createdAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'polls/poll-daily-1');
  }
}

export function subscribeProfiles(onData: (profiles: LiveProfileRecord[]) => void): Unsubscribe {
  const path = 'profiles';
  const q = query(collection(db, path), where('visibility', '==', 'campus'), limit(120));
  return onSnapshot(
    q,
    (snap) => {
      const rows: LiveProfileRecord[] = snap.docs.map((d) => {
        const data = d.data();
        return {
          id: data.uid,
          uid: data.uid,
          name: data.name || 'Student',
          handle: (data.name || 'student').toLowerCase().replace(/\s+/g, '.'),
          email: '', // PII never exposed in /profiles
          grade: data.grade || "'28",
          club: data.club || 'Norsemen',
          initials: data.initials || 'NV',
          accentColor: data.accentColor || '#3b82f6',
          vibeCheck: data.vibeCheck || 'Online on NVD Hub',
          periodStatus: data.periodStatus || 'In Class',
          lunchLocation: data.lunchLocation || 'Commons',
          libraryZoneId: data.libraryZoneId || '',
          streak: Number(data.streak ?? 1),
          streakSymbol: data.streakSymbol || 'helmet',
          ticTacToeWins: Number(data.ticTacToeWins ?? 0),
          ticTacToeLosses: Number(data.ticTacToeLosses ?? 0),
          ticTacToeDraws: Number(data.ticTacToeDraws ?? 0),
          wordStreak: Number(data.wordStreak ?? 0),
          wordleDateKey: data.wordleDateKey || getTodayKey(),
          wordleSolved: Boolean(data.wordleSolved),
          onboardingComplete: Boolean(data.onboardingComplete),
          totalPoints: Number(data.totalPoints ?? 0),
        };
      });
      onData(rows);
    },
    (error) => handleFirestoreError(error, OperationType.LIST, path)
  );
}

export function subscribeChannels(onData: (channels: Channel[]) => void): Unsubscribe {
  const path = 'channels';
  const q = query(collection(db, path), where('visibility', '==', 'campus'), limit(25));
  return onSnapshot(
    q,
    (snap) => {
      const list: Channel[] = snap.docs.map((d) => {
        const data = d.data();
        return {
          id: data.id,
          name: data.name,
          kind: data.kind,
          subtitle: data.subtitle,
          periodLabel: data.periodLabel,
          memberCount: 1,
          unreadCount: 0,
          quiz: data.quizTitle
            ? {
                title: data.quizTitle,
                dateLabel: data.quizDateLabel || 'Soon',
                daysLeft: Number(data.quizDaysLeft ?? 2),
              }
            : undefined,
          sosVote: data.sosQuestion
            ? {
                question: data.sosQuestion,
                yesCount: 0,
                noCount: 0,
                unsureCount: 0,
                userVote: null,
              }
            : undefined,
        };
      });
      onData(list);
    },
    (error) => handleFirestoreError(error, OperationType.LIST, path)
  );
}

export async function ensureDirectThread(uidA: string, uidB: string): Promise<string> {
  const dmId = makeDmThreadId(uidA, uidB);
  const path = `directMessages/${dmId}`;
  const ref = doc(db, 'directMessages', dmId);
  try {
    const snap = await getDoc(ref);
    if (!snap.exists()) {
      const participants = [uidA, uidB].sort();
      await setDoc(ref, {
        id: dmId,
        participants,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    return dmId;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export function subscribeMessages(
  targetType: 'channel' | 'dm',
  targetId: string,
  onData: (messages: Message[]) => void
): Unsubscribe {
  const path =
    targetType === 'channel'
      ? `channels/${targetId}/messages`
      : `directMessages/${targetId}/messages`;
  const q = query(
    collection(db, path),
    where('channelId', '==', targetId),
    orderBy('createdAt', 'asc'),
    limit(80)
  );
  return onSnapshot(
    q,
    (snap) => {
      const rows: Message[] = snap.docs.map((d) => {
        const data = d.data();
        return {
          id: data.id,
          channelId: data.channelId,
          senderId: data.senderId,
          senderName: data.senderName,
          senderInitials: data.senderInitials,
          senderColor: data.senderColor,
          senderFlair: data.senderFlair,
          timestampLabel: timestampToLabel(data.createdAt),
          createdAt: timestampToMs(data.createdAt),
          tier: data.tier,
          kind: data.kind,
          text: data.text || '',
          viewDurationSec: data.viewDurationSec ?? 10,
          keepUntilLabel: data.keepUntilLabel,
          doodleDataUrl: data.doodleDataUrl,
          flipbookFrames: Array.isArray(data.flipbookFrames) ? data.flipbookFrames : undefined,
          meme: data.memeImageSrc
            ? {
                imageSrc: data.memeImageSrc,
                topText: data.memeTopText || '',
                bottomText: data.memeBottomText || '',
                sticker: data.memeSticker || undefined,
              }
            : undefined,
          whisper: data.whisperTranscript
            ? {
                durationSec: Number(data.whisperDurationSec ?? 6),
                transcript: data.whisperTranscript,
                waveform: [22, 46, 68, 36, 82, 52, 74, 30, 62, 44, 76, 38, 54, 28, 60, 40, 56, 32],
              }
            : undefined,
          hallway: data.hallwayFrom
            ? {
                fromSpot: data.hallwayFrom,
                toSpot: data.hallwayTo || 'Commons',
                note: data.hallwayNote || '',
                passingWindow: data.hallwayWindow || 'Next Bell',
              }
            : undefined,
          reactions: [],
        };
      });
      onData(rows);
    },
    (error) => handleFirestoreError(error, OperationType.LIST, path)
  );
}

export async function sendMessageLive(
  targetType: 'channel' | 'dm',
  targetId: string,
  sender: StudentProfile,
  payload: Partial<Message> & { tier: MessageTier; kind: Message['kind']; text: string }
): Promise<void> {
  const messageId = makeSafeId('msg');
  const colPath =
    targetType === 'channel'
      ? `channels/${targetId}/messages`
      : `directMessages/${targetId}/messages`;

  const docData: Record<string, unknown> = {
    id: messageId,
    channelId: targetId,
    senderId: sender.id,
    senderName: clampStr(sender.name, LIMITS.NAME),
    senderInitials: clampStr(sender.initials, LIMITS.INITIALS),
    senderColor: clampStr(sender.accentColor, 20),
    senderFlair: clampStr(`${sender.grade} • ${sender.club}`, 64),
    tier: payload.tier,
    kind: payload.kind,
    text: clampStr(payload.text, LIMITS.TEXT),
    viewDurationSec: Math.min(60, Math.max(1, payload.viewDurationSec ?? 10)),
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  if (payload.tier === 'keep') {
    docData.keepUntilLabel = 'Sun 11:59 PM';
  }
  if (payload.doodleDataUrl) {
    docData.doodleDataUrl = await compressDataUrl(payload.doodleDataUrl, LIMITS.DATA_URL, 480);
  }
  if (payload.flipbookFrames && payload.flipbookFrames.length > 0) {
    const sliced = payload.flipbookFrames.slice(0, 3);
    docData.flipbookFrames = await Promise.all(
      sliced.map((frame) => compressDataUrl(frame, LIMITS.FRAME_URL, 320))
    );
  }
  if (payload.meme) {
    docData.memeImageSrc = await compressDataUrl(payload.meme.imageSrc, LIMITS.DATA_URL, 480);
    docData.memeTopText = clampStr(payload.meme.topText, 120);
    docData.memeBottomText = clampStr(payload.meme.bottomText, 120);
    if (payload.meme.sticker) docData.memeSticker = clampStr(payload.meme.sticker, 32);
  }
  if (payload.whisper) {
    docData.whisperDurationSec = Math.min(60, Math.max(1, payload.whisper.durationSec));
    docData.whisperTranscript = clampStr(payload.whisper.transcript, 500);
  }
  if (payload.hallway) {
    docData.hallwayFrom = clampStr(payload.hallway.fromSpot, 80);
    docData.hallwayTo = clampStr(payload.hallway.toSpot, 80);
    docData.hallwayNote = clampStr(payload.hallway.note, 200);
    docData.hallwayWindow = clampStr(payload.hallway.passingWindow, 40);
  }

  try {
    await setDoc(doc(db, colPath, messageId), docData);
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `${colPath}/${messageId}`);
  }
}

export async function toggleMessageTierLive(
  targetType: 'channel' | 'dm',
  targetId: string,
  messageId: string,
  nextTier: MessageTier
): Promise<void> {
  const path =
    targetType === 'channel'
      ? `channels/${targetId}/messages/${messageId}`
      : `directMessages/${targetId}/messages/${messageId}`;
  try {
    await updateDoc(doc(db, path), {
      tier: nextTier,
      keepUntilLabel: nextTier === 'keep' ? 'Sun 11:59 PM' : '',
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export function subscribeSosVotes(
  channelId: string,
  currentUid: string,
  onData: (counts: { yes: number; no: number; unsure: number; userVote: 'yes' | 'no' | 'unsure' | null }) => void
): Unsubscribe {
  const path = `channels/${channelId}/sosVotes`;
  const q = query(collection(db, path), where('channelId', '==', channelId), limit(100));
  return onSnapshot(
    q,
    (snap) => {
      let yes = 0;
      let no = 0;
      let unsure = 0;
      let userVote: 'yes' | 'no' | 'unsure' | null = null;
      snap.docs.forEach((d) => {
        const data = d.data();
        if (data.choice === 'yes') yes++;
        else if (data.choice === 'no') no++;
        else if (data.choice === 'unsure') unsure++;
        if (data.uid === currentUid) userVote = data.choice;
      });
      onData({ yes, no, unsure, userVote });
    },
    (error) => handleFirestoreError(error, OperationType.LIST, path)
  );
}

export async function castSosVoteLive(
  channelId: string,
  uid: string,
  choice: 'yes' | 'no' | 'unsure'
): Promise<void> {
  const path = `channels/${channelId}/sosVotes/${uid}`;
  try {
    await setDoc(doc(db, path), {
      uid,
      channelId,
      choice,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export function subscribePoll(
  pollId: string,
  onData: (poll: Omit<DailyPoll, 'options' | 'userOptionId'> & { optionIds: string[]; optionLabels: string[] }) => void
): Unsubscribe {
  const path = `polls/${pollId}`;
  return onSnapshot(
    doc(db, 'polls', pollId),
    (snap) => {
      if (!snap.exists()) return;
      const d = snap.data();
      onData({
        id: d.id,
        question: d.question,
        closesLabel: d.closesLabel,
        optionIds: d.optionIds || [],
        optionLabels: d.optionLabels || [],
      });
    },
    (error) => handleFirestoreError(error, OperationType.GET, path)
  );
}

export function subscribePollVotes(
  pollId: string,
  currentUid: string,
  onData: (counts: Record<string, number>, userOptionId: string | null) => void
): Unsubscribe {
  const path = `polls/${pollId}/votes`;
  const q = query(collection(db, path), where('pollId', '==', pollId), limit(200));
  return onSnapshot(
    q,
    (snap) => {
      const counts: Record<string, number> = {};
      let userOpt: string | null = null;
      snap.docs.forEach((d) => {
        const data = d.data();
        const opt = String(data.optionId || '');
        counts[opt] = (counts[opt] || 0) + 1;
        if (data.uid === currentUid) userOpt = opt;
      });
      onData(counts, userOpt);
    },
    (error) => handleFirestoreError(error, OperationType.LIST, path)
  );
}

export async function castPollVoteLive(pollId: string, uid: string, optionId: string): Promise<void> {
  const path = `polls/${pollId}/votes/${uid}`;
  try {
    await setDoc(doc(db, path), {
      uid,
      pollId,
      optionId,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function updateProfilePatchLive(
  uid: string,
  patch: Partial<{
    name: string;
    initials: string;
    grade: string;
    club: string;
    accentColor: string;
    vibeCheck: string;
    periodStatus: PeriodStatus;
    lunchLocation: LunchLocation;
    libraryZoneId: string;
    ticTacToeWins: number;
    ticTacToeLosses: number;
    ticTacToeDraws: number;
    wordStreak: number;
    wordleDateKey: string;
    wordleSolved: boolean;
    onboardingComplete: boolean;
    totalPoints: number;
  }>
): Promise<void> {
  const clean: Record<string, unknown> = { updatedAt: serverTimestamp() };
  if (patch.name !== undefined) {
    const trimmed = patch.name.trim() || 'NVD Student';
    clean.name = clampStr(trimmed, LIMITS.NAME);
    clean.initials = clampStr(patch.initials ?? getInitials(trimmed), LIMITS.INITIALS);
  } else if (patch.initials !== undefined) {
    clean.initials = clampStr(patch.initials, LIMITS.INITIALS);
  }
  if (patch.grade !== undefined) clean.grade = clampStr(patch.grade.trim() || "'28", LIMITS.GRADE);
  if (patch.club !== undefined) clean.club = clampStr(patch.club.trim() || 'Norsemen', LIMITS.CLUB);
  if (patch.accentColor !== undefined) clean.accentColor = clampStr(patch.accentColor, 20);
  if (patch.vibeCheck !== undefined) clean.vibeCheck = clampStr(clampVibeCheck(patch.vibeCheck), LIMITS.VIBE);
  if (patch.periodStatus !== undefined) clean.periodStatus = patch.periodStatus;
  if (patch.lunchLocation !== undefined) clean.lunchLocation = patch.lunchLocation;
  if (patch.libraryZoneId !== undefined) clean.libraryZoneId = clampStr(patch.libraryZoneId, 40);
  if (patch.ticTacToeWins !== undefined) clean.ticTacToeWins = patch.ticTacToeWins;
  if (patch.ticTacToeLosses !== undefined) clean.ticTacToeLosses = patch.ticTacToeLosses;
  if (patch.ticTacToeDraws !== undefined) clean.ticTacToeDraws = patch.ticTacToeDraws;
  if (patch.wordStreak !== undefined) clean.wordStreak = patch.wordStreak;
  if (patch.wordleDateKey !== undefined) clean.wordleDateKey = patch.wordleDateKey;
  if (patch.wordleSolved !== undefined) clean.wordleSolved = patch.wordleSolved;
  if (patch.onboardingComplete !== undefined) clean.onboardingComplete = patch.onboardingComplete;
  if (patch.totalPoints !== undefined) clean.totalPoints = patch.totalPoints;

  const path = `profiles/${uid}`;
  try {
    await updateDoc(doc(db, path), clean);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export function subscribeHomeworkLive(uid: string, onData: (items: HomeworkItem[]) => void): Unsubscribe {
  const path = `users/${uid}/homework`;
  const q = query(collection(db, path), where('ownerId', '==', uid), limit(80));
  return onSnapshot(
    q,
    (snap) => {
      const items: HomeworkItem[] = snap.docs.map((d) => {
        const data = d.data();
        return {
          id: data.id,
          course: data.course,
          task: data.task,
          dueLabel: data.dueLabel,
          done: Boolean(data.done),
        };
      });
      onData(items);
    },
    (error) => handleFirestoreError(error, OperationType.LIST, path)
  );
}

export async function addHomeworkLive(
  uid: string,
  course: string,
  task: string,
  dueLabel: string
): Promise<void> {
  const id = makeSafeId('hw');
  const path = `users/${uid}/homework/${id}`;
  try {
    await setDoc(doc(db, path), {
      id,
      ownerId: uid,
      course: clampStr(course.trim() || 'Class', LIMITS.COURSE),
      task: clampStr(task.trim(), LIMITS.TASK),
      dueLabel: clampStr(dueLabel.trim() || 'Soon', LIMITS.DUE),
      done: false,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function toggleHomeworkLive(uid: string, item: HomeworkItem): Promise<void> {
  const path = `users/${uid}/homework/${item.id}`;
  try {
    await updateDoc(doc(db, path), {
      done: !item.done,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteHomeworkLive(uid: string, id: string): Promise<void> {
  const path = `users/${uid}/homework/${id}`;
  try {
    await deleteDoc(doc(db, path));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export function subscribeMyInviteCodes(
  uid: string,
  onData: (codes: InviteCodeRecord[]) => void
): Unsubscribe {
  const path = 'inviteCodes';
  const q = query(collection(db, path), where('createdByUid', '==', uid), limit(40));
  return onSnapshot(
    q,
    (snap) => {
      const records: InviteCodeRecord[] = snap.docs.map((d) => {
        const data = d.data();
        return {
          code: String(data.code || d.id),
          createdByUid: String(data.createdByUid || ''),
          createdByName: String(data.createdByName || 'Student'),
          createdByGrade: String(data.createdByGrade || "'28"),
          used: Boolean(data.used),
          usedByUid: String(data.usedByUid || ''),
          usedByName: String(data.usedByName || ''),
          createdAtMs: timestampToMs(data.createdAt),
          expiresAtMs: timestampToMs(data.expiresAt),
          usedAtMs: data.usedAt ? timestampToMs(data.usedAt) : undefined,
        };
      });
      records.sort((a, b) => b.createdAtMs - a.createdAtMs);
      onData(records);
    },
    (error) => handleFirestoreError(error, OperationType.LIST, path)
  );
}

export async function createInviteCodeLive(creator: {
  uid: string;
  name: string;
  grade: string;
}): Promise<InviteCodeRecord> {
  for (let attempt = 0; attempt < 4; attempt++) {
    const code = generateVerificationCode();
    const ref = doc(db, 'inviteCodes', code);
    try {
      const existing = await getDoc(ref);
      if (existing.exists()) continue;
      const nowMs = Date.now();
      const expiresAtMs = nowMs + INVITE_CODE_TTL_MS;
      await setDoc(ref, {
        code,
        createdByUid: creator.uid,
        createdByName: clampStr(creator.name || 'Student', LIMITS.NAME),
        createdByGrade: clampStr(creator.grade || "'28", LIMITS.GRADE),
        used: false,
        usedByUid: '',
        usedByName: '',
        createdAt: serverTimestamp(),
        expiresAt: Timestamp.fromMillis(expiresAtMs),
      });
      return {
        code,
        createdByUid: creator.uid,
        createdByName: creator.name,
        createdByGrade: creator.grade,
        used: false,
        usedByUid: '',
        usedByName: '',
        createdAtMs: nowMs,
        expiresAtMs,
      };
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, `inviteCodes/${code}`);
    }
  }
  throw new Error('Could not generate a unique verification code. Please try again.');
}

export async function revokeInviteCodeLive(code: string): Promise<void> {
  const normalized = normalizeVerificationCode(code);
  const path = `inviteCodes/${normalized}`;
  try {
    await deleteDoc(doc(db, path));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function completeOnboardingWithCodeLive(params: {
  uid: string;
  userEmail: string | null;
  name: string;
  initials: string;
  grade: string;
  club: string;
  accentColor: string;
  verificationCode: string;
}): Promise<{ ok: true } | { ok: false; error: string }> {
  const isBootstrapOwner =
    (params.userEmail || '').toLowerCase() === 'joebobkins3@gmail.com';
  const normalizedCode = normalizeVerificationCode(params.verificationCode);

  const profileRef = doc(db, 'profiles', params.uid);
  const cleanName = clampStr(params.name.trim() || 'NVD Student', LIMITS.NAME);
  const cleanInitials = clampStr(params.initials || getInitials(cleanName), LIMITS.INITIALS);
  const cleanGrade = clampStr(params.grade.trim() || "'28", LIMITS.GRADE);
  const cleanClub = clampStr(params.club.trim() || 'Norsemen', LIMITS.CLUB);
  const cleanColor = clampStr(params.accentColor || '#3b82f6', 20);

  if (isBootstrapOwner && !normalizedCode) {
    try {
      await updateDoc(profileRef, {
        name: cleanName,
        initials: cleanInitials,
        grade: cleanGrade,
        club: cleanClub,
        accentColor: cleanColor,
        onboardingComplete: true,
        verifiedByCode: '',
        invitedByUid: '',
        updatedAt: serverTimestamp(),
      });
      return { ok: true };
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `profiles/${params.uid}`);
    }
  }

  if (!normalizedCode) {
    return {
      ok: false,
      error: 'Enter a verification code from a friend who already has an NVD Hub account.',
    };
  }
  if (!isValidVerificationCodeFormat(normalizedCode)) {
    return {
      ok: false,
      error: 'Invalid code format. Codes look like NVD-7K4M-9P2Q.',
    };
  }

  const inviteRef = doc(db, 'inviteCodes', normalizedCode);
  try {
    const snap = await getDoc(inviteRef);
    if (!snap.exists()) {
      return {
        ok: false,
        error: 'Code not found. Double-check the characters or ask your friend for a new code.',
      };
    }
    const data = snap.data();
    if (data.used) {
      return {
        ok: false,
        error: 'This code was already used. Each code only works once — ask for a fresh code.',
      };
    }
    if (data.createdByUid === params.uid) {
      return {
        ok: false,
        error: 'You cannot redeem your own verification code.',
      };
    }
    const createdAtMs = timestampToMs(data.createdAt);
    if (Date.now() >= createdAtMs + INVITE_CODE_TTL_MS) {
      return {
        ok: false,
        error: 'This code expired (codes last 24 hours). Ask your friend to generate a new one.',
      };
    }

    const batch = writeBatch(db);
    batch.update(inviteRef, {
      used: true,
      usedByUid: params.uid,
      usedByName: cleanName,
      usedAt: serverTimestamp(),
    });
    batch.update(profileRef, {
      name: cleanName,
      initials: cleanInitials,
      grade: cleanGrade,
      club: cleanClub,
      accentColor: cleanColor,
      onboardingComplete: true,
      verifiedByCode: normalizedCode,
      invitedByUid: String(data.createdByUid || ''),
      updatedAt: serverTimestamp(),
    });
    await batch.commit();
    return { ok: true };
  } catch (error) {
    const msg = error instanceof Error ? error.message : String(error);
    if (msg.includes('permission-denied') || msg.includes('PERMISSION_DENIED')) {
      return {
        ok: false,
        error: 'Verification code could not be redeemed (it may have just expired or been used).',
      };
    }
    handleFirestoreError(error, OperationType.WRITE, `inviteCodes/${normalizedCode}`);
  }
}
