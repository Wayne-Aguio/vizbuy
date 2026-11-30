import { DefaultTheme, Stack, ThemeProvider } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';

import { AnimatedSplashOverlay } from '@/components/animated-icon';
import { RoleGuard } from '@/components/role-guard';

SplashScreen.preventAutoHideAsync();

export default function TabLayout() {
  return (
    <ThemeProvider value={DefaultTheme}>
      <AnimatedSplashOverlay />
      <RoleGuard><Stack screenOptions={{ headerShown: false, animation: 'fade' }} /></RoleGuard>
    </ThemeProvider>
  );
}
