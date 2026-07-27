import {NativeModules, Platform} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import i18n from 'i18next';
import {initReactI18next} from 'react-i18next';

import en from './locales/en.json';
import tr from './locales/tr.json';
import de from './locales/de.json';
import fr from './locales/fr.json';
import es from './locales/es.json';

export const SUPPORTED_LANGUAGES = ['en', 'tr', 'de', 'fr', 'es'] as const;
export type SupportedLanguage = (typeof SUPPORTED_LANGUAGES)[number];

export const LANGUAGE_NAMES: Record<SupportedLanguage, string> = {
  en: 'English',
  tr: 'Türkçe',
  de: 'Deutsch',
  fr: 'Français',
  es: 'Español',
};

const STORAGE_KEY = '@synapseguard/language';

const resources = {
  en: {translation: en},
  tr: {translation: tr},
  de: {translation: de},
  fr: {translation: fr},
  es: {translation: es},
};

function detectDeviceLanguage(): SupportedLanguage {
  let locale = 'en';
  try {
    if (Platform.OS === 'ios') {
      locale =
        NativeModules.SettingsManager?.settings?.AppleLocale ||
        NativeModules.SettingsManager?.settings?.AppleLanguages?.[0] ||
        'en';
    } else {
      locale = NativeModules.I18nManager?.localeIdentifier || 'en';
    }
  } catch {
    locale = 'en';
  }
  const code = locale.toLowerCase().slice(0, 2) as SupportedLanguage;
  return SUPPORTED_LANGUAGES.includes(code) ? code : 'en';
}

// Initialize synchronously with device language so first render is localized;
// the persisted choice (if any) is applied right after via applyStoredLanguage().
i18n.use(initReactI18next).init({
  compatibilityJSON: 'v3', // Hermes has no Intl.PluralRules
  resources,
  lng: detectDeviceLanguage(),
  fallbackLng: 'en',
  interpolation: {escapeValue: false},
  returnNull: false,
  react: {useSuspense: false},
});

export async function applyStoredLanguage(): Promise<void> {
  try {
    const saved = await AsyncStorage.getItem(STORAGE_KEY);
    if (saved && SUPPORTED_LANGUAGES.includes(saved as SupportedLanguage)) {
      if (i18n.language !== saved) {
        await i18n.changeLanguage(saved);
      }
    }
  } catch {
    // ignore — keep device/fallback language
  }
}

export async function changeLanguage(lang: SupportedLanguage): Promise<void> {
  await i18n.changeLanguage(lang);
  try {
    await AsyncStorage.setItem(STORAGE_KEY, lang);
  } catch {
    // ignore persistence failure
  }
}

export default i18n;
