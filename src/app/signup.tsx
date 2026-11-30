import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { SymbolView } from 'expo-symbols';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { VizBuyLogo } from '@/components/vizbuy-logo';
import { hasSupabaseConfig } from '@/lib/supabase';
import { recordLogin, signUp } from '@/services/backend';

type Role = 'customer' | 'seller';

export default function SignupScreen() {
  const params = useLocalSearchParams<{ role?: string }>();
  const [role, setRole] = useState<Role>(params.role === 'seller' ? 'seller' : 'customer');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [created, setCreated] = useState(false);

  async function createAccount() {
    setError(''); setMessage(''); setCreated(false);
    if (!hasSupabaseConfig) return setError('Backend is not connected. Add your Supabase values to the .env file.');
    if (!email.trim() || !password || !confirmPassword) return setError('Complete all fields to create your account.');
    if (password.length < 6) return setError('Password must contain at least 6 characters.');
    if (password !== confirmPassword) return setError('Passwords do not match.');
    try {
      setLoading(true);
      const result = await signUp(email.trim(), password, role);
      if (result.session) {
        await recordLogin(role);
        router.replace(role === 'customer' ? '/customer' : '/seller');
      } else {
        setCreated(true);
      }
    } catch (signupError) {
      setError(signupError instanceof Error ? signupError.message : 'Unable to create your account.');
    } finally { setLoading(false); }
  }

  return <ThemedView style={styles.screen}><SafeAreaView style={styles.safe}><ScrollView contentContainerStyle={styles.content}>
    <Pressable onPress={() => router.back()}><ThemedText style={styles.back}>← Back to sign in</ThemedText></Pressable>
    <VizBuyLogo />
    <ThemedText style={styles.overline}>CREATE YOUR ACCOUNT</ThemedText>
    <ThemedText type="title" style={styles.title}>Join VizBuy.</ThemedText>
    <ThemedText themeColor="textSecondary" style={styles.subtitle}>Choose your account type to get started.</ThemedText>
    {created ? <View style={styles.successCard}><ThemedText style={styles.successIcon}>✓</ThemedText><ThemedText type="subtitle" style={styles.successTitle}>Account created</ThemedText><ThemedText themeColor="textSecondary" style={styles.successCopy}>Check your email to confirm your account. Once confirmed, return to sign in.</ThemedText><Pressable onPress={() => router.replace('/')} style={({ pressed }) => [styles.primary, pressed && styles.pressed]}><ThemedText style={styles.primaryText}>Go to login</ThemedText><ThemedText style={styles.arrow}>→</ThemedText></Pressable></View> : <><View style={styles.roles}><RoleButton label="Customer" selected={role === 'customer'} onPress={() => setRole('customer')} /><RoleButton label="Seller" selected={role === 'seller'} onPress={() => setRole('seller')} /></View><ThemedText style={styles.label}>Email address</ThemedText><TextInput value={email} onChangeText={setEmail} placeholder="you@example.com" placeholderTextColor="#8D646A" style={styles.input} autoCapitalize="none" keyboardType="email-address" /><ThemedText style={styles.label}>Password</ThemedText><View style={styles.passwordRow}><TextInput value={password} onChangeText={setPassword} placeholder="At least 6 characters" placeholderTextColor="#8D646A" style={[styles.passwordInput, { borderWidth: 0, outlineStyle: 'none' } as never]} secureTextEntry={!showPassword} /><Pressable onPress={() => setShowPassword((visible) => !visible)} style={styles.showButton}><SymbolView tintColor="#6B1F2A" name={{ ios: showPassword ? 'eye.slash' : 'eye', android: showPassword ? 'visibility_off' : 'visibility', web: showPassword ? 'visibility_off' : 'visibility' }} size={20} /></Pressable></View><ThemedText style={styles.label}>Confirm password</ThemedText><View style={styles.passwordRow}><TextInput value={confirmPassword} onChangeText={setConfirmPassword} placeholder="Re-enter your password" placeholderTextColor="#8D646A" style={[styles.passwordInput, { borderWidth: 0, outlineStyle: 'none' } as never]} secureTextEntry={!showConfirmPassword} /><Pressable onPress={() => setShowConfirmPassword((visible) => !visible)} style={styles.showButton}><SymbolView tintColor="#6B1F2A" name={{ ios: showConfirmPassword ? 'eye.slash' : 'eye', android: showConfirmPassword ? 'visibility_off' : 'visibility', web: showConfirmPassword ? 'visibility_off' : 'visibility' }} size={20} /></Pressable></View>{Boolean(error || message) && <ThemedText style={[styles.message, error ? styles.error : styles.success]}>{error || message}</ThemedText>}<Pressable onPress={createAccount} disabled={loading} style={({ pressed }) => [styles.primary, pressed && styles.pressed]}><ThemedText style={styles.primaryText}>{loading ? 'Creating account...' : 'Create account'}</ThemedText><ThemedText style={styles.arrow}>→</ThemedText></Pressable></>}
  </ScrollView></SafeAreaView></ThemedView>;
}

