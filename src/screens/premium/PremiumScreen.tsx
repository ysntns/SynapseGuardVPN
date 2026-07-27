import React, {useEffect, useState, useCallback} from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  StatusBar,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
} from 'react-native';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import {useTranslation} from 'react-i18next';
import {colors, typography, spacing, borderRadius} from '../../theme';
import {usePremiumStore} from '../../stores';
import {SUBSCRIPTION_SKUS} from '../../config/app';
import {
  getPlans,
  purchasePlan,
  refreshEntitlement,
  type PlanOffer,
} from '../../services/billing';
import type {RootStackScreenProps} from '../../types/navigation';

type Props = RootStackScreenProps<'Premium'>;

// Shown only when Play products can't be loaded (e.g. sideloaded build).
const FALLBACK_PRICES: Record<string, string> = {
  [SUBSCRIPTION_SKUS.monthly]: '$5.00',
  [SUBSCRIPTION_SKUS.yearly]: '$50.00',
};

export const PremiumScreen: React.FC<Props> = ({navigation}) => {
  const {t} = useTranslation();
  const isPremium = usePremiumStore(s => s.isPremium);
  const [plans, setPlans] = useState<PlanOffer[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let active = true;
    (async () => {
      const fetched = await getPlans();
      if (active) {
        setPlans(fetched);
        setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  const priceFor = (sku: string) =>
    plans.find(p => p.sku === sku)?.priceText || FALLBACK_PRICES[sku] || '';

  const offerFor = (sku: string): PlanOffer =>
    plans.find(p => p.sku === sku) || {sku, title: sku, priceText: priceFor(sku)};

  const handleSubscribe = useCallback(
    async (sku: string) => {
      const offer = offerFor(sku);
      // No Play offer token => products didn't load (sideload / not yet on Play).
      // Avoid the raw "subscriptionOffers are required" error with a clear note.
      if (!offer.offerToken) {
        Alert.alert(t('premium.title'), t('premium.notAvailable'));
        return;
      }
      setBusy(true);
      try {
        await purchasePlan(offer);
      } catch (e: any) {
        Alert.alert(t('premium.purchaseFailed'), e?.message ?? '');
      } finally {
        setBusy(false);
      }
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [plans, t],
  );

  const handleRestore = useCallback(async () => {
    setBusy(true);
    try {
      const ok = await refreshEntitlement();
      Alert.alert(
        ok ? t('premium.restored') : t('premium.nothingToRestore'),
      );
    } finally {
      setBusy(false);
    }
  }, [t]);

  const features = [
    {icon: 'block-helper', label: t('premium.featureNoAds')},
    {icon: 'earth', label: t('premium.featureAllLocations')},
    {icon: 'speedometer', label: t('premium.featureSpeed')},
    {icon: 'headset', label: t('premium.featureSupport')},
  ];

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor={colors.background} />

      <View style={styles.header}>
        <TouchableOpacity
          onPress={() => navigation.goBack()}
          hitSlop={{top: 12, bottom: 12, left: 12, right: 12}}>
          <Icon name="close" size={26} color={colors.textSecondary} />
        </TouchableOpacity>
      </View>

      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}>
        <View style={styles.crownWrap}>
          <Icon name="crown" size={56} color={colors.primary} />
        </View>
        <Text style={styles.title}>{t('premium.title')}</Text>
        <Text style={styles.subtitle}>{t('premium.subtitle')}</Text>

        <View style={styles.features}>
          {features.map(f => (
            <View key={f.icon} style={styles.featureRow}>
              <Icon name={f.icon} size={22} color={colors.primary} />
              <Text style={styles.featureText}>{f.label}</Text>
            </View>
          ))}
        </View>

        {isPremium ? (
          <View style={styles.premiumBadge}>
            <Icon name="check-decagram" size={22} color={colors.primary} />
            <Text style={styles.premiumBadgeText}>
              {t('premium.currentPlanPremium')}
            </Text>
          </View>
        ) : loading ? (
          <ActivityIndicator
            color={colors.primary}
            style={{marginVertical: spacing.xl}}
          />
        ) : (
          <View style={styles.plans}>
            <PlanCard
              label={t('premium.yearly')}
              price={priceFor(SUBSCRIPTION_SKUS.yearly)}
              period={t('premium.perYear')}
              badge={t('premium.bestValue')}
              highlighted
              disabled={busy}
              onPress={() => handleSubscribe(SUBSCRIPTION_SKUS.yearly)}
              cta={t('premium.subscribe')}
            />
            <PlanCard
              label={t('premium.monthly')}
              price={priceFor(SUBSCRIPTION_SKUS.monthly)}
              period={t('premium.perMonth')}
              disabled={busy}
              onPress={() => handleSubscribe(SUBSCRIPTION_SKUS.monthly)}
              cta={t('premium.subscribe')}
            />
          </View>
        )}

        <TouchableOpacity
          onPress={handleRestore}
          disabled={busy}
          style={styles.restoreBtn}>
          <Text style={styles.restoreText}>{t('premium.restore')}</Text>
        </TouchableOpacity>

        <Text style={styles.legal}>{t('premium.legalNote')}</Text>
      </ScrollView>
    </View>
  );
};

const PlanCard: React.FC<{
  label: string;
  price: string;
  period: string;
  cta: string;
  badge?: string;
  highlighted?: boolean;
  disabled?: boolean;
  onPress: () => void;
}> = ({label, price, period, cta, badge, highlighted, disabled, onPress}) => (
  <View style={[styles.planCard, highlighted && styles.planCardHi]}>
    {badge ? (
      <View style={styles.planBadge}>
        <Text style={styles.planBadgeText}>{badge}</Text>
      </View>
    ) : null}
    <Text style={styles.planLabel}>{label}</Text>
    <View style={styles.priceRow}>
      <Text style={styles.planPrice}>{price}</Text>
      <Text style={styles.planPeriod}>{period}</Text>
    </View>
    <TouchableOpacity
      style={[styles.planCta, highlighted && styles.planCtaHi]}
      onPress={onPress}
      disabled={disabled}>
      <Text style={[styles.planCtaText, highlighted && styles.planCtaTextHi]}>
        {cta}
      </Text>
    </TouchableOpacity>
  </View>
);

const styles = StyleSheet.create({
  container: {flex: 1, backgroundColor: colors.background},
  header: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.md,
    alignItems: 'flex-end',
  },
  content: {
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.huge,
    alignItems: 'center',
  },
  crownWrap: {marginTop: spacing.md, marginBottom: spacing.lg},
  title: {...typography.h1, color: colors.textPrimary, textAlign: 'center'},
  subtitle: {
    ...typography.bodyMedium,
    color: colors.textSecondary,
    textAlign: 'center',
    marginTop: spacing.sm,
    marginBottom: spacing.xl,
  },
  features: {
    alignSelf: 'stretch',
    backgroundColor: colors.backgroundSecondary,
    borderRadius: borderRadius.lg,
    padding: spacing.lg,
    gap: spacing.md,
  },
  featureRow: {flexDirection: 'row', alignItems: 'center', gap: spacing.md},
  featureText: {...typography.body, color: colors.textPrimary},
  plans: {
    alignSelf: 'stretch',
    marginTop: spacing.xl,
    gap: spacing.md,
  },
  planCard: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: borderRadius.lg,
    padding: spacing.lg,
    backgroundColor: colors.backgroundSecondary,
  },
  planCardHi: {borderColor: colors.primary},
  planBadge: {
    position: 'absolute',
    top: -10,
    right: spacing.lg,
    backgroundColor: colors.primary,
    paddingHorizontal: spacing.md,
    paddingVertical: 2,
    borderRadius: borderRadius.md,
  },
  planBadgeText: {...typography.caption, color: colors.background, fontWeight: '700'},
  planLabel: {...typography.h3, color: colors.textPrimary},
  priceRow: {flexDirection: 'row', alignItems: 'flex-end', marginTop: spacing.xs},
  planPrice: {...typography.h2, color: colors.textPrimary},
  planPeriod: {
    ...typography.bodyMedium,
    color: colors.textSecondary,
    marginLeft: spacing.xs,
    marginBottom: 2,
  },
  planCta: {
    marginTop: spacing.md,
    paddingVertical: spacing.md,
    borderRadius: borderRadius.md,
    backgroundColor: colors.surfaceLight,
    alignItems: 'center',
  },
  planCtaHi: {backgroundColor: colors.primary},
  planCtaText: {...typography.button, color: colors.textPrimary},
  planCtaTextHi: {color: colors.background},
  premiumBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    marginVertical: spacing.xl,
  },
  premiumBadgeText: {...typography.h3, color: colors.primary},
  restoreBtn: {marginTop: spacing.xl, padding: spacing.md},
  restoreText: {...typography.body, color: colors.textSecondary},
  legal: {
    ...typography.caption,
    color: colors.textTertiary,
    textAlign: 'center',
    marginTop: spacing.md,
  },
});
