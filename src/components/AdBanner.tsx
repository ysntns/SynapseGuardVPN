import React from 'react';
import {View, StyleSheet} from 'react-native';
import {BannerAd, BannerAdSize} from 'react-native-google-mobile-ads';
import {usePremiumStore} from '../stores';
import {ADMOB} from '../config/app';
import {spacing} from '../theme';

/**
 * Anchored adaptive banner shown to free users only. Renders nothing for
 * premium subscribers.
 */
export const AdBanner: React.FC = () => {
  const isPremium = usePremiumStore(s => s.isPremium);
  if (isPremium) {
    return null;
  }
  return (
    <View style={styles.container}>
      <BannerAd
        unitId={ADMOB.banner}
        size={BannerAdSize.ANCHORED_ADAPTIVE_BANNER}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    paddingVertical: spacing.sm,
  },
});
