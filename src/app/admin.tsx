import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AdminNav } from '@/components/admin-nav';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { getAdminOverview, subscribeToAdminChanges, updateProductStatus, type AdminOverview } from '@/services/backend';

export default function AdminScreen() {
  const { width } = useWindowDimensions();
  const compact = width < 390;
  const [overview, setOverview] = useState<AdminOverview | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [updatingId, setUpdatingId] = useState('');

  const loadOverview = useCallback(() => {
    setLoading(true);
    setError('');
    getAdminOverview().then(setOverview).catch((loadError) => setError(loadError instanceof Error ? loadError.message : 'Unable to load the admin dashboard.')).finally(() => setLoading(false));
  }, []);

  useFocusEffect(useCallback(() => { loadOverview(); }, [loadOverview]));
  useEffect(() => subscribeToAdminChanges(() => loadOverview()), [loadOverview]);

  async function changeProductStatus(productId: string, status: 'approved' | 'rejected') {
    try {
      setUpdatingId(productId);
      await updateProductStatus(productId, status);
      setOverview((current) => current ? { ...current, products: current.products.map((product) => product.id === productId ? { ...product, status } : product) } : current);
    } catch (statusError) {
      setError(statusError instanceof Error ? statusError.message : 'Unable to update the product status.');
    } finally {
      setUpdatingId('');
    }
  }

  const customers = overview?.profiles.filter((profile) => profile.role === 'customer').length ?? 0;
  const sellers = overview?.profiles.filter((profile) => profile.role === 'seller').length ?? 0;
  const pendingProducts = overview?.products.filter((product) => product.status === 'pending') ?? [];
  const approvedProducts = overview?.products.filter((product) => product.status === 'approved').length ?? 0;

  return <ThemedView style={styles.screen}><SafeAreaView style={styles.safe}><View style={styles.page}><ScrollView style={styles.scroll} contentContainerStyle={styles.content}>
    <View style={styles.header}><View style={styles.headerCopy}><ThemedText style={styles.overline}>ADMIN CONSOLE</ThemedText><ThemedText type="title" style={[styles.title, compact && styles.compactTitle]}>Keep the marketplace clear.</ThemedText></View></View>
    {loading ? <View style={styles.state}><ActivityIndicator color="#6B1F2A" /><ThemedText themeColor="textSecondary">Loading live dashboard data...</ThemedText></View> : error ? <View style={styles.state}><ThemedText style={styles.error}>{error}</ThemedText><Pressable onPress={loadOverview}><ThemedText style={styles.retry}>Try again</ThemedText></Pressable></View> : overview ? <>
      <View style={styles.stats}><Stat value={String(customers)} label="Customers" /><Stat value={String(sellers)} label="Sellers" /><Stat value={String(overview.products.length)} label="Products" /></View>
      <View style={styles.refreshRow}><ThemedText themeColor="textSecondary" style={styles.updated}>Live Supabase data · {overview.loginRecords.length} recent logins</ThemedText><Pressable onPress={loadOverview}><ThemedText style={styles.refresh}>Refresh</ThemedText></Pressable></View>
      <View style={styles.quickGrid}><QuickAction title="Accounts" detail={`${customers + sellers} registered users`} onPress={() => router.replace('/admin/accounts')} /><QuickAction title="Listing analytics" detail={`${approvedProducts} approved products`} onPress={() => router.replace('/admin/analytics')} /><QuickAction title="Activity" detail={`${overview.activities.length} recent events`} onPress={() => router.replace('/admin/activity')} /></View>
      <ThemedText type="subtitle" style={styles.heading}>Products needing review</ThemedText>
      {pendingProducts.length === 0 ? <View style={styles.empty}><ThemedText style={styles.emptyTitle}>No pending products</ThemedText><ThemedText themeColor="textSecondary">New seller listings will appear here.</ThemedText></View> : pendingProducts.map((product) => <View key={product.id} style={styles.reviewCard}><View style={styles.reviewCopy}><ThemedText style={styles.cardTitle}>{product.name}</ThemedText><ThemedText themeColor="textSecondary">Submitted {formatTime(product.created_at)}</ThemedText></View><View style={styles.reviewActions}><Pressable disabled={updatingId === product.id} onPress={() => changeProductStatus(product.id, 'rejected')} style={styles.reject}><ThemedText style={styles.rejectText}>Reject</ThemedText></Pressable><Pressable disabled={updatingId === product.id} onPress={() => changeProductStatus(product.id, 'approved')} style={styles.approve}><ThemedText style={styles.approveText}>{updatingId === product.id ? '...' : 'Approve'}</ThemedText></Pressable></View></View>)}
    </> : null}
  </ScrollView><AdminNav active="overview" /></View></SafeAreaView></ThemedView>;
}

