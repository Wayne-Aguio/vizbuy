import { useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { Image } from 'expo-image';
import { router, useLocalSearchParams } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { getAvailableStock, hasCompatibilityMatch } from '@/lib/business-rules';
import { getProduct, getProducts, isProductSaved, recordActivity, removeFromWishlist, saveToWishlist } from '@/services/backend';
import { addCartItem, persistCartItem } from '@/services/cart';
import { addCompareItem, canAddCompareItem, hydrateCompare, isCompared, persistCompareItem, removeCompareItem, removePersistedCompareItem } from '@/services/compare';

type Product = { id: string; name: string; category: string; price: number; stock_quantity: number; color?: string; seller_name?: string; description?: string; images?: string[]; sizes?: string[]; size_stock?: Record<string, number>; dimensions?: { text?: string }; compatibility?: { items?: string[] }; usage_guide?: string };

export default function ProductScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const [product, setProduct] = useState<Product | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [saved, setSaved] = useState(false);
  const [saving, setSaving] = useState(false);
  const [selectedSize, setSelectedSize] = useState('');
  const [cartMessage, setCartMessage] = useState('');
  const [compared, setCompared] = useState(false);
  const [purpose, setPurpose] = useState('');
  const [existingItem, setExistingItem] = useState('');
  const [needAssessment, setNeedAssessment] = useState('');
  const [compatibilityInput, setCompatibilityInput] = useState('');
  const [compatibilityResult, setCompatibilityResult] = useState('');
  const [recommendations, setRecommendations] = useState<Product[]>([]);

  useEffect(() => {
    if (!id) return;
    Promise.all([hydrateCompare().catch(() => undefined), getProduct(id)]).then(([, item]) => { const loadedProduct = item as Product | null; setProduct(loadedProduct); setCompared(loadedProduct ? isCompared(loadedProduct.id) : false); return isProductSaved(id).catch(() => false); }).then((savedState) => setSaved(savedState)).catch((loadError) => setError(loadError instanceof Error ? loadError.message : 'Unable to load this product.')).finally(() => setLoading(false));
  }, [id]);

  useEffect(() => {
    if (!id) return;
    getProducts().then((items) => setRecommendations((items as Product[]).filter((item) => item.id !== id).slice(0, 3))).catch(() => undefined);
  }, [id]);

  useEffect(() => {
    if (product && product.stock_quantity <= 0) setSelectedSize('');
  }, [product?.stock_quantity]);

  function assessNeed() {
    if (!purpose.trim() && !existingItem.trim()) {
      setNeedAssessment('Add your purpose or an item you already own so VizBuy can help you decide.');
      return;
    }
    const productWords = `${product?.name ?? ''} ${product?.category ?? ''}`.toLowerCase();
    const existingWords = existingItem.toLowerCase();
    if (existingWords && (existingWords.includes(product?.category.toLowerCase() ?? '') || productWords.includes(existingWords))) {
      setNeedAssessment('This may overlap with something you already own. Compare its use and condition before buying.');
      return;
    }
    if (purpose.trim()) setNeedAssessment(`Check whether ${product?.name ?? 'this product'} clearly solves your stated need: “${purpose.trim()}”.`);
    else setNeedAssessment('No obvious duplicate found. Review the size, compatibility, and usage details before deciding.');
  }

  function checkCompatibility() {
    const query = compatibilityInput.trim().toLowerCase();
    if (!query) {
      setCompatibilityResult('Enter an item, device, furniture piece, or accessory to check.');
      return;
    }
    const supportedItems = product?.compatibility?.items ?? [];
    if (supportedItems.length === 0) {
      setCompatibilityResult('The seller has not provided compatibility details for this product yet.');
      return;
    }
    const matches = supportedItems.filter((item) => hasCompatibilityMatch(query, [item]));
    setCompatibilityResult(matches.length ? `Likely compatible. Seller details include: ${matches.join(', ')}.` : `No match found in the seller's compatibility details. Review the listed requirements before buying.`);
  }

  async function toggleSaved() {
    if (!id) return;
    try {
      setSaving(true);
      if (saved) await removeFromWishlist(id);
      else await saveToWishlist(id);
      setSaved((current) => !current);
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : 'Unable to update saved products.');
    } finally {
      setSaving(false);
    }
  }

  function addSelectedProduct() {
    if (!product) return false;
    if (product.stock_quantity <= 0) {
      setCartMessage('This product is currently out of stock.');
      return false;
    }
    const clothing = product.category.toLowerCase().includes('cloth');
    if (clothing && !selectedSize) {
      setCartMessage('Please choose a size first.');
      return false;
    }
    const size = selectedSize || 'One size';
    if (getAvailableForSize(product, size) <= 0) {
      setCartMessage(`Size ${size} is sold out.`);
      return false;
    }
    const item = { productId: product.id, name: product.name, category: product.category, price: product.price, size, image: product.images?.[0] };
    const updatedCart = addCartItem(item);
    const persistedItem = updatedCart.find((cartItem) => cartItem.productId === item.productId && cartItem.size === item.size);
    if (persistedItem) void persistCartItem(persistedItem).catch(() => setCartMessage('Added locally. Sign in again to sync this cart item.'));
    void recordActivity('Added a product to cart', 'product', product.id, { size });
    setCartMessage(`${product.name} was added to your cart.`);
    return true;
  }

  function buySelectedProduct() {
    if (addSelectedProduct()) router.push('/cart');
  }

  function toggleCompare() {
    if (!product) return;
    if (compared) {
      setCompared(false);
      removeCompareItem(product.id);
      void removePersistedCompareItem(product.id);
      void recordActivity('Removed a product from comparison', 'product', product.id);
      return;
    }
    if (!canAddCompareItem(product.id)) {
      setCartMessage('You can compare up to 3 products. Remove one before adding another.');
      return;
    }
    addCompareItem(product);
    void persistCompareItem(product.id).catch(() => setCartMessage('Added locally. Sign in again to sync comparison.'));
    setCompared(true);
    void recordActivity('Added a product to comparison', 'product', product.id);
  }

  return <ThemedView style={styles.screen}><SafeAreaView style={styles.safe}><ScrollView contentContainerStyle={styles.content}>
    <Pressable onPress={() => router.back()}><ThemedText style={styles.back}>← Back to products</ThemedText></Pressable>
    {loading ? <View style={styles.state}><ActivityIndicator color="#6B1F2A" /></View> : error ? <ThemedText style={styles.error}>{error}</ThemedText> : !product ? <View style={styles.state}><ThemedText style={styles.emptyTitle}>Product not found</ThemedText></View> : <>
      <View style={styles.visual}>{product.images?.[0] ? <Image source={product.images[0]} style={styles.productImage} contentFit="contain" /> : <><ThemedText style={styles.visualIcon}>◌</ThemedText><ThemedText themeColor="textSecondary">No product image yet</ThemedText></>}</View>
      <ThemedText style={styles.category}>{product.category.toUpperCase()}</ThemedText><ThemedText type="title" style={styles.title}>{product.name}</ThemedText><ThemedText themeColor="textSecondary">Sold by {product.seller_name || 'VizBuy seller'}</ThemedText><ThemedText style={styles.price}>₱{product.price}</ThemedText><ThemedText style={product.stock_quantity > 0 ? { color: '#2F6B5C', fontSize: 12, fontWeight: '800' } : { color: '#A12A3B', fontSize: 12, fontWeight: '800' }}>{product.stock_quantity > 0 ? `${product.stock_quantity} available` : 'Out of stock'}</ThemedText>
      <ThemedText type="subtitle" style={styles.heading}>Product details</ThemedText><ThemedView style={styles.decision}><View style={styles.detailRow}><ThemedText style={styles.detailLabel}>Description</ThemedText><ThemedText themeColor="textSecondary" style={styles.detailValue}>{product.description || 'Review the product before deciding.'}</ThemedText></View>{product.color ? <View style={styles.detailRow}><ThemedText style={styles.detailLabel}>Color or finish</ThemedText><ThemedText themeColor="textSecondary" style={styles.detailValue}>{product.color}</ThemedText></View> : null}{product.dimensions?.text ? <View style={styles.detailRow}><ThemedText style={styles.detailLabel}>Size or dimensions</ThemedText><ThemedText themeColor="textSecondary" style={styles.detailValue}>{product.dimensions.text}</ThemedText></View> : null}{product.compatibility?.items?.length ? <View style={styles.detailRow}><ThemedText style={styles.detailLabel}>Compatible with</ThemedText><ThemedText themeColor="textSecondary" style={styles.detailValue}>{product.compatibility.items.join(', ')}</ThemedText></View> : null}{product.usage_guide ? <View style={styles.detailRow}><ThemedText style={styles.detailLabel}>How to use it</ThemedText><ThemedText themeColor="textSecondary" style={styles.detailValue}>{product.usage_guide}</ThemedText></View> : null}</ThemedView>
      <ThemedText type="subtitle" style={styles.heading}>Compatibility check</ThemedText><ThemedView style={styles.compatibilityCard}><ThemedText themeColor="textSecondary" style={styles.needIntro}>Check this product against something you already own.</ThemedText><TextInput value={compatibilityInput} onChangeText={setCompatibilityInput} placeholder="e.g. Android phone, sofa, laptop" placeholderTextColor="#8A646A" style={styles.needInput} /><Pressable onPress={checkCompatibility} style={styles.assessButton}><ThemedText style={styles.assessText}>Check compatibility</ThemedText></Pressable>{compatibilityResult ? <ThemedText style={styles.assessment}>{compatibilityResult}</ThemedText> : null}</ThemedView>
      <ThemedText type="subtitle" style={styles.heading}>Available sizes</ThemedText><View style={styles.sizes}>{(product.sizes?.length ? product.sizes : product.category.toLowerCase().includes('cloth') ? ['XS', 'S', 'M', 'L', 'XL'] : ['One size']).map((size) => { const available = getAvailableForSize(product, size); const unavailable = available <= 0; return <Pressable key={size} disabled={unavailable} onPress={() => { if (!unavailable) setSelectedSize(size); }} style={[styles.sizeChip, selectedSize === size && !unavailable && styles.sizeChipSelected, unavailable && { opacity: 0.45 }]}><ThemedText style={[styles.sizeText, selectedSize === size && !unavailable && styles.sizeTextSelected]}>{size}{product.size_stock && Object.keys(product.size_stock).length ? ` · ${available}` : ''}</ThemedText></Pressable>; })}</View>{product.stock_quantity <= 0 ? <ThemedText style={styles.cartMessage}>Sold out</ThemedText> : cartMessage ? <ThemedText style={styles.cartMessage}>{cartMessage}</ThemedText> : null}
      <ThemedText type="subtitle" style={styles.heading}>Do I need this?</ThemedText><ThemedView style={styles.needCard}><ThemedText themeColor="textSecondary" style={styles.needIntro}>Think about your purpose and what you already own before purchasing.</ThemedText><TextInput value={purpose} onChangeText={setPurpose} placeholder="What do you need it for?" placeholderTextColor="#8A646A" style={styles.needInput} /><TextInput value={existingItem} onChangeText={setExistingItem} placeholder="What do you already own?" placeholderTextColor="#8A646A" style={styles.needInput} /><Pressable onPress={assessNeed} style={styles.assessButton}><ThemedText style={styles.assessText}>Check my need</ThemedText></Pressable>{needAssessment ? <ThemedText style={styles.assessment}>{needAssessment}</ThemedText> : null}</ThemedView>
      <View style={styles.actionRow}><Pressable disabled={product.stock_quantity <= 0} onPress={addSelectedProduct} style={[styles.cartButton, styles.actionButton, product.stock_quantity <= 0 && { opacity: 0.5 }]}><ThemedText style={styles.primaryText}>Add to cart</ThemedText></Pressable><Pressable disabled={product.stock_quantity <= 0} onPress={buySelectedProduct} style={[styles.buyButton, styles.actionButton, product.stock_quantity <= 0 && { opacity: 0.5 }]}><ThemedText style={styles.buyText}>Buy now</ThemedText></Pressable></View><Pressable onPress={() => router.push('/visualize')} style={styles.primary}><ThemedText style={styles.primaryText}>Visualize this product</ThemedText></Pressable><View style={styles.secondaryRow}><Pressable onPress={toggleCompare} style={[styles.secondary, styles.secondaryHalf]}><ThemedText style={styles.secondaryText}>{compared ? '✓ Comparing' : '↔ Add to compare'}</ThemedText></Pressable><Pressable onPress={toggleSaved} disabled={saving} style={[styles.secondary, styles.secondaryHalf]}><ThemedText style={styles.secondaryText}>{saving ? 'Updating...' : saved ? '♥ Saved' : '♡ Save'}</ThemedText></Pressable></View>
      {recommendations.length > 0 ? <><ThemedText type="subtitle" style={styles.heading}>You may also consider</ThemedText><View style={styles.recommendations}>{recommendations.map((item) => <Pressable key={item.id} onPress={() => router.push({ pathname: '/product/[id]', params: { id: item.id } })} style={styles.recommendation}><View style={styles.recommendationCopy}><ThemedText style={styles.recommendationName}>{item.name}</ThemedText><ThemedText themeColor="textSecondary">{item.category} · ₱{item.price}</ThemedText></View><ThemedText style={styles.recommendationArrow}>›</ThemedText></Pressable>)}</View></> : null}
    </>}
  </ScrollView></SafeAreaView></ThemedView>;
}

