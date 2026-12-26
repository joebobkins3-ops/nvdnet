import { Cloud, LogIn, X } from 'lucide-react';
import { NvdMark } from './SchoolIcons';

interface AuthGateModalProps {
  busy: boolean;
  error: string | null;
  onSignIn: () => void;
  onClose: () => void;
}

export function AuthGateModal({ busy, error, onSignIn, onClose }: AuthGateModalProps) {
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Sign in for live multi-device sync"
    >
      <div className="w-full max-w-[420px] rounded-xl border border-slate-200 dark:border-[#2A3245] bg-white dark:bg-[#141824] text-slate-900 dark:text-slate-100 shadow-2xl overflow-hidden">
        <div className="px-5 h-14 flex items-center justify-between border-b border-slate-200 dark:border-[#252C3E]">
          <div className="flex items-center gap-2.5">
            <NvdMark className="w-6 h-6" />
            <h2 className="text-[15px] font-bold">Live Multi-Device Sync</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close sign in dialog"
            className="p-1.5 rounded-md text-slate-500 hover:bg-slate-100 dark:hover:bg-[#212839]"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-4">
          <div className="flex items-start gap-3 text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
            <Cloud className="w-5 h-5 text-blue-500 shrink-0 mt-0.5" />
            <p>
              Sign in with Google to sync class chats, doodles, 1:1 DMs, Unit Lunch Radar, Library Seat Map pins, poll votes, homework, and arcade scores in real time across different students and devices.
            </p>
          </div>

          {error && (
            <div className="rounded-md bg-red-500/10 border border-red-500/30 px-3 py-2 text-xs text-red-600 dark:text-red-300">
              {error}
            </div>
          )}

          <div className="space-y-2">
            <button
              type="button"
              disabled={busy}
              onClick={onSignIn}
              className="w-full py-2.5 px-4 rounded-lg bg-blue-600 hover:bg-blue-500 disabled:opacity-60 text-white text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors"
            >
              <LogIn className="w-4 h-4" />
              {busy ? 'Signing in...' : 'Continue with Google'}
            </button>
            <button
              type="button"
              onClick={onClose}
              className="w-full py-2 px-4 rounded-lg border border-slate-200 dark:border-[#2C3548] text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-[#1E2536] transition-colors"
            >
              Stay in Offline Preview
            </button>
          </div>

          <p className="text-[11px] text-slate-500 dark:text-slate-400 text-center">
            Your email stays private and is never shown to other students.
          </p>
        </div>
      </div>
    </div>
  );
}
