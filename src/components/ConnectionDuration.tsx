import React, {useEffect, useState} from 'react';
import {Text, StyleSheet, View} from 'react-native';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import {colors, typography, spacing} from '../theme';

interface ConnectionDurationProps {
  connectedAt?: number;
}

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

export const ConnectionDuration: React.FC<ConnectionDurationProps> = ({
  connectedAt,
}) => {
  const [duration, setDuration] = useState('00:00');

  useEffect(() => {
    if (connectedAt) {
      // Update immediately
      setDuration(formatDuration(Date.now() - connectedAt));

      const timer = setInterval(() => {
        setDuration(formatDuration(Date.now() - connectedAt));
      }, 1000);
      return () => clearInterval(timer);
    } else {
        setDuration('00:00');
    }
  }, [connectedAt]);

  if (!connectedAt) return null;

  return (
    <View style={styles.durationContainer}>
      <Icon name="clock-outline" size={14} color={colors.textSecondary} />
      <Text style={styles.duration}>{duration}</Text>
    </View>
  );
};

const styles = StyleSheet.create({
  durationContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  duration: {
    ...typography.bodySmall,
    color: colors.textSecondary,
  },
});
