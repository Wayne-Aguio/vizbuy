import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, TextInput, useWindowDimensions, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { VizBuyLogo } from '@/components/vizbuy-logo';

type Role = 'customer' | 'seller' | 'admin';

const roleDetails: Record<Role, { label: string; icon: string; description: string }> = {
  customer: { label: 'Customer', icon: '✦', description: 'Visualize products and shop with confidence.' },
  seller: { label: 'Seller', icon: '▣', description: 'Manage listings and reach better-fit buyers.' },
  admin: { label: 'Admin', icon: '◆', description: 'Monitor accounts, products, and activity.' },
};

const dashboardContent: Record<Role, { eyebrow: string; title: string; cards: string[] }> = {
  customer: { eyebrow: 'CUSTOMER DASHBOARD', title: 'Shop with intention.', cards: ['Visualize a product', 'Compare before buying', 'Review your wishlist'] },
  seller: { eyebrow: 'SELLER DASHBOARD', title: 'Show products in context.', cards: ['Add a product listing', 'Upload usage guides', 'View product interest'] },
  admin: { eyebrow: 'ADMIN DASHBOARD', title: 'Keep VizBuy trustworthy.', cards: ['Review new accounts', 'Approve product listings', 'Monitor login activity'] },
};

export default function HomeScreen() {
  const [role, setRole] = useState<Role>('customer');
  const [signedIn, setSignedIn] = useState(false);
  const [started, setStarted] = useState(false);
  const { width } = useWindowDimensions();
  const compact = width < 390;
  const selectedRole = roleDetails[role];
  const dashboard = dashboardContent[role];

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

  if (signedIn) {
    return (
      <ThemedView style={styles.screen}>
        <SafeAreaView style={styles.safeArea}>
          <ScrollView contentContainerStyle={[styles.content, compact && styles.compactContent]} showsVerticalScrollIndicator={false}>
            <View style={styles.topRow}>
              <View>
                <ThemedText style={styles.overline}>{dashboard.eyebrow}</ThemedText>
                <ThemedText type="title" style={[styles.title, compact && styles.compactTitle]}>{dashboard.title}</ThemedText>
              </View>
              <Pressable onPress={() => setSignedIn(false)} style={styles.signOutButton}>
                <ThemedText style={styles.signOutText}>Exit</ThemedText>
              </Pressable>
            </View>
            <ThemedView type="backgroundElement" style={styles.welcomeCard}>
              <ThemedText style={styles.welcomeIcon}>{selectedRole.icon}</ThemedText>
              <ThemedText type="subtitle">Welcome back, {selectedRole.label}</ThemedText>
              <ThemedText themeColor="textSecondary" style={styles.cardDescription}>This is your protected role-based workspace.</ThemedText>
            </ThemedView>
            <ThemedText type="subtitle" style={styles.sectionTitle}>Quick actions</ThemedText>
            {dashboard.cards.map((card, index) => (
              <Pressable key={card} style={({ pressed }) => [styles.actionCard, pressed && styles.pressed]}>
                <View style={styles.actionNumber}><ThemedText style={styles.actionNumberText}>0{index + 1}</ThemedText></View>
                <ThemedText type="subtitle" style={styles.actionText}>{card}</ThemedText>
                <ThemedText themeColor="textSecondary" style={styles.arrow}>→</ThemedText>
              </Pressable>
            ))}
          </ScrollView>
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
          <TextInput placeholder="you@example.com" placeholderTextColor="#8D8B88" style={styles.input} autoCapitalize="none" />
          <ThemedText style={styles.inputLabel}>Password</ThemedText>
          <TextInput placeholder="Enter your password" placeholderTextColor="#8D8B88" style={styles.input} secureTextEntry />
          <Pressable
            onPress={() => {
              if (role === 'customer') router.replace('/customer');
              if (role === 'seller') router.replace('/seller');
              if (role === 'admin') router.replace('/admin');
            }}
            style={({ pressed }) => [styles.primaryButton, pressed && styles.pressed]}>
            <ThemedText style={styles.primaryButtonText}>Continue as {selectedRole.label}</ThemedText>
            <ThemedText style={styles.buttonArrow}>→</ThemedText>
          </Pressable>
          <ThemedText themeColor="textSecondary" style={styles.demoHint}>Demo mode: any credentials will open the selected dashboard.</ThemedText>
        </ScrollView>
      </SafeAreaView>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#FFFFFF' }, safeArea: { flex: 1 },
  content: { padding: 24, paddingBottom: 48, gap: 14, maxWidth: 760, width: '100%', alignSelf: 'center' }, compactContent: { paddingHorizontal: 16 },
  getStartedPage: { flex: 1, padding: 24, alignItems: 'center', justifyContent: 'space-between', maxWidth: 760, width: '100%', alignSelf: 'center' }, getStartedCopy: { alignItems: 'center', maxWidth: 500, marginTop: 48 }, getStartedTitle: { color: '#4C121C', fontSize: 44, lineHeight: 48, fontWeight: '700', textAlign: 'center' }, getStartedTagline: { fontSize: 16, lineHeight: 24, textAlign: 'center', marginTop: 18 }, getStartedButton: { width: 220, maxWidth: '100%', paddingHorizontal: 20 }, getStartedFooter: { fontSize: 13, marginBottom: 8 },
  brandRow: { marginBottom: 36 }, overline: { color: '#6B1F2A', fontSize: 12, fontWeight: '800', letterSpacing: 1.5 }, heroTitle: { color: '#4C121C', fontSize: 42, lineHeight: 45, marginTop: 2 }, compactHeroTitle: { fontSize: 35, lineHeight: 38 }, heroSubtitle: { fontSize: 16, lineHeight: 24, maxWidth: 500, marginBottom: 26 },
  sectionTitle: { color: '#4C121C', fontSize: 22, lineHeight: 28, marginTop: 12, marginBottom: 2 }, rolesGrid: { flexDirection: 'row', gap: 10, flexWrap: 'wrap' }, roleCard: { flex: 1, minWidth: 145, padding: 16, borderRadius: 16, backgroundColor: '#F9F2F3', borderWidth: 1, borderColor: '#F9F2F3', gap: 7 }, roleCardSelected: { backgroundColor: '#EBDDE0', borderColor: '#6B1F2A' }, roleIcon: { color: '#6B1F2A', fontSize: 22, marginBottom: 4 }, roleIconSelected: { color: '#4C121C' }, roleLabel: { color: '#4C121C', fontSize: 18, lineHeight: 23 }, roleDescription: { fontSize: 12, lineHeight: 17 },
  inputLabel: { color: '#4C121C', fontSize: 13, fontWeight: '700', marginTop: 10, marginBottom: -6 }, input: { height: 52, borderRadius: 13, backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: '#EBDDE0', paddingHorizontal: 16, color: '#4C121C', fontSize: 15 }, primaryButton: { height: 56, borderRadius: 16, backgroundColor: '#6B1F2A', flexDirection: 'row', justifyContent: 'center', alignItems: 'center', marginTop: 12, gap: 12 }, primaryButtonText: { color: '#FFFFFF', fontSize: 15, fontWeight: '800' }, buttonArrow: { color: '#F9E9EC', fontSize: 22 }, demoHint: { textAlign: 'center', fontSize: 12, marginTop: 2 }, pressed: { opacity: 0.72 },
  topRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 18 }, title: { color: '#4C121C', fontSize: 32, lineHeight: 36, marginTop: 5 }, compactTitle: { fontSize: 28, lineHeight: 32 }, signOutButton: { paddingVertical: 8, paddingHorizontal: 12, borderRadius: 10, backgroundColor: '#F9F2F3' }, signOutText: { color: '#6B1F2A', fontWeight: '800' }, welcomeCard: { padding: 22, borderRadius: 22, gap: 8, backgroundColor: '#F9F2F3' }, welcomeIcon: { fontSize: 28, color: '#6B1F2A' }, cardDescription: { lineHeight: 21 }, actionCard: { minHeight: 72, padding: 16, borderRadius: 18, backgroundColor: '#FFFFFF', flexDirection: 'row', alignItems: 'center', gap: 14, borderWidth: 1, borderColor: '#EBDDE0' }, actionNumber: { width: 36, height: 36, borderRadius: 12, backgroundColor: '#F9F2F3', alignItems: 'center', justifyContent: 'center' }, actionNumberText: { color: '#6B1F2A', fontSize: 12, fontWeight: '800' }, actionText: { flex: 1, color: '#4C121C', fontSize: 15 }, arrow: { fontSize: 22 },
});
