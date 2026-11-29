import { Heart, ListPlus, Play, Plus, Trash2 } from 'lucide-react-native';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Artwork } from '@/components/music/Artwork';
import { colors, spacing } from '@/theme/tokens';
import type { MusicArtist, MusicTrack } from '@/types/music';

type SongRowProps = {
  track: MusicTrack;
  onPlay: (track: MusicTrack) => void;
  liked?: boolean;
  onToggleLike?: (track: MusicTrack) => void;
  onAddToPlaylist?: (track: MusicTrack) => void;
  onAddToQueue?: (track: MusicTrack) => void;
  onRemove?: (track: MusicTrack) => void;
  onOpenArtist?: (artist: MusicArtist) => void;
  onOpenAlbum?: (track: MusicTrack) => void;
};

export function SongRow({
  track,
  onPlay,
  liked = false,
  onToggleLike,
  onAddToPlaylist,
  onAddToQueue,
  onRemove,
  onOpenArtist,
  onOpenAlbum,
}: SongRowProps) {
  const artistNames = track.artists.map((artist) => artist.name).join(', ') || 'Unknown artist';
  const primaryArtist = track.artists[0];

  return (
    <View style={styles.row}>
      <View style={styles.main}>
        <Pressable style={styles.playableMain} onPress={() => onPlay(track)} accessibilityRole="button">
          <Artwork uri={track.artworkUrl} size={54} />
          <View style={styles.copy}>
            <Text style={styles.title} numberOfLines={1}>{track.title}</Text>
            {onOpenArtist && primaryArtist ? (
              <Pressable onPress={() => onOpenArtist(primaryArtist)} accessibilityRole="link" hitSlop={5}>
                <Text style={styles.subtitle} numberOfLines={1}>{artistNames}</Text>
              </Pressable>
            ) : (
              <Text style={styles.subtitle} numberOfLines={1}>{artistNames}</Text>
            )}
            {track.album && onOpenAlbum ? (
              <Pressable onPress={() => onOpenAlbum(track)} accessibilityRole="link" hitSlop={5}>
                <Text style={styles.albumText} numberOfLines={1}>{track.album}</Text>
              </Pressable>
            ) : null}
          </View>
        </Pressable>
      </View>
      <Pressable accessibilityRole="button" accessibilityLabel={`Play ${track.title}`} style={styles.action} onPress={() => onPlay(track)}>
        <Play size={17} color={colors.text} fill={colors.text} />
      </Pressable>
      {onToggleLike ? (
        <Pressable accessibilityRole="button" accessibilityLabel={liked ? `Unlike ${track.title}` : `Like ${track.title}`} style={styles.action} onPress={() => onToggleLike(track)}>
          <Heart size={18} color={liked ? colors.accent : colors.textMuted} fill={liked ? colors.accent : 'transparent'} />
        </Pressable>
      ) : null}
      {onAddToPlaylist ? (
        <Pressable accessibilityRole="button" accessibilityLabel={`Add ${track.title} to a playlist`} style={styles.action} onPress={() => onAddToPlaylist(track)}>
          <Plus size={19} color={colors.textMuted} />
        </Pressable>
      ) : null}
      {onAddToQueue ? (
        <Pressable accessibilityRole="button" accessibilityLabel={`Add ${track.title} to queue`} style={styles.action} onPress={() => onAddToQueue(track)}>
          <ListPlus size={18} color={colors.textMuted} />
        </Pressable>
      ) : null}
      {onRemove ? (
        <Pressable accessibilityRole="button" accessibilityLabel={`Remove ${track.title}`} style={styles.action} onPress={() => onRemove(track)}>
          <Trash2 size={17} color={colors.textMuted} />
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', paddingVertical: 9 },
  main: { flex: 1, minWidth: 0 },
  playableMain: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  copy: { flex: 1, minWidth: 0, gap: 3 },
  title: { color: colors.text, fontSize: 14, fontWeight: '700' },
  subtitle: { color: colors.textSecondary, fontSize: 11 },
  albumText: { color: colors.accent, fontSize: 10, fontWeight: '600' },
  action: { padding: 8 },
});
