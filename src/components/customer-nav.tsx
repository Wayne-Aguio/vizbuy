import { Pressable, StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import { SymbolView } from 'expo-symbols';

import { ThemedText } from '@/components/themed-text';

export type CustomerTab = 'home' | 'saved' | 'history' | 'profile';

const tabs: { key: CustomerTab; label: string; route: string; icon: string }[] = [
  { key: 'home', label: 'Home', route: '/customer', icon: 'house' },
  { key: 'saved', label: 'Saved', route: '/saved', icon: 'bookmark' },
  { key: 'history', label: 'History', route: '/history', icon: 'clock' },
  { key: 'profile', label: 'Profile', route: '/profile', icon: 'person' },
];

export function CustomerNav({ active }: { active: CustomerTab }) {
  return <View style={styles.nav}>{tabs.map((tab) => <Pressable key={tab.key} onPress={() => router.replace(tab.route as never)} style={styles.tab}><SymbolView name={tab.icon as never} tintColor={active === tab.key ? '#6B1F2A' : '#9B7B80'} size={20} /><ThemedText style={[styles.label, active === tab.key && styles.activeLabel]}>{tab.label}</ThemedText></Pressable>)}</View>;
}

const styles = StyleSheet.create({ nav: { height: 72, borderTopWidth: 1, borderTopColor: '#EBDDE0', backgroundColor: '#FFFFFF', flexDirection: 'row', justifyContent: 'space-around', alignItems: 'center', paddingHorizontal: 8 }, tab: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 4 }, label: { color: '#9B7B80', fontSize: 11, fontWeight: '700' }, activeLabel: { color: '#6B1F2A' } });
