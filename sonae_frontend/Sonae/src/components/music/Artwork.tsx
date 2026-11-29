import { Image } from 'expo-image';
import { Music2 } from 'lucide-react-native';
import { StyleSheet, View } from 'react-native';
import { colors } from '@/theme/tokens';

type ArtworkProps = {
  uri?: string | null;
  size: number;
};

export function Artwork({ uri, size }: ArtworkProps) {
  if (uri) {
    return (
      <Image
        source={{ uri }}
        contentFit="cover"
        cachePolicy="memory-disk"
        style={{ width: size, height: size, borderRadius: 0 }}
        transition={150}
      />
    );
  }

  return (
    <View style={[styles.placeholder, { width: size, height: size, borderRadius: 0 }]}>
      <Music2 size={Math.max(20, size * 0.32)} color={colors.textMuted} strokeWidth={1.5} />
    </View>
  );
}

const styles = StyleSheet.create({
  placeholder: {
    backgroundColor: colors.surfaceElevated,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: colors.border,
  },
});
