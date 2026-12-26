import type { NvdHubState } from '../types/nvd';

const STORAGE_KEY = 'nvd_hub_state_v1';

/**
 * Firebase-ready persistence adapter.
 * Currently backed by localStorage for instant offline prototyping.
 *
 * Swap points for production Firebase integration:
 *  - Auth: Firebase Auth Google/Email provider restricted to `@nvnet.org`
 *  - Database: Firestore collections (`users`, `channels`, `messages`, `polls`, `librarySeats`, `homework`)
 *  - Ephemeral Media: Firebase Storage bucket with Object Lifecycle / TTL rule clearing snaps at 3:15 PM
 */
export interface NvdPersistenceAdapter {
  load(): NvdHubState | null;
  save(state: NvdHubState): void;
  clear(): void;
  readonly backendLabel: string;
}

export const localStorageAdapter: NvdPersistenceAdapter = {
  backendLabel: 'local-storage',
  load(): NvdHubState | null {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw) as NvdHubState;
      if (!parsed || !Array.isArray(parsed.channels) || !Array.isArray(parsed.messages)) {
        return null;
      }
      return parsed;
    } catch {
      return null;
    }
  },
  save(state: NvdHubState): void {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore storage quota issues when large canvas dataURLs accumulate
    }
  },
  clear(): void {
    try {
      window.localStorage.removeItem(STORAGE_KEY);
    } catch {
      // no-op
    }
  },
};

export const nvdStorage: NvdPersistenceAdapter = localStorageAdapter;
