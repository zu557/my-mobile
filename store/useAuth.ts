import { create } from 'zustand';

export type MobileUser = {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  role: string;
  status: string;
  isVerified: boolean;
  profileImage?: string | null;
};

type AuthState = {
  token: string | null;
  user: MobileUser | null;
  setSession: (token: string, user: MobileUser) => void;
  clearSession: () => void;
};

export const useAuth = create<AuthState>((set) => ({
  token: null,
  user: null,
  setSession: (token, user) => set({ token, user }),
  clearSession: () => set({ token: null, user: null }),
}));
