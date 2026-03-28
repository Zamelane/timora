import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import type { User } from '../types'

interface AuthState {
  user: User | null
  setUser: (user: User | null) => void
  logout: () => void
  updateAccessToken: (token: string, expiry: number) => void
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set) => ({
      user: null,
      setUser: (user) => set({ user }),
      logout: () => set({ user: null }),
      updateAccessToken: (accessToken, tokenExpiry) =>
        set((state) => ({
          user: state.user ? { ...state.user, accessToken, tokenExpiry } : null,
        })),
    }),
    {
      name: 'auth-storage',
    },
  ),
)
