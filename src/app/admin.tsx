import { Pressable, ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
import { router } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';

export default function AdminScreen() {
  const { width } = useWindowDimensions();
  const compact = width < 390;
  return <ThemedView style={styles.screen}><SafeAreaView style={styles.safe}><ScrollView contentContainerStyle={styles.content}>
    <View style={styles.header}><View style={styles.headerCopy}><ThemedText style={styles.overline}>ADMIN CONSOLE</ThemedText><ThemedText type="title" style={[styles.title, compact && styles.compactTitle]}>Keep the marketplace clear.</ThemedText></View><Pressable onPress={() => router.replace('/')}><ThemedText style={styles.exit}>Exit</ThemedText></Pressable></View>
    <View style={styles.stats}><Stat value="2,418" label="Customers" /><Stat value="84" label="Sellers" /><Stat value="1,206" label="Products" /></View>
    <ThemedText type="subtitle" style={styles.heading}>Needs your attention</ThemedText>
    <Alert title="05 new seller applications" detail="Review account details and approve access" /><Alert title="12 products awaiting review" detail="Check images, specifications, and guides" /><Alert title="Login activity" detail="All systems operating normally" good />
    <ThemedText type="subtitle" style={styles.heading}>Recent activity</ThemedText>
    <View style={styles.activity}><Activity time="10:42 AM" text="Seller account approved" /><Activity time="10:35 AM" text="Product listing updated" /><Activity time="09:58 AM" text="Customer signed in" /></View>
  </ScrollView></SafeAreaView></ThemedView>;
}
function Stat({ value, label }: { value: string; label: string }) { return <View style={styles.stat}><ThemedText style={styles.statValue}>{value}</ThemedText><ThemedText themeColor="textSecondary" style={styles.statLabel}>{label}</ThemedText></View>; }
function Alert({ title, detail, good }: { title: string; detail: string; good?: boolean }) { return <View style={styles.alert}><View style={[styles.dot, good && styles.dotGood]} /><View style={styles.alertText}><ThemedText type="subtitle" style={styles.alertTitle}>{title}</ThemedText><ThemedText themeColor="textSecondary">{detail}</ThemedText></View><ThemedText style={styles.chevron}>›</ThemedText></View>; }
function Activity({ time, text }: { time: string; text: string }) { return <View style={styles.activityRow}><ThemedText themeColor="textSecondary" style={styles.time}>{time}</ThemedText><ThemedText style={styles.activityText}>{text}</ThemedText></View>; }
const styles = StyleSheet.create({ screen: { flex: 1, backgroundColor: '#F7F5F1' }, safe: { flex: 1 }, content: { padding: 24, gap: 16, maxWidth: 760, width: '100%', alignSelf: 'center' }, header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' }, headerCopy: { flex: 1, paddingRight: 8 }, overline: { color: '#B06B4F', fontSize: 12, fontWeight: '800', letterSpacing: 1.4 }, title: { color: '#162E29', fontSize: 32, lineHeight: 36, marginTop: 5, maxWidth: 350 }, compactTitle: { fontSize: 27, lineHeight: 31 }, exit: { color: '#B06B4F', fontWeight: '800', padding: 8 }, stats: { flexDirection: 'row', backgroundColor: '#162E29', borderRadius: 20, padding: 18 }, stat: { flex: 1, gap: 4 }, statValue: { color: '#FFFFFF', fontSize: 23, fontWeight: '800' }, statLabel: { color: '#BFD2C9', fontSize: 12 }, heading: { color: '#162E29', marginTop: 8 }, alert: { backgroundColor: '#FFFFFF', borderRadius: 18, padding: 16, flexDirection: 'row', alignItems: 'center', gap: 12, borderWidth: 1, borderColor: '#EEE9E1' }, dot: { width: 10, height: 10, borderRadius: 5, backgroundColor: '#C17857' }, dotGood: { backgroundColor: '#4D8B72' }, alertText: { flex: 1, gap: 3 }, alertTitle: { color: '#162E29', fontSize: 14 }, chevron: { color: '#8D8B88', fontSize: 26 }, activity: { backgroundColor: '#FFFFFF', borderRadius: 18, padding: 16, gap: 14 }, activityRow: { flexDirection: 'row', gap: 16 }, time: { width: 72, fontSize: 12 }, activityText: { color: '#162E29', fontSize: 14 } });
