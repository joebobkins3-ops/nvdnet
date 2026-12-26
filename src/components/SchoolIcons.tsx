import { Flame, Shield, Zap } from 'lucide-react';
import type { StudentProfile } from '../types/nvd';

export function NvdMark({ className = 'w-7 h-7' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 32 32"
      className={className}
      aria-hidden="true"
      fill="none"
    >
      <rect width="32" height="32" rx="8" fill="#1D4ED8" />
      <path
        d="M8.5 19.5C8.5 13.5 11.8 9 16 9C20.2 9 23.5 13.5 23.5 19.5L21 22.5H11L8.5 19.5Z"
        stroke="#FACC15"
        strokeWidth="2"
        strokeLinejoin="round"
      />
      <path
        d="M11 11C8 10 6.5 7.8 6.5 6.5C8.8 7 10.6 8.2 12 9.6M21 11C24 10 25.5 7.8 25.5 6.5C23.2 7 21.4 8.2 20 9.6"
        stroke="#FACC15"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path d="M16 12.5V22" stroke="#FACC15" strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  );
}

export function StreakIcon({
  symbol,
  className = 'w-3.5 h-3.5',
}: {
  symbol: StudentProfile['streakSymbol'];
  className?: string;
}) {
  if (symbol === 'helmet') {
    return (
      <svg viewBox="0 0 16 16" className={className} fill="none" aria-hidden="true">
        <path
          d="M3.5 10.5C3.5 7 5.5 4.8 8 4.8C10.5 4.8 12.5 7 12.5 10.5L11 12.2H5L3.5 10.5Z"
          stroke="currentColor"
          strokeWidth="1.4"
          strokeLinejoin="round"
        />
        <path
          d="M4.2 6.2C2.8 5.6 2 4.5 2 3.6C3.1 3.9 4.2 4.5 5 5.4M11.8 6.2C13.2 5.6 14 4.5 14 3.6C12.9 3.9 11.8 4.5 11 5.4"
          stroke="currentColor"
          strokeWidth="1.3"
          strokeLinecap="round"
        />
      </svg>
    );
  }
  if (symbol === 'bolt') {
    return <Zap className={className} strokeWidth={2} />;
  }
  if (symbol === 'shield') {
    return <Shield className={className} strokeWidth={2} />;
  }
  return <Flame className={className} strokeWidth={2} />;
}
