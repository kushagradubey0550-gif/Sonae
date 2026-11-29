import { useMemo } from 'react';
import { router, type Href } from 'expo-router';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Headphones, LogIn, Play, Sparkles } from 'lucide-react-native';
import { Alert, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Artwork } from '@/components/music/Artwork';
import { Screen } from '@/components/common/Screen';
import { getListeningHistory, recordListening } from '@/features/library/libraryApi';
import { DAILY_MIX_ID, getDiscover } from '@/features/music/musicApi';
import { playTrack as playTrackAudio } from '@/services/audio/audioService';
import { useAuthStore } from '@/store/useAuthStore';
import { usePlayerStore } from '@/store/usePlayerStore';
import { colors, spacing } from '@/theme/tokens';
import type { MusicCollection, MusicTrack } from '@/types/music';

function greetingForHour(hour: number): string {
  if (hour < 12) return 'Good morning';
  if (hour < 17) return 'Good afternoon';
  return 'Good evening';
}

function uniqueTracks(tracks: MusicTrack[]): MusicTrack[] {
  const seen = new Set<string>();
  return tracks.filter((track) => {
    const key = track.externalId || track.id;
    if (!key || seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

function openCollection(id: string, title?: string) {
  router.push({ pathname: '/collection/[id]', params: { id, ...(title ? { title } : {}) } } as Href);
}

export default function HomeScreen() {
  const user = useAuthStore((state) => state.user);
  const token = useAuthStore((state) => state.token);
  const isHydrated = useAuthStore((state) => state.isHydrated);
  const setQueue = usePlayerStore((state) => state.setQueue);
  const setIsPlaying = usePlayerStore((state) => state.setIsPlaying);
  const queryClient = useQueryClient();

  const authenticated = Boolean(token) && isHydrated;

  const discoverQuery = useQuery({ queryKey: ['discover'], queryFn: getDiscover, staleTime: 30 * 60 * 1000 });
  const historyQuery = useQuery({ queryKey: ['library', 'history'], queryFn: getListeningHistory, enabled: authenticated });

  const recentTracks = useMemo(
    () => uniqueTracks((historyQuery.data ?? []).map((entry) => entry.song)).slice(0, 10),
    [historyQuery.data],
  );
  const displayName = user?.name?.trim().split(/\s+/)[0];
  const greeting = greetingForHour(new Date().getHours());
  const trending = discoverQuery.data?.trending ?? [];
  const genres = (discoverQuery.data?.genres ?? []).filter((genre) => genre.collection);

  const playFrom = async (track: MusicTrack, source: MusicTrack[]) => {
    const index = source.findIndex((item) => item.externalId === track.externalId);
    setQueue(source, Math.max(index, 0));
    try {
      await playTrackAudio(track);
      setIsPlaying(true);
      if (authenticated) {
        void recordListening(track.id)
          .then(() => queryClient.invalidateQueries({ queryKey: ['library', 'history'] }))
          .catch((error: unknown) => console.warn('Could not record listening history:', error));
      }
    } catch (error) {
      setIsPlaying(false);
      Alert.alert('Playback error', error instanceof Error ? error.message : 'SONAE could not start this track.');
    }
  };

  return (
    <Screen>
      {/* 1. Header */}
      <View style={styles.topBar}>
        <View style={styles.topCopy}>
          <Text style={styles.wordmark}>SONAE<Text style={styles.wordmarkDot}>.</Text></Text>
          <Text style={styles.greeting}>{greeting}{displayName ? `, ${displayName}` : ''}</Text>
        </View>
        <Pressable onPress={() => router.push('/(tabs)/profile')} style={styles.avatarButton} accessibilityRole="button" accessibilityLabel="Open profile">
          <Headphones size={19} color={colors.accent} />
        </Pressable>
      </View>

      {/* 2. Daily Mix (or sign-in prompt) */}
      {authenticated ? (
        <Pressable style={styles.mixCard} onPress={() => openCollection(DAILY_MIX_ID)} accessibilityRole="button" accessibilityLabel="Open your Daily Mix">
          <Artwork uri={recentTracks[0]?.artworkUrl ?? trending[0]?.artworkUrl} size={68} />
          <View style={styles.mixCopy}>
            <View style={styles.mixTag}>
              <Sparkles size={12} color={colors.accent} />
              <Text style={styles.mixTagText}>MADE FOR YOU</Text>
            </View>
            <Text style={styles.mixTitle}>Your Daily Mix</Text>
            <Text style={styles.mixSubtitle} numberOfLines={1}>Fresh picks based on what you play</Text>
          </View>
          <View style={styles.mixPlay}>
            <Play size={18} color={colors.background} fill={colors.background} />
          </View>
        </Pressable>
      ) : (
        <Pressable style={styles.mixCard} onPress={() => router.push('/(auth)/login')} accessibilityRole="button">
          <View style={styles.signInIcon}><LogIn size={22} color={colors.accent} /></View>
          <View style={styles.mixCopy}>
            <Text style={styles.mixTitle}>Sign in to SONAE</Text>
            <Text style={styles.mixSubtitle}>Get your Daily Mix, likes and history</Text>
          </View>
        </Pressable>
      )}

      {/* 3. Trending playlists */}
      <SectionTitle title="Trending now" />
      {discoverQuery.isError ? (
        <InlineError message="Could not load playlists." onRetry={() => void discoverQuery.refetch()} />
      ) : (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.rail}>
          {discoverQuery.isLoading
            ? [0, 1, 2].map((key) => <View key={key} style={styles.cardSkeleton} />)
            : trending.map((collection) => <CollectionCard key={collection.id} collection={collection} />)}
        </ScrollView>
      )}

      {/* 4. Moods & genres */}
      {discoverQuery.isLoading || genres.length ? <SectionTitle title="Moods & genres" /> : null}
      <View style={styles.genreGrid}>
        {discoverQuery.isLoading
          ? [0, 1, 2, 3, 4, 5].map((key) => <View key={key} style={[styles.genreTile, styles.genreSkeleton]} />)
          : genres.map((genre) => (
              <Pressable
                key={genre.key}
                style={styles.genreTile}
                onPress={() => genre.collection && openCollection(genre.collection.id, genre.collection.title)}
                accessibilityRole="button"
                accessibilityLabel={`Open ${genre.label}`}
              >
                <Artwork uri={genre.collection?.artworkUrl} size={52} />
                <Text style={styles.genreLabel} numberOfLines={1}>{genre.label}</Text>
              </Pressable>
            ))}
      </View>

      {/* 5. Recently played (only when there is something to show) */}
      {authenticated && recentTracks.length ? (
        <>
          <SectionTitle title="Recently played" />
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.rail}>
            {recentTracks.map((track) => (
              <Pressable key={track.externalId} style={styles.trackCard} onPress={() => void playFrom(track, recentTracks)}>
                <Artwork uri={track.artworkUrl} size={116} />
                <Text numberOfLines={1} style={styles.cardTitle}>{track.title}</Text>
                <Text numberOfLines={1} style={styles.cardSubtitle}>{track.artists.map((artist) => artist.name).join(', ') || 'Unknown artist'}</Text>
              </Pressable>
            ))}
          </ScrollView>
        </>
      ) : null}
    </Screen>
  );
}

function SectionTitle({ title }: { title: string }) {
  return <Text style={styles.sectionTitle}>{title}</Text>;
}

function CollectionCard({ collection }: { collection: MusicCollection }) {
  return (
    <Pressable style={styles.collectionCard} onPress={() => openCollection(collection.id, collection.title)} accessibilityRole="button">
      <Artwork uri={collection.artworkUrl} size={140} />
      <Text numberOfLines={2} style={styles.cardTitle}>{collection.title}</Text>
      <Text numberOfLines={1} style={styles.cardSubtitle}>{collection.songCount} songs</Text>
    </Pressable>
  );
}

function InlineError({ message, onRetry }: { message: string; onRetry: () => void }) {
  return (
    <View style={styles.inlineError}>
      <Text style={styles.errorText}>{message}</Text>
      <Pressable onPress={onRetry}><Text style={styles.retryText}>RETRY</Text></Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  topBar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: spacing.xxl },
  topCopy: { gap: 4 },
  wordmark: { color: colors.text, fontSize: 25, fontWeight: '900', letterSpacing: 2.4 },
  wordmarkDot: { color: colors.accent },
  greeting: { color: colors.textSecondary, fontSize: 13 },
  avatarButton: { width: 42, height: 42, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, alignItems: 'center', justifyContent: 'center' },

  mixCard: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, padding: spacing.md, backgroundColor: '#1B2822', borderWidth: 1, borderColor: '#2A3A31', marginBottom: spacing.xxl },
  mixCopy: { flex: 1, gap: 4 },
  mixTag: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  mixTagText: { color: colors.accent, fontSize: 9, fontWeight: '900', letterSpacing: 1.4 },
  mixTitle: { color: colors.text, fontSize: 18, fontWeight: '900', letterSpacing: -0.3 },
  mixSubtitle: { color: '#B6D4C2', fontSize: 11 },
  mixPlay: { width: 44, height: 44, backgroundColor: colors.accent, alignItems: 'center', justifyContent: 'center' },
  signInIcon: { width: 68, height: 68, backgroundColor: '#263A2F', alignItems: 'center', justifyContent: 'center' },

  sectionTitle: { color: colors.text, fontSize: 18, fontWeight: '800', letterSpacing: -0.3, marginBottom: spacing.md },
  rail: { gap: spacing.md, paddingBottom: spacing.xxl },
  collectionCard: { width: 140, gap: 6 },
  cardSkeleton: { width: 140, height: 190, backgroundColor: colors.surface },
  trackCard: { width: 116, gap: 6 },
  cardTitle: { color: colors.text, fontSize: 12, fontWeight: '800', lineHeight: 16 },
  cardSubtitle: { color: colors.textMuted, fontSize: 10 },

  genreGrid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: spacing.sm, marginBottom: spacing.xxl },
  genreTile: { width: '48.5%', height: 52, flexDirection: 'row', alignItems: 'center', gap: spacing.md, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, overflow: 'hidden' },
  genreSkeleton: { borderWidth: 0 },
  genreLabel: { flex: 1, color: colors.text, fontSize: 13, fontWeight: '800' },

  inlineError: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', backgroundColor: colors.surface, padding: spacing.md, marginBottom: spacing.xxl, borderWidth: 1, borderColor: colors.border },
  errorText: { color: colors.textSecondary, fontSize: 11, flex: 1, marginRight: 10 },
  retryText: { color: colors.accent, fontSize: 9, fontWeight: '900', letterSpacing: 1 },
});
