import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useFocusEffect } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AdminNav } from '@/components/admin-nav';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { getAdminOverview, subscribeToAdminChanges, type AdminOverview } from '@/services/backend';

export default function AdminAccountsScreen() {
  const [overview, setOverview] = useState<AdminOverview | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const load = useCallback(() => { setLoading(true); setError(''); getAdminOverview().then(setOverview).catch((loadError) => setError(loadError instanceof Error ? loadError.message : 'Unable to load accounts.')).finally(() => setLoading(false)); }, []);
  useFocusEffect(useCallback(() => { load(); }, [load]));
  useEffect(() => subscribeToAdminChanges(() => load()), [load]);

  return <ThemedView style={styles.screen}><SafeAreaView style={styles.safe}><View style={styles.page}><ScrollView style={styles.scroll} contentContainerStyle={styles.content}><ThemedText style={styles.overline}>ADMIN CONSOLE</ThemedText><ThemedText type="title" style={styles.title}>Accounts</ThemedText><ThemedText themeColor="textSecondary" style={styles.subtitle}>View registered customers and sellers.</ThemedText>{loading ? <View style={styles.state}><ActivityIndicator color="#6B1F2A" /><ThemedText themeColor="textSecondary">Loading accounts...</ThemedText></View> : error ? <View style={styles.state}><ThemedText style={styles.error}>{error}</ThemedText><Pressable onPress={load}><ThemedText style={styles.retry}>Try again</ThemedText></Pressable></View> : <View style={styles.list}>{overview?.profiles.map((profile) => <View key={profile.id} style={styles.row}><View style={styles.copy}><ThemedText style={styles.name}>{profile.full_name || 'Unnamed account'}</ThemedText><ThemedText themeColor="textSecondary" style={styles.email}>{profile.email || 'Email unavailable'} · Joined {formatTime(profile.created_at)}</ThemedText></View><ThemedText style={styles.role}>{profile.role.toUpperCase()}</ThemedText></View>)}</View>}</ScrollView><AdminNav active="accounts" /></View></SafeAreaView></ThemedView>;
}

function formatTime(value: string) { return new Date(value).toLocaleString([], { month: 'short', day: 'numeric', year: 'numeric' }); }

const styles = StyleSheet.create({ screen: { flex: 1, backgroundColor: '#FFFFFF' }, safe: { flex: 1 }, page: { flex: 1 }, scroll: { flex: 1 }, content: { padding: 18, gap: 10, maxWidth: 760, width: '100%', alignSelf: 'center', paddingBottom: 28 }, overline: { color: '#6B1F2A', fontSize: 11, fontWeight: '800', letterSpacing: 1.4 }, title: { color: '#4C121C', fontSize: 28, lineHeight: 33 }, subtitle: { fontSize: 14, lineHeight: 20, marginBottom: 5 }, list: { backgroundColor: '#FFFFFF', borderRadius: 14, borderWidth: 1, borderColor: '#EBDDE0', padding: 12, gap: 14 }, row: { flexDirection: 'row', alignItems: 'center', gap: 10 }, copy: { flex: 1, gap: 3 }, name: { color: '#4C121C', fontSize: 14, fontWeight: '800' }, email: { fontSize: 12, lineHeight: 17 }, role: { color: '#6B1F2A', fontSize: 10, fontWeight: '800', letterSpacing: 0.8 }, state: { minHeight: 300, alignItems: 'center', justifyContent: 'center', gap: 8 }, error: { color: '#A12A3B', textAlign: 'center' }, retry: { color: '#6B1F2A', fontWeight: '800' } });
