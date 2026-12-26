import { useEffect, useState } from 'react';
import {
  Eye,
  Footprints,
  FileText,
  Pin,
  Play,
  Timer,
  Volume2,
  Pause,
} from 'lucide-react';
import type { Message } from '../types/nvd';

interface MessageBubbleProps {
  message: Message;
  isOwn: boolean;
  lowBandwidth: boolean;
  onReact: (messageId: string, emoji: string) => void;
  onViewSnap: (message: Message) => void;
  onTogglePinTier: (messageId: string) => void;
}

const QUICK_EMOJIS = ['👍', '🔥', '😂', '📌'];

export function FlipbookPreview({
  frames,
  lowBandwidth,
}: {
  frames: string[];
  lowBandwidth: boolean;
}) {
  const [frameIdx, setFrameIdx] = useState(0);
  const [playing, setPlaying] = useState(!lowBandwidth);

  useEffect(() => {
    if (!playing || frames.length <= 1) return;
    const id = window.setInterval(() => {
      setFrameIdx((prev) => (prev + 1) % frames.length);
    }, 650);
    return () => window.clearInterval(id);
  }, [playing, frames.length]);

  return (
    <div className="space-y-1.5">
      <div className="relative rounded-lg overflow-hidden bg-slate-900 border border-white/10">
        <img
          src={frames[frameIdx] || frames[0]}
          alt={`3-frame flipbook frame ${frameIdx + 1}`}
          referrerPolicy="no-referrer"
          className="w-full max-w-[300px] h-auto block"
        />
        <button
          type="button"
          onClick={() => setPlaying((p) => !p)}
          aria-label={playing ? 'Pause flipbook animation' : 'Play flipbook animation'}
          className="absolute bottom-2 right-2 px-2 py-1 rounded-md bg-black/70 text-white text-[11px] font-medium flex items-center gap-1 hover:bg-black/85 transition-colors"
        >
          {playing ? <Pause className="w-3 h-3" /> : <Play className="w-3 h-3" />}
          {frameIdx + 1}/{frames.length}
        </button>
      </div>
    </div>
  );
}

export function MemeSnapPreview({
  imageSrc,
  topText,
  bottomText,
  sticker,
  isMockCamera,
}: {
  imageSrc: string;
  topText: string;
  bottomText: string;
  sticker?: string;
  isMockCamera?: boolean;
}) {
  const [imgFailed, setImgFailed] = useState(false);

  return (
    <div className="relative rounded-lg overflow-hidden max-w-[280px] bg-slate-900 border border-black/15 dark:border-white/10">
      {!imgFailed && imageSrc ? (
        <img
          src={imageSrc}
          alt={topText || bottomText || 'NVD snap attachment'}
          referrerPolicy="no-referrer"
          onError={() => setImgFailed(true)}
          className="w-full aspect-[4/3] object-cover block"
        />
      ) : (
        <div className="w-full aspect-[4/3] bg-gradient-to-br from-slate-800 via-indigo-950 to-slate-900 flex items-center justify-center p-4 text-center">
          <span className="text-xs font-medium text-slate-300">
            {isMockCamera ? 'Laptop Micro-Snap Frame' : 'NVD Campus Snap'}
          </span>
        </div>
      )}

      {(topText || bottomText) && (
        <div
          className={`pointer-events-none absolute inset-0 flex flex-col justify-between px-2.5 pb-2.5 text-center bg-gradient-to-b from-black/45 via-transparent to-black/45 ${
            sticker ? 'pt-8' : 'pt-2.5'
          }`}
        >
          <span className="meme-caption text-sm sm:text-base leading-tight">{topText}</span>
          <span className="meme-caption text-sm sm:text-base leading-tight">{bottomText}</span>
        </div>
      )}

      {sticker && (
        <div className="absolute top-2 left-1/2 -translate-x-1/2 px-2 py-0.5 rounded bg-amber-400 text-slate-950 font-mono text-[10px] font-bold tracking-wide shadow whitespace-nowrap">
          {sticker}
        </div>
      )}
    </div>
  );
}

