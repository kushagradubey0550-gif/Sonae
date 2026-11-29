import { useMemo, useState } from 'react';
import { router, type Href } from 'expo-router';
import { useInfiniteQuery, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Plus, Search as SearchIcon, X } from 'lucide-react-native';
import { ActivityIndicator, Alert, FlatList, Modal, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { Screen } from '@/components/common/Screen';
import { SongRow } from '@/components/music/SongRow';
import { useDebouncedValue } from '@/hooks/useDebouncedValue';
import { searchSongs } from '@/features/music/musicApi';
import { addSongToPlaylist, getLikedSongs, getPlaylists, likeSong, recordListening, unlikeSong, type PlaylistSummary } from '@/features/library/libraryApi';
import { playTrack } from '@/services/audio/audioService';
import { useAuthStore } from '@/store/useAuthStore';
import { usePlayerStore } from '@/store/usePlayerStore';
import { colors } from '@/theme/tokens';
import type { MusicArtist, MusicTrack } from '@/types/music';

const PAGE_SIZE = 20;

export default function SearchScreen() {
  const [query, setQuery] = useState('');
  const [selectedTrack, setSelectedTrack] = useState<MusicTrack | null>(null);
  const debouncedQuery = useDebouncedValue(query.trim());
  const token = useAuthStore((state) => state.token);
  const setQueue = usePlayerStore((state) => state.setQueue);
  const addToQueue = usePlayerStore((state) => state.addToQueue);
  const setIsPlaying = usePlayerStore((state) => state.setIsPlaying);
  const queryClient = useQueryClient();

  const searchQuery = useInfiniteQuery({
    queryKey: ['music-search', debouncedQuery],
    enabled: debouncedQuery.length >= 2,
    initialPageParam: 1,
    queryFn: ({ pageParam }) => searchSongs(debouncedQuery, pageParam, PAGE_SIZE),
    getNextPageParam: (lastPage, pages) => {
      if (!lastPage.hasMore) return undefined;
      const previouslySeen = new Set(pages.slice(0, -1).flatMap((page) => page.results.map((song) => song.externalId)));
      const pageHasNewSongs = lastPage.results.some((song) => !previouslySeen.has(song.externalId));
      return pageHasNewSongs ? lastPage.page + 1 : undefined;
    },
  });

  const likedQuery = useQuery({ queryKey: ['library', 'liked'], queryFn: getLikedSongs, enabled: Boolean(token) });
  const playlistsQuery = useQuery({ queryKey: ['library', 'playlists'], queryFn: getPlaylists, enabled: Boolean(token) });

  const likeMutation = useMutation({
    mutationFn: ({ songId, liked }: { songId: string; liked: boolean }) => liked ? unlikeSong(songId) : likeSong(songId),
    onSuccess: async () => queryClient.invalidateQueries({ queryKey: ['library', 'liked'] }),
    onError: (error) => Alert.alert('Could not update liked songs', error.message),
  });

  const addMutation = useMutation({
    mutationFn: ({ playlistId, songId }: { playlistId: string; songId: string }) => addSongToPlaylist(playlistId, songId),
    onSuccess: async (_result, variables) => {
      setSelectedTrack(null);
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['library', 'playlists'] }),
        queryClient.invalidateQueries({ queryKey: ['library', 'playlist', variables.playlistId] }),
      ]);
      Alert.alert('Added to playlist', 'The song was added to your playlist.');
    },
    onError: (error) => Alert.alert('Could not add song', error.message),
  });

  const tracks = useMemo(() => {
    const seen = new Set<string>();
    return (searchQuery.data?.pages.flatMap((page) => page.results) || []).filter((track) => {
      const key = `${track.title.toLowerCase().trim()}::${track.artists.map((a) => a.name.toLowerCase().trim()).sort().join('|')}::${track.duration}`;
      if (seen.has(track.externalId) || seen.has(key)) return false;
      seen.add(track.externalId);
      seen.add(key);
      return true;
    });
  }, [searchQuery.data]);

  const likedIds = useMemo(() => new Set((likedQuery.data ?? []).map((track) => track.id)), [likedQuery.data]);

  const handlePlay = async (track: MusicTrack) => {
    const selectedIndex = Math.max(0, tracks.findIndex((item) => item.externalId === track.externalId));
    setQueue(tracks, selectedIndex);
    try {
      await playTrack(track);
      setIsPlaying(true);
      void recordListening(track.id)
        .then(() => queryClient.invalidateQueries({ queryKey: ['library', 'history'] }))
        .catch((error: unknown) => console.warn('Could not record listening history:', error));
    } catch {
      setIsPlaying(false);
      Alert.alert('Playback error', 'This audio source could not be played.');
    }
  };

  const handleAddToQueue = (track: MusicTrack) => {
    addToQueue(track);
    Alert.alert('Added to queue', `${track.title} was added to the end of your play queue.`);
  };

  const handleOpenArtist = (artist: MusicArtist) => {
    const routeId = artist.id || artist.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
    router.push({
      pathname: '/artist/[id]',
      params: { id: routeId || 'artist', name: artist.name },
    } as Href);
  };

  const handleOpenAlbum = (track: MusicTrack) => {
    if (!track.album) return;
    const routeId = track.albumId || track.album.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
    router.push({
      pathname: '/album/[id]',
      params: {
        id: routeId || 'album',
        name: track.album,
        artist: track.artists.map((artist) => artist.name).join(', '),
      },
    } as Href);
  };

  const handleToggleLike = (track: MusicTrack) => {
    if (!token) {
      Alert.alert('Sign in required', 'Sign in to save songs to your liked collection.', [
        { text: 'Not now', style: 'cancel' },
        { text: 'Sign in', onPress: () => router.push('/(auth)/login') },
      ]);
      return;
    }
    likeMutation.mutate({ songId: track.id, liked: likedIds.has(track.id) });
  };

  const handleAddToPlaylist = (track: MusicTrack) => {
    if (!token) {
      Alert.alert('Sign in required', 'Sign in to create playlists and save songs.', [
        { text: 'Not now', style: 'cancel' },
        { text: 'Sign in', onPress: () => router.push('/(auth)/login') },
      ]);
      return;
    }
    setSelectedTrack(track);
  };

  const isWaitingForDebounce = query.trim().length >= 2 && query.trim() !== debouncedQuery;
  const isLoading = searchQuery.isPending || isWaitingForDebounce;

  return (
    <Screen scroll={false} contentContainerStyle={styles.screen}>
      <View style={styles.header}>
        <Text style={styles.kicker}>FIND YOUR SOUND</Text>
        <Text style={styles.title}>Search</Text>
        <Text style={styles.subtitle}>Explore songs, artists and albums.</Text>
      </View>

      <View style={styles.searchBox}>
        <SearchIcon color={colors.textSecondary} size={19} />
        <TextInput
          value={query}
          onChangeText={setQuery}
          placeholder="What do you want to hear?"
          placeholderTextColor={colors.textMuted}
          returnKeyType="search"
          autoCapitalize="none"
          style={styles.input}
        />
        {query.length > 0 ? <Pressable onPress={() => setQuery('')} hitSlop={8}><X color={colors.textSecondary} size={18} /></Pressable> : null}
      </View>

      {query.trim().length < 2 ? (
        <View style={styles.emptyState}>
          <View style={styles.emptyIcon}><SearchIcon color={colors.accent} size={27} /></View>
          <Text style={styles.emptyTitle}>Start with a search</Text>
          <Text style={styles.emptyText}>Type at least two characters to discover music from the SONAE catalogue.</Text>
        </View>
      ) : isLoading ? (
        <View style={styles.centerState}><ActivityIndicator color={colors.accent} /><Text style={styles.stateText}>Searching the catalogue…</Text></View>
      ) : searchQuery.isError ? (
        <View style={styles.centerState}>
          <Text style={styles.errorTitle}>Couldn’t load results</Text>
          <Text style={styles.stateText}>{searchQuery.error instanceof Error ? searchQuery.error.message : 'Check your backend connection.'}</Text>
          <Pressable style={styles.retryButton} onPress={() => void searchQuery.refetch()}><Text style={styles.retryText}>Try again</Text></Pressable>
        </View>
      ) : (
        <FlatList
          data={tracks}
          keyExtractor={(item) => item.externalId}
          renderItem={({ item }) => (
            <SongRow
              track={item}
              onPlay={handlePlay}
              liked={likedIds.has(item.id)}
              onToggleLike={handleToggleLike}
              onAddToPlaylist={handleAddToPlaylist}
              onAddToQueue={handleAddToQueue}
              onOpenArtist={handleOpenArtist}
              onOpenAlbum={handleOpenAlbum}
            />
          )}
          contentContainerStyle={styles.listContent}
          ItemSeparatorComponent={() => <View style={styles.separator} />}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          onEndReached={() => {
            if (searchQuery.hasNextPage && !searchQuery.isFetchingNextPage) void searchQuery.fetchNextPage();
          }}
          onEndReachedThreshold={0.4}
          ListEmptyComponent={<Text style={styles.stateText}>No songs found. Try another search.</Text>}
          ListFooterComponent={searchQuery.isFetchingNextPage ? <ActivityIndicator color={colors.accent} style={{ padding: 18 }} /> : undefined}
        />
      )}

      <Modal visible={Boolean(selectedTrack)} transparent animationType="fade" onRequestClose={() => setSelectedTrack(null)}>
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <View style={styles.modalHeader}>
              <View style={{ flex: 1 }}>
                <Text style={styles.modalTitle}>Add to playlist</Text>
                <Text style={styles.modalSubtitle} numberOfLines={1}>{selectedTrack?.title}</Text>
              </View>
              <Pressable onPress={() => setSelectedTrack(null)} hitSlop={10}><X size={20} color={colors.textSecondary} /></Pressable>
            </View>
            {playlistsQuery.isLoading ? <ActivityIndicator color={colors.accent} style={{ padding: 22 }} /> : null}
            {playlistsQuery.isError ? <Text style={styles.modalEmpty}>Could not load playlists. Close and try again.</Text> : null}
            {!playlistsQuery.isLoading && (playlistsQuery.data ?? []).length === 0 ? (
              <View style={styles.noPlaylists}>
                <Text style={styles.modalEmpty}>You don&apos;t have any playlists yet.</Text>
                <Pressable style={styles.createPlaylistButton} onPress={() => { setSelectedTrack(null); router.push('/(tabs)/library'); }}>
                  <Plus size={16} color={colors.background} /><Text style={styles.createPlaylistText}>Create a playlist</Text>
                </Pressable>
              </View>
            ) : null}
            {(playlistsQuery.data ?? []).map((playlist: PlaylistSummary) => (
              <Pressable
                key={playlist._id}
                style={styles.playlistOption}
                disabled={addMutation.isPending}
                onPress={() => selectedTrack && addMutation.mutate({ playlistId: playlist._id, songId: selectedTrack.id })}
              >
                <View style={styles.playlistOptionIcon}><Plus size={17} color={colors.accent} /></View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.playlistOptionTitle}>{playlist.name}</Text>
                  <Text style={styles.playlistOptionSubtitle}>{playlist.songs.length} songs</Text>
                </View>
                {addMutation.isPending ? <ActivityIndicator color={colors.accent} size="small" /> : null}
              </Pressable>
            ))}
          </View>
        </View>
      </Modal>
    </Screen>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, paddingBottom: 0 },
  header: { marginBottom: 20 },
  kicker: { color: colors.accent, fontSize: 10, fontWeight: '800', letterSpacing: 1.7 },
  title: { color: colors.text, fontSize: 32, fontWeight: '900', marginTop: 7, letterSpacing: -0.8 },
  subtitle: { color: colors.textSecondary, fontSize: 13, marginTop: 4 },
  searchBox: { flexDirection: 'row', alignItems: 'center', gap: 10, height: 52, paddingHorizontal: 15, backgroundColor: colors.surface, borderRadius: 0, borderWidth: 1, borderColor: colors.border, marginBottom: 18 },
  input: { flex: 1, color: colors.text, fontSize: 14, paddingVertical: 0 },
  emptyState: { flex: 1, justifyContent: 'center', alignItems: 'center', paddingHorizontal: 28, paddingBottom: 50 },
  emptyIcon: { width: 62, height: 62, borderRadius: 0, backgroundColor: colors.surfaceElevated, alignItems: 'center', justifyContent: 'center', marginBottom: 17 },
  emptyTitle: { color: colors.text, fontSize: 18, fontWeight: '800' },
  emptyText: { color: colors.textMuted, fontSize: 12, lineHeight: 19, textAlign: 'center', marginTop: 8 },
  centerState: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 24, gap: 12 },
  stateText: { color: colors.textMuted, fontSize: 12, lineHeight: 18, textAlign: 'center' },
  errorTitle: { color: colors.text, fontSize: 17, fontWeight: '800' },
  retryButton: { backgroundColor: colors.accent, paddingHorizontal: 18, paddingVertical: 10, borderRadius: 0, marginTop: 4 },
  retryText: { color: colors.background, fontSize: 12, fontWeight: '800' },
  listContent: { paddingBottom: 150 },
  separator: { height: 1, backgroundColor: colors.border, marginLeft: 66 },
  modalBackdrop: { flex: 1, justifyContent: 'center', padding: 24, backgroundColor: 'rgba(0,0,0,0.72)' },
  modalCard: { maxHeight: '75%', backgroundColor: colors.surfaceElevated, borderRadius: 0, padding: 20, borderWidth: 1, borderColor: colors.border },
  modalHeader: { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 12 },
  modalTitle: { color: colors.text, fontSize: 18, fontWeight: '800' },
  modalSubtitle: { color: colors.textMuted, fontSize: 11, marginTop: 4 },
  modalEmpty: { color: colors.textMuted, textAlign: 'center', fontSize: 12, paddingVertical: 15 },
  noPlaylists: { alignItems: 'center' },
  createPlaylistButton: { flexDirection: 'row', gap: 7, alignItems: 'center', paddingHorizontal: 13, paddingVertical: 10, borderRadius: 0, backgroundColor: colors.accent },
  createPlaylistText: { color: colors.background, fontSize: 11, fontWeight: '800' },
  playlistOption: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 11, borderTopWidth: 1, borderTopColor: colors.border },
  playlistOptionIcon: { width: 40, height: 40, borderRadius: 0, backgroundColor: colors.surface, alignItems: 'center', justifyContent: 'center' },
  playlistOptionTitle: { color: colors.text, fontSize: 13, fontWeight: '700' },
  playlistOptionSubtitle: { color: colors.textMuted, fontSize: 10, marginTop: 3 },
});
