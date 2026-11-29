import { router } from 'expo-router';
import { useMemo } from 'react';
import { Alert, Pressable, StyleSheet, Text, View } from 'react-native';
import { ArrowDown, ListMusic, Trash2 } from 'lucide-react-native';
import { Screen } from '@/components/common/Screen';
import { SongRow } from '@/components/music/SongRow';
import { pauseAudio, playTrack } from '@/services/audio/audioService';
import { usePlayerStore } from '@/store/usePlayerStore';
import { colors, spacing } from '@/theme/tokens';
import type { MusicTrack } from '@/types/music';

export default function QueueScreen() {
  const queue = usePlayerStore((state) => state.queue);
  const currentIndex = usePlayerStore((state) => state.currentIndex);
  const currentTrack = usePlayerStore((state) => state.currentTrack);
  const selectQueueTrack = usePlayerStore((state) => state.selectQueueTrack);
  const removeFromQueue = usePlayerStore((state) => state.removeFromQueue);
  const clearQueue = usePlayerStore((state) => state.clearQueue);
  const setIsPlaying = usePlayerStore((state) => state.setIsPlaying);

  const remainingTracks = useMemo(() => queue.map((track, index) => ({ track, index })).filter((item) => item.index > currentIndex), [queue, currentIndex]);

  const playSelected = async (track: MusicTrack, index: number) => {
    selectQueueTrack(index);
    try {
      await playTrack(track);
      setIsPlaying(true);
    } catch (error) {
      setIsPlaying(false);
      Alert.alert('Playback error', error instanceof Error ? error.message : 'Could not start this track.');
    }
  };

  const confirmClear = () => {
    Alert.alert('Clear queue?', 'This removes all tracks from the current play queue.', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Clear queue', style: 'destructive', onPress: () => { pauseAudio(); clearQueue(); } },
    ]);
  };

  return (
    <Screen>
      <View style={styles.header}>
        <Pressable style={styles.backButton} onPress={() => router.back()}><ArrowDown size={20} color={colors.text} /></Pressable>
        <View style={styles.headerCopy}><Text style={styles.kicker}>UP NEXT</Text><Text style={styles.title}>Play queue</Text></View>
        <Pressable style={styles.clearButton} onPress={confirmClear} disabled={!queue.length}><Trash2 size={17} color={queue.length ? colors.danger : colors.textMuted} /></Pressable>
      </View>

      {currentTrack ? (
        <View style={styles.currentSection}>
          <Text style={styles.sectionLabel}>NOW PLAYING</Text>
          <SongRow track={currentTrack} onPlay={(track) => void playSelected(track, Math.max(currentIndex, 0))} />
        </View>
      ) : null}

      <View style={styles.sectionHeader}>
        <View style={styles.sectionTitleWrap}><ListMusic size={17} color={colors.accent} /><Text style={styles.sectionTitle}>Next in queue</Text></View>
        <Text style={styles.count}>{remainingTracks.length} TRACKS</Text>
      </View>

      {remainingTracks.length ? remainingTracks.map(({ track, index }) => (
        <SongRow key={`${track.externalId}-${index}`} track={track} onPlay={(selected) => void playSelected(selected, index)} onRemove={() => { if (index === currentIndex) pauseAudio(); removeFromQueue(index); }} />
      )) : (
        <View style={styles.emptyState}>
          <Text style={styles.emptyTitle}>{currentTrack ? 'No more tracks queued' : 'Your queue is empty'}</Text>
          <Text style={styles.emptyCopy}>Play a search result or start a playlist to fill this space.</Text>
          <Pressable style={styles.searchButton} onPress={() => router.push('/(tabs)/search')}><Text style={styles.searchButtonText}>Find music</Text></Pressable>
        </View>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', gap: 13, marginBottom: spacing.xxl },
  backButton: { width: 42, height: 42, backgroundColor: colors.surface, alignItems: 'center', justifyContent: 'center' },
  headerCopy: { flex: 1 },
  kicker: { color: colors.accent, fontSize: 9, fontWeight: '900', letterSpacing: 1.5 },
  title: { color: colors.text, fontSize: 28, fontWeight: '900', marginTop: 3 },
  clearButton: { width: 40, height: 40, backgroundColor: colors.surface, alignItems: 'center', justifyContent: 'center' },
  currentSection: { padding: 13, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, marginBottom: 27 },
  sectionLabel: { color: colors.accent, fontSize: 9, fontWeight: '900', letterSpacing: 1.4, marginBottom: 7 },
  sectionHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingBottom: 10, borderBottomWidth: 1, borderColor: colors.border, marginBottom: 8 },
  sectionTitleWrap: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  sectionTitle: { color: colors.text, fontSize: 16, fontWeight: '800' },
  count: { color: colors.textMuted, fontSize: 9, fontWeight: '800', letterSpacing: 1 },
  emptyState: { alignItems: 'center', paddingTop: 48, paddingHorizontal: 25 },
  emptyTitle: { color: colors.text, fontSize: 16, fontWeight: '800' },
  emptyCopy: { color: colors.textMuted, fontSize: 12, lineHeight: 18, textAlign: 'center', marginTop: 7 },
  searchButton: { backgroundColor: colors.accent, paddingHorizontal: 17, paddingVertical: 11, marginTop: 16 },
  searchButtonText: { color: colors.background, fontSize: 11, fontWeight: '900' },
});
