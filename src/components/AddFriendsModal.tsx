import { useEffect, useState } from 'react';
import { Check, Clock, Copy, KeyRound, Plus, Trash2, UserPlus, Users, X } from 'lucide-react';
import type { InviteCodeRecord } from '../types/nvd';
import { formatCodeExpiry, getInviteCodeStatus } from '../utils/nvdLogic';

interface AddFriendsModalProps {
  codes: InviteCodeRecord[];
  isLiveSync: boolean;
  busy?: boolean;
  error?: string | null;
  onGenerateCode: () => Promise<InviteCodeRecord | null>;
  onRevokeCode: (code: string) => void;
  onOpenDirectory: () => void;
  onClose: () => void;
}

export function AddFriendsModal({
  codes,
  isLiveSync,
  busy = false,
  error = null,
  onGenerateCode,
  onRevokeCode,
  onOpenDirectory,
  onClose,
}: AddFriendsModalProps) {
  const [latestCode, setLatestCode] = useState<string | null>(null);
  const [copiedCode, setCopiedCode] = useState<string | null>(null);
  const [nowMs, setNowMs] = useState(() => Date.now());

  // Refresh expiry countdown every 30s while modal is open
  useEffect(() => {
    const id = window.setInterval(() => setNowMs(Date.now()), 30000);
    return () => window.clearInterval(id);
  }, []);

  const handleGenerate = async () => {
    const created = await onGenerateCode();
    if (created) {
      setLatestCode(created.code);
      setCopiedCode(null);
    }
  };

  const handleCopy = async (code: string) => {
    try {
      await navigator.clipboard.writeText(code);
    } catch {
      // Clipboard API may be blocked in sandboxed preview iframes; still confirm selection
    }
    setCopiedCode(code);
    window.setTimeout(() => {
      setCopiedCode((prev) => (prev === code ? null : prev));
    }, 2000);
  };

  const activeCount = codes.filter((c) => getInviteCodeStatus(c, nowMs) === 'active').length;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Add Friends and Generate Verification Code"
    >
      <div className="w-full max-w-[540px] max-h-[84vh] flex flex-col rounded-xl border border-slate-200 dark:border-[#2A3245] bg-white dark:bg-[#141824] text-slate-900 dark:text-slate-100 shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="px-5 h-14 flex items-center justify-between border-b border-slate-200 dark:border-[#252C3E] shrink-0">
          <div className="flex items-center gap-2.5">
            <UserPlus className="w-5 h-5 text-blue-500" />
            <div>
              <h2 className="text-[15px] font-bold leading-tight">Add Friends</h2>
              <div className="text-[11px] text-slate-500 dark:text-slate-400">
                {isLiveSync
                  ? 'Generate single-use 24-hour verification codes'
                  : 'Preview mode — test generating single-use 24h codes'}
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Add Friends dialog"
            className="p-1.5 rounded-md text-slate-500 hover:bg-slate-100 dark:hover:bg-[#212839]"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto pane-scroll p-5 space-y-5">
          {/* Generator card */}
          <section className="p-4 rounded-xl border border-blue-500/30 bg-blue-50/70 dark:bg-blue-950/25 space-y-3.5">
            <div className="flex items-start justify-between gap-3">
              <div className="space-y-1">
                <div className="text-xs font-bold text-slate-900 dark:text-slate-100 flex items-center gap-1.5">
                  <KeyRound className="w-3.5 h-3.5 text-blue-500" />
                  Verification Code Invite
                </div>
                <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                  Only students who already have an account can generate codes. Each button press creates a new code that works once and expires after 24 hours.
                </p>
              </div>
            </div>

            {error && (
              <div
                role="alert"
                className="rounded-md bg-red-500/10 border border-red-500/30 px-3 py-2 text-xs text-red-700 dark:text-red-300"
              >
                {error}
              </div>
            )}

            <button
              type="button"
              disabled={busy}
              onClick={() => void handleGenerate()}
              className="w-full py-2.5 px-4 rounded-lg bg-blue-600 hover:bg-blue-500 disabled:opacity-60 text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors"
            >
              <Plus className="w-4 h-4" />
              {busy ? 'Generating code...' : 'Generate Verification Code'}
            </button>

            {latestCode && (
              <div
                data-testid="latest-invite-code"
                className="p-3 rounded-lg bg-white dark:bg-[#111520] border border-slate-200 dark:border-[#2C354A] flex items-center justify-between gap-3"
              >
                <div className="min-w-0">
                  <div className="text-[10px] font-medium uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    Share this code once
                  </div>
                  <div className="font-mono text-lg font-bold tracking-wider text-blue-600 dark:text-blue-400 select-all">
                    {latestCode}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => void handleCopy(latestCode)}
                  aria-label={`Copy verification code ${latestCode}`}
                  className="px-3 py-2 rounded-md border border-slate-200 dark:border-[#2C354A] text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-[#1D2436] inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors"
                >
                  {copiedCode === latestCode ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-emerald-500" />
                      Copied
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" />
                      Copy
                    </>
                  )}
                </button>
              </div>
            )}
          </section>

          {/* List of generated codes */}
          <section className="space-y-2.5">
            <div className="flex items-center justify-between text-xs font-semibold text-slate-600 dark:text-slate-300">
              <span>Your Generated Codes</span>
              <span className="font-mono text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
                {activeCount} active · {codes.length} total
              </span>
            </div>

            {codes.length === 0 ? (
              <div className="rounded-lg border border-dashed border-slate-300 dark:border-[#2B3448] px-4 py-6 text-center text-xs text-slate-500 dark:text-slate-400">
                No codes generated yet. Click the button above to create a single-use code for a friend.
              </div>
            ) : (
              <ul className="space-y-2" data-testid="invite-code-list">
                {codes.map((item) => {
                  const status = getInviteCodeStatus(item, nowMs);
                  const expiryText =
                    status === 'used'
                      ? `Used${item.usedByName ? ` by ${item.usedByName}` : ''}`
                      : formatCodeExpiry(item.createdAtMs + 24 * 60 * 60 * 1000, nowMs);

                  return (
                    <li
                      key={item.code}
                      className="px-3.5 py-2.5 rounded-lg border border-slate-200 dark:border-[#262F43] bg-slate-50/70 dark:bg-[#181E2C] flex items-center justify-between gap-3"
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span
                            className={`font-mono text-sm font-bold tracking-wide ${
                              status === 'active'
                                ? 'text-slate-900 dark:text-slate-100'
                                : 'text-slate-400 dark:text-slate-500 line-through'
                            }`}
                          >
                            {item.code}
                          </span>
                          <span
                            className={`text-[10px] font-semibold uppercase tracking-wide ${
                              status === 'active'
                                ? 'text-emerald-600 dark:text-emerald-400'
                                : status === 'used'
                                  ? 'text-blue-600 dark:text-blue-400'
                                  : 'text-amber-600 dark:text-amber-400'
                            }`}
                          >
                            {status}
                          </span>
                        </div>
                        <div className="text-[11px] text-slate-500 dark:text-slate-400 flex items-center gap-1 mt-0.5">
                          <Clock className="w-3 h-3 shrink-0" />
                          <span>{expiryText}</span>
                        </div>
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0">
                        {status === 'active' && (
                          <>
                            <button
                              type="button"
                              onClick={() => void handleCopy(item.code)}
                              aria-label={`Copy ${item.code}`}
                              className="p-1.5 rounded-md border border-slate-200 dark:border-[#2C354A] text-slate-600 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-[#232B40]"
                            >
                              {copiedCode === item.code ? (
                                <Check className="w-3.5 h-3.5 text-emerald-500" />
                              ) : (
                                <Copy className="w-3.5 h-3.5" />
                              )}
                            </button>
                            <button
                              type="button"
                              onClick={() => onRevokeCode(item.code)}
                              aria-label={`Revoke ${item.code}`}
                              title="Revoke unused code"
                              className="p-1.5 rounded-md border border-slate-200 dark:border-[#2C354A] text-slate-500 hover:text-red-500 hover:border-red-500/40"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </>
                        )}
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>
        </div>

        {/* Footer */}
        <div className="px-5 py-3 border-t border-slate-200 dark:border-[#252C3E] bg-slate-50/70 dark:bg-[#111520] flex items-center justify-between gap-3 shrink-0">
          <button
            type="button"
            onClick={() => {
              onClose();
              onOpenDirectory();
            }}
            className="text-xs font-medium text-blue-600 dark:text-blue-400 hover:underline inline-flex items-center gap-1.5"
          >
            <Users className="w-3.5 h-3.5" />
            Browse classmates by grade
          </button>
          <button
            type="button"
            onClick={onClose}
            className="px-3.5 py-1.5 rounded-md border border-slate-200 dark:border-[#2C354A] text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-[#1E2536]"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
}
