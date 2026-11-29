import { useState } from 'react';
import { router, useLocalSearchParams } from 'expo-router';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowLeft, MoreHorizontal, Pencil, Trash2, X } from 'lucide-react-native';
import { ActivityIndicator, Alert, Modal, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { Screen } from '@/components/common/Screen';
import { SongRow } from '@/components/music/SongRow';
import { deletePlaylist, getPlaylist, recordListening, removeSongFromPlaylist, renamePlaylist } from '@/features/library/libraryApi';
import { playTrack } from '@/services/audio/audioService';
import { useAuthStore } from '@/store/useAuthStore';
import { usePlayerStore } from '@/store/usePlayerStore';
import { colors, radii, spacing } from '@/theme/tokens';
import type { MusicTrack } from '@/types/music';

export default function PlaylistDetailScreen() {
  const params = useLocalSearchParams<{ id: string }>();
  const playlistId = (Array.isArray(params.id) ? params.id[0] : params.id) ?? '';
  const token = useAuthStore((state) => state.token);
  const [renameVisible, setRenameVisible] = useState(false);
  const [newName, setNewName] = useState('');
  const setQueue = usePlayerStore((state) => state.setQueue);
  const setIsPlaying = usePlayerStore((state) => state.setIsPlaying);
  const queryClient = useQueryClient();

  const playlistQuery = useQuery({
    queryKey: ['library', 'playlist', playlistId],
    queryFn: () => getPlaylist(playlistId),
    enabled: Boolean(token && playlistId),
  });

  const removeMutation = useMutation({
    mutationFn: (songId: string) => removeSongFromPlaylist(playlistId, songId),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['library', 'playlist', playlistId] }),
        queryClient.invalidateQueries({ queryKey: ['library', 'playlists'] }),
      ]);
    },
    onError: (error) => Alert.alert('Could not remove song', error.message),
  });

  const renameMutation = useMutation({
    mutationFn: (name: string) => renamePlaylist(playlistId, name),
    onSuccess: async () => {
      setRenameVisible(false);
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['library', 'playlist', playlistId] }),
        queryClient.invalidateQueries({ queryKey: ['library', 'playlists'] }),
      ]);
    },
    onError: (error) => Alert.alert('Could not rename playlist', error.message),
  });

  const deleteMutation = useMutation({
    mutationFn: () => deletePlaylist(playlistId),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['library', 'playlists'] });
      router.replace('/(tabs)/library');
    },
    onError: (error) => Alert.alert('Could not delete playlist', error.message),
  });

  const handlePlay = async (track: MusicTrack) => {
    const selectedIndex = Math.max(0, playlistQuery.data?.songs.findIndex((item) => item.externalId === track.externalId) ?? 0);
    setQueue(playlistQuery.data?.songs ?? [track], selectedIndex);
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

  const confirmRemove = (track: MusicTrack) => {
    Alert.alert('Remove song?', `Remove “${track.title}” from this playlist?`, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Remove', style: 'destructive', onPress: () => removeMutation.mutate(track.id) },
    ]);
  };

  const confirmDelete = () => {
    Alert.alert('Delete playlist?', 'This will delete the playlist, but it will not delete songs from your library.', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: () => deleteMutation.mutate() },
    ]);
  };

  if (!token) {
    return (
      <Screen>
        <Pressable style={styles.backButton} onPress={() => router.back()}><ArrowLeft size={19} color={colors.text} /></Pressable>
        <View style={styles.centerState}><Text style={styles.title}>Sign in required</Text><Text style={styles.subtitle}>Sign in to open your playlists.</Text><Pressable style={styles.primaryButton} onPress={() => router.push('/(auth)/login')}><Text style={styles.primaryButtonText}>Sign in</Text></Pressable></View>
      </Screen>
    );
  }

  if (playlistQuery.isLoading) {
    return <Screen><View style={styles.centerState}><ActivityIndicator color={colors.accent} /><Text style={styles.subtitle}>Loading playlist…</Text></View></Screen>;
  }

  if (playlistQuery.isError || !playlistQuery.data) {
    return <Screen><Pressable style={styles.backButton} onPress={() => router.back()}><ArrowLeft size={19} color={colors.text} /></Pressable><View style={styles.centerState}><Text style={styles.title}>Couldn’t open playlist</Text><Text style={styles.subtitle}>{playlistQuery.error instanceof Error ? playlistQuery.error.message : 'Playlist not found.'}</Text><Pressable style={styles.secondaryButton} onPress={() => void playlistQuery.refetch()}><Text style={styles.secondaryButtonText}>Try again</Text></Pressable></View></Screen>;
  }

  const playlist = playlistQuery.data;

  return (
    <Screen>
      <View style={styles.topBar}>
        <Pressable style={styles.backButton} onPress={() => router.back()}><ArrowLeft size={19} color={colors.text} /></Pressable>
        <View style={styles.topActions}>
          <Pressable style={styles.iconButton} onPress={() => { setNewName(playlist.name); setRenameVisible(true); }}><Pencil size={17} color={colors.textSecondary} /></Pressable>
          <Pressable style={styles.iconButton} onPress={confirmDelete}><Trash2 size={17} color={colors.danger} /></Pressable>
        </View>
      </View>

      <View style={styles.hero}>
        <View style={styles.heroArtwork}><MoreHorizontal size={42} color={colors.accent} /></View>
        <Text style={styles.kicker}>YOUR PLAYLIST</Text>
        <Text style={styles.title}>{playlist.name}</Text>
        <Text style={styles.subtitle}>{playlist.songs.length} songs</Text>
      </View>

      {playlist.songs.length ? playlist.songs.map((track) => (
        <SongRow key={track.id} track={track} onPlay={handlePlay} onRemove={confirmRemove} />
      )) : (
        <View style={styles.emptyState}>
          <Text style={styles.emptyTitle}>This playlist is empty</Text>
          <Text style={styles.subtitle}>Search for songs and use the plus button to add them here.</Text>
          <Pressable style={styles.primaryButton} onPress={() => router.push('/(tabs)/search')}><Text style={styles.primaryButtonText}>Find songs</Text></Pressable>
        </View>
      )}

      <Modal visible={renameVisible} transparent animationType="fade" onRequestClose={() => setRenameVisible(false)}>
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <View style={styles.modalHeader}><Text style={styles.modalTitle}>Rename playlist</Text><Pressable onPress={() => setRenameVisible(false)}><X size={20} color={colors.textSecondary} /></Pressable></View>
            <TextInput value={newName} onChangeText={setNewName} autoFocus maxLength={60} placeholder="Playlist name" placeholderTextColor={colors.textMuted} style={styles.modalInput} />
            <Pressable style={[styles.primaryButton, (!newName.trim() || renameMutation.isPending) && styles.disabledButton]} disabled={!newName.trim() || renameMutation.isPending} onPress={() => renameMutation.mutate(newName.trim())}>
              {renameMutation.isPending ? <ActivityIndicator color={colors.background} /> : <Text style={styles.primaryButtonText}>Save changes</Text>}
            </Pressable>
          </View>
        </View>
      </Modal>
    </Screen>
  );
}

