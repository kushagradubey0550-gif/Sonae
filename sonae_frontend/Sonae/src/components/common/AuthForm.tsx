import { useState } from 'react';
import { Link, router } from 'expo-router';
import { ArrowLeft, LockKeyhole, Mail, UserRound } from 'lucide-react-native';
import { ActivityIndicator, Alert, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { Screen } from '@/components/common/Screen';
import { loginRequest, registerRequest } from '@/features/auth/authApi';
import { useAuthStore } from '@/store/useAuthStore';
import { colors } from '@/theme/tokens';

type AuthFormProps = { mode: 'login' | 'register' };

export function AuthForm({ mode }: AuthFormProps) {
  const isRegister = mode === 'register';
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const setSession = useAuthStore((state) => state.setSession);

  const submit = async () => {
    const cleanEmail = email.trim().toLowerCase();
    if (isRegister && !name.trim()) return Alert.alert('Name required', 'Enter your name to create an account.');
    if (!cleanEmail.includes('@')) return Alert.alert('Valid email required', 'Enter a valid email address.');
    if (password.length < 6) return Alert.alert('Password too short', 'Use at least 6 characters.');

    setBusy(true);
    try {
      if (isRegister) await registerRequest(name.trim(), cleanEmail, password);
      const result = await loginRequest(cleanEmail, password);
      if (!result.token) throw new Error('The server did not return an authentication token.');
      await setSession(result.token, {
        name: result.user?.name || name.trim() || undefined,
        email: result.user?.email || cleanEmail,
      });
      router.replace('/(tabs)');
    } catch (error) {
      Alert.alert(isRegister ? 'Could not create account' : 'Sign in failed', error instanceof Error ? error.message : 'Please try again.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <Screen contentContainerStyle={styles.screen}>
      <Pressable onPress={() => router.back()} style={styles.back}><ArrowLeft color={colors.text} size={20} /><Text style={styles.backText}>Back</Text></Pressable>
      <Text style={styles.brand}>SONAE<Text style={styles.dot}>.</Text></Text>
      <Text style={styles.title}>{isRegister ? 'Create your space.' : 'Welcome back.'}</Text>
      <Text style={styles.subtitle}>{isRegister ? 'A few details and your soundspace is ready.' : 'Sign in and get back to your music.'}</Text>

      {isRegister && (
        <View style={styles.field}>
          <UserRound size={18} color={colors.textMuted} />
          <TextInput value={name} onChangeText={setName} placeholder="Your name" placeholderTextColor={colors.textMuted} autoCapitalize="words" style={styles.input} />
        </View>
      )}
      <View style={styles.field}>
        <Mail size={18} color={colors.textMuted} />
        <TextInput value={email} onChangeText={setEmail} placeholder="Email address" placeholderTextColor={colors.textMuted} keyboardType="email-address" autoCapitalize="none" autoCorrect={false} style={styles.input} />
      </View>
      <View style={styles.field}>
        <LockKeyhole size={18} color={colors.textMuted} />
        <TextInput value={password} onChangeText={setPassword} placeholder="Password" placeholderTextColor={colors.textMuted} secureTextEntry autoCapitalize="none" style={styles.input} />
      </View>

      <Pressable onPress={submit} disabled={busy} style={[styles.submit, busy && { opacity: 0.7 }]}>
        {busy ? <ActivityIndicator color={colors.background} /> : <Text style={styles.submitText}>{isRegister ? 'Create account' : 'Sign in'}</Text>}
      </Pressable>

      <View style={styles.bottomLine}>
        <Text style={styles.bottomText}>{isRegister ? 'Already have an account?' : 'New to SONAE?'}</Text>
        <Link href={isRegister ? '/(auth)/login' : '/(auth)/register'} style={styles.link}>{isRegister ? 'Sign in' : 'Create account'}</Link>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  screen: { flexGrow: 1, paddingTop: 24 },
  back: { flexDirection: 'row', alignItems: 'center', gap: 7, marginBottom: 42 },
  backText: { color: colors.textSecondary, fontSize: 12 },
  brand: { color: colors.text, fontSize: 25, fontWeight: '900', letterSpacing: 2.5, marginBottom: 34 },
  dot: { color: colors.accent },
  title: { color: colors.text, fontSize: 31, fontWeight: '900', letterSpacing: -0.9 },
  subtitle: { color: colors.textSecondary, fontSize: 13, marginTop: 8, marginBottom: 29 },
  field: { flexDirection: 'row', alignItems: 'center', gap: 12, height: 54, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surface, borderRadius: 0, paddingHorizontal: 15, marginBottom: 12 },
  input: { flex: 1, color: colors.text, fontSize: 13 },
  submit: { height: 52, borderRadius: 0, backgroundColor: colors.accent, alignItems: 'center', justifyContent: 'center', marginTop: 12 },
  submitText: { color: colors.background, fontWeight: '900', fontSize: 13 },
  bottomLine: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 6, marginTop: 25 },
  bottomText: { color: colors.textMuted, fontSize: 11 },
  link: { color: colors.accent, fontWeight: '800', fontSize: 11 },
});
