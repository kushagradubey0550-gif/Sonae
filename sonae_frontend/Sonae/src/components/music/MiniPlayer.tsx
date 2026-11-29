import { Alert, Pressable, StyleSheet, Text, View } from 'react-native';
import { ListMusic, Pause, Play } from 'lucide-react-native';
import { router } from 'expo-router';
import { Artwork } from '@/components/music/Artwork';
import { pauseAudio, playTrack } from '@/services/audio/audioService';
import { usePlayerStore } from '@/store/usePlayerStore';
import { colors, spacing } from '@/theme/tokens';

export function MiniPlayer() {
  const currentTrack = usePlayerStore((state) => state.currentTrack);
  const isPlaying = usePlayerStore((state) => state.isPlaying);
  const currentTime = usePlayerStore((state) => state.currentTime);
  const duration = usePlayerStore((state) => state.duration);
  const setIsPlaying = usePlayerStore((state) => state.setIsPlaying);

  if (!currentTrack) return null;

  const togglePlayback = async () => {
    if (isPlaying) {
      pauseAudio();
      setIsPlaying(false);
      return;
    }
    try {
      await playTrack(currentTrack);
      setIsPlaying(true);
    } catch (error) {
      setIsPlaying(false);
      Alert.alert('Playback error', error instanceof Error ? error.message : 'SONAE could not start this audio source.');
    }
  };

  const progress = duration > 0 ? Math.min(100, (currentTime / duration) * 100) : 0;

  return (
    <View pointerEvents="box-none" style={styles.positioner}>
      <View style={styles.container}>
        <Pressable style={styles.trackButton} onPress={() => router.push('/player')}>
          <Artwork uri={currentTrack.artworkUrl} size={42} />
          <View style={styles.info}>
            <Text numberOfLines={1} style={styles.title}>{currentTrack.title}</Text>
            <Text numberOfLines={1} style={styles.artist}>{currentTrack.artists.map((artist) => artist.name).join(', ') || 'Unknown artist'}</Text>
          </View>
        </Pressable>
        <Pressable accessibilityRole="button" accessibilityLabel="Open queue" hitSlop={7} onPress={() => router.push('/queue')} style={styles.queueButton}>
          <ListMusic size={18} color={colors.textSecondary} />
        </Pressable>
        <Pressable accessibilityRole="button" accessibilityLabel={isPlaying ? 'Pause' : 'Play'} hitSlop={7} onPress={() => void togglePlayback()} style={styles.playButton}>
          {isPlaying ? <Pause size={19} color={colors.text} fill={colors.text} /> : <Play size={19} color={colors.text} fill={colors.text} />}
        </Pressable>
        <View pointerEvents="none" style={styles.progressTrack}><View style={[styles.progressFill, { width: `${progress}%` }]} /></View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  positioner: { ...StyleSheet.absoluteFill, justifyContent: 'flex-end', alignItems: 'center', paddingBottom: 78 },
  container: { height: 62, width: '92%', flexDirection: 'row', alignItems: 'center', backgroundColor: colors.surfaceElevated, borderColor: colors.border, borderWidth: 1, paddingHorizontal: 9, gap: spacing.sm },
  trackButton: { flex: 1, minWidth: 0, flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  info: { flex: 1, gap: 3 },
  title: { color: colors.text, fontSize: 13, fontWeight: '700' },
  artist: { color: colors.textSecondary, fontSize: 11 },
  queueButton: { width: 33, height: 42, alignItems: 'center', justifyContent: 'center' },
  playButton: { width: 35, height: 42, alignItems: 'center', justifyContent: 'center' },
  progressTrack: { position: 'absolute', left: 0, right: 0, bottom: 0, height: 2, backgroundColor: colors.border },
  progressFill: { height: 2, backgroundColor: colors.accent },
});