function getAvailableForSize(product: Product, size: string) {
  return getAvailableStock(product.stock_quantity, product.size_stock, size);
}

const styles = StyleSheet.create({ screen: { flex: 1, backgroundColor: '#FFFFFF' }, safe: { flex: 1 }, content: { padding: 18, gap: 10, maxWidth: 700, width: '100%', alignSelf: 'center' }, back: { color: '#6B1F2A', fontWeight: '800', marginBottom: 2 }, visual: { height: 190, borderRadius: 18, backgroundColor: '#F9F2F3', justifyContent: 'center', alignItems: 'center', gap: 6, overflow: 'hidden' }, productImage: { width: '100%', height: '100%' }, visualIcon: { color: '#6B1F2A', fontSize: 54, fontWeight: '200' }, category: { color: '#6B1F2A', fontSize: 10, fontWeight: '800', letterSpacing: 1.2, marginTop: 4 }, title: { color: '#4C121C', fontSize: 28, lineHeight: 32 }, price: { color: '#4C121C', fontSize: 18, fontWeight: '800' }, heading: { color: '#4C121C', marginTop: 8, fontSize: 19 }, decision: { backgroundColor: '#F9F2F3', borderRadius: 14, padding: 14, gap: 10, borderWidth: 1, borderColor: '#EBDDE0' }, detailRow: { gap: 3 }, detailLabel: { color: '#6B1F2A', fontSize: 11, fontWeight: '800', letterSpacing: 0.7, textTransform: 'uppercase' }, detailValue: { fontSize: 14, lineHeight: 20 }, compatibilityCard: { backgroundColor: '#FFF8F9', borderRadius: 14, padding: 14, gap: 9, borderWidth: 1, borderColor: '#EBDDE0' }, needCard: { backgroundColor: '#FFF8F9', borderRadius: 14, padding: 14, gap: 9, borderWidth: 1, borderColor: '#EBDDE0' }, needIntro: { fontSize: 13, lineHeight: 19 }, needInput: { height: 44, borderRadius: 11, borderWidth: 1, borderColor: '#EBDDE0', paddingHorizontal: 12, color: '#4C121C', backgroundColor: '#FFFFFF' }, assessButton: { height: 42, borderRadius: 11, backgroundColor: '#6B1F2A', alignItems: 'center', justifyContent: 'center' }, assessText: { color: '#FFFFFF', fontWeight: '800', fontSize: 13 }, assessment: { color: '#4C121C', fontSize: 13, lineHeight: 19 }, sizes: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 }, sizeChip: { minWidth: 42, height: 36, paddingHorizontal: 11, borderRadius: 10, backgroundColor: '#F9F2F3', borderWidth: 1, borderColor: '#EBDDE0', alignItems: 'center', justifyContent: 'center' }, sizeChipSelected: { backgroundColor: '#6B1F2A', borderColor: '#6B1F2A' }, sizeText: { color: '#6B1F2A', fontWeight: '800', fontSize: 13 }, sizeTextSelected: { color: '#FFFFFF' }, cartMessage: { color: '#6B1F2A', fontWeight: '800', fontSize: 12 }, actionRow: { flexDirection: 'row', gap: 8, marginTop: 4 }, actionButton: { flex: 1 }, primary: { height: 48, borderRadius: 13, backgroundColor: '#6B1F2A', justifyContent: 'center', alignItems: 'center', marginTop: 4 }, primaryText: { color: '#FFFFFF', fontWeight: '800', fontSize: 13 }, cartButton: { height: 48, borderRadius: 13, backgroundColor: '#6B1F2A', justifyContent: 'center', alignItems: 'center' }, buyButton: { height: 48, borderRadius: 13, backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: '#6B1F2A', justifyContent: 'center', alignItems: 'center' }, buyText: { color: '#6B1F2A', fontWeight: '800', fontSize: 13 }, secondaryRow: { flexDirection: 'row', gap: 8 }, secondaryHalf: { flex: 1 }, secondary: { height: 42, borderRadius: 13, backgroundColor: '#F9F2F3', justifyContent: 'center', alignItems: 'center' }, secondaryText: { color: '#4C121C', fontWeight: '800', fontSize: 13 }, recommendations: { gap: 8 }, recommendation: { minHeight: 58, borderRadius: 13, borderWidth: 1, borderColor: '#EBDDE0', paddingHorizontal: 12, paddingVertical: 10, flexDirection: 'row', alignItems: 'center' }, recommendationCopy: { flex: 1, gap: 3 }, recommendationName: { color: '#4C121C', fontWeight: '800' }, recommendationArrow: { color: '#6B1F2A', fontSize: 24 }, state: { minHeight: 190, alignItems: 'center', justifyContent: 'center', gap: 8 }, emptyTitle: { color: '#4C121C', fontSize: 18, fontWeight: '800' }, error: { color: '#A12A3B' } });
