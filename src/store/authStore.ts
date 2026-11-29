import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { api, clearToken, setToken } from '../lib/api'
import type { ApiUser, AuthResponse } from '../lib/types'

type AuthStore = {
  token: string | null
  user: ApiUser | null
  loading: boolean
  ready: boolean
  register: (data: {
    nombre: string
    apellidos: string
    email: string
    password: string
  }) => Promise<void>
  login: (email: string, password: string) => Promise<void>
  fetchMe: () => Promise<void>
  updateProfile: (data: {
    nombre: string
    apellidos: string
    email: string
    bio?: string | null
  }) => Promise<void>
  changePassword: (data: { currentPassword: string; newPassword: string }) => Promise<void>
  logout: () => void
}

export const useAuthStore = create<AuthStore>()(
  persist(
    (set, get) => ({
      token: null,
      user: null,
      loading: false,
      ready: false,

      async register(data) {
        set({ loading: true })
        try {
          const res = await api<AuthResponse>('/auth/register', {
            method: 'POST',
            body: JSON.stringify(data),
          })
          setToken(res.token)
          set({ token: res.token, user: res.user, loading: false })
        } catch (err) {
          set({ loading: false })
          throw err
        }
      },

      async login(email, password) {
        set({ loading: true })
        try {
          const res = await api<AuthResponse>('/auth/login', {
            method: 'POST',
            body: JSON.stringify({ email, password }),
          })
          setToken(res.token)
          set({ token: res.token, user: res.user, loading: false })
        } catch (err) {
          set({ loading: false })
          throw err
        }
      },

      async fetchMe() {
        if (!get().token) {
          set({ ready: true })
          return
        }
        try {
          const res = await api<{ user: ApiUser }>('/auth/me')
          set({ user: res.user, ready: true })
        } catch {
          clearToken()
          set({ token: null, user: null, ready: true })
        }
      },

      async updateProfile(data) {
        const res = await api<{ user: ApiUser }>('/auth/profile', {
          method: 'PUT',
          body: JSON.stringify(data),
        })
        set({ user: res.user })
      },

      async changePassword(data) {
        await api<{ ok: boolean }>('/auth/password', {
          method: 'PUT',
          body: JSON.stringify(data),
        })
      },

      logout() {
        clearToken()
        set({ token: null, user: null, ready: true })
      },
    }),
    {
      name: 'taskflow_auth',
      partialize: (state) => ({ token: state.token, user: state.user }),
    },
  ),
)