export function MessageBubble({
  message,
  isOwn,
  lowBandwidth,
  onReact,
  onViewSnap,
  onTogglePinTier,
}: MessageBubbleProps) {
  const [showTranscript, setShowTranscript] = useState(false);
  const [playingAudio, setPlayingAudio] = useState(false);

  const isKeep = message.tier === 'keep';
  const isCleared = Boolean(message.viewedAt) && !isKeep;

  useEffect(() => {
    if (!playingAudio || !message.whisper) return;
    const t = window.setTimeout(() => setPlayingAudio(false), 2600);
    return () => window.clearTimeout(t);
  }, [playingAudio, message.whisper]);

  const bubbleTone = isKeep
    ? 'bg-blue-50 dark:bg-blue-950/45 border-blue-200 dark:border-blue-800/70 text-slate-900 dark:text-slate-100'
    : 'bg-violet-50 dark:bg-[#1E182B] border-violet-200 dark:border-violet-700/50 text-slate-900 dark:text-slate-100';

  return (
    <div className={`group flex gap-3 ${isOwn ? 'flex-row-reverse' : 'flex-row'}`}>
      {/* Avatar */}
      <div
        className="w-8 h-8 rounded-lg flex items-center justify-center text-[11px] font-bold text-white shrink-0 mt-0.5"
        style={{ backgroundColor: message.senderColor }}
      >
        {message.senderInitials}
      </div>

      {/* Content */}
      <div className={`max-w-[74%] min-w-0 flex flex-col ${isOwn ? 'items-end' : 'items-start'}`}>
        {/* Sender metadata (unboxed text, zero-pill discipline) */}
        <div className="flex items-center gap-1.5 text-[11px] text-slate-500 dark:text-slate-400 mb-1 flex-wrap">
          <span className="font-semibold text-slate-800 dark:text-slate-200">
            {message.senderName}
          </span>
          {message.senderFlair && (
            <>
              <span aria-hidden="true">·</span>
              <span>{message.senderFlair}</span>
            </>
          )}
          <span aria-hidden="true">·</span>
          <span className="font-mono tabular-nums">{message.timestampLabel}</span>
          <span aria-hidden="true">·</span>
          <span
            className={
              isKeep
                ? 'font-medium text-blue-600 dark:text-blue-400'
                : 'font-medium text-amber-600 dark:text-amber-400'
            }
          >
            {isKeep ? `Keep · ${message.keepUntilLabel || 'Sun'}` : 'Expires 3:15 PM'}
          </span>
        </div>

        {/* Bubble */}
        <div className={`rounded-xl border px-3.5 py-2.5 space-y-2 ${bubbleTone}`}>
          {isCleared ? (
            <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400 italic">
              <Timer className="w-3.5 h-3.5 text-amber-500" />
              <span>Disappearing snap viewed · auto-cleared from feed</span>
              <button
                type="button"
                onClick={() => onViewSnap(message)}
                className="not-italic font-medium text-violet-600 dark:text-violet-300 hover:underline ml-1"
              >
                Replay
              </button>
            </div>
          ) : (
            <>
              {message.text && message.kind !== 'hallway' && (
                <p className="text-[14px] leading-relaxed whitespace-pre-wrap break-words">
                  {message.text}
                </p>
              )}

              {/* Doodle canvas image */}
              {message.kind === 'doodle' && message.doodleDataUrl && (
                <div className="rounded-lg overflow-hidden border border-black/10 dark:border-white/10 bg-[#131824]">
                  <img
                    src={message.doodleDataUrl}
                    alt={message.text || 'Quick-draw doodle snap'}
                    referrerPolicy="no-referrer"
                    className="w-full max-w-[330px] h-auto block"
                  />
                </div>
              )}

              {/* 3-Frame flipbook */}
              {message.kind === 'flipbook' && message.flipbookFrames && (
                <FlipbookPreview frames={message.flipbookFrames} lowBandwidth={lowBandwidth} />
              )}

              {/* Meme / Webcam snap */}
              {(message.kind === 'meme' || message.kind === 'webcam') && message.meme && (
                <MemeSnapPreview {...message.meme} />
              )}

              {/* Whisper audio note with Read Text transcript */}
              {message.kind === 'whisper' && message.whisper && (
                <div className="space-y-2 min-w-[260px]">
                  <div className="flex items-center gap-2.5 bg-white/70 dark:bg-black/25 rounded-lg px-2.5 py-2 border border-violet-200/70 dark:border-violet-700/40">
                    <button
                      type="button"
                      onClick={() => setPlayingAudio((p) => !p)}
                      aria-label={playingAudio ? 'Pause whisper note' : 'Play whisper note'}
                      className="w-7 h-7 rounded-md bg-violet-600 text-white flex items-center justify-center hover:bg-violet-500 transition-colors shrink-0"
                    >
                      {playingAudio ? <Pause className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
                    </button>
                    <div className="flex items-center gap-0.5 flex-1 h-6" aria-hidden="true">
                      {message.whisper.waveform.map((bar, idx) => (
                        <span
                          key={idx}
                          className={`flex-1 rounded-full transition-colors ${
                            playingAudio && idx % 2 === 0
                              ? 'bg-amber-400'
                              : 'bg-violet-500/70 dark:bg-violet-400/70'
                          }`}
                          style={{ height: `${Math.max(18, bar)}%` }}
                        />
                      ))}
                    </div>
                    <span className="font-mono text-[11px] tabular-nums text-slate-600 dark:text-slate-300 shrink-0">
                      0:0{message.whisper.durationSec}
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => setShowTranscript((s) => !s)}
                      className="inline-flex items-center gap-1.5 text-xs font-medium text-violet-700 dark:text-violet-300 hover:underline whitespace-nowrap"
                    >
                      <FileText className="w-3.5 h-3.5" />
                      {showTranscript ? 'Hide Text' : 'Read Text'}
                    </button>
                    <span className="text-[11px] text-slate-500 dark:text-slate-400">
                      Quiet classroom mode
                    </span>
                  </div>
                  {showTranscript && (
                    <p className="text-xs leading-relaxed text-slate-700 dark:text-slate-200 bg-white/75 dark:bg-[#131722] rounded-md px-2.5 py-2 border border-slate-200 dark:border-[#262E40]">
                      &ldquo;{message.whisper.transcript}&rdquo;
                    </p>
                  )}
                </div>
              )}

              {/* Hallway Walk With Me ping */}
              {message.kind === 'hallway' && message.hallway && (
                <div className="space-y-1.5 min-w-[240px]">
                  <div className="flex items-center gap-2 text-xs font-semibold text-amber-700 dark:text-amber-300">
                    <Footprints className="w-4 h-4 shrink-0" />
                    <span>Walk With Me Ping · {message.hallway.passingWindow}</span>
                  </div>
                  <div className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                    {message.hallway.fromSpot} → {message.hallway.toSpot}
                  </div>
                  <p className="text-xs text-slate-600 dark:text-slate-300">
                    {message.hallway.note}
                  </p>
                </div>
              )}

              {/* Hold-to-view action for ephemeral snaps */}
              {!isKeep && (
                <div className="pt-1 flex items-center gap-3 text-[11px] border-t border-violet-200/70 dark:border-violet-700/35">
                  <button
                    type="button"
                    onClick={() => onViewSnap(message)}
                    className="inline-flex items-center gap-1 font-medium text-violet-700 dark:text-violet-300 hover:text-amber-500 transition-colors whitespace-nowrap"
                  >
                    <Eye className="w-3.5 h-3.5" />
                    View Snap ({message.viewDurationSec || 10}s)
                  </button>
                  <button
                    type="button"
                    onClick={() => onTogglePinTier(message.id)}
                    className="inline-flex items-center gap-1 text-slate-500 dark:text-slate-400 hover:text-blue-500 transition-colors whitespace-nowrap"
                  >
                    <Pin className="w-3 h-3" />
                    Keep til Sun
                  </button>
                </div>
              )}
              {isKeep && (
                <div className="pt-1 flex items-center gap-3 text-[11px] border-t border-blue-200/70 dark:border-blue-800/50">
                  <button
                    type="button"
                    onClick={() => onTogglePinTier(message.id)}
                    className="inline-flex items-center gap-1 text-blue-700 dark:text-blue-300 hover:underline whitespace-nowrap"
                  >
                    <Pin className="w-3 h-3" />
                    Pinned Keep · Unpin
                  </button>
                </div>
              )}
            </>
          )}
        </div>

        {/* Reactions row */}
        <div className="mt-1 flex items-center gap-1.5 flex-wrap">
          {message.reactions.map((r) => (
            <button
              key={r.emoji}
              type="button"
              onClick={() => onReact(message.id, r.emoji)}
              className={`px-1.5 py-0.5 rounded-md text-[11px] font-medium inline-flex items-center gap-1 border tabular-nums transition-colors ${
                r.reacted
                  ? 'bg-amber-400/20 border-amber-400/50 text-amber-700 dark:text-amber-300'
                  : 'bg-white dark:bg-[#171C28] border-slate-200 dark:border-[#252C3D] text-slate-600 dark:text-slate-300 hover:border-slate-300 dark:hover:border-[#394359]'
              }`}
            >
              <span>{r.emoji}</span>
              <span>{r.count}</span>
            </button>
          ))}
          <div className="opacity-0 group-hover:opacity-100 focus-within:opacity-100 transition-opacity flex items-center gap-0.5">
            {QUICK_EMOJIS.filter((e) => !message.reactions.some((r) => r.emoji === e)).map(
              (emoji) => (
                <button
                  key={emoji}
                  type="button"
                  onClick={() => onReact(message.id, emoji)}
                  aria-label={`React with ${emoji}`}
                  className="px-1 py-0.5 rounded text-[11px] hover:bg-slate-200 dark:hover:bg-[#232A3B] transition-colors"
                >
                  {emoji}
                </button>
              )
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
