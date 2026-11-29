import { Pressable, ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
import { router } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { products } from '@/data/products';

export default function SellerScreen() {
  const { width } = useWindowDimensions();
  const compact = width < 390;
  return <ThemedView style={styles.screen}><SafeAreaView style={styles.safe}><ScrollView contentContainerStyle={styles.content}>
    <View style={styles.header}><View style={styles.headerCopy}><ThemedText style={styles.overline}>SELLER PORTAL</ThemedText><ThemedText type="title" style={[styles.title, compact && styles.compactTitle]}>Help shoppers see the fit.</ThemedText></View><Pressable onPress={() => router.replace('/')}><ThemedText style={styles.exit}>Exit</ThemedText></Pressable></View>
    <View style={styles.metrics}><Metric value="03" label="Listings" /><Metric value="128" label="Views" /><Metric value="12" label="Saves" /></View>
    <ThemedText type="subtitle" style={styles.heading}>Your product listings</ThemedText>
    {products.map((product) => <View key={product.id} style={styles.listing}><View style={styles.listingIcon}><ThemedText style={styles.icon}>◈</ThemedText></View><View style={styles.listingInfo}><ThemedText type="subtitle">{product.name}</ThemedText><ThemedText themeColor="textSecondary">{product.category} · ${product.price}</ThemedText></View><ThemedText style={styles.status}>LIVE</ThemedText></View>)}
    <Pressable style={styles.primary}><ThemedText style={styles.primaryText}>+ Add a new product</ThemedText></Pressable>
  </ScrollView></SafeAreaView></ThemedView>;
}
function Metric({ value, label }: { value: string; label: string }) { return <View style={styles.metric}><ThemedText style={styles.metricValue}>{value}</ThemedText><ThemedText themeColor="textSecondary" style={styles.metricLabel}>{label}</ThemedText></View>; }
const styles = StyleSheet.create({ screen: { flex: 1, backgroundColor: '#F7F5F1' }, safe: { flex: 1 }, content: { padding: 24, gap: 16, maxWidth: 760, width: '100%', alignSelf: 'center' }, header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' }, headerCopy: { flex: 1, paddingRight: 8 }, overline: { color: '#B06B4F', fontSize: 12, fontWeight: '800', letterSpacing: 1.4 }, title: { color: '#162E29', fontSize: 32, lineHeight: 36, marginTop: 5, maxWidth: 350 }, compactTitle: { fontSize: 27, lineHeight: 31 }, exit: { color: '#B06B4F', fontWeight: '800', padding: 8 }, metrics: { flexDirection: 'row', backgroundColor: '#E2ECE7', borderRadius: 20, padding: 18 }, metric: { flex: 1, gap: 4 }, metricValue: { color: '#162E29', fontSize: 25, fontWeight: '800' }, metricLabel: { fontSize: 12 }, heading: { color: '#162E29', marginTop: 8 }, listing: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: '#FFFFFF', borderRadius: 18, padding: 12, borderWidth: 1, borderColor: '#EEE9E1' }, listingIcon: { width: 48, height: 48, borderRadius: 13, backgroundColor: '#EFEBE4', justifyContent: 'center', alignItems: 'center' }, icon: { color: '#B06B4F', fontSize: 24 }, listingInfo: { flex: 1, minWidth: 0, gap: 4 }, status: { color: '#2F6B5C', fontSize: 10, fontWeight: '800', letterSpacing: 1 }, primary: { height: 54, borderRadius: 16, backgroundColor: '#162E29', justifyContent: 'center', alignItems: 'center', marginTop: 4 }, primaryText: { color: '#FFFFFF', fontWeight: '800' } });
