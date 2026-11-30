import { useCallback, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { Image } from 'expo-image';
import { router, useFocusEffect } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { CustomerNav } from '@/components/customer-nav';
import { getSavedProducts, removeFromWishlist } from '@/services/backend';

type SavedProduct = { id: string; name: string; category: string; price: number; color?: string; images?: string[] };

export default function SavedScreen() {
  const [products, setProducts] = useState<SavedProduct[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [removingId, setRemovingId] = useState('');

  const loadSaved = useCallback(() => {
    setLoading(true);
    setError('');
    getSavedProducts().then((items) => setProducts((items ?? []) as SavedProduct[])).catch((loadError) => setError(loadError instanceof Error ? loadError.message : 'Unable to load saved products.')).finally(() => setLoading(false));
  }, []);

  useFocusEffect(useCallback(() => { loadSaved(); }, [loadSaved]));

  async function removeSaved(productId: string) {
    try {
      setRemovingId(productId);
      await removeFromWishlist(productId);
      setProducts((current) => current.filter((product) => product.id !== productId));
    } catch (removeError) {
      setError(removeError instanceof Error ? removeError.message : 'Unable to remove this saved product.');
    } finally {
      setRemovingId('');
    }
  }

  return <ThemedView style={styles.screen}><SafeAreaView style={styles.safe}><View style={styles.page}><ScrollView contentContainerStyle={styles.content}><Pressable onPress={() => router.replace('/customer')}><ThemedText style={styles.back}>← Back to home</ThemedText></Pressable><ThemedText style={styles.overline}>YOUR COLLECTION</ThemedText><ThemedText type="title" style={styles.title}>Saved products</ThemedText>{loading ? <View style={styles.state}><ActivityIndicator color="#6B1F2A" /><ThemedText themeColor="textSecondary">Loading saved products...</ThemedText></View> : error ? <View style={styles.state}><ThemedText style={styles.error}>{error}</ThemedText><Pressable onPress={loadSaved}><ThemedText style={styles.retry}>Try again</ThemedText></Pressable></View> : products.length === 0 ? <View style={styles.empty}><ThemedText style={styles.icon}>♡</ThemedText><ThemedText style={styles.emptyTitle}>Nothing saved yet</ThemedText><ThemedText themeColor="textSecondary" style={styles.copy}>Save products you want to compare or revisit later.</ThemedText><Pressable onPress={() => router.replace('/products')} style={styles.browse}><ThemedText style={styles.browseText}>Browse products</ThemedText></Pressable></View> : products.map((product) => <View key={product.id} style={styles.card}><Pressable onPress={() => router.push({ pathname: '/product/[id]', params: { id: product.id } })} style={styles.cardMain}>{product.images?.[0] ? <Image source={product.images[0]} style={styles.image} contentFit="contain" /> : <View style={styles.imageFallback}><ThemedText style={styles.imageSymbol}>◈</ThemedText></View>}<View style={styles.info}><ThemedText style={styles.category}>{product.category.toUpperCase()}</ThemedText><ThemedText style={styles.name}>{product.name}</ThemedText><ThemedText themeColor="textSecondary">{product.color || 'Saved product'}</ThemedText><ThemedText style={styles.price}>₱{product.price}</ThemedText></View></Pressable><Pressable onPress={() => removeSaved(product.id)} disabled={removingId === product.id} style={styles.remove}><ThemedText style={styles.removeText}>{removingId === product.id ? '...' : 'Remove'}</ThemedText></Pressable></View>)}</ScrollView><CustomerNav active="saved" /></View></SafeAreaView></ThemedView>;
}

const styles = StyleSheet.create({ screen: { flex: 1, backgroundColor: '#FFFFFF' }, safe: { flex: 1 }, page: { flex: 1 }, content: { padding: 24, gap: 12, paddingBottom: 36, flexGrow: 1 }, back: { color: '#6B1F2A', fontWeight: '800', marginBottom: 12 }, overline: { color: '#6B1F2A', fontSize: 11, fontWeight: '800', letterSpacing: 1.4 }, title: { color: '#4C121C', fontSize: 32, lineHeight: 38 }, empty: { flex: 1, minHeight: 350, alignItems: 'center', justifyContent: 'center', gap: 10 }, icon: { color: '#6B1F2A', fontSize: 42 }, emptyTitle: { color: '#4C121C', fontSize: 20, fontWeight: '800' }, copy: { textAlign: 'center', maxWidth: 280, lineHeight: 21 }, browse: { height: 44, paddingHorizontal: 18, borderRadius: 13, backgroundColor: '#6B1F2A', justifyContent: 'center', marginTop: 8 }, browseText: { color: '#FFFFFF', fontWeight: '800' }, state: { minHeight: 280, alignItems: 'center', justifyContent: 'center', gap: 10 }, error: { color: '#A12A3B', textAlign: 'center' }, retry: { color: '#6B1F2A', fontWeight: '800' }, card: { borderWidth: 1, borderColor: '#EBDDE0', borderRadius: 18, padding: 10, backgroundColor: '#FFFFFF', gap: 8 }, cardMain: { flexDirection: 'row', alignItems: 'center', gap: 12 }, image: { width: 72, height: 78, borderRadius: 13, backgroundColor: '#F9F2F3' }, imageFallback: { width: 72, height: 78, borderRadius: 13, backgroundColor: '#F9F2F3', alignItems: 'center', justifyContent: 'center' }, imageSymbol: { color: '#6B1F2A', fontSize: 28 }, info: { flex: 1, gap: 3 }, category: { color: '#6B1F2A', fontSize: 10, fontWeight: '800', letterSpacing: 1 }, name: { color: '#4C121C', fontSize: 16, fontWeight: '800' }, price: { color: '#4C121C', fontWeight: '800' }, remove: { alignSelf: 'flex-end', paddingHorizontal: 8, paddingVertical: 4 }, removeText: { color: '#A12A3B', fontWeight: '800', fontSize: 12 } });
