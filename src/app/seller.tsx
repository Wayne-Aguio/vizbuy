import { useCallback, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { Image } from 'expo-image';
import { router, useFocusEffect } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { deleteProduct, getSellerMetrics, getSellerProducts } from '@/services/backend';
import { SellerNav } from '@/components/seller-nav';

type SellerProduct = { id: string; name: string; category: string; price: number; status: string; images?: string[] };
type SellerMetric = { product_id: string; view_count: number; save_count: number };

export default function SellerScreen() {
  const [products, setProducts] = useState<SellerProduct[]>([]);
  const [metrics, setMetrics] = useState<SellerMetric[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [deletingId, setDeletingId] = useState('');
  const [confirmingId, setConfirmingId] = useState('');

  const loadSellerData = useCallback(() => {
    setLoading(true);
    setError('');
    getSellerProducts()
      .then((items) => setProducts((items ?? []) as SellerProduct[]))
      .catch((loadError) => setError(loadError instanceof Error ? loadError.message : 'Unable to load your listings.'))
      .finally(() => setLoading(false));
    getSellerMetrics().then((items) => setMetrics((items ?? []) as SellerMetric[])).catch(() => setMetrics([]));
  }, []);

  useFocusEffect(useCallback(() => { loadSellerData(); }, [loadSellerData]));

  function confirmDelete(product: SellerProduct) {
    setConfirmingId(product.id);
  }

  async function removeProduct(productId: string) {
    try {
      setDeletingId(productId);
      setError('');
      await deleteProduct(productId);
      setProducts((current) => current.filter((product) => product.id !== productId));
      setMetrics((current) => current.filter((metric) => metric.product_id !== productId));
      setConfirmingId('');
    } catch (deleteError) {
      setError(deleteError instanceof Error ? deleteError.message : 'Unable to delete this product.');
    } finally {
      setDeletingId('');
    }
  }

  const totalViews = metrics.reduce((total, metric) => total + Number(metric.view_count || 0), 0);
  const totalSaves = metrics.reduce((total, metric) => total + Number(metric.save_count || 0), 0);

  return <ThemedView style={styles.screen}><SafeAreaView style={styles.safe}><View style={styles.page}><ScrollView style={{ flex: 1 }} contentContainerStyle={styles.content}>
    <View style={styles.header}><View style={styles.headerCopy}><ThemedText style={styles.overline}>SELLER PORTAL</ThemedText><ThemedText type="title" style={styles.title}>Help shoppers see the fit.</ThemedText></View><Pressable onPress={() => router.replace('/')}><ThemedText style={styles.exit}>Exit</ThemedText></Pressable></View>
    <View style={styles.metrics}><Metric value={String(products.length).padStart(2, '0')} label="Listings" /><Metric value={String(totalViews)} label="Views" /><Metric value={String(totalSaves)} label="Saves" /></View>
    <ThemedText type="subtitle" style={styles.heading}>Your product listings</ThemedText>
    {loading ? <View style={styles.state}><ActivityIndicator color="#6B1F2A" /><ThemedText themeColor="textSecondary">Loading your listings...</ThemedText></View> : error ? <ThemedText style={styles.error}>{error}</ThemedText> : products.length === 0 ? <View style={styles.empty}><ThemedText style={styles.emptyTitle}>No listings yet</ThemedText><ThemedText themeColor="textSecondary" style={styles.emptyCopy}>Add a product photo so customers can visualize it before buying.</ThemedText></View> : products.map((product) => <View key={product.id} style={styles.listing}>{product.images?.[0] ? <Image source={product.images[0]} style={styles.listingImage} contentFit="contain" /> : <View style={styles.listingIcon}><ThemedText style={styles.icon}>◈</ThemedText></View>}<View style={styles.listingInfo}><ThemedText style={styles.productName}>{product.name}</ThemedText><ThemedText themeColor="textSecondary">{product.category} · ₱{product.price}</ThemedText></View><View style={styles.listingActions}><ThemedText style={styles.status}>{product.status.toUpperCase()}</ThemedText>{confirmingId === product.id ? <View style={styles.confirmActions}><Pressable onPress={() => void removeProduct(product.id)} disabled={deletingId === product.id} style={styles.deleteButton}><ThemedText style={styles.deleteText}>{deletingId === product.id ? 'Deleting...' : 'Confirm'}</ThemedText></Pressable><Pressable onPress={() => setConfirmingId('')} disabled={deletingId === product.id} style={styles.cancelButton}><ThemedText style={styles.cancelText}>Cancel</ThemedText></Pressable></View> : <Pressable onPress={() => confirmDelete(product)} disabled={deletingId === product.id} style={styles.deleteButton}><ThemedText style={styles.deleteText}>Delete</ThemedText></Pressable>}</View></View>)}
    <Pressable onPress={() => router.push('/seller/add-product')} style={styles.primary}><ThemedText style={styles.primaryText}>+ Add a new product</ThemedText></Pressable>
  </ScrollView><SellerNav active="home" /></View></SafeAreaView></ThemedView>;
}

function Metric({ value, label }: { value: string; label: string }) { return <View style={styles.metric}><ThemedText style={styles.metricValue}>{value}</ThemedText><ThemedText themeColor="textSecondary" style={styles.metricLabel}>{label}</ThemedText></View>; }

const styles = StyleSheet.create({ screen: { flex: 1, backgroundColor: '#FFFFFF' }, safe: { flex: 1 }, page: { flex: 1 }, content: { padding: 24, gap: 16, paddingBottom: 28, maxWidth: 760, width: '100%', alignSelf: 'center', flexGrow: 1 }, header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' }, headerCopy: { flex: 1, alignItems: 'center', paddingRight: 0 }, overline: { color: '#6B1F2A', fontSize: 12, fontWeight: '800', letterSpacing: 1.4, textAlign: 'center' }, title: { color: '#4C121C', fontSize: 32, lineHeight: 36, marginTop: 5, maxWidth: 350, textAlign: 'center' }, exit: { color: '#6B1F2A', fontWeight: '800', padding: 8 }, metrics: { flexDirection: 'row', backgroundColor: '#F9F2F3', borderRadius: 20, padding: 18 }, metric: { flex: 1, gap: 4, alignItems: 'center' }, metricValue: { color: '#4C121C', fontSize: 25, fontWeight: '800' }, metricLabel: { fontSize: 12, textAlign: 'center' }, heading: { color: '#4C121C', marginTop: 8, textAlign: 'center' }, listing: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: '#FFFFFF', borderRadius: 18, padding: 12, borderWidth: 1, borderColor: '#EBDDE0' }, listingImage: { width: 48, height: 48, borderRadius: 13, backgroundColor: '#F9F2F3' }, listingIcon: { width: 48, height: 48, borderRadius: 13, backgroundColor: '#F9F2F3', justifyContent: 'center', alignItems: 'center' }, icon: { color: '#6B1F2A', fontSize: 24 }, listingInfo: { flex: 1, minWidth: 0, gap: 4 }, listingActions: { alignItems: 'flex-end', gap: 6 }, confirmActions: { flexDirection: 'row', gap: 5 }, productName: { color: '#4C121C', fontWeight: '800' }, status: { color: '#6B1F2A', fontSize: 10, fontWeight: '800', letterSpacing: 1 }, deleteButton: { minWidth: 54, height: 28, paddingHorizontal: 8, borderRadius: 8, borderWidth: 1, borderColor: '#D8AAB2', alignItems: 'center', justifyContent: 'center' }, deleteText: { color: '#A12A3B', fontSize: 10, fontWeight: '800' }, cancelButton: { minWidth: 54, height: 28, paddingHorizontal: 8, borderRadius: 8, backgroundColor: '#F9F2F3', alignItems: 'center', justifyContent: 'center' }, cancelText: { color: '#6B1F2A', fontSize: 10, fontWeight: '800' }, state: { minHeight: 100, justifyContent: 'center', alignItems: 'center', gap: 8 }, empty: { backgroundColor: '#F9F2F3', borderRadius: 18, padding: 18, gap: 6 }, emptyTitle: { color: '#4C121C', fontWeight: '800', fontSize: 17 }, emptyCopy: { lineHeight: 20 }, error: { color: '#A12A3B' }, primary: { height: 54, borderRadius: 16, backgroundColor: '#6B1F2A', justifyContent: 'center', alignItems: 'center', marginTop: 4 }, primaryText: { color: '#FFFFFF', fontWeight: '800' } });
