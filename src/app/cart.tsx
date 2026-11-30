import { useCallback, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { Image } from 'expo-image';
import { router, useFocusEffect } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { getCartItems, getCartTotal, hydrateCart, removeCartItem, removePersistedCartItem, type CartItem } from '@/services/cart';

export default function CartScreen() {
  const [items, setItems] = useState<CartItem[]>([]);
  const [total, setTotal] = useState(0);

  const refresh = useCallback(async () => {
    await hydrateCart();
    setItems(getCartItems());
    setTotal(getCartTotal());
  }, []);

  useFocusEffect(useCallback(() => { void refresh(); }, [refresh]));

  function removeItem(item: CartItem) {
    setItems(removeCartItem(item.productId, item.size));
    setTotal(getCartTotal());
    void removePersistedCartItem(item.productId, item.size);
  }

  return <ThemedView style={styles.screen}><SafeAreaView style={styles.safe}><ScrollView contentContainerStyle={styles.content}><Pressable onPress={() => router.back()}><ThemedText style={styles.back}>← Back</ThemedText></Pressable><ThemedText style={styles.overline}>YOUR CART</ThemedText><ThemedText type="title" style={styles.title}>Ready when you are.</ThemedText>{items.length === 0 ? <View style={styles.empty}><ThemedText style={styles.emptyIcon}>▢</ThemedText><ThemedText style={styles.emptyTitle}>Your cart is empty</ThemedText><ThemedText themeColor="textSecondary" style={styles.copy}>Choose a product and add it here before checkout.</ThemedText><Pressable onPress={() => router.replace('/products')} style={styles.primary}><ThemedText style={styles.primaryText}>Browse products</ThemedText></Pressable></View> : <>{items.map((item) => <View key={`${item.productId}-${item.size}`} style={styles.card}>{item.image ? <Image source={item.image} style={styles.image} contentFit="contain" /> : <View style={styles.imageFallback}><ThemedText style={styles.imageSymbol}>◈</ThemedText></View>}<View style={styles.info}><ThemedText style={styles.name}>{item.name}</ThemedText><ThemedText themeColor="textSecondary">Size: {item.size} · Qty: {item.quantity}</ThemedText><ThemedText style={styles.price}>₱{item.price * item.quantity}</ThemedText></View><Pressable onPress={() => removeItem(item)}><ThemedText style={styles.remove}>Remove</ThemedText></Pressable></View>)}<View style={styles.summary}><ThemedText style={styles.totalLabel}>Total</ThemedText><ThemedText style={styles.total}>₱{total}</ThemedText></View><Pressable onPress={() => router.push('/checkout')} style={styles.primary}><ThemedText style={styles.primaryText}>Proceed to checkout</ThemedText></Pressable></>}</ScrollView></SafeAreaView></ThemedView>;
}

const styles = StyleSheet.create({ screen: { flex: 1, backgroundColor: '#FFFFFF' }, safe: { flex: 1 }, content: { padding: 24, gap: 14, paddingBottom: 48, maxWidth: 700, width: '100%', alignSelf: 'center' }, back: { color: '#6B1F2A', fontWeight: '800', marginBottom: 8 }, overline: { color: '#6B1F2A', fontSize: 11, fontWeight: '800', letterSpacing: 1.4 }, title: { color: '#4C121C', fontSize: 32, lineHeight: 38 }, empty: { minHeight: 380, alignItems: 'center', justifyContent: 'center', gap: 10 }, emptyIcon: { color: '#6B1F2A', fontSize: 42 }, emptyTitle: { color: '#4C121C', fontSize: 20, fontWeight: '800' }, copy: { textAlign: 'center', maxWidth: 280, lineHeight: 21 }, card: { borderWidth: 1, borderColor: '#EBDDE0', borderRadius: 18, padding: 10, flexDirection: 'row', alignItems: 'center', gap: 10 }, image: { width: 70, height: 76, borderRadius: 12, backgroundColor: '#F9F2F3' }, imageFallback: { width: 70, height: 76, borderRadius: 12, backgroundColor: '#F9F2F3', alignItems: 'center', justifyContent: 'center' }, imageSymbol: { color: '#6B1F2A', fontSize: 26 }, info: { flex: 1, gap: 4 }, name: { color: '#4C121C', fontWeight: '800', fontSize: 15 }, price: { color: '#4C121C', fontWeight: '800' }, remove: { color: '#A12A3B', fontSize: 12, fontWeight: '800' }, summary: { borderTopWidth: 1, borderTopColor: '#EBDDE0', paddingTop: 16, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }, totalLabel: { color: '#4C121C', fontWeight: '800', fontSize: 17 }, total: { color: '#4C121C', fontWeight: '800', fontSize: 22 }, primary: { height: 54, borderRadius: 16, backgroundColor: '#6B1F2A', justifyContent: 'center', alignItems: 'center', marginTop: 4 }, primaryText: { color: '#FFFFFF', fontWeight: '800' } });
