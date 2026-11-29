import { Pressable, ScrollView, StyleSheet } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { products } from '@/data/products';

export default function ProductScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const product = products.find((item) => item.id === id) ?? products[0];
  return <ThemedView style={styles.screen}><SafeAreaView style={styles.safe}><ScrollView contentContainerStyle={styles.content}>
    <Pressable onPress={() => router.back()}><ThemedText style={styles.back}>← Back to products</ThemedText></Pressable>
    <ThemedView style={styles.visual}><ThemedText style={styles.visualIcon}>◌</ThemedText><ThemedText themeColor="textSecondary">Visualization preview</ThemedText></ThemedView>
    <ThemedText style={styles.category}>{product.category.toUpperCase()}</ThemedText><ThemedText type="title" style={styles.title}>{product.name}</ThemedText><ThemedText style={styles.price}>${product.price}</ThemedText>
    <ThemedText type="subtitle" style={styles.heading}>Should you buy this?</ThemedText><ThemedView style={styles.decision}><ThemedText style={styles.decisionTitle}>A considered choice</ThemedText><ThemedText themeColor="textSecondary">This item is designed for {product.useCase.toLowerCase()} and works well with {product.compatibility.toLowerCase()}. Add your existing items to get a more personal compatibility check.</ThemedText></ThemedView>
    <Pressable style={styles.primary}><ThemedText style={styles.primaryText}>Add to wishlist</ThemedText></Pressable><Pressable style={styles.secondary}><ThemedText style={styles.secondaryText}>Compare with another product</ThemedText></Pressable>
  </ScrollView></SafeAreaView></ThemedView>;
}
const styles = StyleSheet.create({ screen: { flex: 1, backgroundColor: '#F7F5F1' }, safe: { flex: 1 }, content: { padding: 24, gap: 14, maxWidth: 760, width: '100%', alignSelf: 'center' }, back: { color: '#B06B4F', fontWeight: '800', marginBottom: 6 }, visual: { height: 240, borderRadius: 24, backgroundColor: '#E2ECE7', justifyContent: 'center', alignItems: 'center', gap: 8 }, visualIcon: { color: '#2F6B5C', fontSize: 70, fontWeight: '200' }, category: { color: '#B06B4F', fontSize: 11, fontWeight: '800', letterSpacing: 1.4, marginTop: 8 }, title: { color: '#162E29', fontSize: 34, lineHeight: 38 }, price: { color: '#162E29', fontSize: 20, fontWeight: '800' }, heading: { color: '#162E29', marginTop: 14 }, decision: { backgroundColor: '#FFFFFF', borderRadius: 18, padding: 18, gap: 7, borderWidth: 1, borderColor: '#EEE9E1' }, decisionTitle: { color: '#2F6B5C', fontWeight: '800' }, primary: { height: 54, borderRadius: 16, backgroundColor: '#162E29', justifyContent: 'center', alignItems: 'center', marginTop: 8 }, primaryText: { color: '#FFFFFF', fontWeight: '800' }, secondary: { height: 54, borderRadius: 16, backgroundColor: '#EFEBE4', justifyContent: 'center', alignItems: 'center' }, secondaryText: { color: '#162E29', fontWeight: '800' }, });