function RoleButton({ label, selected, onPress }: { label: string; selected: boolean; onPress: () => void }) { return <Pressable onPress={onPress} style={[styles.roleButton, selected && styles.roleButtonSelected]}><ThemedText style={[styles.roleText, selected && styles.roleTextSelected]}>{label}</ThemedText></Pressable>; }

const styles = StyleSheet.create({ screen: { flex: 1, backgroundColor: '#FFFFFF' }, safe: { flex: 1 }, content: { padding: 24, paddingBottom: 48, gap: 12, maxWidth: 600, width: '100%', alignSelf: 'center' }, back: { color: '#6B1F2A', fontWeight: '800', marginBottom: 20 }, overline: { color: '#6B1F2A', fontSize: 12, fontWeight: '800', letterSpacing: 1.4, marginTop: 24 }, title: { color: '#4C121C', fontSize: 40, lineHeight: 44, marginTop: 2 }, subtitle: { fontSize: 16, lineHeight: 23 }, successCard: { marginTop: 28, backgroundColor: '#F9F2F3', borderRadius: 20, padding: 24, gap: 12, alignItems: 'center' }, successIcon: { width: 48, height: 48, borderRadius: 24, backgroundColor: '#6B1F2A', color: '#FFFFFF', fontSize: 26, lineHeight: 48, textAlign: 'center', fontWeight: '800' }, successTitle: { color: '#4C121C', fontSize: 25, lineHeight: 32 }, successCopy: { textAlign: 'center', lineHeight: 22 }, roles: { flexDirection: 'row', gap: 10, marginTop: 12 }, roleButton: { flex: 1, height: 48, borderRadius: 14, backgroundColor: '#F9F2F3', justifyContent: 'center', alignItems: 'center', borderWidth: 1, borderColor: '#F9F2F3' }, roleButtonSelected: { backgroundColor: '#EBDDE0', borderColor: '#6B1F2A' }, roleText: { color: '#8A646A', fontWeight: '800' }, roleTextSelected: { color: '#4C121C' }, label: { color: '#4C121C', fontSize: 13, fontWeight: '800', marginTop: 8, marginBottom: -4 }, input: { height: 52, borderRadius: 13, backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: '#EBDDE0', paddingHorizontal: 16, color: '#4C121C', fontSize: 15 }, passwordRow: { height: 52, flexDirection: 'row', alignItems: 'center', borderWidth: 1, borderColor: '#EBDDE0', borderRadius: 13, backgroundColor: '#FFFFFF' }, passwordInput: { flex: 1, height: 50, paddingHorizontal: 16, color: '#4C121C', fontSize: 15 }, showButton: { paddingHorizontal: 14, height: 50, justifyContent: 'center' }, showText: { color: '#6B1F2A', fontSize: 13, fontWeight: '800' }, message: { fontSize: 13, lineHeight: 19, marginTop: 4 }, error: { color: '#A12A3B' }, success: { color: '#2F6B5C' }, primary: { height: 56, borderRadius: 16, backgroundColor: '#6B1F2A', flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 12, marginTop: 12, width: '100%' }, primaryText: { color: '#FFFFFF', fontWeight: '800' }, arrow: { color: '#FFFFFF', fontSize: 21 }, pressed: { opacity: 0.72 } });
