import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
import { Image } from 'expo-image';
import { router, useFocusEffect } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { VizBuyLogo } from '@/components/vizbuy-logo';
import { CustomerNav } from '@/components/customer-nav';
import { getBudgetSummary, getProducts, type BudgetSummary } from '@/services/backend';

type CustomerProduct = { id: string; name: string; category: string; price: number; stock_quantity: number; color?: string; seller_name?: string; useCase?: string; images?: string[] };

export default function CustomerScreen() {
  const { width } = useWindowDimensions();
  const compact = width < 390;
  const [products, setProducts] = useState<CustomerProduct[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [budgetSummary, setBudgetSummary] = useState<BudgetSummary | null>(null);
  const [budgetLoading, setBudgetLoading] = useState(true);

  useEffect(() => {
    getProducts().then((items) => setProducts((items ?? []) as CustomerProduct[])).catch((loadError) => setError(loadError instanceof Error ? loadError.message : 'Unable to load products.')).finally(() => setLoading(false));
  }, []);

  const loadBudget = useCallback(async () => {
    try {
      setBudgetLoading(true);
      setBudgetSummary(await getBudgetSummary());
    } catch {
      setBudgetSummary(null);
    } finally {
      setBudgetLoading(false);
    }
  }, []);

  useFocusEffect(useCallback(() => {
    void loadBudget();
  }, [loadBudget]));

  return (
    <ThemedView style={styles.screen}>
      <SafeAreaView style={styles.safe}>
        <View style={styles.page}>
        <ScrollView contentContainerStyle={[styles.content, compact && styles.compactContent]} showsVerticalScrollIndicator={false}>
          <View style={styles.header}>
            <VizBuyLogo />
          </View>

          <View style={styles.headingBlock}>
            <ThemedText style={styles.overline}>CUSTOMER HOME</ThemedText>
            <ThemedText style={[styles.title, compact && styles.compactTitle]}>Make room for better buys.</ThemedText>
            <ThemedText themeColor="textSecondary" style={styles.subtitle}>Visualize, compare, and decide with confidence.</ThemedText>
          </View>

          <View style={styles.toolsRow}><Tool icon="⌘" label="Visualize" onPress={() => router.push('/visualize')} /><Tool icon="↔" label="Compare" onPress={() => router.push('/compare')} /><Tool icon="♡" label="Wishlist" onPress={() => router.push('/saved')} /><Tool icon="▢" label="Cart" onPress={() => router.push('/cart')} /></View>

          <Pressable onPress={() => router.push('/budget')} style={({ pressed }) => [styles.budgetCard, pressed && styles.pressed]}>
            <View style={styles.budgetHeader}><ThemedText style={styles.budgetTitle}>Shopping budget</ThemedText><ThemedText style={styles.budgetLink}>Open budget →</ThemedText></View>
            {budgetLoading ? <ThemedText themeColor="textSecondary" style={styles.budgetText}>Updating your budget...</ThemedText> : budgetSummary?.budget ? <><ThemedText themeColor="textSecondary" style={styles.budgetText}>{peso(budgetSummary.spent)} purchased · {peso(budgetSummary.planned)} in cart</ThemedText><ThemedText style={[styles.budgetRemaining, budgetSummary.remaining < 0 && styles.budgetWarning]}>{budgetSummary.remaining < 0 ? `${peso(Math.abs(budgetSummary.remaining))} over budget` : `${peso(budgetSummary.remaining)} remaining`}</ThemedText></> : <ThemedText themeColor="textSecondary" style={styles.budgetText}>Set a budget to keep planned purchases practical.</ThemedText>}
          </Pressable>

          <View style={styles.sectionHeader}><ThemedText style={styles.sectionTitle}>Explore products</ThemedText><Pressable onPress={() => router.push('/products')}><ThemedText style={styles.seeAll}>See all</ThemedText></Pressable></View>
          {loading ? <View style={styles.stateBox}><ActivityIndicator color="#6B1F2A" /><ThemedText themeColor="textSecondary">Loading approved products...</ThemedText></View> : error ? <View style={styles.stateBox}><ThemedText style={styles.error}>{error}</ThemedText><Pressable onPress={() => router.replace('/customer')}><ThemedText style={styles.retry}>Try again</ThemedText></Pressable></View> : products.length === 0 ? <View style={styles.stateBox}><ThemedText style={styles.emptyIcon}>⌂</ThemedText><ThemedText style={styles.emptyTitle}>No approved products yet</ThemedText><ThemedText themeColor="textSecondary" style={styles.emptyCopy}>Seller products will appear here after admin approval.</ThemedText></View> : products.map((product) => <Pressable key={product.id} onPress={() => router.push({ pathname: '/product/[id]', params: { id: product.id } })} style={({ pressed }) => [styles.productCard, pressed && styles.pressed]}>
            {product.images?.[0] ? <Image source={product.images[0]} style={styles.productImage} contentFit="contain" /> : <View style={styles.productImage}><ThemedText style={styles.productSymbol}>{product.category === 'Furniture' ? '▰' : product.category === 'Clothing' ? '◇' : '◉'}</ThemedText></View>}
            <View style={styles.productInfo}><ThemedText style={styles.category}>{product.category.toUpperCase()}</ThemedText><ThemedText style={styles.productName}>{product.name}</ThemedText><ThemedText themeColor="textSecondary" style={styles.productMeta}>Sold by {product.seller_name || 'VizBuy seller'}</ThemedText><ThemedText themeColor="textSecondary" style={styles.productMeta}>{product.color || 'Product'} · {product.useCase || 'Explore details'}</ThemedText><ThemedText style={styles.price}>₱{product.price} · {product.stock_quantity > 0 ? `${product.stock_quantity} available` : 'Out of stock'}</ThemedText></View>
            <ThemedText style={styles.productArrow}>›</ThemedText>
          </Pressable>)}
        </ScrollView>
        <CustomerNav active="home" />
        </View>
      </SafeAreaView>
    </ThemedView>
  );
}

function peso(value: number) {
  return `₱${Math.max(0, value).toLocaleString('en-PH', { maximumFractionDigits: 2 })}`;
}

function Tool({ icon, label, onPress }: { icon: string; label: string; onPress?: () => void }) {
  return <Pressable onPress={onPress} style={({ pressed }) => [styles.tool, pressed && styles.pressed]}><ThemedText style={styles.toolIcon}>{icon}</ThemedText><ThemedText style={styles.toolLabel}>{label}</ThemedText></Pressable>;
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#FFFFFF' }, safe: { flex: 1 }, page: { flex: 1 },
  content: { padding: 24, paddingBottom: 48, gap: 16, maxWidth: 760, width: '100%', alignSelf: 'center' }, compactContent: { paddingHorizontal: 16 },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }, exit: { color: '#6B1F2A', fontSize: 13, fontWeight: '800', padding: 8 },
  headingBlock: { gap: 5, marginTop: 18 }, overline: { color: '#6B1F2A', fontSize: 11, fontWeight: '800', letterSpacing: 1.4 }, title: { color: '#4C121C', fontSize: 32, lineHeight: 37, fontWeight: '700', marginTop: 2 }, compactTitle: { fontSize: 28, lineHeight: 33 }, subtitle: { fontSize: 15, lineHeight: 22 },
  searchBox: { height: 50, borderRadius: 14, borderWidth: 1, borderColor: '#EBDDE0', flexDirection: 'row', alignItems: 'center', paddingHorizontal: 14, gap: 8, backgroundColor: '#FFFFFF' }, searchIcon: { color: '#6B1F2A', fontSize: 24 }, searchInput: { flex: 1, color: '#4C121C', fontSize: 15, outlineStyle: 'none' as never },
  insightCard: { backgroundColor: '#F9F2F3', borderRadius: 18, padding: 16, flexDirection: 'row', alignItems: 'center', gap: 12 }, insightIcon: { width: 36, height: 36, borderRadius: 12, backgroundColor: '#EBDDE0', alignItems: 'center', justifyContent: 'center' }, insightStar: { color: '#6B1F2A', fontSize: 19 }, insightCopy: { flex: 1, gap: 3 }, insightTitle: { color: '#4C121C', fontWeight: '800', fontSize: 15 }, insightText: { fontSize: 12, lineHeight: 17 }, chevron: { color: '#6B1F2A', fontSize: 25 },
  toolsRow: { flexDirection: 'row', gap: 10 }, tool: { flex: 1, minWidth: 0, backgroundColor: '#FFFFFF', borderRadius: 15, padding: 13, gap: 7, borderWidth: 1, borderColor: '#EBDDE0' }, toolIcon: { color: '#6B1F2A', fontSize: 20 }, toolLabel: { color: '#4C121C', fontSize: 12, fontWeight: '800' },
  budgetCard: { backgroundColor: '#F9F2F3', borderRadius: 16, padding: 15, gap: 6, borderWidth: 1, borderColor: '#EBDDE0' }, budgetHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 }, budgetTitle: { color: '#4C121C', fontSize: 15, fontWeight: '800' }, budgetLink: { color: '#6B1F2A', fontSize: 12, fontWeight: '800' }, budgetText: { fontSize: 12, lineHeight: 18 }, budgetRemaining: { color: '#2F6B5C', fontSize: 13, fontWeight: '800' }, budgetWarning: { color: '#A12A3B' },
  sectionHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 8 }, sectionTitle: { color: '#4C121C', fontSize: 21, fontWeight: '800' }, seeAll: { color: '#6B1F2A', fontSize: 13, fontWeight: '800' },
  stateBox: { minHeight: 180, borderRadius: 18, backgroundColor: '#F9F2F3', alignItems: 'center', justifyContent: 'center', padding: 24, gap: 8 }, emptyIcon: { color: '#6B1F2A', fontSize: 30 }, emptyTitle: { color: '#4C121C', fontWeight: '800', fontSize: 16 }, emptyCopy: { textAlign: 'center', lineHeight: 20, maxWidth: 260 }, error: { color: '#A12A3B', textAlign: 'center' }, retry: { color: '#6B1F2A', fontWeight: '800' }, productCard: { backgroundColor: '#FFFFFF', borderRadius: 18, padding: 10, flexDirection: 'row', alignItems: 'center', gap: 12, borderWidth: 1, borderColor: '#EBDDE0' }, productImage: { width: 72, height: 78, borderRadius: 13, backgroundColor: '#F9F2F3', alignItems: 'center', justifyContent: 'center' }, productSymbol: { color: '#6B1F2A', fontSize: 28 }, productInfo: { flex: 1, minWidth: 0, gap: 3 }, category: { color: '#6B1F2A', fontSize: 10, fontWeight: '800', letterSpacing: 1 }, productName: { color: '#4C121C', fontSize: 16, lineHeight: 21, fontWeight: '800' }, productMeta: { fontSize: 12, lineHeight: 17 }, price: { color: '#4C121C', fontSize: 14, fontWeight: '800', marginTop: 2 }, productArrow: { color: '#6B1F2A', fontSize: 26 }, pressed: { opacity: 0.72 },
});
