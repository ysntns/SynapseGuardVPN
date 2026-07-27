/**
 * AdMob integration (free tier only).
 *
 * Uses Google's TEST ad unit IDs from src/config/app.ts during development.
 * Swap in real unit IDs (and the real App ID in app.json) before release.
 * Premium users never see ads — callers gate on `usePremiumStore`.
 */
import mobileAds, {
  InterstitialAd,
  AdEventType,
} from 'react-native-google-mobile-ads';
import {ADMOB} from '../config/app';
import {usePremiumStore} from '../stores/premiumStore';

let initialized = false;

export async function initAds(): Promise<void> {
  if (initialized) {
    return;
  }
  try {
    await mobileAds().initialize();
    initialized = true;
  } catch {
    // Ads SDK unavailable — fail silently, app keeps working.
  }
}

/**
 * Show an interstitial ad, but only for free users. Resolves once the ad is
 * closed (or immediately if premium / load fails) so callers can await it.
 */
export function showInterstitialIfFree(): Promise<void> {
  if (usePremiumStore.getState().isPremium) {
    return Promise.resolve();
  }
  return new Promise<void>(resolve => {
    let settled = false;
    const done = () => {
      if (!settled) {
        settled = true;
        resolve();
      }
    };
    try {
      const ad = InterstitialAd.createForAdRequest(ADMOB.interstitial);
      const unsubLoaded = ad.addAdEventListener(AdEventType.LOADED, () => {
        ad.show().catch(done);
      });
      const unsubClosed = ad.addAdEventListener(AdEventType.CLOSED, () => {
        unsubLoaded();
        unsubClosed();
        done();
      });
      ad.addAdEventListener(AdEventType.ERROR, done);
      ad.load();
      // Safety timeout so a slow/failed load never blocks the user.
      setTimeout(done, 6000);
    } catch {
      done();
    }
  });
}
