/**
 * Google Play Billing layer (subscriptions) built on react-native-iap.
 *
 * Entitlement model is account-less: the active subscription lives in the
 * user's Google account at the Play level. On launch we query Play for active
 * purchases and reflect that into `premiumStore`. Purchases are acknowledged so
 * Play does not auto-refund them.
 *
 * NOTE: subscriptions only resolve when the app is installed from Google Play
 * (or an internal/closed testing track signed with the upload key). A sideloaded
 * APK will return no products — that is expected, not a bug.
 */
import {
  initConnection,
  endConnection,
  getSubscriptions,
  requestSubscription,
  getAvailablePurchases,
  finishTransaction,
  purchaseUpdatedListener,
  purchaseErrorListener,
  flushFailedPurchasesCachedAsPendingAndroid,
  type Subscription,
  type SubscriptionPurchase,
  type ProductPurchase,
  type PurchaseError,
} from 'react-native-iap';
import type {EmitterSubscription} from 'react-native';
import {SUBSCRIPTION_SKU_LIST} from '../config/app';
import {usePremiumStore} from '../stores/premiumStore';

let initialized = false;
let purchaseUpdate: EmitterSubscription | null = null;
let purchaseError: EmitterSubscription | null = null;

export type PlanOffer = {
  sku: string;
  title: string;
  priceText: string; // localized price from Play, e.g. "$4.99"
  offerToken?: string; // Android Billing v5 offer token
};

function extractAndroidOffer(sub: Subscription): PlanOffer {
  // react-native-iap returns SubscriptionAndroid with subscriptionOfferDetails.
  const anySub = sub as any;
  const offer = anySub.subscriptionOfferDetails?.[0];
  const phase = offer?.pricingPhases?.pricingPhaseList?.[0];
  return {
    sku: anySub.productId ?? anySub.id,
    title: anySub.title ?? anySub.name ?? anySub.productId,
    priceText: phase?.formattedPrice ?? anySub.localizedPrice ?? '',
    offerToken: offer?.offerToken,
  };
}

async function acknowledge(purchase: ProductPurchase | SubscriptionPurchase) {
  try {
    await finishTransaction({purchase, isConsumable: false});
  } catch {
    // already acknowledged or transient — ignore
  }
}

/** Set up the billing connection and purchase listeners. Safe to call once. */
export async function initBilling(): Promise<void> {
  if (initialized) {
    return;
  }
  try {
    await initConnection();
    try {
      await flushFailedPurchasesCachedAsPendingAndroid();
    } catch {
      // no-op on non-Android or when nothing pending
    }

    purchaseUpdate = purchaseUpdatedListener(
      async (purchase: SubscriptionPurchase | ProductPurchase) => {
        if (purchase?.transactionReceipt || (purchase as any)?.purchaseToken) {
          await acknowledge(purchase);
          usePremiumStore.getState().setPremium(true);
        }
      },
    );
    purchaseError = purchaseErrorListener((_e: PurchaseError) => {
      // Surfaced to the UI by the caller's try/catch on requestSubscription.
    });

    initialized = true;
  } catch {
    // Play services unavailable (e.g. sideload/emulator) — leave uninitialized.
  }
}

/** Fetch the localized subscription offers to render in the paywall. */
export async function getPlans(): Promise<PlanOffer[]> {
  try {
    await initBilling();
    const subs = await getSubscriptions({skus: SUBSCRIPTION_SKU_LIST});
    return subs.map(extractAndroidOffer);
  } catch {
    return [];
  }
}

/** Start a subscription purchase flow for the given SKU. */
export async function purchasePlan(plan: PlanOffer): Promise<void> {
  await initBilling();
  await requestSubscription({
    sku: plan.sku,
    ...(plan.offerToken
      ? {subscriptionOffers: [{sku: plan.sku, offerToken: plan.offerToken}]}
      : {}),
  });
  // Entitlement is granted by purchaseUpdatedListener on success.
}

/** Re-check Play for an active subscription (used on launch + "Restore"). */
export async function refreshEntitlement(): Promise<boolean> {
  try {
    await initBilling();
    const purchases = await getAvailablePurchases();
    const active = purchases.some(p =>
      SUBSCRIPTION_SKU_LIST.includes((p as any).productId),
    );
    usePremiumStore.getState().setPremium(active);
    return active;
  } catch {
    return usePremiumStore.getState().isPremium;
  }
}

export function endBilling(): void {
  purchaseUpdate?.remove();
  purchaseError?.remove();
  purchaseUpdate = null;
  purchaseError = null;
  initialized = false;
  endConnection().catch(() => {});
}
