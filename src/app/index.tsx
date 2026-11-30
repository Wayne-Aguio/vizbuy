import { useCallback, useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, TextInput, useWindowDimensions, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { SymbolView } from 'expo-symbols';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { VizBuyLogo } from '@/components/vizbuy-logo';
import { hasSupabaseConfig } from '@/lib/supabase';
import { clearPendingRoute, hasPendingRoute } from '@/lib/pending-route';
import { getProfile, recordLogin, signIn } from '@/services/backend';

type Role = 'customer' | 'seller' | 'admin';

const roleDetails: Record<Role, { label: string; icon: string; description: string }> = {
  customer: { label: 'Customer', icon: '✦', description: 'Visualize products and shop with confidence.' },
  seller: { label: 'Seller', icon: '▣', description: 'Manage listings and reach better-fit buyers.' },
  admin: { label: 'Admin', icon: '◆', description: 'Monitor accounts, products, and activity.' },
};

export default function HomeScreen() {
  const params = useLocalSearchParams<{ next?: string }>();
  const [role, setRole] = useState<Role>('customer');
  const [started, setStarted] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [authError, setAuthError] = useState('');
  const [isSigningIn, setIsSigningIn] = useState(false);
  const { width } = useWindowDimensions();
  const compact = width < 390;
  const selectedRole = roleDetails[role];

  useEffect(() => {
    if (params.next || hasPendingRoute()) {
      setStarted(true);
      clearPendingRoute();
    }
  }, [params.next]);

  useFocusEffect(useCallback(() => {
    if (hasPendingRoute()) {
      setStarted(true);
      clearPendingRoute();
    }
  }, []));

  async function handleContinue() {
    setAuthError('');
    if (!hasSupabaseConfig) {
      setAuthError('Backend is not connected. Add your Supabase values to the .env file.');
      return;
    }
    if (!email.trim() || !password) {
      setAuthError('Enter your email and password to continue.');
      return;
    }
    try {
      setIsSigningIn(true);
      await signIn(email.trim(), password);
      const profile = await getProfile();
      const actualRole = profile.role as Role;
      if (!['customer', 'seller', 'admin'].includes(actualRole)) {
        throw new Error('Your account role is not configured correctly. Please ask an administrator to update your profile.');
      }
      if (actualRole !== role) {
        const selectedLabel = roleDetails[role].label;
        const actualLabel = roleDetails[actualRole].label;
        throw new Error(`This account is registered as ${actualLabel}. Select ${actualLabel} to sign in, not ${selectedLabel}.`);
      }
      await recordLogin(actualRole);
      router.replace(actualRole === 'customer' ? '/customer' : actualRole === 'seller' ? '/seller' : '/admin');
    } catch (error) {
      setAuthError(error instanceof Error ? error.message : 'Unable to sign in. Check your account details.');
    } finally {
      setIsSigningIn(false);
    }
  }

  if (!started) {
    return (
      <ThemedView style={styles.screen}>
        <SafeAreaView style={styles.safeArea}>
          <View style={styles.getStartedPage}>
            <VizBuyLogo />
            <View style={styles.getStartedCopy}>
              <ThemedText style={styles.getStartedTitle}>See it clearly.{"\n"}Buy it wisely.</ThemedText>
              <ThemedText themeColor="textSecondary" style={styles.getStartedTagline}>
                Visualize before you buy, choose what fits, and make every purchase count.
              </ThemedText>
            </View>
            <Pressable onPress={() => setStarted(true)} style={({ pressed }) => [styles.primaryButton, styles.getStartedButton, pressed && styles.pressed]}>
              <ThemedText style={styles.primaryButtonText}>Get started</ThemedText>
              <ThemedText style={styles.buttonArrow}>→</ThemedText>
            </Pressable>
            <ThemedText themeColor="textSecondary" style={styles.getStartedFooter}>A clearer way to buy.</ThemedText>
          </View>
        </SafeAreaView>
      </ThemedView>
    );
  }

  return (
    <ThemedView style={styles.screen}>
      <SafeAreaView style={styles.safeArea}>
        <ScrollView contentContainerStyle={[styles.content, compact && styles.compactContent]} showsVerticalScrollIndicator={false}>
          <View style={styles.brandRow}><VizBuyLogo /></View>
          <ThemedText style={styles.overline}>SMARTER SHOPPING</ThemedText>
          <ThemedText type="title" style={[styles.heroTitle, compact && styles.compactHeroTitle]}>See it clearly.{"\n"}Buy it wisely.</ThemedText>
          <ThemedText themeColor="textSecondary" style={styles.heroSubtitle}>Visualize products, compare your options, and make purchases that fit your real life.</ThemedText>
          <ThemedText type="subtitle" style={styles.sectionTitle}>Choose your workspace</ThemedText>
          <View style={styles.rolesGrid}>
            {(Object.keys(roleDetails) as Role[]).map((item) => {
              const detail = roleDetails[item];
              const isSelected = role === item;
              return (
                <Pressable key={item} onPress={() => setRole(item)} style={[styles.roleCard, isSelected && styles.roleCardSelected]}>
                  <ThemedText style={[styles.roleIcon, isSelected && styles.roleIconSelected]}>{detail.icon}</ThemedText>
                  <ThemedText type="subtitle" style={styles.roleLabel}>{detail.label}</ThemedText>
                  <ThemedText themeColor="textSecondary" style={styles.roleDescription}>{detail.description}</ThemedText>
                </Pressable>
              );
            })}
          </View>
          <ThemedText style={styles.inputLabel}>Email or username</ThemedText>
          <TextInput value={email} onChangeText={setEmail} placeholder="you@example.com" placeholderTextColor="#8D8B88" style={styles.input} autoCapitalize="none" keyboardType="email-address" />
          <ThemedText style={styles.inputLabel}>Password</ThemedText>
          <View style={styles.passwordRow}><TextInput value={password} onChangeText={setPassword} placeholder="Enter your password" placeholderTextColor="#8D8B88" style={[styles.passwordInput, { borderWidth: 0, outlineStyle: 'none' } as never]} secureTextEntry={!showPassword} /><Pressable onPress={() => setShowPassword((visible) => !visible)} style={styles.showButton}><SymbolView tintColor="#6B1F2A" name={{ ios: showPassword ? 'eye.slash' : 'eye', android: showPassword ? 'visibility_off' : 'visibility', web: showPassword ? 'visibility_off' : 'visibility' }} size={20} /></Pressable></View>
          <Pressable onPress={() => router.push('/forgot-password')} style={styles.forgotButton}><ThemedText style={styles.forgotText}>Forgot password?</ThemedText></Pressable>
          <Pressable onPress={handleContinue} disabled={isSigningIn}
            style={({ pressed }) => [styles.primaryButton, pressed && styles.pressed]}>
             <ThemedText style={styles.primaryButtonText}>{isSigningIn ? 'Signing in...' : 'Sign in'}</ThemedText>
            <ThemedText style={styles.buttonArrow}>→</ThemedText>
          </Pressable>
          {(role === 'customer' || role === 'seller') && <Pressable onPress={() => router.push({ pathname: '/signup', params: { role } })} style={({ pressed }) => [styles.signupButton, pressed && styles.pressed]}><ThemedText style={styles.signupText}>Create {selectedRole.label.toLowerCase()} account</ThemedText></Pressable>}
          <ThemedText themeColor={authError ? undefined : 'textSecondary'} style={[styles.authMessage, authError && styles.authError]}>{authError || 'Sign in with your VizBuy account.'}</ThemedText>
        </ScrollView>
      </SafeAreaView>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#FFFFFF' }, safeArea: { flex: 1 },
  content: { padding: 24, paddingBottom: 40, gap: 12, maxWidth: 760, width: '100%', alignSelf: 'center' }, compactContent: { paddingHorizontal: 16 },
  getStartedPage: { flex: 1, padding: 24, alignItems: 'center', justifyContent: 'space-between', maxWidth: 760, width: '100%', alignSelf: 'center' }, getStartedCopy: { alignItems: 'center', maxWidth: 500, marginTop: 48 }, getStartedTitle: { color: '#4C121C', fontSize: 44, lineHeight: 48, fontWeight: '700', textAlign: 'center' }, getStartedTagline: { fontSize: 16, lineHeight: 24, textAlign: 'center', marginTop: 18 }, getStartedButton: { width: 220, maxWidth: '100%', paddingHorizontal: 20 }, getStartedFooter: { fontSize: 13, marginBottom: 8 },
  brandRow: { marginBottom: 28 }, overline: { color: '#6B1F2A', fontSize: 12, fontWeight: '800', letterSpacing: 1.5 }, heroTitle: { color: '#4C121C', fontSize: 42, lineHeight: 45, marginTop: 2 }, compactHeroTitle: { fontSize: 35, lineHeight: 38 }, heroSubtitle: { fontSize: 16, lineHeight: 24, maxWidth: 500, marginBottom: 18 },
  sectionTitle: { color: '#4C121C', fontSize: 22, lineHeight: 28, marginTop: 12, marginBottom: 2 }, rolesGrid: { flexDirection: 'row', gap: 10, flexWrap: 'wrap' }, roleCard: { flex: 1, minWidth: 145, padding: 16, borderRadius: 16, backgroundColor: '#F9F2F3', borderWidth: 1, borderColor: '#F9F2F3', gap: 7 }, roleCardSelected: { backgroundColor: '#EBDDE0', borderColor: '#6B1F2A' }, roleIcon: { color: '#6B1F2A', fontSize: 22, marginBottom: 4 }, roleIconSelected: { color: '#4C121C' }, roleLabel: { color: '#4C121C', fontSize: 18, lineHeight: 23 }, roleDescription: { fontSize: 12, lineHeight: 17 },
  inputLabel: { color: '#4C121C', fontSize: 13, fontWeight: '700', marginTop: 10, marginBottom: -6 }, input: { height: 52, borderRadius: 13, backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: '#EBDDE0', paddingHorizontal: 16, color: '#4C121C', fontSize: 15 }, passwordRow: { height: 52, flexDirection: 'row', alignItems: 'center', borderWidth: 1, borderColor: '#EBDDE0', borderRadius: 13, backgroundColor: '#FFFFFF' }, passwordInput: { flex: 1, height: 50, paddingHorizontal: 16, color: '#4C121C', fontSize: 15 }, showButton: { paddingHorizontal: 14, height: 50, justifyContent: 'center' }, showText: { color: '#6B1F2A', fontSize: 13, fontWeight: '800' }, forgotButton: { alignSelf: 'flex-end', paddingVertical: 6, paddingHorizontal: 2 }, forgotText: { color: '#6B1F2A', fontSize: 13, fontWeight: '800' }, primaryButton: { height: 50, borderRadius: 13, backgroundColor: '#6B1F2A', flexDirection: 'row', justifyContent: 'center', alignItems: 'center', marginTop: 8, gap: 8 }, primaryButtonText: { color: '#FFFFFF', fontSize: 14, fontWeight: '800' }, buttonArrow: { color: '#F9E9EC', fontSize: 19 }, signupButton: { height: 38, paddingHorizontal: 8, justifyContent: 'center', alignItems: 'center', alignSelf: 'center', marginTop: 0 }, signupText: { color: '#6B1F2A', fontSize: 13, fontWeight: '800' }, authMessage: { textAlign: 'center', fontSize: 12, lineHeight: 18, marginTop: 0 }, authError: { color: '#A12A3B' }, pressed: { opacity: 0.72 },
  topRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 18 }, title: { color: '#4C121C', fontSize: 32, lineHeight: 36, marginTop: 5 }, compactTitle: { fontSize: 28, lineHeight: 32 }, signOutButton: { paddingVertical: 8, paddingHorizontal: 12, borderRadius: 10, backgroundColor: '#F9F2F3' }, signOutText: { color: '#6B1F2A', fontWeight: '800' }, welcomeCard: { padding: 22, borderRadius: 22, gap: 8, backgroundColor: '#F9F2F3' }, welcomeIcon: { fontSize: 28, color: '#6B1F2A' }, cardDescription: { lineHeight: 21 }, actionCard: { minHeight: 72, padding: 16, borderRadius: 18, backgroundColor: '#FFFFFF', flexDirection: 'row', alignItems: 'center', gap: 14, borderWidth: 1, borderColor: '#EBDDE0' }, actionNumber: { width: 36, height: 36, borderRadius: 12, backgroundColor: '#F9F2F3', alignItems: 'center', justifyContent: 'center' }, actionNumberText: { color: '#6B1F2A', fontSize: 12, fontWeight: '800' }, actionText: { flex: 1, color: '#4C121C', fontSize: 15 }, arrow: { fontSize: 22 },
});
