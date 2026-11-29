import { useMemo } from 'react';
import { router, useLocalSearchParams, type Href } from 'expo-router';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowLeft, Play } from 'lucide-react-native';
import { ActivityIndicator, Alert, Pressable, StyleSheet, Text, View } from 'react-native';
import { Screen } from '@/components/common/Screen';
import { Artwork } from '@/components/music/Artwork';
import { SongRow } from '@/components/music/SongRow';
import { searchSongs } from '@/features/music/musicApi';
import { recordListening } from '@/features/library/libraryApi';
import { playTrack } from '@/services/audio/audioService';
import { useAuthStore } from '@/store/useAuthStore';
import { usePlayerStore } from '@/store/usePlayerStore';
import { colors, spacing } from '@/theme/tokens';
import type { MusicArtist, MusicTrack } from '@/types/music';

function firstParam(value: string | string[] | undefined): string {
  return Array.isArray(value) ? value[0] ?? '' : value ?? '';
}

export default function AlbumDetailScreen() {
  const params = useLocalSearchParams<{ id?: string | string[]; name?: string | string[]; artist?: string | string[] }>();
  const albumId = firstParam(params.id);
  const albumName = firstParam(params.name) || albumId || 'Album';
  const artistName = firstParam(params.artist);
  const token = useAuthStore((state) => state.token);
  const setQueue = usePlayerStore((state) => state.setQueue);
  const addToQueue = usePlayerStore((state) => state.addToQueue);
  const setIsPlaying = usePlayerStore((state) => state.setIsPlaying);
  const queryClient = useQueryClient();

  const albumQuery = useQuery({
    queryKey: ['album-detail', albumId, albumName, artistName],
    queryFn: () => searchSongs([albumName, artistName].filter(Boolean).join(' '), 1, 50),
    enabled: albumName.trim().length > 0,
  });

  const allResults = albumQuery.data?.results ?? [];
  const matchingTracks = useMemo(() => allResults.filter((track) => track.album?.trim().toLowerCase() === albumName.trim().toLowerCase()), [allResults, albumName]);
  const tracks = matchingTracks.length > 0 ? matchingTracks : allResults;
  const albumArtwork = tracks.find((track) => track.artworkUrl)?.artworkUrl ?? null;
  const displayedArtist = artistName || tracks[0]?.artists.map((artist) => artist.name).join(', ') || 'Unknown artist';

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
    const firstPlayable = tracks[0];
    if (!firstPlayable) {
      if (tracks.length) setQueue(tracks, 0);
      Alert.alert('Playback not ready', 'The current song search response does not provide playable audio URLs.');
      return;
    }
    void handlePlay(firstPlayable);
  };

  const handleAddToQueue = (track: MusicTrack) => {
    addToQueue(track);
    Alert.alert('Added to queue', `${track.title} was added to your queue.`);
  };

  const handleOpenArtist = (artist: MusicArtist) => {
    const routeId = artist.id || artist.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
    router.push({ pathname: '/artist/[id]', params: { id: routeId || 'artist', name: artist.name } } as Href);
  };

  return (
    <Screen>
      <View style={styles.topBar}>
        <Pressable style={styles.backButton} onPress={() => router.back()} accessibilityRole="button" accessibilityLabel="Go back">
          <ArrowLeft size={19} color={colors.text} />
        </Pressable>
        <Text style={styles.topLabel}>ALBUM</Text>
      </View>

      <View style={styles.hero}>
        <View style={styles.artworkFrame}>
          <Artwork uri={albumArtwork} size={154} />
        </View>
        <View style={styles.heroCopy}>
          <Text style={styles.kicker}>ALBUM DETAILS</Text>
          <Text style={styles.title}>{albumName}</Text>
          <Pressable onPress={() => tracks[0]?.artists[0] && handleOpenArtist(tracks[0].artists[0])} disabled={!tracks[0]?.artists[0]}>
            <Text style={styles.artist}>{displayedArtist}</Text>
          </Pressable>
          <Text style={styles.subtitle}>{tracks.length} {tracks.length === 1 ? 'track' : 'tracks'} found</Text>
        </View>
      </View>

      <View style={styles.actionRow}>
        <Pressable style={styles.primaryButton} onPress={handlePlayAll} disabled={tracks.length === 0}>
          <Play size={16} color={colors.background} fill={colors.background} />
          <Text style={styles.primaryButtonText}>Play album</Text>
        </Pressable>
        <Text style={styles.resultNote}>{matchingTracks.length ? 'ALBUM TRACKS' : 'SEARCH MATCHES'}</Text>
      </View>

      {albumQuery.isLoading ? (
        <View style={styles.state}><ActivityIndicator color={colors.accent} /><Text style={styles.stateText}>Finding tracks from {albumName}…</Text></View>
      ) : albumQuery.isError ? (
        <View style={styles.state}>
          <Text style={styles.stateTitle}>Could not load this album</Text>
          <Text style={styles.stateText}>{albumQuery.error instanceof Error ? albumQuery.error.message : 'Check your backend connection and try again.'}</Text>
          <Pressable style={styles.retryButton} onPress={() => void albumQuery.refetch()}><Text style={styles.retryText}>Try again</Text></Pressable>
        </View>
      ) : tracks.length === 0 ? (
        <View style={styles.state}>
          <Text style={styles.stateTitle}>No tracks found</Text>
          <Text style={styles.stateText}>The current song-search endpoint did not return tracks for this album.</Text>
        </View>
      ) : (
        <View style={styles.trackList}>
          {tracks.map((track) => (
            <View key={track.externalId}>
              <SongRow track={track} onPlay={handlePlay} onAddToQueue={handleAddToQueue} onOpenArtist={handleOpenArtist} />
              <View style={styles.separator} />
            </View>
          ))}
        </View>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  topBar: { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: spacing.xl },
  backButton: { width: 42, height: 42, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surface, alignItems: 'center', justifyContent: 'center' },
  topLabel: { color: colors.textMuted, fontSize: 10, fontWeight: '800', letterSpacing: 1.8 },
  hero: { flexDirection: 'row', alignItems: 'center', gap: 18, paddingVertical: 16, borderBottomWidth: 1, borderBottomColor: colors.border },
  artworkFrame: { width: 158, height: 158, backgroundColor: colors.surfaceElevated, borderWidth: 1, borderColor: colors.border, alignItems: 'center', justifyContent: 'center' },
  heroCopy: { flex: 1, gap: 6 },
  kicker: { color: colors.accent, fontSize: 9, fontWeight: '900', letterSpacing: 1.7 },
  title: { color: colors.text, fontSize: 25, fontWeight: '900', letterSpacing: -0.7 },
  artist: { color: colors.accent, fontSize: 12, fontWeight: '700' },
  subtitle: { color: colors.textSecondary, fontSize: 11, lineHeight: 16 },
  actionRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: 18 },
  primaryButton: { flexDirection: 'row', alignItems: 'center', gap: 9, backgroundColor: colors.accent, paddingHorizontal: 16, paddingVertical: 12 },
  primaryButtonText: { color: colors.background, fontSize: 12, fontWeight: '900' },
  resultNote: { color: colors.textMuted, fontSize: 8, fontWeight: '800', letterSpacing: 1.1 },
  state: { minHeight: 180, alignItems: 'center', justifyContent: 'center', gap: 12, paddingHorizontal: 22 },
  stateTitle: { color: colors.text, fontSize: 16, fontWeight: '800' },
  stateText: { color: colors.textMuted, fontSize: 12, lineHeight: 18, textAlign: 'center' },
  retryButton: { backgroundColor: colors.accent, paddingHorizontal: 16, paddingVertical: 10 },
  retryText: { color: colors.background, fontSize: 11, fontWeight: '800' },
  trackList: { paddingBottom: 10 },
  separator: { height: 1, backgroundColor: colors.border, marginLeft: 66 },
});
