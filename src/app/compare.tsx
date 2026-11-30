import { useCallback, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { Image } from 'expo-image';
import { router, useFocusEffect } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { getCompareItems, hydrateCompare, removeCompareItem, removePersistedCompareItem, type CompareProduct } from '@/services/compare';

export default function CompareScreen() {
  const [products, setProducts] = useState<CompareProduct[]>([]);
  const refresh = useCallback(async () => {
    await hydrateCompare();
    setProducts(getCompareItems());
  }, []);
  useFocusEffect(useCallback(() => { void refresh(); }, [refresh]));

  function removeProduct(productId: string) {
    setProducts(removeCompareItem(productId));
    void removePersistedCompareItem(productId);
  }

  return <ThemedView style={styles.screen}><SafeAreaView style={styles.safe}><ScrollView contentContainerStyle={styles.content}><Pressable onPress={() => router.replace('/customer')}><ThemedText style={styles.back}>← Back to home</ThemedText></Pressable><ThemedText style={styles.overline}>COMPARE BEFORE BUYING</ThemedText><ThemedText type="title" style={styles.title}>Which one fits best?</ThemedText><ThemedText themeColor="textSecondary" style={styles.subtitle}>Compare up to three products before you decide.</ThemedText>{products.length === 0 ? <View style={styles.empty}><ThemedText style={styles.emptyIcon}>↔</ThemedText><ThemedText style={styles.emptyTitle}>Nothing to compare yet</ThemedText><ThemedText themeColor="textSecondary" style={styles.emptyCopy}>Open a product and tap Add to compare to start.</ThemedText><Pressable onPress={() => router.replace('/products')} style={styles.primary}><ThemedText style={styles.primaryText}>Browse products</ThemedText></Pressable></View> : <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.compareRow}>{products.map((product) => <View key={product.id} style={styles.card}>{product.images?.[0] ? <Image source={product.images[0]} style={styles.image} contentFit="contain" /> : <View style={styles.imageFallback}><ThemedText style={styles.imageSymbol}>◈</ThemedText></View>}<ThemedText style={styles.category}>{product.category.toUpperCase()}</ThemedText><ThemedText style={styles.name}>{product.name}</ThemedText><ThemedText style={styles.price}>₱{product.price}</ThemedText><Spec label="Color" value={product.color || '—'} /><Spec label="Sizes" value={product.sizes?.join(', ') || (product.category.toLowerCase().includes('cloth') ? 'XS–XL' : 'One size')} /><Spec label="Details" value={product.description || 'No details added'} /><Pressable onPress={() => removeProduct(product.id)} style={styles.remove}><ThemedText style={styles.removeText}>Remove</ThemedText></Pressable></View>)}</ScrollView>}</ScrollView></SafeAreaView></ThemedView>;
}

function Spec({ label, value }: { label: string; value: string }) { return <View style={styles.spec}><ThemedText style={styles.specLabel}>{label}</ThemedText><ThemedText themeColor="textSecondary" style={styles.specValue}>{value}</ThemedText></View>; }

const styles = StyleSheet.create({ screen: { flex: 1, backgroundColor: '#FFFFFF' }, safe: { flex: 1 }, content: { padding: 24, gap: 12, paddingBottom: 48, maxWidth: 900, width: '100%', alignSelf: 'center', flexGrow: 1 }, back: { color: '#6B1F2A', fontWeight: '800', marginBottom: 8 }, overline: { color: '#6B1F2A', fontSize: 11, fontWeight: '800', letterSpacing: 1.3 }, title: { color: '#4C121C', fontSize: 32, lineHeight: 38 }, subtitle: { fontSize: 14, lineHeight: 20 }, empty: { minHeight: 400, alignItems: 'center', justifyContent: 'center', gap: 10 }, emptyIcon: { color: '#6B1F2A', fontSize: 42 }, emptyTitle: { color: '#4C121C', fontSize: 20, fontWeight: '800' }, emptyCopy: { textAlign: 'center', maxWidth: 280, lineHeight: 21 }, primary: { height: 48, borderRadius: 13, backgroundColor: '#6B1F2A', paddingHorizontal: 20, justifyContent: 'center', marginTop: 8 }, primaryText: { color: '#FFFFFF', fontWeight: '800' }, compareRow: { gap: 10, paddingVertical: 8 }, card: { width: 220, borderRadius: 17, borderWidth: 1, borderColor: '#EBDDE0', backgroundColor: '#FFFFFF', padding: 12, gap: 8 }, image: { width: '100%', height: 130, borderRadius: 12, backgroundColor: '#F9F2F3' }, imageFallback: { width: '100%', height: 130, borderRadius: 12, backgroundColor: '#F9F2F3', alignItems: 'center', justifyContent: 'center' }, imageSymbol: { color: '#6B1F2A', fontSize: 32 }, category: { color: '#6B1F2A', fontSize: 10, fontWeight: '800', letterSpacing: 1 }, name: { color: '#4C121C', fontSize: 16, fontWeight: '800' }, price: { color: '#4C121C', fontSize: 17, fontWeight: '800' }, spec: { borderTopWidth: 1, borderTopColor: '#EBDDE0', paddingTop: 7, gap: 2 }, specLabel: { color: '#6B1F2A', fontSize: 10, fontWeight: '800', textTransform: 'uppercase' }, specValue: { fontSize: 13, lineHeight: 18 }, remove: { height: 36, borderRadius: 10, backgroundColor: '#F9F2F3', alignItems: 'center', justifyContent: 'center', marginTop: 4 }, removeText: { color: '#A12A3B', fontSize: 12, fontWeight: '800' } });
