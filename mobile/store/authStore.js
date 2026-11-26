import { create } from 'zustand';
import { fetchCurrentUser, loginUser, logoutUser, registerUser } from '../services/authService';
import { clearAuthToken } from '../services/api';
import { fetchUserProfile, updateUserProfile } from '../services/userService';

// Global authentication store backed by Expo SecureStore JWTs and CrowdLens REST APIs.
export const useAuthStore = create((set, get) => ({
  user: null,
  token: null,
  isAuthenticated: false,
  isInitializing: true,

  restoreSession: async () => {
    set({ isInitializing: true });
    try {
      const session = await fetchCurrentUser();
      if (session?.user) {
        set({
          user: session.user,
          token: session.token,
          isAuthenticated: true,
          isInitializing: false,
        });
        return true;
      }
      set({ user: null, token: null, isAuthenticated: false, isInitializing: false });
      return false;
    } catch {
      await clearAuthToken();
      set({ user: null, token: null, isAuthenticated: false, isInitializing: false });
      return false;
    }
  },

  login: async ({ email, password }) => {
    const data = await loginUser({ email, password });
    set({ user: data.user, token: data.token, isAuthenticated: true });
    return data.user;
  },

  register: async ({ name, email, password, confirmPassword }) => {
    const data = await registerUser({ name, email, password, confirmPassword });
    set({ user: data.user, token: data.token, isAuthenticated: true });
    return data.user;
  },

  refreshUser: async () => {
    if (!get().isAuthenticated) return null;
    try {
      const user = await fetchUserProfile();
      set({ user });
      return user;
    } catch {
      return null;
    }
  },

  updateProfile: async (payload) => {
    const updatedUser = await updateUserProfile(payload);
    set({ user: updatedUser });
    return updatedUser;
  },

  logout: async () => {
    await logoutUser();
    set({ user: null, token: null, isAuthenticated: false });
  },
}));
