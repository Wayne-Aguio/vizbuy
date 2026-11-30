import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useFocusEffect } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AdminNav } from '@/components/admin-nav';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { getAdminOverview, subscribeToAdminChanges, type AdminOverview } from '@/services/backend';

export default function AdminAnalyticsScreen() {
  const [overview, setOverview] = useState<AdminOverview | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const load = useCallback(() => { setLoading(true); setError(''); getAdminOverview().then(setOverview).catch((loadError) => setError(loadError instanceof Error ? loadError.message : 'Unable to load analytics.')).finally(() => setLoading(false)); }, []);
  useFocusEffect(useCallback(() => { load(); }, [load]));
  useEffect(() => subscribeToAdminChanges(() => load()), [load]);

  const sellers = overview?.profiles.filter((profile) => profile.role === 'seller') ?? [];
  const rows = sellers.map((seller) => ({ seller, count: overview?.products.filter((product) => product.seller_id === seller.id).length ?? 0 })).sort((a, b) => b.count - a.count);
  const highest = Math.max(1, ...rows.map((row) => row.count));
  const approved = overview?.products.filter((product) => product.status === 'approved').length ?? 0;
  const pending = overview?.products.filter((product) => product.status === 'pending').length ?? 0;
  const activeSellers = rows.filter((row) => row.count > 0).length;

  return <ThemedView style={styles.screen}><SafeAreaView style={styles.safe}><View style={styles.page}><ScrollView style={styles.scroll} contentContainerStyle={styles.content}><ThemedText style={styles.overline}>ADMIN CONSOLE</ThemedText><ThemedText type="title" style={styles.title}>Listing analytics</ThemedText><ThemedText themeColor="textSecondary" style={styles.subtitle}>See how sellers contribute products to the marketplace.</ThemedText>{loading ? <View style={styles.state}><ActivityIndicator color="#6B1F2A" /><ThemedText themeColor="textSecondary">Loading analytics...</ThemedText></View> : error ? <View style={styles.state}><ThemedText style={styles.error}>{error}</ThemedText><Pressable onPress={load}><ThemedText style={styles.retry}>Try again</ThemedText></Pressable></View> : <><View style={styles.stats}><Stat value={`${activeSellers}/${sellers.length}`} label="Sellers listing" /><Stat value={String(approved)} label="Approved" /><Stat value={String(pending)} label="Pending" /></View><ThemedText style={styles.sectionTitle}>Products per seller</ThemedText>{rows.length === 0 ? <View style={styles.empty}><ThemedText style={styles.emptyTitle}>No sellers registered</ThemedText><ThemedText themeColor="textSecondary">Seller listing activity will appear here.</ThemedText></View> : <View style={styles.analyticsCard}>{rows.map(({ seller, count }) => <View key={seller.id} style={styles.analyticsRow}><View style={styles.rowTop}><ThemedText style={styles.name}>{seller.full_name || seller.email || 'Unnamed seller'}</ThemedText><ThemedText style={styles.count}>{count} {count === 1 ? 'listing' : 'listings'}</ThemedText></View><View style={styles.track}><View style={[styles.fill, { width: `${(count / highest) * 100}%` }]} /></View></View>)}</View>}</>}</ScrollView><AdminNav active="analytics" /></View></SafeAreaView></ThemedView>;
}

function Stat({ value, label }: { value: string; label: string }) { return <View style={[styles.stat, { alignItems: 'center' }]}><ThemedText style={[styles.statValue, { textAlign: 'center' }]}>{value}</ThemedText><ThemedText style={[styles.statLabel, { textAlign: 'center' }]}>{label}</ThemedText></View>; }

const styles = StyleSheet.create({ screen: { flex: 1, backgroundColor: '#FFFFFF' }, safe: { flex: 1 }, page: { flex: 1 }, scroll: { flex: 1 }, content: { padding: 18, gap: 10, maxWidth: 760, width: '100%', alignSelf: 'center', paddingBottom: 28 }, overline: { color: '#6B1F2A', fontSize: 11, fontWeight: '800', letterSpacing: 1.4 }, title: { color: '#4C121C', fontSize: 28, lineHeight: 33 }, subtitle: { fontSize: 14, lineHeight: 20, marginBottom: 5 }, stats: { flexDirection: 'row', backgroundColor: '#F9F2F3', borderRadius: 16, padding: 14, borderWidth: 1, borderColor: '#EBDDE0' }, stat: { flex: 1, gap: 4 }, statValue: { color: '#4C121C', fontSize: 21, fontWeight: '800' }, statLabel: { color: '#8A646A', fontSize: 11 }, sectionTitle: { color: '#4C121C', fontSize: 17, fontWeight: '800', marginTop: 8 }, analyticsCard: { backgroundColor: '#FFFFFF', borderRadius: 14, borderWidth: 1, borderColor: '#EBDDE0', padding: 12, gap: 14 }, analyticsRow: { gap: 7 }, rowTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 }, name: { color: '#4C121C', fontSize: 14, fontWeight: '800', flex: 1 }, count: { color: '#6B1F2A', fontSize: 12, fontWeight: '800' }, track: { height: 7, borderRadius: 4, backgroundColor: '#F0E4E6', overflow: 'hidden' }, fill: { height: '100%', borderRadius: 4, backgroundColor: '#6B1F2A' }, empty: { backgroundColor: '#F9F2F3', borderRadius: 14, padding: 14, gap: 4 }, emptyTitle: { color: '#4C121C', fontWeight: '800' }, state: { minHeight: 300, alignItems: 'center', justifyContent: 'center', gap: 8 }, error: { color: '#A12A3B', textAlign: 'center' }, retry: { color: '#6B1F2A', fontWeight: '800' } });
