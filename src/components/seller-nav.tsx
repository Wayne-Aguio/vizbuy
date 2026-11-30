import { Pressable, StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import { SymbolView } from 'expo-symbols';

import { ThemedText } from '@/components/themed-text';

export type SellerTab = 'home' | 'products' | 'sales' | 'profile';

const tabs: { key: SellerTab; label: string; route: string; icon: string }[] = [
  { key: 'home', label: 'Home', route: '/seller', icon: 'house' },
  { key: 'products', label: 'Products', route: '/seller/products', icon: 'square.stack' },
  { key: 'sales', label: 'Sales', route: '/seller/sales', icon: 'chart.bar' },
  { key: 'profile', label: 'Profile', route: '/seller/profile', icon: 'person' },
];

export function SellerNav({ active }: { active: SellerTab }) {
  return <View style={styles.nav}>{tabs.map((tab) => <Pressable key={tab.key} onPress={() => router.replace(tab.route as never)} style={styles.tab}><SymbolView name={tab.icon as never} tintColor={active === tab.key ? '#6B1F2A' : '#9B7B80'} size={20} /><ThemedText style={[styles.label, active === tab.key && styles.activeLabel]}>{tab.label}</ThemedText></Pressable>)}</View>;
}

const styles = StyleSheet.create({ nav: { height: 72, borderTopWidth: 1, borderTopColor: '#EBDDE0', backgroundColor: '#FFFFFF', flexDirection: 'row', justifyContent: 'space-around', alignItems: 'center', paddingHorizontal: 8 }, tab: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 4 }, label: { color: '#9B7B80', fontSize: 11, fontWeight: '700' }, activeLabel: { color: '#6B1F2A' } });
