import { router } from 'expo-router';
import type { ReactNode } from 'react';
import { ArrowLeft, Check, ChevronRight, CircleHelp, ListMusic, Repeat, Shuffle, Trash2 } from 'lucide-react-native';
import { Alert, Pressable, StyleSheet, Text, View } from 'react-native';
import { Screen } from '@/components/common/Screen';
import { clearAudioSession } from '@/services/audio/audioService';
import { useAuthStore } from '@/store/useAuthStore';
import { usePlayerStore, type RepeatMode } from '@/store/usePlayerStore';
import { colors, spacing } from '@/theme/tokens';

const repeatLabels: Record<RepeatMode, string> = {
  off: 'Off',
  all: 'Repeat queue',
  one: 'Repeat current track',
};

export default function SettingsScreen() {
  const user = useAuthStore((state) => state.user);
  const shuffleEnabled = usePlayerStore((state) => state.shuffleEnabled);
  const repeatMode = usePlayerStore((state) => state.repeatMode);
  const queue = usePlayerStore((state) => state.queue);
  const toggleShuffle = usePlayerStore((state) => state.toggleShuffle);
  const cycleRepeatMode = usePlayerStore((state) => state.cycleRepeatMode);
  const clearQueue = usePlayerStore((state) => state.clearQueue);

  const confirmClearQueue = () => {
    if (!queue.length) {
      Alert.alert('Queue is empty', 'Add songs from Search to build your listening queue.');
      return;
    }
    Alert.alert('Clear queue?', 'This removes all upcoming tracks and stops the current player.', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Clear queue', style: 'destructive', onPress: () => { clearAudioSession(); clearQueue(); } },
    ]);
  };

  return (
    <Screen>
      <View style={styles.topBar}>
        <Pressable style={styles.backButton} onPress={() => router.back()} accessibilityRole="button" accessibilityLabel="Go back">
          <ArrowLeft size={19} color={colors.text} />
        </Pressable>
        <Text style={styles.topLabel}>SONAE PREFERENCES</Text>
      </View>

      <Text style={styles.title}>Settings</Text>
      <Text style={styles.subtitle}>Adjust how SONAE behaves while you listen.</Text>

      <Text style={styles.sectionLabel}>PLAYBACK</Text>
      <SettingsRow
        icon={<Shuffle size={18} color={colors.accent} />}
        title="Shuffle"
        subtitle="Play tracks in a random order"
        value={shuffleEnabled ? 'On' : 'Off'}
        active={shuffleEnabled}
        onPress={toggleShuffle}
      />
      <SettingsRow
        icon={<Repeat size={18} color={colors.accent} />}
        title="Repeat"
        subtitle="Choose what happens at the end of the queue"
        value={repeatLabels[repeatMode]}
        onPress={cycleRepeatMode}
      />
      <SettingsRow
        icon={<ListMusic size={18} color={colors.accent} />}
        title="Listening queue"
        subtitle={`${queue.length} ${queue.length === 1 ? 'track' : 'tracks'} currently queued`}
        value="Manage"
        onPress={() => router.push('/queue')}
      />
      <Pressable style={styles.dangerRow} onPress={confirmClearQueue}>
        <View style={styles.rowIcon}><Trash2 size={18} color={colors.danger} /></View>
        <View style={styles.rowCopy}>
          <Text style={styles.dangerTitle}>Clear listening queue</Text>
          <Text style={styles.rowSubtitle}>Remove all tracks from the current queue</Text>
        </View>
        <ChevronRight size={17} color={colors.textMuted} />
      </Pressable>

      <Text style={[styles.sectionLabel, styles.accountSection]}>ACCOUNT</Text>
      <View style={styles.accountCard}>
        <Text style={styles.accountLabel}>SIGNED IN AS</Text>
        <Text style={styles.accountName}>{user?.name || 'Guest listener'}</Text>
        <Text style={styles.accountEmail}>{user?.email || 'Sign in to sync your library across sessions.'}</Text>
        <Pressable style={styles.accountAction} onPress={() => router.push('/(tabs)/profile')}>
          <Text style={styles.accountActionText}>View profile</Text>
          <ChevronRight size={15} color={colors.accent} />
        </Pressable>
      </View>

      <Text style={[styles.sectionLabel, styles.aboutSection]}>ABOUT</Text>
      <View style={styles.aboutCard}>
        <View style={styles.aboutIcon}><CircleHelp size={19} color={colors.accent} /></View>
        <View style={styles.rowCopy}>
          <Text style={styles.rowTitle}>SONAE</Text>
          <Text style={styles.rowSubtitle}>A personal soundspace · Version 1.0.0</Text>
        </View>
        <Check size={16} color={colors.accent} />
      </View>
      <Text style={styles.note}>Playback preferences apply to the current player session. Your account and library data are managed by the SONAE backend.</Text>
    </Screen>
  );
}

