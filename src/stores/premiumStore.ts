import {create} from 'zustand';
import AsyncStorage from '@react-native-async-storage/async-storage';

const STORAGE_KEY = '@synapseguard/premium';

interface PremiumStore {
  isPremium: boolean;
  hydrated: boolean;
  /** Apply a new entitlement state and persist it. */
  setPremium: (value: boolean) => void;
  /** Load the cached entitlement on app start. */
  hydrate: () => Promise<void>;
}

export const usePremiumStore = create<PremiumStore>(set => ({
  isPremium: false,
  hydrated: false,

  setPremium: value => {
    set({isPremium: value});
    AsyncStorage.setItem(STORAGE_KEY, value ? '1' : '0').catch(() => {});
  },

  hydrate: async () => {
    try {
      const cached = await AsyncStorage.getItem(STORAGE_KEY);
      set({isPremium: cached === '1', hydrated: true});
    } catch {
      set({hydrated: true});
    }
  },
}));
