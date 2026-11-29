import { create } from 'zustand';
import * as SecureStore from 'expo-secure-store';
import { getCurrentUser } from '@/features/auth/authApi';
import { ApiError, AUTH_STORAGE_KEY } from '@/services/api/client';
import type { SessionUser } from '@/types/music';

type AuthState = {
  token: string | null;
  user: SessionUser | null;
  isHydrated: boolean;
  setSession: (token: string, user: SessionUser) => Promise<void>;
  clearSession: () => Promise<void>;
  hydrateSession: () => Promise<void>;
};

// Refresh name/email from the backend. Fixes sessions saved before login
// returned the user's name (they only had an email).
async function refreshUserProfile(token: string, set: (state: Partial<AuthState>) => void) {
  try {
    const profile = await getCurrentUser();
    if (!profile?.email) return;
    const user: SessionUser = { name: profile.name || undefined, email: profile.email };
    await SecureStore.setItemAsync(AUTH_STORAGE_KEY, JSON.stringify({ token, user }));
    set({ user });
  } catch (error) {
    // Token rejected by the server -> sign out. Network errors -> keep the saved session.
    if (error instanceof ApiError && error.status === 401) {
      await SecureStore.deleteItemAsync(AUTH_STORAGE_KEY);
      set({ token: null, user: null });
    }
  }
}

export const useAuthStore = create<AuthState>((set) => ({
  token: null,
  user: null,
  isHydrated: false,
  setSession: async (token, user) => {
    await SecureStore.setItemAsync(AUTH_STORAGE_KEY, JSON.stringify({ token, user }));
    set({ token, user, isHydrated: true });
  },
  clearSession: async () => {
    await SecureStore.deleteItemAsync(AUTH_STORAGE_KEY);
    set({ token: null, user: null, isHydrated: true });
  },
  hydrateSession: async () => {
    try {
      const stored = await SecureStore.getItemAsync(AUTH_STORAGE_KEY);
      if (!stored) {
        set({ isHydrated: true });
        return;
      }
      const parsed = JSON.parse(stored) as { token?: string; user?: SessionUser };
      if (parsed.token && parsed.user?.email) {
        set({ token: parsed.token, user: parsed.user, isHydrated: true });
        void refreshUserProfile(parsed.token, set);
      } else {
        await SecureStore.deleteItemAsync(AUTH_STORAGE_KEY);
        set({ isHydrated: true });
      }
    } catch {
      set({ isHydrated: true });
    }
  },
}));
