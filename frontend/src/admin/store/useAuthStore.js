import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import api from '../lib/axios';

const useAuthStore = create(
  persist(
    (set, get) => ({
      admin: null,
      isAuthenticated: false,

      login: async (email, password) => {
        const { data } = await api.post('/auth/login', { email, password });
        if (data.accessToken) {
          sessionStorage.setItem('accessToken', data.accessToken);
        }
        set({
          admin: data.admin,
          isAuthenticated: true,
        });
        return data;
      },

      logout: async () => {
        try {
          await api.post('/auth/logout');
        } catch (e) {
          // Clear state regardless of API call result
        }
        sessionStorage.removeItem('accessToken');
        set({ admin: null, isAuthenticated: false });
      },

      checkAuth: async () => {
        try {
          const { data } = await api.post('/auth/refresh');
          if (data.accessToken) {
            sessionStorage.setItem('accessToken', data.accessToken);
          }
          set({
            admin: data.admin,
            isAuthenticated: true,
          });
          return true;
        } catch {
          set({ admin: null, isAuthenticated: false });
          return false;
        }
      },
    }),
    {
      name: 'auth-storage',
      partialize: (state) => ({
        admin: state.admin,
        isAuthenticated: state.isAuthenticated,
      }),
    },
  ),
);

export default useAuthStore;
