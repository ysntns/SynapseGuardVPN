import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  StatusBar,
  Alert,
  Linking,
} from 'react-native';
import {useTranslation} from 'react-i18next';
import {
  SettingsToggleItem,
  SettingsNavigationItem,
} from '../../components/SettingsToggleItem';
import {useSettingsStore, useVpnStore} from '../../stores';
import {colors, typography, spacing, borderRadius} from '../../theme';
import type {MainTabScreenProps} from '../../types/navigation';
import {
  SUPPORTED_LANGUAGES,
  LANGUAGE_NAMES,
  changeLanguage,
  type SupportedLanguage,
} from '../../i18n';
import {PRIVACY_POLICY_URL, TERMS_URL, WEBSITE_URL} from '../../config/app';

type Props = MainTabScreenProps<'Settings'>;

export const SettingsScreen: React.FC<Props> = ({navigation}) => {
  const {t, i18n} = useTranslation();
  const {
    settings,
    toggleKillSwitch,
    toggleSplitTunneling,
    toggleAutoConnect,
    toggleNotifications,
    setLanguage,
  } = useSettingsStore();
  const {vpnState} = useVpnStore();

  const isConnected = vpnState.status === 'connected';

  const openUrl = (url: string) => {
    Linking.openURL(url).catch(() =>
      Alert.alert(t('common.error'), url),
    );
  };

  const handleProtocolPress = () => {
    Alert.alert(t('settings.protocol'), 'WireGuard', [
      {text: t('common.ok'), style: 'cancel'},
    ]);
  };

  const handleDnsPress = () => {
    Alert.alert(t('settings.dns'), settings.customDns.join(', '), [
      {text: t('common.ok'), style: 'cancel'},
    ]);
  };

  const handleSplitTunnelPress = () => {
    navigation.getParent()?.navigate('SplitTunnel');
  };

  const handleLanguagePress = () => {
    Alert.alert(t('settings.language'), t('settings.languageDesc'), [
      ...SUPPORTED_LANGUAGES.map(lang => ({
        text: LANGUAGE_NAMES[lang],
        onPress: () => {
          changeLanguage(lang as SupportedLanguage);
          setLanguage(lang);
        },
      })),
      {text: t('common.cancel'), style: 'cancel' as const},
    ]);
  };

  const handleAboutPress = () => {
    Alert.alert(
      t('common.appName'),
      `${t('settings.version')} 1.0.0\n\n${t('about.description')}\n\n${t(
        'about.developer',
      )}\ncerebrai-vortx.com\n${t('about.copyright')}`,
      [{text: t('common.ok'), style: 'cancel'}],
    );
  };

  const currentLangLabel =
    LANGUAGE_NAMES[(i18n.language?.slice(0, 2) as SupportedLanguage)] ??
    i18n.language?.toUpperCase();

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor={colors.background} />

      <View style={styles.header}>
        <Text style={styles.headerTitle}>{t('settings.title')}</Text>
      </View>

      <ScrollView
        style={styles.content}
        contentContainerStyle={styles.contentContainer}
        showsVerticalScrollIndicator={false}>
        {/* Account / subscription */}
        <Text style={styles.sectionTitle}>{t('settings.sectionAccount')}</Text>
        <View style={styles.section}>
          <SettingsNavigationItem
            icon="crown"
            title={t('settings.subscription')}
            description={t('settings.subscriptionDesc')}
            onPress={() => navigation.getParent()?.navigate('Premium')}
          />
          <SettingsNavigationItem
            icon="restore"
            title={t('settings.restorePurchases')}
            description={t('settings.restorePurchasesDesc')}
            onPress={() => navigation.getParent()?.navigate('Premium')}
          />
        </View>

        {/* General */}
        <Text style={styles.sectionTitle}>{t('settings.sectionGeneral')}</Text>
        <View style={styles.section}>
          <SettingsToggleItem
            icon="power"
            title={t('settings.autoConnect')}
            description={t('settings.autoConnectDesc')}
            value={settings.autoConnect}
            onValueChange={toggleAutoConnect}
          />
          <SettingsToggleItem
            icon="bell"
            title={t('settings.notifications')}
            description={t('settings.notificationsDesc')}
            value={settings.notifications}
            onValueChange={toggleNotifications}
          />
          <SettingsNavigationItem
            icon="translate"
            title={t('settings.language')}
            description={t('settings.languageDesc')}
            value={currentLangLabel}
            onPress={handleLanguagePress}
          />
          <SettingsNavigationItem
            icon="protocol"
            title={t('settings.protocol')}
            description={t('settings.protocolDesc')}
            value={settings.preferredProtocol.toUpperCase()}
            onPress={handleProtocolPress}
          />
          <SettingsNavigationItem
            icon="dns"
            title={t('settings.dns')}
            description={t('settings.dnsDesc')}
            value={settings.customDns[0]}
            onPress={handleDnsPress}
          />
        </View>

        {/* Security */}
        <Text style={styles.sectionTitle}>{t('settings.killSwitch')}</Text>
        <View style={styles.section}>
          <SettingsToggleItem
            icon="shield-lock"
            title={t('settings.killSwitch')}
            description={t('settings.killSwitchDesc')}
            value={settings.killSwitch}
            onValueChange={toggleKillSwitch}
            disabled={isConnected}
          />
          <SettingsToggleItem
            icon="source-branch"
            title={t('settings.splitTunneling')}
            description={t('settings.splitTunnelingDesc')}
            value={settings.splitTunneling}
            onValueChange={toggleSplitTunneling}
            disabled={isConnected}
          />
          {settings.splitTunneling && (
            <SettingsNavigationItem
              icon="apps"
              title={t('splitTunnel.title')}
              description={t('settings.splitTunnelingDesc')}
              value={`${settings.excludedApps.length}`}
              onPress={handleSplitTunnelPress}
            />
          )}
        </View>

        {/* About / legal */}
        <Text style={styles.sectionTitle}>{t('settings.sectionAbout')}</Text>
        <View style={styles.section}>
          <SettingsNavigationItem
            icon="information"
            title={t('settings.about')}
            description={`${t('settings.version')} 1.0.0`}
            onPress={handleAboutPress}
          />
          <SettingsNavigationItem
            icon="file-document"
            title={t('settings.privacyPolicy')}
            description={t('settings.privacyPolicyDesc')}
            onPress={() => openUrl(PRIVACY_POLICY_URL)}
          />
          <SettingsNavigationItem
            icon="file-certificate"
            title={t('settings.termsOfService')}
            description={t('settings.termsOfServiceDesc')}
            onPress={() => openUrl(TERMS_URL)}
          />
          <SettingsNavigationItem
            icon="web"
            title={t('about.website')}
            description="cerebrai-vortx.com"
            onPress={() => openUrl(WEBSITE_URL)}
          />
        </View>

        <View style={styles.footer}>
          <Text style={styles.footerText}>{t('common.appName')} v1.0.0</Text>
          <Text style={styles.footerText}>{t('about.developer')}</Text>
          <Text style={styles.footerText}>{t('about.copyright')}</Text>
        </View>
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
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.xl,
    paddingBottom: spacing.md,
  },
  headerTitle: {
    ...typography.h2,
    color: colors.textPrimary,
  },
  content: {
    flex: 1,
  },
  contentContainer: {
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.huge,
  },
  sectionTitle: {
    ...typography.overline,
    color: colors.textTertiary,
    marginTop: spacing.xl,
    marginBottom: spacing.md,
  },
  section: {
    backgroundColor: colors.backgroundSecondary,
    borderRadius: borderRadius.lg,
    overflow: 'hidden',
  },
  footer: {
    alignItems: 'center',
    marginTop: spacing.xxxl,
    paddingBottom: spacing.xl,
  },
  footerText: {
    ...typography.caption,
    color: colors.textTertiary,
    marginBottom: spacing.xs,
  },
});
