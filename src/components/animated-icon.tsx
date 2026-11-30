import * as SplashScreen from 'expo-splash-screen';
import { useEffect } from 'react';

/**
 * Keep startup deliberately small and native-friendly. The branded Expo splash
 * screen handles the launch image; this component only releases it once the
 * first React tree has mounted.
 */
export function AnimatedSplashOverlay() {
  useEffect(() => {
    void SplashScreen.hideAsync();
  }, []);

  return null;
}

export function AnimatedIcon() {
  return null;
}
