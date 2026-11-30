import { Pressable, StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import { SymbolView } from 'expo-symbols';

import { ThemedText } from '@/components/themed-text';

export type AdminTab = 'overview' | 'accounts' | 'analytics' | 'activity';

const tabs: { key: AdminTab; label: string; route: string; icon: string }[] = [
  { key: 'overview', label: 'Overview', route: '/admin', icon: 'rectangle.grid.2x2' },
  { key: 'accounts', label: 'Accounts', route: '/admin/accounts', icon: 'person.2' },
  { key: 'analytics', label: 'Analytics', route: '/admin/analytics', icon: 'chart.bar' },
  { key: 'activity', label: 'Activity', route: '/admin/activity', icon: 'clock' },
];

export function AdminNav({ active }: { active: AdminTab }) {
  return <View style={styles.nav}>{tabs.map((tab) => <Pressable key={tab.key} onPress={() => router.replace(tab.route as never)} style={styles.tab}><SymbolView name={tab.icon as never} tintColor={active === tab.key ? '#6B1F2A' : '#9B7B80'} size={19} /><ThemedText style={[styles.label, active === tab.key && styles.activeLabel]}>{tab.label}</ThemedText></Pressable>)}</View>;
}

const styles = StyleSheet.create({
  nav: { height: 70, borderTopWidth: 1, borderTopColor: '#EBDDE0', backgroundColor: '#FFFFFF', flexDirection: 'row', justifyContent: 'space-around', alignItems: 'center', paddingHorizontal: 8 },
  tab: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 4 },
  label: { color: '#9B7B80', fontSize: 10, fontWeight: '700' },
  activeLabel: { color: '#6B1F2A' },
});
