/**
 * App-wide constants: legal URLs, billing product IDs, ad unit IDs.
 * Keep IDs here so screens/services share a single source of truth.
 */

// ---- Legal ----
export const PRIVACY_POLICY_URL =
  'https://cerebrai-vortx.com/legal/apps-privacy-policy';
export const TERMS_URL = 'https://cerebrai-vortx.com/legal/apps-terms-of-service';
export const SUPPORT_EMAIL = 'support@cerebrai-vortx.com';
export const WEBSITE_URL = 'https://cerebrai-vortx.com';

// ---- Google Play Billing (subscriptions) ----
// These IDs must match the subscription products created in Google Play Console.
export const SUBSCRIPTION_SKUS = {
  monthly: 'premium_monthly', // $4.99 / month
  yearly: 'premium_yearly', // $49.99 / year
} as const;

export const SUBSCRIPTION_SKU_LIST = [
  SUBSCRIPTION_SKUS.monthly,
  SUBSCRIPTION_SKUS.yearly,
];

// ---- AdMob ----
// Real ad unit IDs for the "SynapseGuard VPN" AdMob app
// (App ID ca-app-pub-1203872262824824~5616986858, set in app.json).
// NOTE: never click your own live ads — invalid traffic can get the AdMob
// account banned. New apps serve limited ads until AdMob review completes.
export const ADMOB = {
  banner: 'ca-app-pub-1203872262824824/1436666321',
  interstitial: 'ca-app-pub-1203872262824824/3290206412',
} as const;
