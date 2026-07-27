import React, {useCallback, useEffect, useState} from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  StatusBar,
  Alert,
} from 'react-native';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import {useTranslation} from 'react-i18next';
import {
  CircularConnectionButton,
  StatusCard,
  StatsCard,
  AdBanner,
} from '../../components';
import {useVpnStore, usePremiumStore} from '../../stores';
import {useVpn} from '../../hooks/useVpn';
import {showInterstitialIfFree} from '../../services/ads';
import {colors, typography, spacing, borderRadius} from '../../theme';
import type {MainTabScreenProps} from '../../types/navigation';

type Props = MainTabScreenProps<'Home'>;

const formatDuration = (ms: number): string => {
  const seconds = Math.floor(ms / 1000);
  const minutes = Math.floor(seconds / 60);
  const hours = Math.floor(minutes / 60);

  if (hours > 0) {
    return `${hours}h ${minutes % 60}m`;
  }
  if (minutes > 0) {
    return `${minutes}m ${seconds % 60}s`;
  }
  return `${seconds}s`;
};

const formatBytes = (bytes: number): string => {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  if (bytes < 1024 * 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  return `${(bytes / (1024 * 1024 * 1024)).toFixed(2)} GB`;
};

const formatSpeed = (bps: number): string => {
  if (bps < 1024) return `${bps} B/s`;
  if (bps < 1024 * 1024) return `${(bps / 1024).toFixed(1)} KB/s`;
  return `${(bps / (1024 * 1024)).toFixed(1)} MB/s`;
};

export const HomeScreen: React.FC<Props> = ({navigation}) => {
  const {t} = useTranslation();
  const {vpnState, stats, selectedServer} = useVpnStore();
  const isPremium = usePremiumStore(s => s.isPremium);
  const {connect, disconnect} = useVpn();
  const [duration, setDuration] = useState('00:00');

  // Update duration timer
  useEffect(() => {
    if (vpnState.status === 'connected' && vpnState.connectedAt) {
      const timer = setInterval(() => {
        const elapsed = Date.now() - vpnState.connectedAt!;
        setDuration(formatDuration(elapsed));
      }, 1000);
      return () => clearInterval(timer);
    }
  }, [vpnState.status, vpnState.connectedAt]);

  const handleConnectionToggle = useCallback(async () => {
    try {
      if (vpnState.status === 'connected' || vpnState.status === 'connecting') {
        await disconnect();
      } else if (vpnState.status === 'idle' || vpnState.status === 'error') {
        if (selectedServer) {
          await connect(selectedServer);
          // Free tier: show an interstitial after a successful connect.
          showInterstitialIfFree();
        } else {
          navigation.navigate('Servers');
        }
      }
    } catch (error) {
      Alert.alert(t('common.error'), (error as Error).message);
    }
  }, [vpnState.status, selectedServer, connect, disconnect, navigation, t]);

  const handleServerPress = useCallback(() => {
    navigation.navigate('Servers');
  }, [navigation]);

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor={colors.background} />

      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.headerTitle}>SynapseGuard</Text>
        {!isPremium && (
          <TouchableOpacity
            style={styles.proPill}
            onPress={() => navigation.getParent()?.navigate('Premium')}>
            <Icon name="crown" size={16} color={colors.background} />
            <Text style={styles.proPillText}>{t('servers.premium')}</Text>
          </TouchableOpacity>
        )}
      </View>

      <ScrollView
        style={styles.content}
        contentContainerStyle={styles.contentContainer}
        showsVerticalScrollIndicator={false}>
        {/* Status Card */}
        <StatusCard
          status={vpnState.status}
          server={vpnState.server || selectedServer}
          duration={vpnState.status === 'connected' ? duration : undefined}
        />

        {/* Connection Button */}
        <View style={styles.buttonContainer}>
          <CircularConnectionButton
            status={vpnState.status}
            onPress={handleConnectionToggle}
            size={180}
          />
          <Text style={styles.buttonHint}>
            {vpnState.status === 'idle'
              ? t('home.tapToConnect')
              : vpnState.status === 'connected'
              ? t('home.tapToDisconnect')
              : ''}
          </Text>
        </View>

        {/* Server Selection */}
        <TouchableOpacity
          style={styles.serverSelector}
          onPress={handleServerPress}
          activeOpacity={0.7}>
          <View style={styles.serverInfo}>
            {selectedServer ? (
              <>
                <Text style={styles.serverFlag}>{selectedServer.flag}</Text>
                <View>
                  <Text style={styles.serverName}>{selectedServer.name}</Text>
                  <Text style={styles.serverCity}>{selectedServer.city}</Text>
                </View>
              </>
            ) : (
              <>
                <Icon name="server" size={24} color={colors.textSecondary} />
                <Text style={styles.selectServerText}>{t('home.noServer')}</Text>
              </>
            )}
          </View>
          <Icon name="chevron-right" size={24} color={colors.textTertiary} />
        </TouchableOpacity>

        {/* Stats (only when connected) */}
        {vpnState.status === 'connected' && (
          <View style={styles.statsContainer}>
            <Text style={styles.sectionTitle}>{t('stats.title')}</Text>
            <View style={styles.statsRow}>
              <StatsCard
                icon="download"
                label={t('stats.download')}
                value={formatSpeed(stats.downloadSpeedBps)}
                subValue={formatBytes(stats.bytesReceived)}
                color={colors.success}
              />
              <View style={{width: spacing.md}} />
              <StatsCard
                icon="upload"
                label={t('stats.upload')}
                value={formatSpeed(stats.uploadSpeedBps)}
                subValue={formatBytes(stats.bytesSent)}
                color={colors.info}
              />
            </View>
          </View>
        )}

        {/* Quick Actions */}
        <View style={styles.quickActions}>
          <TouchableOpacity
            style={styles.quickAction}
            onPress={() => navigation.navigate('Stats')}>
            <Icon name="chart-line" size={20} color={colors.primary} />
            <Text style={styles.quickActionText}>{t('tabs.stats')}</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.quickAction}
            onPress={() => navigation.navigate('Settings')}>
            <Icon name="cog" size={20} color={colors.primary} />
            <Text style={styles.quickActionText}>{t('tabs.settings')}</Text>
          </TouchableOpacity>
        </View>

        {/* Free-tier banner ad */}
        <AdBanner />
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    paddingTop: spacing.xl,
  },
  headerTitle: {
    ...typography.h3,
    color: colors.textPrimary,
  },
  headerButton: {
    padding: spacing.sm,
  },
  proPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    backgroundColor: colors.primary,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    borderRadius: borderRadius.md,
  },
  proPillText: {
    ...typography.labelSmall,
    color: colors.background,
    fontWeight: '700',
  },
  content: {
    flex: 1,
  },
  contentContainer: {
    padding: spacing.lg,
    paddingBottom: spacing.huge,
  },
  buttonContainer: {
    alignItems: 'center',
    marginVertical: spacing.xxxl,
  },
  buttonHint: {
    ...typography.bodyMedium,
    color: colors.textTertiary,
    marginTop: spacing.lg,
  },
  serverSelector: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: colors.surface,
    padding: spacing.lg,
    borderRadius: borderRadius.lg,
    marginBottom: spacing.xl,
  },
  serverInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  serverFlag: {
    fontSize: 32,
  },
  serverName: {
    ...typography.bodyLarge,
    color: colors.textPrimary,
    fontWeight: '600',
  },
  serverCity: {
    ...typography.bodySmall,
    color: colors.textSecondary,
  },
  selectServerText: {
    ...typography.bodyLarge,
    color: colors.textSecondary,
  },
  statsContainer: {
    marginBottom: spacing.xl,
  },
  sectionTitle: {
    ...typography.labelLarge,
    color: colors.textSecondary,
    marginBottom: spacing.md,
  },
  statsRow: {
    flexDirection: 'row',
  },
  quickActions: {
    flexDirection: 'row',
    gap: spacing.md,
  },
  quickAction: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    backgroundColor: colors.surface,
    padding: spacing.md,
    borderRadius: borderRadius.md,
  },
  quickActionText: {
    ...typography.labelMedium,
    color: colors.textPrimary,
  },
});
