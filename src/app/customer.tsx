import { Pressable, ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
import { router } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { products } from '@/data/products';

export default function CustomerScreen() {
  const { width } = useWindowDimensions();
  const compact = width < 390;
  return (
    <ThemedView style={styles.screen}>
      <SafeAreaView style={styles.safeArea}>
        <ScrollView contentContainerStyle={[styles.content, compact && styles.compactContent]}>
          <View style={styles.header}>
            <View style={styles.headerCopy}><ThemedText style={styles.overline}>CUSTOMER</ThemedText><ThemedText type="title" style={[styles.title, compact && styles.compactTitle]}>Make room for better buys.</ThemedText></View>
            <Pressable onPress={() => router.replace('/')}><ThemedText style={styles.exit}>Exit</ThemedText></Pressable>
          </View>
          <ThemedView style={styles.insightCard}><ThemedText style={styles.insightIcon}>✦</ThemedText><ThemedText type="subtitle">Think before you buy</ThemedText><ThemedText themeColor="textSecondary">Compare, visualize, and check if it fits your life before spending.</ThemedText></ThemedView>
          <View style={styles.toolRow}><Tool label="Compare" icon="↔" /><Tool label="Wishlist" icon="♡" /><Tool label="Budget" icon="$" /></View>
          <ThemedText type="subtitle" style={styles.sectionTitle}>Explore products</ThemedText>
          {products.map((product) => <Pressable key={product.id} onPress={() => router.push({ pathname: '/product/[id]', params: { id: product.id } })} style={styles.productCard}><View style={styles.productImage}><ThemedText style={styles.productEmoji}>{product.category === 'Furniture' ? '▰' : product.category === 'Clothing' ? '◇' : '◉'}</ThemedText></View><View style={styles.productInfo}><ThemedText style={styles.category}>{product.category.toUpperCase()}</ThemedText><ThemedText type="subtitle">{product.name}</ThemedText><ThemedText themeColor="textSecondary">{product.color} · {product.useCase}</ThemedText><ThemedText style={styles.price}>${product.price}</ThemedText></View><ThemedText style={styles.chevron}>›</ThemedText></Pressable>)}
        </ScrollView>
      </SafeAreaView>
    </ThemedView>
  );
}

function Tool({ label, icon }: { label: string; icon: string }) { return <Pressable style={styles.tool}><ThemedText style={styles.toolIcon}>{icon}</ThemedText><ThemedText style={styles.toolLabel}>{label}</ThemedText></Pressable>; }

const styles = StyleSheet.create({ screen: { flex: 1, backgroundColor: '#F7F5F1' }, safeArea: { flex: 1 }, content: { padding: 24, gap: 16, maxWidth: 760, width: '100%', alignSelf: 'center' }, compactContent: { paddingHorizontal: 16 }, header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' }, headerCopy: { flex: 1, paddingRight: 8 }, overline: { color: '#B06B4F', fontSize: 12, fontWeight: '800', letterSpacing: 1.4 }, title: { color: '#162E29', fontSize: 32, lineHeight: 36, marginTop: 5, maxWidth: 350 }, compactTitle: { fontSize: 27, lineHeight: 31 }, exit: { color: '#B06B4F', fontWeight: '800', padding: 8 }, insightCard: { backgroundColor: '#E2ECE7', padding: 20, borderRadius: 20, gap: 7 }, insightIcon: { color: '#2F6B5C', fontSize: 24 }, toolRow: { flexDirection: 'row', gap: 8 }, tool: { flex: 1, minWidth: 0, backgroundColor: '#FFFFFF', borderRadius: 16, padding: 12, gap: 8, borderWidth: 1, borderColor: '#EEE9E1' }, toolIcon: { color: '#B06B4F', fontSize: 20 }, toolLabel: { fontSize: 12, fontWeight: '700', color: '#162E29' }, sectionTitle: { color: '#162E29', marginTop: 8 }, productCard: { backgroundColor: '#FFFFFF', borderRadius: 20, padding: 12, flexDirection: 'row', alignItems: 'center', gap: 12, borderWidth: 1, borderColor: '#EEE9E1' }, productImage: { width: 76, height: 86, borderRadius: 14, backgroundColor: '#EFEBE4', alignItems: 'center', justifyContent: 'center' }, productEmoji: { color: '#2F6B5C', fontSize: 30 }, productInfo: { flex: 1, minWidth: 0, gap: 3 }, category: { color: '#B06B4F', fontSize: 10, fontWeight: '800', letterSpacing: 1 }, price: { color: '#162E29', fontWeight: '800', marginTop: 3 }, chevron: { color: '#8D8B88', fontSize: 28 }, });
