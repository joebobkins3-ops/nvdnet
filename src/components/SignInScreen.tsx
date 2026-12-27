import { ArrowRight, BookOpen, Cloud, GraduationCap, LogIn, Moon, Shield, Sun, Users } from 'lucide-react';
import { NvdMark } from './SchoolIcons';

interface SignInScreenProps {
  busy: boolean;
  error: string | null;
  theme: 'dark' | 'light';
  onToggleTheme: () => void;
  onSignIn: () => void;
  onEnterPreview: () => void;
}

export function SignInScreen({
  busy,
  error,
  theme,
  onToggleTheme,
  onSignIn,
  onEnterPreview,
}: SignInScreenProps) {
  return (
    <div className="min-h-screen w-full bg-[#F5F7FA] dark:bg-[#0B0E14] text-slate-900 dark:text-slate-100 flex flex-col">
      <header className="h-14 px-6 border-b border-slate-200 dark:border-[#1E2534] bg-white dark:bg-[#10141D] flex items-center justify-between shrink-0">
        <div className="flex items-center gap-2.5">
          <NvdMark className="w-7 h-7" />
          <div className="leading-tight">
            <div className="text-[15px] font-bold tracking-tight">NVD Hub</div>
            <div className="text-[11px] text-slate-500 dark:text-slate-400">
              Northern Valley Regional High School at Demarest
            </div>
          </div>
        </div>
        <button
          type="button"
          onClick={onToggleTheme}
          aria-label={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
          className="p-2 rounded-md border border-slate-200 dark:border-[#283145] text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-[#1B2232] transition-colors"
        >
          {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
        </button>
      </header>

      <main className="flex-1 flex items-center justify-center p-6">
        <div className="w-full max-w-[920px] grid grid-cols-1 md:grid-cols-12 rounded-2xl border border-slate-200 dark:border-[#232B3D] bg-white dark:bg-[#121722] overflow-hidden shadow-xl">
          {/* Left column: Value prop & grade discovery context */}
          <section className="md:col-span-7 p-8 md:p-10 border-b md:border-b-0 md:border-r border-slate-200 dark:border-[#232B3D] flex flex-col justify-between gap-8">
            <div className="space-y-4">
              <div className="text-xs font-semibold uppercase tracking-wider text-blue-600 dark:text-blue-400">
                Laptop-First Student Workspace
              </div>
              <h1 className="text-3xl font-bold tracking-tight leading-tight">
                Sign in to find your grade and sync across every device.
              </h1>
              <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed max-w-lg">
                Connect with classmates in your graduating class during Period 3, Unit Lunch, or after school. Pick your class year right after signing in so your sidebar focuses on the people you actually share halls with.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-[#171D2B] border border-slate-200 dark:border-[#252E42] space-y-1">
                <GraduationCap className="w-4 h-4 text-blue-500" />
                <div className="text-xs font-semibold">Grade-First Directory</div>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed">
                  Automatically filter classmates by Class of &apos;27, &apos;28, &apos;29, or &apos;30.
                </p>
              </div>
              <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-[#171D2B] border border-slate-200 dark:border-[#252E42] space-y-1">
                <Cloud className="w-4 h-4 text-violet-500" />
                <div className="text-xs font-semibold">Live Multi-Device Sync</div>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed">
                  Real-time chats, doodles, 1:1 DMs, lunch radar, polls, and library pins.
                </p>
              </div>
              <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-[#171D2B] border border-slate-200 dark:border-[#252E42] space-y-1">
                <Users className="w-4 h-4 text-emerald-500" />
                <div className="text-xs font-semibold">Instant 1:1 Classmate DMs</div>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed">
                  Message anyone in your grade or browse all classes with one click.
                </p>
              </div>
              <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-[#171D2B] border border-slate-200 dark:border-[#252E42] space-y-1">
                <BookOpen className="w-4 h-4 text-amber-500" />
                <div className="text-xs font-semibold">Built for School Laptops</div>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed">
                  A–D bell countdown, HW SOS votes, and Esc-key Study View.
                </p>
              </div>
            </div>
          </section>

          {/* Right column: Sign-in card */}
          <section className="md:col-span-5 p-8 flex flex-col justify-center gap-6 bg-slate-50/70 dark:bg-[#151B28]">
            <div className="space-y-1.5">
              <div className="text-xs font-mono font-medium text-slate-500 dark:text-slate-400">
                STEP 1 OF 2 · ACCOUNT
              </div>
              <h2 className="text-xl font-bold tracking-tight">Join NVD Hub</h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                Next, enter a single-use 24-hour verification code from a friend with an account and choose your graduating class year.
              </p>
            </div>

            {error && (
              <div
                role="alert"
                className="rounded-lg bg-red-500/10 border border-red-500/30 px-3.5 py-2.5 text-xs text-red-700 dark:text-red-300 leading-relaxed"
              >
                {error}
              </div>
            )}

            <div className="space-y-2.5">
              <button
                type="button"
                disabled={busy}
                onClick={onSignIn}
                className="w-full py-3 px-4 rounded-lg bg-blue-600 hover:bg-blue-500 disabled:opacity-60 text-white text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors"
              >
                <LogIn className="w-4 h-4" />
                {busy ? 'Opening Google Sign-In...' : 'Sign in with Google'}
              </button>

              <button
                type="button"
                onClick={onEnterPreview}
                className="w-full py-2.5 px-4 rounded-lg border border-slate-300 dark:border-[#2C364B] bg-white dark:bg-[#1A2131] text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-[#222B3F] inline-flex items-center justify-center gap-1.5 transition-colors"
              >
                Explore with sample classmates
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="pt-3 border-t border-slate-200 dark:border-[#262F43] flex items-start gap-2 text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed">
              <Shield className="w-3.5 h-3.5 text-emerald-500 shrink-0 mt-0.5" />
              <span>
                Your email stays private and is never shown to other students. Only your display name, class year, club, and live status appear in the directory.
              </span>
            </div>
          </section>
        </div>
      </main>
    </div>
  );
}
