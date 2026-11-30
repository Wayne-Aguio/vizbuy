import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, TextInput } from 'react-native';
import { router } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { VizBuyLogo } from '@/components/vizbuy-logo';
import { hasSupabaseConfig } from '@/lib/supabase';
import { resetPassword } from '@/services/backend';

export default function ForgotPasswordScreen() {
  const [email, setEmail] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function sendResetLink() {
    setMessage(''); setError('');
    if (!hasSupabaseConfig) return setError('Backend is not connected. Add your Supabase values to the .env file.');
    if (!email.trim()) return setError('Enter the email connected to your VizBuy account.');
    try {
      setLoading(true);
      await resetPassword(email.trim());
      setMessage('Password reset instructions have been sent to your email.');
    } catch (resetError) {
      setError(resetError instanceof Error ? resetError.message : 'Unable to send password reset instructions.');
    } finally { setLoading(false); }
  }

  return <ThemedView style={styles.screen}><SafeAreaView style={styles.safe}><ScrollView contentContainerStyle={styles.content}>
    <Pressable onPress={() => router.back()}><ThemedText style={styles.back}>← Back to sign in</ThemedText></Pressable>
    <VizBuyLogo />
    <ThemedText style={styles.overline}>ACCOUNT RECOVERY</ThemedText>
    <ThemedText type="title" style={styles.title}>Reset your password.</ThemedText>
    <ThemedText themeColor="textSecondary" style={styles.subtitle}>Enter your email and we’ll send you a secure password reset link.</ThemedText>
    <ThemedText style={styles.label}>Email address</ThemedText>
    <TextInput value={email} onChangeText={setEmail} placeholder="you@example.com" placeholderTextColor="#8D646A" style={styles.input} autoCapitalize="none" keyboardType="email-address" />
    {Boolean(error || message) && <ThemedText style={[styles.message, error ? styles.error : styles.success]}>{error || message}</ThemedText>}
    <Pressable onPress={sendResetLink} disabled={loading} style={({ pressed }) => [styles.primary, pressed && styles.pressed]}><ThemedText style={styles.primaryText}>{loading ? 'Sending...' : 'Send reset link'}</ThemedText><ThemedText style={styles.arrow}>→</ThemedText></Pressable>
  </ScrollView></SafeAreaView></ThemedView>;
}

const styles = StyleSheet.create({ screen: { flex: 1, backgroundColor: '#FFFFFF' }, safe: { flex: 1 }, content: { padding: 24, paddingBottom: 48, gap: 12, maxWidth: 600, width: '100%', alignSelf: 'center' }, back: { color: '#6B1F2A', fontWeight: '800', marginBottom: 20 }, overline: { color: '#6B1F2A', fontSize: 12, fontWeight: '800', letterSpacing: 1.4, marginTop: 30 }, title: { color: '#4C121C', fontSize: 38, lineHeight: 43, marginTop: 2 }, subtitle: { fontSize: 16, lineHeight: 24, marginBottom: 18 }, label: { color: '#4C121C', fontSize: 13, fontWeight: '800', marginTop: 8, marginBottom: -4 }, input: { height: 52, borderRadius: 13, backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: '#EBDDE0', paddingHorizontal: 16, color: '#4C121C', fontSize: 15 }, message: { fontSize: 13, lineHeight: 19, marginTop: 4 }, error: { color: '#A12A3B' }, success: { color: '#2F6B5C' }, primary: { height: 56, borderRadius: 16, backgroundColor: '#6B1F2A', flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 12, marginTop: 12 }, primaryText: { color: '#FFFFFF', fontWeight: '800' }, arrow: { color: '#FFFFFF', fontSize: 21 }, pressed: { opacity: 0.72 } });
