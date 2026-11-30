import { useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { router, usePathname } from 'expo-router';

import { supabase } from '@/lib/supabase';
import { rememberPendingRoute } from '@/lib/pending-route';

type AppRole = 'customer' | 'seller' | 'admin';
type AccessRequirement = AppRole | 'authenticated' | null;

const publicRoutes = new Set(['/', '/signup', '/forgot-password']);

function requiredRole(pathname: string): AccessRequirement {
  if (publicRoutes.has(pathname)) return null;
  if (pathname === '/profile-settings') return 'authenticated';
  if (pathname === '/admin' || pathname.startsWith('/admin/')) return 'admin';
  if (pathname.startsWith('/seller')) return 'seller';
  return 'customer';
}

function homeForRole(role: AppRole) {
  if (role === 'admin') return '/admin';
  if (role === 'seller') return '/seller';
  return '/customer';
}

async function getAuthenticatedUserWithRetry() {
  if (!supabase) return null;
  for (let attempt = 0; attempt < 10; attempt += 1) {
    const { data } = await supabase.auth.getSession();
    if (data.session?.user) return data.session.user;
    const userResult = await supabase.auth.getUser();
    if (userResult.data.user) return userResult.data.user;
    if (attempt < 9) await new Promise((resolve) => setTimeout(resolve, 200));
  }
  return null;
}

export function RoleGuard({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const [checking, setChecking] = useState(true);
  const [accessError, setAccessError] = useState('');

  useEffect(() => {
    let active = true;
    const required = requiredRole(pathname);

    async function checkAccess() {
      if (!supabase || required === null) {
        if (active) setChecking(false);
        return;
      }
      setChecking(true);
      setAccessError('');
      const user = await getAuthenticatedUserWithRetry();
      if (!user) {
        if (!active) return;
        setChecking(false);
        rememberPendingRoute(pathname);
        router.replace('/');
        return;
      }
      const profile = await supabase.from('profiles').select('role').eq('id', user.id).single();
      if (profile.error) throw profile.error;
      const role = profile.data?.role as AppRole | undefined;
      if (!role) throw new Error('No role is assigned to this account in the profiles table.');
      if (required !== 'authenticated' && (!role || role !== required)) {
        if (!active) return;
        setChecking(false);
        router.replace(role ? homeForRole(role) : '/');
        return;
      }
      if (active) setChecking(false);
    }

    checkAccess().catch((error) => {
      if (!active) return;
      setChecking(false);
      setAccessError(error instanceof Error ? error.message : 'Unable to verify this account.');
    });
    return () => { active = false; };
  }, [pathname]);

  if (accessError && requiredRole(pathname) !== null) {
    return <View style={styles.errorScreen}>
      <Text style={styles.errorTitle}>Unable to open this workspace</Text>
      <Text style={styles.errorCopy}>{accessError}</Text>
      <Pressable onPress={() => router.replace('/')} style={styles.errorButton}><Text style={styles.errorButtonText}>Return to sign in</Text></Pressable>
    </View>;
  }
  const protectedRoute = requiredRole(pathname) !== null;
  return <View style={styles.container}>
    <View style={checking && protectedRoute ? styles.hiddenContent : styles.content}>{children}</View>
    {checking && protectedRoute ? <View style={styles.loadingOverlay}><ActivityIndicator color="#6B1F2A" /></View> : null}
  </View>;
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: { flex: 1 },
  hiddenContent: { flex: 1, opacity: 0 },
  loadingOverlay: { position: 'absolute', top: 0, right: 0, bottom: 0, left: 0, alignItems: 'center', justifyContent: 'center', backgroundColor: '#FFFFFF' },
  errorScreen: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 28, backgroundColor: '#FFFFFF', gap: 12 },
  errorTitle: { color: '#4C121C', fontSize: 22, fontWeight: '800', textAlign: 'center' },
  errorCopy: { color: '#8A646A', fontSize: 14, lineHeight: 21, textAlign: 'center', maxWidth: 480 },
  errorButton: { marginTop: 8, backgroundColor: '#6B1F2A', borderRadius: 13, paddingHorizontal: 20, paddingVertical: 13 },
  errorButtonText: { color: '#FFFFFF', fontWeight: '800' },
});