function Stat({ value, label }: { value: string; label: string }) { return <View style={[styles.stat, { alignItems: 'center' }]}><ThemedText style={[styles.statValue, { textAlign: 'center' }]}>{value}</ThemedText><ThemedText style={[styles.statLabel, { textAlign: 'center' }]}>{label}</ThemedText></View>; }
function QuickAction({ title, detail, onPress }: { title: string; detail: string; onPress: () => void }) { return <Pressable onPress={onPress} style={({ pressed }) => [styles.quickAction, pressed && styles.pressed]}><View style={styles.quickCopy}><ThemedText style={styles.quickTitle}>{title}</ThemedText><ThemedText themeColor="textSecondary" style={styles.quickDetail}>{detail}</ThemedText></View><ThemedText style={styles.arrow}>›</ThemedText></Pressable>; }
function formatTime(value: string) { return new Date(value).toLocaleString([], { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' }); }

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#FFFFFF' }, safe: { flex: 1 }, page: { flex: 1 }, scroll: { flex: 1 }, content: { padding: 18, gap: 10, maxWidth: 760, width: '100%', alignSelf: 'center', paddingBottom: 28 }, header: { paddingBottom: 2 }, headerCopy: { flex: 1 }, overline: { color: '#6B1F2A', fontSize: 11, fontWeight: '800', letterSpacing: 1.4 }, title: { color: '#4C121C', fontSize: 27, lineHeight: 31, marginTop: 4, maxWidth: 300 }, compactTitle: { fontSize: 24, lineHeight: 28 }, stats: { flexDirection: 'row', backgroundColor: '#F9F2F3', borderRadius: 16, padding: 14, borderWidth: 1, borderColor: '#EBDDE0' }, stat: { flex: 1, gap: 4 }, statValue: { color: '#4C121C', fontSize: 21, fontWeight: '800' }, statLabel: { color: '#8A646A', fontSize: 11 }, refreshRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 }, updated: { fontSize: 12, flex: 1 }, refresh: { color: '#6B1F2A', fontSize: 12, fontWeight: '800' }, quickGrid: { gap: 8, marginTop: 2 }, quickAction: { minHeight: 58, flexDirection: 'row', alignItems: 'center', borderWidth: 1, borderColor: '#EBDDE0', borderRadius: 14, paddingHorizontal: 13, paddingVertical: 10 }, quickCopy: { flex: 1, gap: 3 }, quickTitle: { color: '#4C121C', fontSize: 14, fontWeight: '800' }, quickDetail: { fontSize: 12 }, arrow: { color: '#6B1F2A', fontSize: 24, paddingLeft: 10 }, heading: { color: '#4C121C', marginTop: 6, fontSize: 17 }, reviewCard: { backgroundColor: '#FFFFFF', borderRadius: 14, borderWidth: 1, borderColor: '#EBDDE0', padding: 12, gap: 10 }, reviewCopy: { gap: 3 }, cardTitle: { color: '#4C121C', fontSize: 14, fontWeight: '800' }, reviewActions: { flexDirection: 'row', justifyContent: 'flex-end', gap: 8 }, reject: { height: 36, paddingHorizontal: 14, borderRadius: 10, justifyContent: 'center', alignItems: 'center', backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: '#D8AAB2' }, rejectText: { color: '#A12A3B', fontSize: 12, fontWeight: '800' }, approve: { height: 36, paddingHorizontal: 14, borderRadius: 10, justifyContent: 'center', alignItems: 'center', backgroundColor: '#6B1F2A' }, approveText: { color: '#FFFFFF', fontSize: 12, fontWeight: '800' }, empty: { backgroundColor: '#F9F2F3', borderRadius: 14, padding: 14, gap: 4 }, emptyTitle: { color: '#4C121C', fontWeight: '800' }, state: { minHeight: 280, justifyContent: 'center', alignItems: 'center', gap: 8 }, error: { color: '#A12A3B', textAlign: 'center' }, retry: { color: '#6B1F2A', fontWeight: '800' }, pressed: { opacity: 0.72 },
});
