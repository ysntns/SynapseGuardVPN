import React, {useState, useMemo} from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TextInput,
  TouchableOpacity,
  StatusBar,
  Alert,
} from 'react-native';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import {useTranslation} from 'react-i18next';
import {ServerListItem} from '../../components';
import {useVpnStore, usePremiumStore} from '../../stores';
import {useVpn} from '../../hooks/useVpn';
import {SERVERS} from '../../config/servers';
import {colors, typography, spacing, borderRadius} from '../../theme';
import type {MainTabScreenProps} from '../../types/navigation';
import type {VpnServer} from '../../types/vpn';

type Props = MainTabScreenProps<'Servers'>;

type SortOption = 'name' | 'latency' | 'load';

export const ServersScreen: React.FC<Props> = ({navigation}) => {
  const {t} = useTranslation();
  const {vpnState, selectedServer, selectServer} = useVpnStore();
  const isPremium = usePremiumStore(s => s.isPremium);
  const {connect} = useVpn();
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState<SortOption>('latency');

  const filteredServers = useMemo(() => {
    let servers = SERVERS.filter(
      server =>
        server.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        server.city.toLowerCase().includes(searchQuery.toLowerCase()),
    );

    // Sort servers
    servers.sort((a, b) => {
      switch (sortBy) {
        case 'name':
          return a.name.localeCompare(b.name);
        case 'latency':
          return a.latency - b.latency;
        case 'load':
          return a.load - b.load;
        default:
          return 0;
      }
    });

    return servers;
  }, [searchQuery, sortBy]);

  const handleServerPress = async (server: VpnServer) => {
    // Premium locations are gated behind a subscription.
    if (server.isPremium && !isPremium) {
      navigation.getParent()?.navigate('Premium');
      return;
    }
    selectServer(server);
    try {
      // connect() reconfigures the tunnel whether idle or already connected
      await connect(server);
      navigation.navigate('Home');
    } catch (error) {
      Alert.alert(t('common.error'), (error as Error).message);
    }
  };

  const renderSortButton = (option: SortOption, label: string) => (
    <TouchableOpacity
      style={[styles.sortButton, sortBy === option && styles.sortButtonActive]}
      onPress={() => setSortBy(option)}>
      <Text
        style={[
          styles.sortButtonText,
          sortBy === option && styles.sortButtonTextActive,
        ]}>
        {label}
      </Text>
    </TouchableOpacity>
  );

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor={colors.background} />

      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.headerTitle}>{t('servers.title')}</Text>
        <Text style={styles.serverCount}>
          {SERVERS.length} {t('servers.locationsCount')}
        </Text>
      </View>

      {/* Search Bar */}
      <View style={styles.searchContainer}>
        <Icon name="magnify" size={20} color={colors.textTertiary} />
        <TextInput
          style={styles.searchInput}
          placeholder={t('servers.searchPlaceholder')}
          placeholderTextColor={colors.textTertiary}
          value={searchQuery}
          onChangeText={setSearchQuery}
        />
        {searchQuery.length > 0 && (
          <TouchableOpacity onPress={() => setSearchQuery('')}>
            <Icon name="close-circle" size={18} color={colors.textTertiary} />
          </TouchableOpacity>
        )}
      </View>

      {/* Sort Options */}
      <View style={styles.sortContainer}>
        <Text style={styles.sortLabel}>{t('servers.sortBy')}</Text>
        {renderSortButton('latency', t('servers.sortFastest'))}
        {renderSortButton('load', t('servers.sortLoad'))}
        {renderSortButton('name', t('servers.sortName'))}
      </View>

      {/* Server List */}
      <FlatList
        data={filteredServers}
        keyExtractor={item => item.id}
        contentContainerStyle={styles.listContent}
        showsVerticalScrollIndicator={false}
        renderItem={({item}) => (
          <ServerListItem
            server={item}
            isSelected={selectedServer?.id === item.id}
            isConnected={vpnState.server?.id === item.id}
            onPress={() => handleServerPress(item)}
          />
        )}
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <Icon name="server-off" size={48} color={colors.textTertiary} />
            <Text style={styles.emptyText}>{t('servers.noResults')}</Text>
          </View>
        }
      />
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
  serverCount: {
    ...typography.bodyMedium,
    color: colors.textSecondary,
    marginTop: spacing.xs,
  },
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    marginHorizontal: spacing.lg,
    paddingHorizontal: spacing.md,
    borderRadius: borderRadius.md,
    marginBottom: spacing.md,
  },
  searchInput: {
    flex: 1,
    ...typography.bodyMedium,
    color: colors.textPrimary,
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.sm,
  },
  sortContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.lg,
    marginBottom: spacing.md,
    gap: spacing.sm,
  },
  sortLabel: {
    ...typography.labelMedium,
    color: colors.textSecondary,
  },
  sortButton: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: borderRadius.sm,
    backgroundColor: colors.surface,
  },
  sortButtonActive: {
    backgroundColor: colors.primary,
  },
  sortButtonText: {
    ...typography.labelSmall,
    color: colors.textSecondary,
  },
  sortButtonTextActive: {
    color: colors.background,
  },
  listContent: {
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.huge,
  },
  emptyContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: spacing.huge,
  },
  emptyText: {
    ...typography.bodyLarge,
    color: colors.textTertiary,
    marginTop: spacing.md,
  },
});