const styles = StyleSheet.create({
  topBar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: spacing.lg },
  backButton: { width: 42, height: 42, alignItems: 'center', justifyContent: 'center', borderRadius: radii.pill, backgroundColor: colors.surface },
  topActions: { flexDirection: 'row', gap: 9 },
  iconButton: { width: 40, height: 40, borderRadius: radii.pill, backgroundColor: colors.surface, alignItems: 'center', justifyContent: 'center' },
  hero: { alignItems: 'center', paddingVertical: 20, marginBottom: spacing.lg },
  heroArtwork: { width: 132, height: 132, borderRadius: 25, backgroundColor: colors.surfaceElevated, borderWidth: 1, borderColor: colors.border, alignItems: 'center', justifyContent: 'center', marginBottom: 20 },
  kicker: { color: colors.accent, fontSize: 10, fontWeight: '800', letterSpacing: 1.7 },
  title: { color: colors.text, fontSize: 25, fontWeight: '900', textAlign: 'center', marginTop: 7 },
  subtitle: { color: colors.textSecondary, fontSize: 12, textAlign: 'center', marginTop: 7, lineHeight: 18 },
  centerState: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 24, gap: 12 },
  primaryButton: { minHeight: 44, paddingHorizontal: 20, borderRadius: radii.pill, backgroundColor: colors.accent, alignItems: 'center', justifyContent: 'center', marginTop: 15 },
  primaryButtonText: { color: colors.background, fontSize: 12, fontWeight: '900' },
  secondaryButton: { paddingVertical: 11, paddingHorizontal: 17, borderRadius: radii.pill, backgroundColor: colors.surfaceElevated, marginTop: 12 },
  secondaryButtonText: { color: colors.text, fontSize: 12, fontWeight: '700' },
  emptyState: { alignItems: 'center', paddingTop: 25, paddingHorizontal: 15 },
  emptyTitle: { color: colors.text, fontSize: 16, fontWeight: '800' },
  modalBackdrop: { flex: 1, justifyContent: 'center', padding: 24, backgroundColor: 'rgba(0,0,0,0.72)' },
  modalCard: { backgroundColor: colors.surfaceElevated, borderRadius: radii.lg, padding: 20, borderWidth: 1, borderColor: colors.border },
  modalHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 18 },
  modalTitle: { color: colors.text, fontSize: 18, fontWeight: '800' },
  modalInput: { height: 48, borderRadius: radii.md, borderWidth: 1, borderColor: colors.border, paddingHorizontal: 14, color: colors.text, backgroundColor: colors.background },
  disabledButton: { opacity: 0.5 },
});
