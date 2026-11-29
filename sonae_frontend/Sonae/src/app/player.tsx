import { useState } from 'react';
import { router } from 'expo-router';
import { ActivityIndicator, Alert, Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ArrowDown, Heart, ListMusic, Pause, Play, Repeat, Shuffle, SkipBack, SkipForward } from 'lucide-react-native';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Artwork } from '@/components/music/Artwork';
import { getLikedSongs, likeSong, unlikeSong } from '@/features/library/libraryApi';
import { pauseAudio, playTrack, seekAudio } from '@/services/audio/audioService';
import { useAuthStore } from '@/store/useAuthStore';
import { usePlayerStore } from '@/store/usePlayerStore';
import { colors, spacing } from '@/theme/tokens';

function formatTime(value: number): string {
  if (!Number.isFinite(value) || value < 0) return '0:00';
  const minutes = Math.floor(value / 60);
  const seconds = Math.floor(value % 60).toString().padStart(2, '0');
  return `${minutes}:${seconds}`;
}

export default function PlayerScreen() {
  const currentTrack = usePlayerStore((state) => state.currentTrack);
  const isPlaying = usePlayerStore((state) => state.isPlaying);
  const isBuffering = usePlayerStore((state) => state.isBuffering);
  const currentTime = usePlayerStore((state) => state.currentTime);
  const duration = usePlayerStore((state) => state.duration);
  const shuffleEnabled = usePlayerStore((state) => state.shuffleEnabled);
  const repeatMode = usePlayerStore((state) => state.repeatMode);
  const setIsPlaying = usePlayerStore((state) => state.setIsPlaying);
  const advanceToNext = usePlayerStore((state) => state.advanceToNext);
  const goToPrevious = usePlayerStore((state) => state.goToPrevious);
  const toggleShuffle = usePlayerStore((state) => state.toggleShuffle);
  const cycleRepeatMode = usePlayerStore((state) => state.cycleRepeatMode);
  const [progressWidth, setProgressWidth] = useState(1);
  const token = useAuthStore((state) => state.token);
  const queryClient = useQueryClient();
  const likedQuery = useQuery({ queryKey: ['library', 'liked'], queryFn: getLikedSongs, enabled: Boolean(token) });
  const isLiked = Boolean(currentTrack && likedQuery.data?.some((song) => song.id === currentTrack.id));
  const likeMutation = useMutation({
    mutationFn: (songId: string) => (isLiked ? unlikeSong(songId) : likeSong(songId)),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['library', 'liked'] }),
    onError: (error) => Alert.alert('Could not update liked songs', error.message),
  });

  const startTrack = async (track: NonNullable<typeof currentTrack>) => {
    try {
      await playTrack(track);
      setIsPlaying(true);
    } catch (error) {
      setIsPlaying(false);
      Alert.alert('Playback error', error instanceof Error ? error.message : 'This audio source could not be played.');
    }
  };

  const togglePlayback = async () => {
    if (!currentTrack) return;
    if (isPlaying) {
      pauseAudio();
      setIsPlaying(false);
      return;
    }
    await startTrack(currentTrack);
  };

  const handleNext = async () => {
    const nextTrack = advanceToNext();
    if (!nextTrack) return;
    await startTrack(nextTrack);
  };

  const handlePrevious = async () => {
    if (currentTime > 3) {
      await seekAudio(0);
      return;
    }
    const previousTrack = goToPrevious();
    if (previousTrack) {
      if (previousTrack.id === currentTrack?.id) {
        await seekAudio(0);
        return;
      }
      await startTrack(previousTrack);
    }
  };

  const handleSeek = (locationX: number) => {
    if (!duration || progressWidth <= 1) return;
    const nextTime = Math.max(0, Math.min(duration, (locationX / progressWidth) * duration));
    usePlayerStore.getState().setCurrentTime(nextTime);
    void seekAudio(nextTime);
  };

  if (!currentTrack) {
    return (
      <SafeAreaView style={styles.safeArea}>
        <Pressable style={styles.closeButton} onPress={() => router.back()}><ArrowDown color={colors.text} size={22} /></Pressable>
        <View style={styles.emptyState}>
          <Text style={styles.emptyTitle}>Nothing playing yet</Text>
          <Text style={styles.emptyCopy}>Search for music and select a track. Your selected tracks will appear in the queue.</Text>
          <Pressable style={styles.secondaryButton} onPress={() => router.replace('/(tabs)/search')}><Text style={styles.secondaryButtonText}>Find music</Text></Pressable>
        </View>
      </SafeAreaView>
    );
  }

  const progress = duration > 0 ? Math.min(100, (currentTime / duration) * 100) : 0;
  const artistNames = currentTrack.artists.map((artist) => artist.name).join(', ') || 'Unknown artist';

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.topBar}>
        <Pressable onPress={() => router.back()} style={styles.topAction}><ArrowDown color={colors.text} size={22} /></Pressable>
        <View style={styles.topCopy}><Text style={styles.topKicker}>NOW PLAYING</Text><Text style={styles.topTitle}>SONAE PLAYER</Text></View>
        <Pressable onPress={() => router.push('/queue')} style={styles.topAction}><ListMusic color={colors.text} size={21} /></Pressable>
      </View>

      <View style={styles.content}>
        <View style={styles.artworkFrame}>
          <Artwork uri={currentTrack.artworkUrl} size={292} />
        </View>

        <View style={styles.trackInfo}>
          <View style={styles.trackCopy}>
            <Text numberOfLines={2} style={styles.trackTitle}>{currentTrack.title}</Text>
            <Text numberOfLines={1} style={styles.artist}>{artistNames}</Text>
            {currentTrack.album ? <Text numberOfLines={1} style={styles.album}>{currentTrack.album}</Text> : null}
          </View>
          <Pressable
            onPress={() => (token ? likeMutation.mutate(currentTrack.id) : router.push('/(auth)/login'))}
            style={styles.trackMark}
            accessibilityRole="button"
            accessibilityLabel={isLiked ? 'Unlike' : 'Like'}
          >
            <Heart size={20} color={isLiked ? colors.accent : colors.textMuted} fill={isLiked ? colors.accent : 'transparent'} />
          </Pressable>
        </View>

        <View style={styles.progressSection}>
          <Pressable
            accessibilityRole="adjustable"
            accessibilityLabel="Track playback position"
            onLayout={(event) => setProgressWidth(event.nativeEvent.layout.width)}
            onPress={(event) => handleSeek(event.nativeEvent.locationX)}
            style={styles.progressTrack}
          >
            <View style={[styles.progressFill, { width: `${progress}%` }]} />
          </Pressable>
          <View style={styles.timeRow}><Text style={styles.timeText}>{formatTime(currentTime)}</Text><Text style={styles.timeText}>{formatTime(duration || currentTrack.duration || 0)}</Text></View>
        </View>

        {isBuffering ? <View style={styles.buffering}><ActivityIndicator color={colors.accent} size="small" /><Text style={styles.bufferingText}>Loading audio…</Text></View> : null}

        <View style={styles.controls}>
          <Pressable onPress={toggleShuffle} style={styles.sideControl} accessibilityLabel="Toggle shuffle">
            <Shuffle size={20} color={shuffleEnabled ? colors.accent : colors.textMuted} />
          </Pressable>
          <Pressable onPress={() => void handlePrevious()} style={styles.skipControl} accessibilityLabel="Previous track">
            <SkipBack color={colors.text} size={27} fill={colors.text} />
          </Pressable>
          <Pressable onPress={() => void togglePlayback()} style={styles.mainPlay} accessibilityLabel={isPlaying ? 'Pause' : 'Play'}>
            {isBuffering ? <ActivityIndicator color={colors.background} /> : isPlaying ? <Pause color={colors.background} fill={colors.background} size={27} /> : <Play color={colors.background} fill={colors.background} size={27} />}
          </Pressable>
          <Pressable onPress={() => void handleNext()} style={styles.skipControl} accessibilityLabel="Next track">
            <SkipForward color={colors.text} size={27} fill={colors.text} />
          </Pressable>
          <Pressable onPress={cycleRepeatMode} style={styles.sideControl} accessibilityLabel={`Repeat ${repeatMode}`}>
            <Repeat size={20} color={repeatMode !== 'off' ? colors.accent : colors.textMuted} />
            {repeatMode === 'one' ? <Text style={styles.repeatOne}>1</Text> : null}
          </Pressable>
        </View>

        <Pressable style={styles.queueLink} onPress={() => router.push('/queue')}>
          <ListMusic size={17} color={colors.accent} />
          <Text style={styles.queueLinkText}>OPEN PLAY QUEUE</Text>
        </Pressable>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: colors.background, paddingHorizontal: 24 },
  closeButton: { paddingVertical: 13 },
  topBar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingTop: 8 },
  topAction: { width: 42, height: 42, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.surface },
  topCopy: { alignItems: 'center' },
  topKicker: { color: colors.textMuted, letterSpacing: 1.6, fontSize: 9, fontWeight: '800' },
  topTitle: { color: colors.text, fontSize: 11, fontWeight: '800', marginTop: 4, letterSpacing: 1.1 },
  content: { flex: 1, justifyContent: 'center', paddingBottom: 20 },
  artworkFrame: { alignItems: 'center', marginBottom: spacing.xxl },
  trackInfo: { flexDirection: 'row', alignItems: 'center', width: '100%', gap: 14 },
  trackCopy: { flex: 1 },
  trackTitle: { color: colors.text, fontSize: 22, fontWeight: '900', letterSpacing: -0.4 },
  artist: { color: colors.textSecondary, fontSize: 14, marginTop: 7 },
  album: { color: colors.textMuted, fontSize: 11, marginTop: 4 },
  trackMark: { borderWidth: 1, borderColor: colors.border, paddingHorizontal: 8, paddingVertical: 6 },
  trackMarkText: { color: colors.textMuted, fontSize: 8, fontWeight: '900', letterSpacing: 1.1 },
  progressSection: { marginTop: 30 },
  progressTrack: { height: 4, backgroundColor: colors.surfaceElevated, width: '100%', overflow: 'hidden' },
  progressFill: { height: 4, backgroundColor: colors.accent },
  timeRow: { flexDirection: 'row', justifyContent: 'space-between', width: '100%', marginTop: 9 },
  timeText: { color: colors.textMuted, fontSize: 10, fontVariant: ['tabular-nums'] },
  buffering: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, marginTop: 14 },
  bufferingText: { color: colors.textMuted, fontSize: 11 },
  controls: { marginTop: 34, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  sideControl: { width: 30, height: 42, alignItems: 'center', justifyContent: 'center' },
  skipControl: { width: 36, height: 48, alignItems: 'center', justifyContent: 'center' },
  mainPlay: { width: 66, height: 66, backgroundColor: colors.accent, alignItems: 'center', justifyContent: 'center' },
  repeatOne: { position: 'absolute', color: colors.accent, fontSize: 8, fontWeight: '900', top: 1, right: 1 },
  queueLink: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 9, marginTop: 31, paddingVertical: 12, borderTopWidth: 1, borderBottomWidth: 1, borderColor: colors.border },
  queueLinkText: { color: colors.accent, fontSize: 9, fontWeight: '900', letterSpacing: 1.5 },
  notice: { color: colors.textMuted, fontSize: 10, lineHeight: 16, textAlign: 'center', marginTop: 14 },
  emptyState: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 18 },
  emptyTitle: { color: colors.text, fontSize: 21, fontWeight: '900' },
  emptyCopy: { color: colors.textMuted, fontSize: 12, lineHeight: 19, textAlign: 'center', marginTop: 9 },
  secondaryButton: { backgroundColor: colors.surfaceElevated, paddingHorizontal: 18, paddingVertical: 12, marginTop: 18 },
  secondaryButtonText: { color: colors.text, fontSize: 12, fontWeight: '800' },
});
