import { router, type Href } from 'expo-router';
import type { ReactNode } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import {
  ChevronRight,
  Heart,
  ListMusic,
  LogIn,
  LogOut,
  Settings,
  UserRound,
} from 'lucide-react-native';
import { Alert, Pressable, StyleSheet, Text, View } from 'react-native';
import { Screen } from '@/components/common/Screen';
import { clearAudioSession } from '@/services/audio/audioService';
import { useAuthStore } from '@/store/useAuthStore';
import { usePlayerStore } from '@/store/usePlayerStore';
import { colors, spacing } from '@/theme/tokens';

export default function ProfileScreen() {
  const { user, token, isHydrated, clearSession } = useAuthStore();
  const clearQueue = usePlayerStore((state) => state.clearQueue);
  const queryClient = useQueryClient();

  const handleSignOut = () => {
    Alert.alert('Sign out?', 'Your saved library stays in your account and will be available when you sign in again.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Sign out',
        style: 'destructive',
        onPress: () => {
          clearAudioSession();
          clearQueue();
          queryClient.removeQueries({ queryKey: ['library'] });
          void clearSession();
        },
      },
    ]);
  };

  return (
    <Screen>
      <Text style={styles.kicker}>YOUR ACCOUNT</Text>
      <Text style={styles.title}>Profile</Text>

      <View style={styles.profileCard}>
        <View style={styles.avatar}><UserRound color={colors.accent} size={27} /></View>
        <View style={styles.profileCopy}>
          <Text style={styles.name}>{user?.name || (token ? 'SONAE listener' : 'Welcome to SONAE')}</Text>
          <Text style={styles.email}>{user?.email || 'Sign in to sync your music'}</Text>
          <View style={styles.statusLine}>
            <View style={[styles.statusDot, token ? styles.statusDotActive : styles.statusDotGuest]} />
            <Text style={styles.statusText}>{!isHydrated ? 'Restoring session…' : token ? 'Signed in' : 'Guest session'}</Text>
          </View>
        </View>
      </View>

      <Text style={styles.sectionLabel}>YOUR SONAE</Text>
      <ProfileLink icon={<Heart size={18} color={colors.accent} />} title="Liked songs" subtitle="The tracks you have saved" onPress={() => router.push('/(tabs)/library')} />
      <ProfileLink icon={<ListMusic size={18} color={colors.accent} />} title="Your playlists" subtitle="Collections made by you" onPress={() => router.push('/(tabs)/library')} />
      <ProfileLink icon={<Settings size={18} color={colors.accent} />} title="Settings" subtitle="Playback preferences and app information" onPress={() => router.push('/settings' as Href)} />

      <Text style={[styles.sectionLabel, styles.accountLabel]}>ACCOUNT</Text>
      {token ? (
        <Pressable onPress={handleSignOut} style={styles.signOutRow} accessibilityRole="button">
          <LogOut size={18} color={colors.danger} />
          <View style={styles.linkCopy}><Text style={styles.signOutTitle}>Sign out</Text><Text style={styles.linkSubtitle}>End this session on this device</Text></View>
          <ChevronRight size={17} color={colors.textMuted} />
        </Pressable>
      ) : (
        <View style={styles.authCard}>
          <Text style={styles.authTitle}>Make SONAE yours.</Text>
          <Text style={styles.authBody}>Sign in to connect your playlists, likes and listening history across sessions.</Text>
          <Pressable onPress={() => router.push('/(auth)/login')} style={styles.primaryButton}>
            <LogIn size={16} color={colors.background} /><Text style={styles.primaryText}>Sign in</Text>
          </Pressable>
          <Pressable onPress={() => router.push('/(auth)/register')} style={styles.secondaryButton}>
            <Text style={styles.secondaryText}>Create an account</Text>
          </Pressable>
        </View>
      )}

      <View style={styles.footer}>
        <Text style={styles.footerBrand}>SONAE.</Text>
        <Text style={styles.footerText}>A personal soundspace</Text>
        <Text style={styles.footerVersion}>Version 1.0.0 · Built for music discovery</Text>
      </View>
    </Screen>
  );
}

function ProfileLink({ icon, title, subtitle, onPress }: { icon: ReactNode; title: string; subtitle: string; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} style={styles.linkRow} accessibilityRole="button">
      <View style={styles.linkIcon}>{icon}</View>
      <View style={styles.linkCopy}>
        <Text style={styles.linkTitle}>{title}</Text>
        <Text style={styles.linkSubtitle}>{subtitle}</Text>
      </View>
      <ChevronRight size={17} color={colors.textMuted} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  kicker: { color: colors.accent, fontSize: 10, fontWeight: '800', letterSpacing: 1.7 },
  title: { color: colors.text, fontSize: 32, fontWeight: '900', marginTop: 7, marginBottom: 24, letterSpacing: -0.8 },
  profileCard: { flexDirection: 'row', alignItems: 'center', backgroundColor: colors.surface, borderColor: colors.border, borderWidth: 1, padding: 17, gap: 14, marginBottom: 30 },
  avatar: { height: 56, width: 56, backgroundColor: colors.surfaceElevated, alignItems: 'center', justifyContent: 'center' },
  profileCopy: { flex: 1, gap: 4 },
  name: { color: colors.text, fontSize: 15, fontWeight: '800' },
  email: { color: colors.textMuted, fontSize: 11 },
  statusLine: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 5 },
  statusDot: { height: 6, width: 6 },
  statusDotActive: { backgroundColor: colors.accent },
  statusDotGuest: { backgroundColor: colors.textMuted },
  statusText: { color: colors.textSecondary, fontSize: 10, fontWeight: '700' },
  sectionLabel: { color: colors.textMuted, fontSize: 9, fontWeight: '900', letterSpacing: 1.5, marginBottom: 8 },
  linkRow: { minHeight: 70, flexDirection: 'row', alignItems: 'center', gap: 12, borderBottomWidth: 1, borderBottomColor: colors.border, paddingVertical: 10 },
  linkIcon: { height: 40, width: 40, backgroundColor: colors.surfaceElevated, alignItems: 'center', justifyContent: 'center' },
  linkCopy: { flex: 1, gap: 4 },
  linkTitle: { color: colors.text, fontSize: 13, fontWeight: '800' },
  linkSubtitle: { color: colors.textMuted, fontSize: 10 },
  accountLabel: { marginTop: 29 },
  signOutRow: { minHeight: 62, flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: colors.border },
  signOutTitle: { color: colors.danger, fontSize: 13, fontWeight: '800' },
  authCard: { padding: 19, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border },
  authTitle: { color: colors.text, fontSize: 19, fontWeight: '900' },
  authBody: { color: colors.textSecondary, fontSize: 12, lineHeight: 18, marginTop: 8, marginBottom: 18 },
  primaryButton: { height: 48, backgroundColor: colors.accent, alignItems: 'center', justifyContent: 'center', flexDirection: 'row', gap: 8 },
  primaryText: { color: colors.background, fontSize: 13, fontWeight: '900' },
  secondaryButton: { padding: 14, alignItems: 'center' },
  secondaryText: { color: colors.text, fontSize: 12, fontWeight: '800' },
  footer: { alignItems: 'center', paddingTop: 42, paddingBottom: spacing.xl },
  footerBrand: { color: colors.text, fontSize: 18, fontWeight: '900', letterSpacing: 2 },
  footerText: { color: colors.textSecondary, fontSize: 11, marginTop: 4 },
  footerVersion: { color: colors.textMuted, fontSize: 9, marginTop: 8 },
});