function SettingsRow({
  icon,
  title,
  subtitle,
  value,
  active,
  onPress,
}: {
  icon: ReactNode;
  title: string;
  subtitle: string;
  value: string;
  active?: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable style={styles.settingRow} onPress={onPress} accessibilityRole="button">
      <View style={styles.rowIcon}>{icon}</View>
      <View style={styles.rowCopy}>
        <Text style={styles.rowTitle}>{title}</Text>
        <Text style={styles.rowSubtitle}>{subtitle}</Text>
      </View>
      <View style={styles.valueWrap}>
        <Text style={[styles.valueText, active && styles.valueActive]}>{value}</Text>
        <ChevronRight size={15} color={colors.textMuted} />
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  topBar: { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: spacing.xl },
  backButton: { height: 40, width: 40, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, alignItems: 'center', justifyContent: 'center' },
  topLabel: { color: colors.textMuted, fontSize: 9, fontWeight: '900', letterSpacing: 1.5 },
  title: { color: colors.text, fontSize: 31, fontWeight: '900', letterSpacing: -0.8 },
  subtitle: { color: colors.textSecondary, fontSize: 12, lineHeight: 18, marginTop: 6, marginBottom: 27 },
  sectionLabel: { color: colors.accent, fontSize: 9, fontWeight: '900', letterSpacing: 1.6, marginBottom: 8 },
  settingRow: { minHeight: 72, flexDirection: 'row', alignItems: 'center', gap: 11, borderBottomWidth: 1, borderBottomColor: colors.border, paddingVertical: 11 },
  rowIcon: { width: 39, height: 39, backgroundColor: colors.surfaceElevated, alignItems: 'center', justifyContent: 'center' },
  rowCopy: { flex: 1, gap: 4 },
  rowTitle: { color: colors.text, fontSize: 12, fontWeight: '800' },
  rowSubtitle: { color: colors.textMuted, fontSize: 10, lineHeight: 15 },
  valueWrap: { flexDirection: 'row', alignItems: 'center', gap: 5, maxWidth: 130 },
  valueText: { color: colors.textSecondary, fontSize: 10, fontWeight: '800', textAlign: 'right' },
  valueActive: { color: colors.accent },
  dangerRow: { minHeight: 68, flexDirection: 'row', alignItems: 'center', gap: 11, borderBottomWidth: 1, borderBottomColor: colors.border, paddingVertical: 10 },
  dangerTitle: { color: colors.danger, fontSize: 12, fontWeight: '800' },
  accountSection: { marginTop: 30 },
  accountCard: { backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, padding: 16 },
  accountLabel: { color: colors.textMuted, fontSize: 8, fontWeight: '900', letterSpacing: 1.4 },
  accountName: { color: colors.text, fontSize: 16, fontWeight: '900', marginTop: 7 },
  accountEmail: { color: colors.textSecondary, fontSize: 11, marginTop: 4, lineHeight: 16 },
  accountAction: { alignSelf: 'flex-start', flexDirection: 'row', alignItems: 'center', gap: 5, marginTop: 14 },
  accountActionText: { color: colors.accent, fontSize: 10, fontWeight: '900' },
  aboutSection: { marginTop: 29 },
  aboutCard: { flexDirection: 'row', alignItems: 'center', gap: 11, padding: 13, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border },
  aboutIcon: { width: 39, height: 39, backgroundColor: colors.surfaceElevated, alignItems: 'center', justifyContent: 'center' },
  note: { color: colors.textMuted, fontSize: 9, lineHeight: 14, marginTop: 18, marginBottom: spacing.xl },
});
