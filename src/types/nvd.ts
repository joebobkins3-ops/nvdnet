export type RotatingDay = 'A' | 'B' | 'C' | 'D';

export type PeriodStatus = 'In Class' | 'Free Pd' | 'Library' | 'Unit Lunch';

export type LunchLocation =
  | 'Commons'
  | 'Gym'
  | 'Library'
  | 'Outside Courtyard'
  | 'Club Meeting'
  | 'Extra Help';

export type ChannelKind = 'class' | 'club' | 'squad' | 'dm';

export type MessageTier = 'ephemeral' | 'keep';

export type SnapKind = 'text' | 'doodle' | 'flipbook' | 'meme' | 'webcam' | 'whisper' | 'hallway';

export interface StudentProfile {
  id: string;
  name: string;
  handle: string; // e.g. 'maya.lin' (maps to @nvnet.org in Firebase Auth)
  email: string; // @nvnet.org
  grade: string; // "'28"
  club: string; // "Debate"
  initials: string;
  accentColor: string;
  vibeCheck: string; // 5-word daily micro-status
  periodStatus: PeriodStatus;
  lunchLocation: LunchLocation;
  streak: number;
  streakSymbol: 'helmet' | 'bolt' | 'shield' | 'flame';
}

export interface QuizCountdown {
  title: string;
  dateLabel: string;
  daysLeft: number;
  room?: string;
}

export interface HomeworkSosVote {
  question: string;
  yesCount: number;
  noCount: number;
  unsureCount: number;
  userVote: 'yes' | 'no' | 'unsure' | null;
}

export interface Channel {
  id: string;
  name: string;
  kind: ChannelKind;
  subtitle: string;
  periodLabel?: string;
  memberCount: number;
  unreadCount: number;
  friendId?: string;
  quiz?: QuizCountdown;
  sosVote?: HomeworkSosVote;
}

export interface MessageReaction {
  emoji: string;
  count: number;
  reacted: boolean;
}

export interface MemePayload {
  imageSrc: string;
  topText: string;
  bottomText: string;
  sticker?: string;
  isMockCamera?: boolean;
}

export interface WhisperPayload {
  durationSec: number;
  transcript: string;
  waveform: number[];
}

export interface HallwayPayload {
  fromSpot: string;
  toSpot: string;
  note: string;
  passingWindow: string;
}

export interface Message {
  id: string;
  channelId: string;
  senderId: string;
  senderName: string;
  senderInitials: string;
  senderColor: string;
  senderFlair?: string;
  timestampLabel: string;
  createdAt: number;
  tier: MessageTier;
  kind: SnapKind;
  text: string;
  /** Seconds remaining once viewed (ephemeral snaps). Default 10s */
  viewDurationSec?: number;
  /** Unix ms expiry for Storage TTL / 3:15 PM auto-clear */
  expiresAt?: number;
  /** Viewed / cleared state for ephemeral messages */
  viewedAt?: number;
  /** Pinned Keep duration label */
  keepUntilLabel?: string;
  /** Media payloads */
  doodleDataUrl?: string;
  flipbookFrames?: string[];
  meme?: MemePayload;
  whisper?: WhisperPayload;
  hallway?: HallwayPayload;
  reactions: MessageReaction[];
}

export interface PollOption {
  id: string;
  label: string;
  votes: number;
}

export interface DailyPoll {
  id: string;
  question: string;
  closesLabel: string;
  options: PollOption[];
  userOptionId: string | null;
}

export interface ScheduleBlock {
  period: string;
  label: string;
  startMinutes: number; // minutes since midnight
  endMinutes: number;
  room: string;
  isLunch?: boolean;
}

export interface HomeworkItem {
  id: string;
  course: string;
  task: string;
  dueLabel: string;
  done: boolean;
}

export interface LibraryZone {
  id: string;
  name: string;
  capacity: number;
  description: string;
  occupants: Array<{ id: string; initials: string; name: string; color: string; x: number; y: number }>;
}

export interface GameLeaderboardEntry {
  id: string;
  name: string;
  flair: string;
  ticTacToeWins: number;
  wordStreak: number;
  bestGuess: number;
  totalPoints: number;
}

export interface WordGuessRow {
  guess: string;
  statuses: Array<'correct' | 'present' | 'absent'>;
}

export interface NvdHubState {
  currentUser: StudentProfile;
  friends: StudentProfile[];
  channels: Channel[];
  messages: Message[];
  activeChannelId: string;
  poll: DailyPoll;
  rotatingDay: RotatingDay;
  homework: HomeworkItem[];
  libraryZones: LibraryZone[];
  userLibraryZoneId: string | null;
  leaderboard: GameLeaderboardEntry[];
  theme: 'dark' | 'light';
  lowBandwidth: boolean;
  rightRailOpen: boolean;
  wordleGuesses: WordGuessRow[];
  wordleSolved: boolean;
  wordleDateKey: string;
  ticTacToeScore: { wins: number; losses: number; draws: number };
}

export interface InviteCodeRecord {
  code: string;
  createdByUid: string;
  createdByName: string;
  createdByGrade: string;
  used: boolean;
  usedByUid: string;
  usedByName: string;
  createdAtMs: number;
  expiresAtMs: number;
  usedAtMs?: number;
}
