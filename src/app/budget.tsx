import { useCallback, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { getBudgetSummary, saveBudget, type BudgetSummary } from '@/services/backend';

const peso = (value: number) => `₱${Math.max(0, value).toLocaleString('en-PH', { maximumFractionDigits: 2 })}`;

export default function BudgetScreen() {
  const [budget, setBudget] = useState('');
  const [summary, setSummary] = useState<BudgetSummary | null>(null);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    try {
      setLoading(true);
      setError('');
      const nextSummary = await getBudgetSummary();
      setSummary(nextSummary);
      setBudget(nextSummary.budget ? String(nextSummary.budget) : '');
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : 'Unable to load your budget.');
    } finally {
      setLoading(false);
    }
  }, []);

  useFocusEffect(useCallback(() => {
    void load();
  }, [load]));

  async function save() {
    const amount = Number(budget);
    if (!budget.trim() || !Number.isFinite(amount) || amount < 0) {
      setError('Enter a valid budget amount.');
      return;
    }
    try {
      setSaving(true);
      setError('');
      await saveBudget(amount);
      setMessage('Budget saved successfully.');
      await load();
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : 'Unable to save your budget.');
    } finally {
      setSaving(false);
    }
  }

  return <ThemedView style={styles.screen}><SafeAreaView style={styles.safe}><ScrollView contentContainerStyle={styles.content}>
    <Pressable onPress={() => router.back()}><ThemedText style={styles.back}>← Back to profile</ThemedText></Pressable>
    <ThemedText style={styles.overline}>SPENDING PLAN</ThemedText>
    <ThemedText type="title" style={styles.title}>Budget</ThemedText>
    <ThemedText themeColor="textSecondary" style={styles.subtitle}>Set a limit and see how planned and completed purchases affect it.</ThemedText>

    <ThemedText style={styles.label}>Shopping budget</ThemedText>
    <TextInput value={budget} onChangeText={(value) => { setBudget(value); setMessage(''); }} placeholder="e.g. 500" placeholderTextColor="#8A646A" keyboardType="decimal-pad" style={styles.input} />
    <Pressable onPress={() => void save()} disabled={saving} style={styles.primary}><ThemedText style={styles.primaryText}>{saving ? 'Saving...' : 'Save budget'}</ThemedText></Pressable>
    {message ? <ThemedText style={styles.success}>{message}</ThemedText> : null}

    <ThemedText style={styles.sectionTitle}>Budget overview</ThemedText>
    {loading ? <View style={styles.state}><ActivityIndicator color="#6B1F2A" /><ThemedText themeColor="textSecondary">Updating your budget...</ThemedText></View> : summary ? <>
      <View style={styles.metrics}>
        <Metric label="Purchased" value={peso(summary.spent)} />
        <Metric label="In cart" value={peso(summary.planned)} />
        <Metric label="Remaining" value={summary.remaining < 0 ? `-${peso(Math.abs(summary.remaining))}` : peso(summary.remaining)} />
      </View>
      <ThemedText themeColor="textSecondary" style={styles.note}>Active and completed orders, plus products currently in your cart, are included in this calculation.</ThemedText>
      {summary.remaining < 0 ? <ThemedText style={styles.warning}>Your completed purchases and cart plans are above your budget.</ThemedText> : null}
    </> : null}
    {error ? <View style={styles.errorBox}><ThemedText style={styles.error}>{error}</ThemedText><Pressable onPress={() => void load()}><ThemedText style={styles.retry}>Try again</ThemedText></Pressable></View> : null}
  </ScrollView></SafeAreaView></ThemedView>;
}

function Metric({ label, value }: { label: string; value: string }) {
  return <View style={styles.metric}><ThemedText style={styles.metricValue}>{value}</ThemedText><ThemedText themeColor="textSecondary" style={styles.metricLabel}>{label}</ThemedText></View>;
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#FFFFFF' }, safe: { flex: 1 },
  content: { padding: 24, gap: 12, paddingBottom: 48, maxWidth: 600, width: '100%', alignSelf: 'center' },
  back: { color: '#6B1F2A', fontWeight: '800', marginBottom: 18 }, overline: { color: '#6B1F2A', fontSize: 11, fontWeight: '800', letterSpacing: 1.4 },
  title: { color: '#4C121C', fontSize: 36, lineHeight: 42 }, subtitle: { fontSize: 15, lineHeight: 22, marginBottom: 20 },
  label: { color: '#4C121C', fontWeight: '800', fontSize: 13, marginBottom: -3 },
  input: { height: 52, borderWidth: 1, borderColor: '#EBDDE0', borderRadius: 13, paddingHorizontal: 16, color: '#4C121C', fontSize: 16 },
  primary: { height: 54, borderRadius: 15, backgroundColor: '#6B1F2A', justifyContent: 'center', alignItems: 'center', marginTop: 8 }, primaryText: { color: '#FFFFFF', fontWeight: '800' },
  success: { color: '#2F6B5C', fontSize: 13, marginTop: 5 }, sectionTitle: { color: '#4C121C', fontSize: 20, fontWeight: '800', marginTop: 26 },
  state: { alignItems: 'center', gap: 8, paddingVertical: 24 }, metrics: { flexDirection: 'row', gap: 8, marginTop: 2 },
  metric: { flex: 1, minHeight: 84, borderRadius: 15, backgroundColor: '#F9F2F3', borderWidth: 1, borderColor: '#EBDDE0', padding: 12, justifyContent: 'center' },
  metricValue: { color: '#4C121C', fontSize: 18, fontWeight: '800' }, metricLabel: { fontSize: 12, marginTop: 3 }, note: { fontSize: 12, lineHeight: 18, marginTop: 2 },
  warning: { color: '#A12A3B', fontSize: 13, lineHeight: 19, marginTop: 4 }, errorBox: { gap: 8, marginTop: 10 }, error: { color: '#A12A3B', lineHeight: 19 }, retry: { color: '#6B1F2A', fontWeight: '800' },
});
