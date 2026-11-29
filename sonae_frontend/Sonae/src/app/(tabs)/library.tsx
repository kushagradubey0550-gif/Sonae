import { useState, type ReactNode } from 'react';
import { router, type Href } from 'expo-router';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Clock3, Heart, ListMusic, Plus, RefreshCw, X } from 'lucide-react-native';
import { ActivityIndicator, Alert, Modal, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { Screen } from '@/components/common/Screen';
import { SongRow } from '@/components/music/SongRow';
import {
  createPlaylist,
  getListeningHistory,
  getLikedSongs,
  getPlaylists,
  recordListening,
  unlikeSong,
  type PlaylistSummary,
} from '@/features/library/libraryApi';
import { useAuthStore } from '@/store/useAuthStore';
import { usePlayerStore } from '@/store/usePlayerStore';
import { playTrack } from '@/services/audio/audioService';
import { colors, spacing } from '@/theme/tokens';
import type { MusicTrack } from '@/types/music';

type LibrarySection = 'liked' | 'playlists' | 'history';

export default function LibraryScreen() {
  const [section, setSection] = useState<LibrarySection>('liked');
  const [createVisible, setCreateVisible] = useState(false);
  const [playlistName, setPlaylistName] = useState('');
  const token = useAuthStore((state) => state.token);
  const isHydrated = useAuthStore((state) => state.isHydrated);
  const setCurrentTrack = usePlayerStore((state) => state.setCurrentTrack);
  const setIsPlaying = usePlayerStore((state) => state.setIsPlaying);
  const queryClient = useQueryClient();

  const likedQuery = useQuery({ queryKey: ['library', 'liked'], queryFn: getLikedSongs, enabled: Boolean(token) && section === 'liked' });
  const playlistsQuery = useQuery({ queryKey: ['library', 'playlists'], queryFn: getPlaylists, enabled: Boolean(token) && section === 'playlists' });
  const historyQuery = useQuery({ queryKey: ['library', 'history'], queryFn: getListeningHistory, enabled: Boolean(token) && section === 'history' });

  const createMutation = useMutation({
    mutationFn: createPlaylist,
    onSuccess: async () => {
      setPlaylistName('');
      setCreateVisible(false);
      setSection('playlists');
      await queryClient.invalidateQueries({ queryKey: ['library', 'playlists'] });
    },
    onError: (error) => Alert.alert('Could not create playlist', error.message),
  });

  const unlikeMutation = useMutation({
    mutationFn: unlikeSong,
    onSuccess: async () => queryClient.invalidateQueries({ queryKey: ['library', 'liked'] }),
    onError: (error) => Alert.alert('Could not remove like', error.message),
  });

  const activeLoading = section === 'liked' ? likedQuery.isLoading : section === 'playlists' ? playlistsQuery.isLoading : historyQuery.isLoading;
  const activeError = section === 'liked' ? likedQuery.error : section === 'playlists' ? playlistsQuery.error : historyQuery.error;

  const handlePlay = async (track: MusicTrack) => {
    setCurrentTrack(track);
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

  const openPlaylist = (playlist: PlaylistSummary) => {
    const playlistHref = {
      pathname: '/playlist/[id]',
      params: { id: playlist._id },
    } as unknown as Href;
    router.push(playlistHref);
  };

  const refresh = () => {
    if (section === 'liked') void likedQuery.refetch();
    if (section === 'playlists') void playlistsQuery.refetch();
    if (section === 'history') void historyQuery.refetch();
  };

  return (
    <Screen>
      <View style={styles.headerRow}>
        <View style={styles.headerCopy}>
          <Text style={styles.kicker}>YOUR COLLECTION</Text>
          <Text style={styles.title}>Library</Text>
          <Text style={styles.subtitle}>Your music, playlists and listening history.</Text>
        </View>
        <Pressable style={styles.iconButton} onPress={refresh} accessibilityLabel="Refresh library">
          <RefreshCw size={18} color={colors.textSecondary} />
        </Pressable>
      </View>

      <View style={styles.segmentRow}>
        <SectionButton label="Liked" icon={<Heart size={15} />} active={section === 'liked'} onPress={() => setSection('liked')} />
        <SectionButton label="Playlists" icon={<ListMusic size={15} />} active={section === 'playlists'} onPress={() => setSection('playlists')} />
        <SectionButton label="History" icon={<Clock3 size={15} />} active={section === 'history'} onPress={() => setSection('history')} />
      </View>

      {!isHydrated ? (
        <StateBlock loading message="Restoring your account…" />
      ) : !token ? (
        <View style={styles.emptyState}>
          <View style={styles.emptyIcon}><Heart size={25} color={colors.accent} /></View>
          <Text style={styles.emptyTitle}>Your library starts here</Text>
          <Text style={styles.emptyText}>Sign in to view liked songs, create playlists and keep your listening history.</Text>
          <Pressable style={styles.primaryButton} onPress={() => router.push('/(auth)/login')}><Text style={styles.primaryButtonText}>Sign in</Text></Pressable>
        </View>
      ) : activeLoading ? (
        <StateBlock loading message="Loading your library…" />
      ) : activeError ? (
        <View style={styles.errorState}>
          <Text style={styles.emptyTitle}>Couldn’t load this section</Text>
          <Text style={styles.emptyText}>{activeError instanceof Error ? activeError.message : 'Please check your connection.'}</Text>
          <Pressable style={styles.secondaryButton} onPress={refresh}><Text style={styles.secondaryButtonText}>Try again</Text></Pressable>
        </View>
      ) : section === 'liked' ? (
        <View>
          <Text style={styles.sectionHeading}>{likedQuery.data?.length ?? 0} liked songs</Text>
          {(likedQuery.data ?? []).length ? (likedQuery.data ?? []).map((track) => (
            <SongRow key={track.id} track={track} onPlay={handlePlay} liked onToggleLike={(item) => unlikeMutation.mutate(item.id)} />
          )) : <EmptySection title="No liked songs yet" description="Tap the heart beside a song in Search to save it here." />}
        </View>
      ) : section === 'playlists' ? (
        <View>
          <Pressable style={styles.createButton} onPress={() => setCreateVisible(true)}>
            <View style={styles.createIcon}><Plus size={18} color={colors.background} /></View>
            <Text style={styles.createText}>Create a playlist</Text>
          </Pressable>
          <Text style={styles.sectionHeading}>{playlistsQuery.data?.length ?? 0} playlists</Text>
          {(playlistsQuery.data ?? []).length ? (playlistsQuery.data ?? []).map((playlist) => (
            <Pressable key={playlist._id} style={styles.playlistRow} onPress={() => openPlaylist(playlist)}>
              <View style={styles.playlistIcon}><ListMusic size={21} color={colors.accent} /></View>
              <View style={styles.playlistCopy}>
                <Text style={styles.playlistTitle} numberOfLines={1}>{playlist.name}</Text>
                <Text style={styles.playlistSubtitle}>{playlist.songs.length} songs</Text>
              </View>
              <Text style={styles.chevron}>›</Text>
            </Pressable>
          )) : <EmptySection title="No playlists yet" description="Create your first playlist and add songs from Search." />}
        </View>
      ) : (
        <View>
          <Text style={styles.sectionHeading}>{historyQuery.data?.length ?? 0} recently played</Text>
          {(historyQuery.data ?? []).length ? (historyQuery.data ?? []).map((entry) => (
            <SongRow key={entry._id} track={entry.song} onPlay={handlePlay} />
          )) : <EmptySection title="Nothing played yet" description="Songs you listen to will appear here." />}
        </View>
      )}

      <Modal visible={createVisible} transparent animationType="fade" onRequestClose={() => setCreateVisible(false)}>
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>New playlist</Text>
              <Pressable onPress={() => setCreateVisible(false)} hitSlop={10}><X size={20} color={colors.textSecondary} /></Pressable>
            </View>
            <TextInput
              value={playlistName}
              onChangeText={setPlaylistName}
              placeholder="Give your playlist a name"
              placeholderTextColor={colors.textMuted}
              maxLength={60}
              autoFocus
              style={styles.modalInput}
            />
            <Pressable
              style={[styles.primaryButton, (!playlistName.trim() || createMutation.isPending) && styles.disabledButton]}
              disabled={!playlistName.trim() || createMutation.isPending}
              onPress={() => createMutation.mutate(playlistName.trim())}
            >
              {createMutation.isPending ? <ActivityIndicator color={colors.background} /> : <Text style={styles.primaryButtonText}>Create playlist</Text>}
            </Pressable>
          </View>
        </View>
      </Modal>
    </Screen>
  );
}

function SectionButton({ label, icon, active, onPress }: { label: string; icon: ReactNode; active: boolean; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} style={[styles.segment, active && styles.segmentActive]}>
      {icon}
      <Text style={[styles.segmentText, active && styles.segmentTextActive]}>{label}</Text>
    </Pressable>
  );
}

function StateBlock({ loading, message }: { loading: boolean; message: string }) {
  return <View style={styles.stateBlock}>{loading ? <ActivityIndicator color={colors.accent} /> : null}<Text style={styles.stateText}>{message}</Text></View>;
}

function EmptySection({ title, description }: { title: string; description: string }) {
  return (
    <View style={styles.sectionEmpty}>
      <Text style={styles.emptyTitle}>{title}</Text>
      <Text style={styles.emptyText}>{description}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  headerRow: { flexDirection: 'row', alignItems: 'center', marginBottom: spacing.xl },
  headerCopy: { flex: 1 },
  kicker: { color: colors.accent, fontSize: 10, fontWeight: '800', letterSpacing: 1.7 },
  title: { color: colors.text, fontSize: 32, fontWeight: '900', marginTop: 7, letterSpacing: -0.8 },
  subtitle: { color: colors.textSecondary, fontSize: 13, marginTop: 4 },
  iconButton: { width: 42, height: 42, borderRadius: 0, backgroundColor: colors.surface, alignItems: 'center', justifyContent: 'center' },
  segmentRow: { flexDirection: 'row', backgroundColor: colors.surface, padding: 4, borderRadius: 0, marginBottom: spacing.xl, gap: 4 },
  segment: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, paddingVertical: 10, borderRadius: 0},
  segmentActive: { backgroundColor: colors.surfaceElevated },
  segmentText: { color: colors.textMuted, fontSize: 11, fontWeight: '700' },
  segmentTextActive: { color: colors.accent },
  sectionHeading: { color: colors.textSecondary, fontSize: 12, fontWeight: '700', marginBottom: 10 },
  createButton: { height: 52, backgroundColor: colors.accent, borderRadius: 0, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 13, gap: 11, marginBottom: spacing.xl },
  createIcon: { backgroundColor: colors.accentStrong, width: 30, height: 30, borderRadius: 0, alignItems: 'center', justifyContent: 'center' },
  createText: { color: colors.background, fontSize: 13, fontWeight: '900' },
  playlistRow: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: colors.border },
  playlistIcon: { width: 52, height: 52, borderRadius: 0, backgroundColor: colors.surface, alignItems: 'center', justifyContent: 'center' },
  playlistCopy: { flex: 1, gap: 4 },
  playlistTitle: { color: colors.text, fontWeight: '700', fontSize: 14 },
  playlistSubtitle: { color: colors.textMuted, fontSize: 11 },
  chevron: { color: colors.textMuted, fontSize: 25, paddingHorizontal: 5 },
  emptyState: { alignItems: 'center', paddingTop: 58, paddingHorizontal: 24 },
  emptyIcon: { width: 64, height: 64, borderRadius: 0, backgroundColor: colors.surfaceElevated, alignItems: 'center', justifyContent: 'center', marginBottom: 18 },
  emptyTitle: { color: colors.text, fontSize: 17, fontWeight: '800', textAlign: 'center' },
  emptyText: { color: colors.textMuted, fontSize: 12, lineHeight: 18, textAlign: 'center', marginTop: 8 },
  primaryButton: { minHeight: 46, paddingHorizontal: 20, borderRadius: 0, backgroundColor: colors.accent, alignItems: 'center', justifyContent: 'center', marginTop: 18 },
  primaryButtonText: { color: colors.background, fontSize: 12, fontWeight: '900' },
  secondaryButton: { backgroundColor: colors.surfaceElevated, paddingHorizontal: 18, paddingVertical: 11, borderRadius: 0, marginTop: 16 },
  secondaryButtonText: { color: colors.text, fontSize: 12, fontWeight: '700' },
  errorState: { alignItems: 'center', paddingTop: 42, paddingHorizontal: 20 },
  sectionEmpty: { paddingVertical: 28, alignItems: 'center' },
  stateBlock: { alignItems: 'center', paddingTop: 55, gap: 12 },
  stateText: { color: colors.textMuted, fontSize: 12 },
  modalBackdrop: { flex: 1, justifyContent: 'center', padding: 24, backgroundColor: 'rgba(0,0,0,0.72)' },
  modalCard: { backgroundColor: colors.surfaceElevated, borderRadius: 0, padding: 20, borderWidth: 1, borderColor: colors.border },
  modalHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 18 },
  modalTitle: { color: colors.text, fontSize: 18, fontWeight: '800' },
  modalInput: { height: 48, borderRadius: 0, borderWidth: 1, borderColor: colors.border, paddingHorizontal: 14, color: colors.text, backgroundColor: colors.background },
  disabledButton: { opacity: 0.5 },
});
