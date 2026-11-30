import { useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { router } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { createOrder, getBudgetSummary, type BudgetSummary, type PaymentMethod } from '@/services/backend';
import { clearCart, clearPersistedCart, getCartItems, getCartTotal, hydrateCart, type CartItem } from '@/services/cart';

export default function CheckoutScreen() {
  const [items, setItems] = useState<CartItem[]>([]);
  const [total, setTotal] = useState(0);
  const [name, setName] = useState('');
  const [address, setAddress] = useState('');
  const [contact, setContact] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('cod');
  const [placed, setPlaced] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [budgetSummary, setBudgetSummary] = useState<BudgetSummary | null>(null);

  useEffect(() => {
    hydrateCart().then((loadedItems) => { setItems(loadedItems); setTotal(getCartTotal()); }).catch(() => { setItems(getCartItems()); setTotal(getCartTotal()); });
    getBudgetSummary().then(setBudgetSummary).catch(() => undefined);
  }, []);

  async function placeOrder() {
    if (!name.trim() || !address.trim() || !contact.trim()) {
      setError('Complete your name, mobile number, and delivery address.');
      return;
    }
    if (items.length === 0) {
      setError('Your cart is empty.');
      return;
    }
    try {
      setSaving(true);
      setError('');
      await createOrder(items.map((item) => ({ productId: item.productId, size: item.size, quantity: item.quantity })), { name, contact, address }, paymentMethod);
      clearCart();
      await clearPersistedCart();
      setItems([]);
      setTotal(0);
      setPlaced(true);
    } catch (orderError) {
      setError(orderError instanceof Error ? orderError.message : 'Unable to place your order.');
    } finally {
      setSaving(false);
    }
  }

  return <ThemedView style={styles.screen}><SafeAreaView style={styles.safe}><ScrollView contentContainerStyle={styles.content}><Pressable onPress={() => router.back()}><ThemedText style={styles.back}>← Back to cart</ThemedText></Pressable>{placed ? <View style={styles.success}><ThemedText style={styles.successIcon}>✓</ThemedText><ThemedText type="title" style={styles.title}>Order placed.</ThemedText><ThemedText themeColor="textSecondary" style={styles.copy}>{paymentMethod === 'cod' ? 'Your order is confirmed with Cash on Delivery. Payment will be collected when it arrives.' : 'Simulated payment was marked as paid for testing. No real charge was made.'}</ThemedText><Pressable onPress={() => router.replace('/history')} style={styles.primary}><ThemedText style={styles.primaryText}>View purchase history</ThemedText></Pressable></View> : <><ThemedText style={styles.overline}>CHECKOUT</ThemedText><ThemedText type="title" style={styles.title}>Complete your order.</ThemedText><ThemedText themeColor="textSecondary" style={styles.subtitle}>Review your items and provide delivery details.</ThemedText>{items.length === 0 ? <View style={styles.empty}><ThemedText style={styles.emptyTitle}>Your cart is empty</ThemedText><Pressable onPress={() => router.replace('/products')} style={styles.primary}><ThemedText style={styles.primaryText}>Browse products</ThemedText></Pressable></View> : <><View style={styles.summary}>{items.map((item) => <View key={`${item.productId}-${item.size}`} style={styles.summaryRow}><ThemedText style={styles.itemName}>{item.name} · {item.size} × {item.quantity}</ThemedText><ThemedText style={styles.itemPrice}>₱{item.price * item.quantity}</ThemedText></View>)}<View style={styles.totalRow}><ThemedText style={styles.totalLabel}>Total</ThemedText><ThemedText style={styles.total}>₱{total}</ThemedText></View></View>{budgetSummary && budgetSummary.budget > 0 ? <ThemedText style={budgetSummary.remaining < 0 ? styles.budgetWarning : styles.budgetHint}>{budgetSummary.remaining < 0 ? `This cart is ₱${Math.abs(budgetSummary.remaining).toLocaleString('en-PH')} over your budget.` : `₱${budgetSummary.remaining.toLocaleString('en-PH')} remains after this planned purchase.`}</ThemedText> : null}<ThemedText style={styles.sectionTitle}>Delivery details</ThemedText><TextInput value={name} onChangeText={setName} placeholder="Full name" placeholderTextColor="#8A646A" style={styles.input} /><TextInput value={contact} onChangeText={setContact} placeholder="Mobile number" placeholderTextColor="#8A646A" keyboardType="phone-pad" style={styles.input} /><TextInput value={address} onChangeText={setAddress} placeholder="Delivery address" placeholderTextColor="#8A646A" multiline style={[styles.input, styles.address]} /><ThemedText style={styles.sectionTitle}>Payment method</ThemedText><Pressable onPress={() => setPaymentMethod('cod')} style={[styles.paymentOption, paymentMethod === 'cod' && styles.paymentSelected]}><View style={[styles.radio, paymentMethod === 'cod' && styles.radioSelected]} /><View style={styles.paymentCopy}><ThemedText style={styles.paymentTitle}>Cash on Delivery</ThemedText><ThemedText themeColor="textSecondary" style={styles.paymentDescription}>Pay when your order arrives.</ThemedText></View></Pressable><Pressable onPress={() => setPaymentMethod('simulated')} style={[styles.paymentOption, paymentMethod === 'simulated' && styles.paymentSelected]}><View style={[styles.radio, paymentMethod === 'simulated' && styles.radioSelected]} /><View style={styles.paymentCopy}><ThemedText style={styles.paymentTitle}>Simulated payment</ThemedText><ThemedText themeColor="textSecondary" style={styles.paymentDescription}>Testing only — no real charge or gateway.</ThemedText></View></Pressable>{error ? <ThemedText style={styles.error}>{error}</ThemedText> : null}<Pressable onPress={() => void placeOrder()} disabled={saving} style={styles.primary}><ThemedText style={styles.primaryText}>{saving ? 'Placing order...' : paymentMethod === 'cod' ? 'Place COD order' : 'Simulate payment'}</ThemedText></Pressable></>}</>}</ScrollView></SafeAreaView></ThemedView>;
}

const styles = StyleSheet.create({ screen: { flex: 1, backgroundColor: '#FFFFFF' }, safe: { flex: 1 }, content: { padding: 24, gap: 14, paddingBottom: 48, maxWidth: 700, width: '100%', alignSelf: 'center' }, back: { color: '#6B1F2A', fontWeight: '800', marginBottom: 8 }, overline: { color: '#6B1F2A', fontSize: 11, fontWeight: '800', letterSpacing: 1.4 }, title: { color: '#4C121C', fontSize: 30, lineHeight: 36 }, subtitle: { fontSize: 14, lineHeight: 20 }, summary: { backgroundColor: '#F9F2F3', borderRadius: 16, padding: 14, gap: 12, borderWidth: 1, borderColor: '#EBDDE0' }, summaryRow: { flexDirection: 'row', justifyContent: 'space-between', gap: 12 }, itemName: { flex: 1, color: '#4C121C', fontSize: 13 }, itemPrice: { color: '#4C121C', fontWeight: '800', fontSize: 13 }, totalRow: { borderTopWidth: 1, borderTopColor: '#EBDDE0', paddingTop: 12, flexDirection: 'row', justifyContent: 'space-between' }, totalLabel: { color: '#4C121C', fontWeight: '800', fontSize: 16 }, total: { color: '#4C121C', fontWeight: '800', fontSize: 19 }, budgetHint: { color: '#2F6B5C', fontSize: 13, lineHeight: 19 }, budgetWarning: { color: '#A12A3B', fontSize: 13, lineHeight: 19 }, sectionTitle: { color: '#4C121C', fontSize: 18, fontWeight: '800', marginTop: 4 }, input: { minHeight: 48, borderRadius: 12, borderWidth: 1, borderColor: '#EBDDE0', paddingHorizontal: 13, paddingVertical: 12, color: '#4C121C', backgroundColor: '#FFFFFF', outlineStyle: 'none' as never }, address: { minHeight: 90, textAlignVertical: 'top' }, paymentOption: { minHeight: 62, borderRadius: 13, borderWidth: 1, borderColor: '#EBDDE0', padding: 12, flexDirection: 'row', alignItems: 'center', gap: 10 }, paymentSelected: { borderColor: '#6B1F2A', backgroundColor: '#F9F2F3' }, radio: { width: 18, height: 18, borderRadius: 9, borderWidth: 2, borderColor: '#D8AAB2' }, radioSelected: { borderColor: '#6B1F2A', backgroundColor: '#6B1F2A' }, paymentCopy: { flex: 1, gap: 2 }, paymentTitle: { color: '#4C121C', fontWeight: '800' }, paymentDescription: { fontSize: 12 }, primary: { minHeight: 52, borderRadius: 14, backgroundColor: '#6B1F2A', justifyContent: 'center', alignItems: 'center', paddingHorizontal: 16 }, primaryText: { color: '#FFFFFF', fontWeight: '800' }, empty: { minHeight: 260, alignItems: 'center', justifyContent: 'center', gap: 12 }, emptyTitle: { color: '#4C121C', fontSize: 20, fontWeight: '800' }, success: { minHeight: 500, alignItems: 'center', justifyContent: 'center', gap: 14 }, successIcon: { width: 58, height: 58, borderRadius: 29, backgroundColor: '#F9F2F3', color: '#6B1F2A', textAlign: 'center', textAlignVertical: 'center', fontSize: 32 }, copy: { textAlign: 'center', lineHeight: 21, maxWidth: 320 }, error: { color: '#A12A3B', lineHeight: 19 } });
