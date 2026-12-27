import React, { useState } from 'react';
import { Check, GraduationCap, KeyRound, X } from 'lucide-react';
import {
  AVATAR_COLORS,
  CLUB_PRESETS,
  computeInitials,
  isValidVerificationCodeFormat,
  normalizeVerificationCode,
  NVD_GRADE_OPTIONS,
} from '../utils/nvdLogic';

interface GradeSetupModalProps {
  mode: 'onboarding' | 'edit';
  initialName: string;
  initialGrade: string;
  initialClub: string;
  initialColor: string;
  requireVerificationCode?: boolean;
  isBootstrapOwner?: boolean;
  busy?: boolean;
  serverError?: string | null;
  onSave: (profile: {
    name: string;
    grade: string;
    club: string;
    accentColor: string;
    verificationCode: string;
  }) => void;
  onClose?: () => void;
}

export function GradeSetupModal({
  mode,
  initialName,
  initialGrade,
  initialClub,
  initialColor,
  requireVerificationCode = false,
  isBootstrapOwner = false,
  busy = false,
  serverError = null,
  onSave,
  onClose,
}: GradeSetupModalProps) {
  const [name, setName] = useState(initialName);
  const [grade, setGrade] = useState(
    NVD_GRADE_OPTIONS.some((g) => g.value === initialGrade) ? initialGrade : "'28"
  );
  const [club, setClub] = useState(initialClub || 'Norsemen');
  const [accentColor, setAccentColor] = useState(initialColor || AVATAR_COLORS[0]);
  const [verificationCode, setVerificationCode] = useState('');
  const [validationError, setValidationError] = useState<string | null>(null);

  const previewInitials = computeInitials(name || 'NVD Student');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedName = name.trim();
    if (trimmedName.length < 2) {
      setValidationError('Please enter at least 2 characters for your display name.');
      return;
    }
    const normalizedCode = normalizeVerificationCode(verificationCode);
    if (mode === 'onboarding' && requireVerificationCode && !isBootstrapOwner) {
      if (!normalizedCode) {
        setValidationError('Please enter a verification code from a friend who already has an account.');
        return;
      }
      if (!isValidVerificationCodeFormat(normalizedCode)) {
        setValidationError('Invalid code format. Verification codes look like NVD-7K4M-9P2Q.');
        return;
      }
    } else if (mode === 'onboarding' && normalizedCode && !isValidVerificationCodeFormat(normalizedCode)) {
      setValidationError('Invalid code format. Verification codes look like NVD-7K4M-9P2Q.');
      return;
    }
    setValidationError(null);
    onSave({
      name: trimmedName.slice(0, 80),
      grade,
      club: club.trim().slice(0, 40) || 'Norsemen',
      accentColor,
      verificationCode: normalizedCode,
    });
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4"
      role="dialog"
      aria-modal="true"
      aria-label={mode === 'onboarding' ? 'Set up your grade profile' : 'Edit your profile and grade'}
    >
      <div className="w-full max-w-[480px] rounded-xl border border-slate-200 dark:border-[#2A3245] bg-white dark:bg-[#141824] text-slate-900 dark:text-slate-100 shadow-2xl overflow-hidden">
        <div className="px-5 h-14 flex items-center justify-between border-b border-slate-200 dark:border-[#252C3E]">
          <div className="flex items-center gap-2.5">
            <GraduationCap className="w-5 h-5 text-blue-500" />
            <div>
              <h2 className="text-[15px] font-bold leading-tight">
                {mode === 'onboarding' ? 'Pick Your Grade' : 'Edit Profile & Grade'}
              </h2>
              {mode === 'onboarding' && (
                <div className="text-[10px] font-mono text-slate-500 dark:text-slate-400">
                  STEP 2 OF 2 · CLASS DIRECTORY
                </div>
              )}
            </div>
          </div>
          {onClose && mode === 'edit' && (
            <button
              type="button"
              onClick={onClose}
              aria-label="Close edit profile dialog"
              className="p-1.5 rounded-md text-slate-500 hover:bg-slate-100 dark:hover:bg-[#212839]"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-5">
          {/* Live identity preview */}
          <div className="flex items-center gap-3 p-3 rounded-lg bg-slate-50 dark:bg-[#1A202F] border border-slate-200 dark:border-[#262F43]">
            <div
              className="w-11 h-11 rounded-lg flex items-center justify-center text-sm font-bold text-white shrink-0"
              style={{ backgroundColor: accentColor }}
            >
              {previewInitials}
            </div>
            <div className="min-w-0 flex-1">
              <div className="text-sm font-semibold truncate">{name.trim() || 'Your Name'}</div>
              <div className="text-xs text-slate-500 dark:text-slate-400 truncate">
                {grade} · {club.trim() || 'Norsemen'}
              </div>
            </div>
          </div>

          {/* Verification code input (required on sign-up) */}
          {mode === 'onboarding' && requireVerificationCode && (
            <div className="space-y-1.5 p-3.5 rounded-lg bg-slate-50 dark:bg-[#191F2E] border border-blue-500/30">
              <label
                htmlFor="nvd-verification-code"
                className="flex items-center gap-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200"
              >
                <KeyRound className="w-3.5 h-3.5 text-blue-500" />
                {isBootstrapOwner ? 'Verification code (optional for owner setup)' : 'Friend verification code'}
              </label>
              <input
                id="nvd-verification-code"
                type="text"
                value={verificationCode}
                onChange={(e) => setVerificationCode(e.target.value.toUpperCase())}
                maxLength={24}
                placeholder="NVD-7K4M-9P2Q"
                autoComplete="off"
                className="w-full px-3 py-2 font-mono text-sm tracking-wider uppercase rounded-lg border border-slate-300 dark:border-[#2E374D] bg-white dark:bg-[#111520] text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/40"
              />
              <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-snug">
                {isBootstrapOwner
                  ? 'First-account owner setup: leave blank to initialize the hub, then generate single-use 24h codes for friends inside Add Friends.'
                  : 'Ask a friend with an NVD Hub account to generate a code in Add Friends. Codes work once and expire after 24 hours.'}
              </p>
            </div>
          )}

          {/* Display name */}
          <div className="space-y-1.5">
            <label htmlFor="nvd-profile-name" className="block text-xs font-semibold text-slate-700 dark:text-slate-200">
              Display name
            </label>
            <input
              id="nvd-profile-name"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              maxLength={80}
              placeholder="e.g. Jordan Kim"
              className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-[#2E374D] bg-white dark:bg-[#191F2E] text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500/40"
            />
          </div>

          {/* Grade selector */}
          <fieldset className="space-y-2">
            <legend className="text-xs font-semibold text-slate-700 dark:text-slate-200">
              Which grade are you in?
            </legend>
            <div className="grid grid-cols-2 gap-2">
              {NVD_GRADE_OPTIONS.map((opt) => {
                const active = grade === opt.value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setGrade(opt.value)}
                    className={`px-3 py-2.5 rounded-lg border text-left transition-colors flex items-center justify-between gap-2 ${
                      active
                        ? 'border-blue-500 bg-blue-600/12 dark:bg-blue-500/20 text-blue-700 dark:text-blue-200'
                        : 'border-slate-200 dark:border-[#2C354A] bg-white dark:bg-[#191F2E] text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-[#1F2638]'
                    }`}
                  >
                    <div>
                      <div className="text-xs font-bold">{opt.shortLabel}</div>
                      <div className="text-[11px] font-mono opacity-80">Class of {opt.value}</div>
                    </div>
                    {active && <Check className="w-4 h-4 text-blue-500 shrink-0" />}
                  </button>
                );
              })}
            </div>
          </fieldset>

          {/* Club / activity */}
          <div className="space-y-2">
            <label htmlFor="nvd-profile-club" className="block text-xs font-semibold text-slate-700 dark:text-slate-200">
              Club or activity flair
            </label>
            <input
              id="nvd-profile-club"
              type="text"
              value={club}
              onChange={(e) => setClub(e.target.value)}
              maxLength={40}
              placeholder="Debate, Robotics, Track..."
              className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-[#2E374D] bg-white dark:bg-[#191F2E] text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500/40"
            />
            <div className="flex flex-wrap gap-1.5">
              {CLUB_PRESETS.map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => setClub(preset)}
                  className={`px-2 py-1 rounded text-[11px] font-medium border transition-colors ${
                    club === preset
                      ? 'border-blue-500 bg-blue-500/15 text-blue-600 dark:text-blue-300'
                      : 'border-slate-200 dark:border-[#2B3347] text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-[#1F2739]'
                  }`}
                >
                  {preset}
                </button>
              ))}
            </div>
          </div>

          {/* Avatar color */}
          <fieldset className="space-y-2">
            <legend className="text-xs font-semibold text-slate-700 dark:text-slate-200">
              Avatar color
            </legend>
            <div className="flex items-center gap-2.5">
              {AVATAR_COLORS.map((hex) => (
                <button
                  key={hex}
                  type="button"
                  aria-label={`Choose color ${hex}`}
                  aria-pressed={accentColor === hex}
                  onClick={() => setAccentColor(hex)}
                  className={`w-7 h-7 rounded-full transition-transform ${
                    accentColor === hex ? 'ring-2 ring-offset-2 ring-blue-500 dark:ring-offset-[#141824] scale-110' : 'opacity-80 hover:opacity-100'
                  }`}
                  style={{ backgroundColor: hex }}
                />
              ))}
            </div>
          </fieldset>

          {(validationError || serverError) && (
            <div
              role="alert"
              className="rounded-md bg-red-500/10 border border-red-500/30 px-3 py-2 text-xs text-red-600 dark:text-red-300"
            >
              {validationError || serverError}
            </div>
          )}

          <div className="flex items-center justify-end gap-2 pt-1">
            {onClose && mode === 'edit' && (
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 rounded-lg border border-slate-200 dark:border-[#2C3548] text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-[#1E2536]"
              >
                Cancel
              </button>
            )}
            <button
              type="submit"
              disabled={busy}
              className="px-5 py-2.5 rounded-lg bg-blue-600 hover:bg-blue-500 disabled:opacity-60 text-white text-xs font-semibold transition-colors"
            >
              {busy
                ? 'Saving...'
                : mode === 'onboarding'
                  ? `See Class of ${grade} & Enter`
                  : 'Save Profile'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
