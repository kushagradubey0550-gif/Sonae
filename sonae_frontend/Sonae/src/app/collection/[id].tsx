import { useMemo } from 'react';
import { router, useLocalSearchParams } from 'expo-router';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowLeft, LogIn, Play, Shuffle } from 'lucide-react-native';
import { ActivityIndicator, Alert, Pressable, StyleSheet, Text, View } from 'react-native';
import { Screen } from '@/components/common/Screen';
import { Artwork } from '@/components/music/Artwork';
import { SongRow } from '@/components/music/SongRow';
import { DAILY_MIX_ID, getCollection, getDailyMix } from '@/features/music/musicApi';
import { getLikedSongs, likeSong, recordListening, unlikeSong } from '@/features/library/libraryApi';
import { playTrack } from '@/services/audio/audioService';
import { useAuthStore } from '@/store/useAuthStore';
import { usePlayerStore } from '@/store/usePlayerStore';
import { colors, spacing } from '@/theme/tokens';
import type { MusicTrack } from '@/types/music';

function firstParam(value: string | string[] | undefined): string {
  return Array.isArray(value) ? value[0] ?? '' : value ?? '';
}

export default function CollectionScreen() {
  const params = useLocalSearchParams<{ id?: string | string[]; title?: string | string[] }>();
  const id = firstParam(params.id);
  const isDailyMix = id === DAILY_MIX_ID;
  const token = useAuthStore((state) => state.token);
  const setQueue = usePlayerStore((state) => state.setQueue);
  const addToQueue = usePlayerStore((state) => state.addToQueue);
  const setIsPlaying = usePlayerStore((state) => state.setIsPlaying);
  const shuffleEnabled = usePlayerStore((state) => state.shuffleEnabled);
  const toggleShuffle = usePlayerStore((state) => state.toggleShuffle);
  const queryClient = useQueryClient();

  const collectionQuery = useQuery({
    queryKey: ['collection', id],
    queryFn: async () => {
      if (isDailyMix) {
        const mix = await getDailyMix();
        return { collection: null, tracks: mix.tracks, personalised: mix.personalised };
      }
      const result = await getCollection(id);
      return { ...result, personalised: false };
    },
    enabled: Boolean(id) && (!isDailyMix || Boolean(token)),
    staleTime: 10 * 60 * 1000,
  });

  const likedQuery = useQuery({ queryKey: ['library', 'liked'], queryFn: getLikedSongs, enabled: Boolean(token) });
  const likedIds = useMemo(() => new Set((likedQuery.data ?? []).map((track) => track.id)), [likedQuery.data]);
  const likeMutation = useMutation({
    mutationFn: ({ songId, liked }: { songId: string; liked: boolean }) => (liked ? unlikeSong(songId) : likeSong(songId)),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['library', 'liked'] }),
    onError: (error) => Alert.alert('Could not update liked songs', error.message),
  });

  const tracks = collectionQuery.data?.tracks ?? [];
  const collection = collectionQuery.data?.collection ?? null;
  const title = isDailyMix ? 'Your Daily Mix' : collection?.title || firstParam(params.title) || 'Playlist';
  const artworkUrl = collection?.artworkUrl ?? tracks[0]?.artworkUrl ?? null;
  const subtitle = isDailyMix
    ? collectionQuery.data?.personalised === false
      ? 'Trending picks to start with. Play a few songs and this mix will follow your taste.'
      : 'Made from what you have been playing. Refreshes every day.'
    : 'Curated playlist from JioSaavn';

  const handlePlay = async (track: MusicTrack) => {
    const index = tracks.findIndex((item) => item.externalId === track.externalId);
    setQueue(tracks, Math.max(index, 0));
    try {
      await playTrack(track);
      setIsPlaying(true);
      if (token) {
        void recordListening(track.id)
          .then(() => queryClient.invalidateQueries({ queryKey: ['library', 'history'] }))
          .catch((error: unknown) => console.warn('Could not record listening history:', error));
      }
    } catch (error) {
      setIsPlaying(false);
      Alert.alert('Playback error', error instanceof Error ? error.message : 'This audio source could not be played.');
    }
  };

  const handlePlayAll = () => {
    if (tracks[0]) void handlePlay(tracks[0]);
  };

  const handleShuffle = () => {
    if (!tracks.length) return;
    if (!shuffleEnabled) toggleShuffle();
    void handlePlay(tracks[Math.floor(Math.random() * tracks.length)]);
  };

  const handleAddToQueue = (track: MusicTrack) => {
    addToQueue(track);
    Alert.alert('Added to queue', `${track.title} was added to your queue.`);
  };

  return (
    <Screen>
      <View style={styles.topBar}>
        <Pressable style={styles.backButton} onPress={() => router.back()} accessibilityRole="button" accessibilityLabel="Go back">
          <ArrowLeft size={19} color={colors.text} />
        </Pressable>
        <Text style={styles.topLabel}>{isDailyMix ? 'DAILY MIX' : 'PLAYLIST'}</Text>
      </View>

      <View style={styles.hero}>
        <Artwork uri={artworkUrl} size={132} />
        <View style={styles.heroCopy}>
          <Text style={styles.title} numberOfLines={3}>{title}</Text>
          <Text style={styles.subtitle}>{subtitle}</Text>
          {tracks.length ? <Text style={styles.count}>{tracks.length} songs</Text> : null}
        </View>
      </View>

      {isDailyMix && !token ? (
        <View style={styles.state}>
          <Text style={styles.stateTitle}>Sign in for your Daily Mix</Text>
          <Text style={styles.stateText}>Your mix is built from your listening history.</Text>
          <Pressable style={styles.primaryButton} onPress={() => router.push('/(auth)/login')}>
            <LogIn size={16} color={colors.background} />
            <Text style={styles.primaryButtonText}>Sign in</Text>
          </Pressable>
        </View>
      ) : collectionQuery.isLoading ? (
        <View style={styles.state}>
          <ActivityIndicator color={colors.accent} />
          <Text style={styles.stateText}>{isDailyMix ? 'Mixing songs for you…' : 'Loading songs…'}</Text>
        </View>
      ) : collectionQuery.isError ? (
        <View style={styles.state}>
          <Text style={styles.stateTitle}>Could not load this {isDailyMix ? 'mix' : 'playlist'}</Text>
          <Text style={styles.stateText}>{collectionQuery.error instanceof Error ? collectionQuery.error.message : 'Check your connection and try again.'}</Text>
          <Pressable style={styles.primaryButton} onPress={() => void collectionQuery.refetch()}>
            <Text style={styles.primaryButtonText}>Try again</Text>
          </Pressable>
        </View>
      ) : tracks.length === 0 ? (
        <View style={styles.state}>
          <Text style={styles.stateTitle}>No songs here yet</Text>
        </View>
      ) : (
        <>
          <View style={styles.actionRow}>
            <Pressable style={styles.primaryButton} onPress={handlePlayAll} accessibilityRole="button">
              <Play size={16} color={colors.background} fill={colors.background} />
              <Text style={styles.primaryButtonText}>Play</Text>
            </Pressable>
            <Pressable style={styles.secondaryButton} onPress={handleShuffle} accessibilityRole="button">
              <Shuffle size={16} color={colors.text} />
              <Text style={styles.secondaryButtonText}>Shuffle</Text>
            </Pressable>
          </View>

          {tracks.map((track) => (
            <View key={track.externalId}>
              <SongRow
                track={track}
                onPlay={handlePlay}
                onAddToQueue={handleAddToQueue}
                liked={likedIds.has(track.id)}
                onToggleLike={token ? (item) => likeMutation.mutate({ songId: item.id, liked: likedIds.has(item.id) }) : undefined}
              />
              <View style={styles.separator} />
            </View>
          ))}
        </>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  topBar: { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: spacing.xl },
  backButton: { width: 42, height: 42, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surface, alignItems: 'center', justifyContent: 'center' },
  topLabel: { color: colors.textMuted, fontSize: 10, fontWeight: '800', letterSpacing: 1.8 },
  hero: { flexDirection: 'row', alignItems: 'center', gap: spacing.lg, paddingBottom: spacing.xl },
  heroCopy: { flex: 1, gap: 6 },
  title: { color: colors.text, fontSize: 24, fontWeight: '900', letterSpacing: -0.6 },
  subtitle: { color: colors.textSecondary, fontSize: 12, lineHeight: 17 },
  count: { color: colors.textMuted, fontSize: 11, fontWeight: '700' },
  actionRow: { flexDirection: 'row', gap: spacing.sm, paddingBottom: spacing.lg, borderBottomWidth: 1, borderBottomColor: colors.border, marginBottom: spacing.sm },
  primaryButton: { flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: colors.accent, paddingHorizontal: 18, paddingVertical: 12 },
  primaryButtonText: { color: colors.background, fontSize: 12, fontWeight: '900' },
  secondaryButton: { flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, paddingHorizontal: 18, paddingVertical: 12 },
  secondaryButtonText: { color: colors.text, fontSize: 12, fontWeight: '800' },
  state: { minHeight: 200, alignItems: 'center', justifyContent: 'center', gap: 12, paddingHorizontal: 22 },
  stateTitle: { color: colors.text, fontSize: 16, fontWeight: '800', textAlign: 'center' },
  stateText: { color: colors.textMuted, fontSize: 12, lineHeight: 18, textAlign: 'center' },
  separator: { height: 1, backgroundColor: colors.border, marginLeft: 66 },
});
