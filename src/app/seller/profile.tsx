import { useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { Image } from 'expo-image';
import { router } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';

import { SellerNav } from '@/components/seller-nav';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { getProfile, signOut, uploadProfileImage } from '@/services/backend';

export default function SellerProfileScreen() {
  const [email, setEmail] = useState('');
  const [fullName, setFullName] = useState('');
  const [avatarUrl, setAvatarUrl] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [savingPhoto, setSavingPhoto] = useState(false);

  useEffect(() => {
    getProfile().then((profile) => { setEmail(profile.email); setFullName(profile.full_name ?? ''); setAvatarUrl(profile.avatar_url ?? null); }).catch((loadError) => setError(loadError instanceof Error ? loadError.message : 'Unable to load your profile.')).finally(() => setLoading(false));
  }, []);

  async function addPhoto() {
    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) return setError('Photo access is required to add a profile photo.');
    const result = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], allowsEditing: true, aspect: [1, 1], quality: 0.8 });
    if (result.canceled) return;
    try {
      setSavingPhoto(true);
      const uri = result.assets[0]?.uri;
      if (uri) setAvatarUrl(await uploadProfileImage(uri));
    } catch (photoError) {
      setError(photoError instanceof Error ? photoError.message : 'Unable to save your photo.');
    } finally { setSavingPhoto(false); }
  }

  async function logOut() {
    try { await signOut(); router.replace('/'); } catch (logoutError) { setError(logoutError instanceof Error ? logoutError.message : 'Unable to log out.'); }
  }

  return <ThemedView style={styles.screen}><SafeAreaView style={styles.safe}><View style={styles.page}><ScrollView contentContainerStyle={styles.content}><Pressable onPress={() => router.replace('/seller')}><ThemedText style={styles.back}>← Back to home</ThemedText></Pressable><ThemedText style={styles.overline}>YOUR ACCOUNT</ThemedText><ThemedText style={styles.title}>Profile</ThemedText>{loading ? <View style={styles.loading}><ActivityIndicator color="#6B1F2A" /><ThemedText themeColor="textSecondary">Loading profile...</ThemedText></View> : <><View style={styles.identity}><Pressable onPress={addPhoto} disabled={savingPhoto} style={styles.avatar}>{avatarUrl ? <Image source={avatarUrl} style={styles.avatarImage} contentFit="cover" /> : <ThemedText style={styles.avatarText}>{(fullName || email || 'S').charAt(0).toUpperCase()}</ThemedText>}<View style={styles.camera}><ThemedText style={styles.cameraText}>+</ThemedText></View></Pressable><View style={styles.identityCopy}><ThemedText style={styles.name}>{fullName || 'VizBuy seller'}</ThemedText><ThemedText themeColor="textSecondary" style={styles.email}>{email || 'Email unavailable'}</ThemedText><Pressable onPress={addPhoto}><ThemedText style={styles.addPhoto}>{savingPhoto ? 'Saving photo...' : 'Add photo'}</ThemedText></Pressable></View></View><ThemedText style={styles.sectionTitle}>Account options</ThemedText><Option title="Product listings" description="Manage your products and their approval status" onPress={() => router.replace('/seller/products')} /><Option title="Sales" description="Review orders and seller performance" onPress={() => router.replace('/seller/sales')} /><Option title="Profile settings" description="Update your name, password, and notifications" onPress={() => router.push('/profile-settings')} /><Option title="Log out" description="Sign out of your VizBuy seller account" onPress={logOut} danger />{error ? <ThemedText style={styles.error}>{error}</ThemedText> : null}</>}</ScrollView><SellerNav active="profile" /></View></SafeAreaView></ThemedView>;
}

function Option({ title, description, onPress, danger }: { title: string; description: string; onPress: () => void | Promise<void>; danger?: boolean }) { return <Pressable onPress={onPress} style={({ pressed }) => [styles.option, pressed && styles.pressed]}><View style={styles.optionCopy}><ThemedText style={[styles.optionTitle, danger && styles.danger]}>{title}</ThemedText><ThemedText themeColor="textSecondary" style={styles.optionDescription}>{description}</ThemedText></View><ThemedText style={[styles.arrow, danger && styles.danger]}>›</ThemedText></Pressable>; }

const styles = StyleSheet.create({ screen: { flex: 1, backgroundColor: '#FFFFFF' }, safe: { flex: 1 }, page: { flex: 1 }, content: { padding: 24, gap: 12, paddingBottom: 36, flexGrow: 1, maxWidth: 760, width: '100%', alignSelf: 'center' }, back: { color: '#6B1F2A', fontWeight: '800', marginBottom: 8 }, overline: { color: '#6B1F2A', fontSize: 11, fontWeight: '800', letterSpacing: 1.4 }, title: { color: '#4C121C', fontSize: 34, lineHeight: 40, fontWeight: '800' }, loading: { flex: 1, minHeight: 350, alignItems: 'center', justifyContent: 'center', gap: 10 }, identity: { backgroundColor: '#F9F2F3', borderRadius: 20, padding: 18, flexDirection: 'row', alignItems: 'center', gap: 14, marginTop: 8 }, avatar: { width: 72, height: 72, borderRadius: 24, backgroundColor: '#6B1F2A', justifyContent: 'center', alignItems: 'center', position: 'relative' }, avatarImage: { width: 72, height: 72, borderRadius: 24 }, avatarText: { color: '#FFFFFF', fontSize: 30, fontWeight: '800' }, camera: { position: 'absolute', right: -4, bottom: -4, width: 25, height: 25, borderRadius: 10, backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: '#EBDDE0', justifyContent: 'center', alignItems: 'center' }, cameraText: { color: '#6B1F2A', fontSize: 18, lineHeight: 21, fontWeight: '800' }, identityCopy: { flex: 1, gap: 4 }, name: { color: '#4C121C', fontSize: 18, fontWeight: '800' }, email: { fontSize: 13 }, addPhoto: { color: '#6B1F2A', fontSize: 13, fontWeight: '800', marginTop: 3 }, sectionTitle: { color: '#4C121C', fontSize: 18, fontWeight: '800', marginTop: 14, marginBottom: 2 }, option: { minHeight: 70, borderBottomWidth: 1, borderBottomColor: '#EBDDE0', flexDirection: 'row', alignItems: 'center', paddingVertical: 10 }, optionCopy: { flex: 1, gap: 4 }, optionTitle: { color: '#4C121C', fontSize: 15, fontWeight: '800' }, optionDescription: { fontSize: 12, lineHeight: 17 }, arrow: { color: '#6B1F2A', fontSize: 27, paddingLeft: 12 }, danger: { color: '#A12A3B' }, error: { color: '#A12A3B', fontSize: 13, lineHeight: 19, marginTop: 8 }, pressed: { opacity: 0.72 } });
