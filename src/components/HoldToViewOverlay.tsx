import { useEffect, useState } from 'react';
import { Timer, X } from 'lucide-react';
import type { Message } from '../types/nvd';
import { FlipbookPreview, MemeSnapPreview } from './MessageBubble';

interface HoldToViewOverlayProps {
  message: Message;
  lowBandwidth: boolean;
  onComplete: (messageId: string) => void;
  onClose: () => void;
}

export function HoldToViewOverlay({
  message,
  lowBandwidth,
  onComplete,
  onClose,
}: HoldToViewOverlayProps) {
  const duration = message.viewDurationSec || 10;
  const [remaining, setRemaining] = useState(duration);

  useEffect(() => {
    const id = window.setInterval(() => {
      setRemaining((prev) => {
        if (prev <= 1) {
          onComplete(message.id);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [message.id, onComplete]);

  const pct = Math.max(0, Math.round((remaining / duration) * 100));

  return (
    <div
      className="fixed inset-0 z-50 bg-black/85 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Disappearing Snap Viewer"
    >
      <div className="w-full max-w-[460px] rounded-xl bg-[#141824] border border-violet-500/40 text-white overflow-hidden shadow-2xl">
        <div className="h-1 bg-slate-800 w-full">
          <div
            className="h-full bg-amber-400 transition-all duration-1000 linear"
            style={{ width: `${pct}%` }}
          />
        </div>
        <div className="px-4 py-3 flex items-center justify-between border-b border-white/10">
          <div className="flex items-center gap-2 text-xs">
            <Timer className="w-4 h-4 text-amber-400" />
            <span className="font-semibold">{message.senderName}</span>
            <span className="text-slate-400 font-mono tabular-nums">· {remaining}s left</span>
          </div>
          <button
            type="button"
            onClick={() => onComplete(message.id)}
            aria-label="Close and clear snap"
            className="p-1 rounded hover:bg-white/10 text-slate-300"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 flex flex-col items-center gap-3 text-center">
          {message.doodleDataUrl && (
            <img
              src={message.doodleDataUrl}
              alt={message.text}
              className="w-full max-h-[300px] object-contain rounded-lg border border-white/10"
            />
          )}
          {message.flipbookFrames && (
            <FlipbookPreview frames={message.flipbookFrames} lowBandwidth={lowBandwidth} />
          )}
          {message.meme && <MemeSnapPreview {...message.meme} />}
          {message.text && (
            <p className="text-sm text-slate-100 leading-relaxed max-w-sm">{message.text}</p>
          )}
          <div className="pt-2 flex items-center gap-3 text-xs text-slate-400">
            <button
              type="button"
              onClick={onClose}
              className="px-3 py-1.5 rounded-md border border-white/15 hover:bg-white/10 text-slate-200"
            >
              Keep Unviewed
            </button>
            <button
              type="button"
              onClick={() => onComplete(message.id)}
              className="px-3 py-1.5 rounded-md bg-amber-400 text-slate-950 font-semibold hover:bg-amber-300"
            >
              Done &amp; Clear
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
