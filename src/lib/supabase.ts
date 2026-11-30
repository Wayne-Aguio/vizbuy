import { createClient } from '@supabase/supabase-js';
import { Platform } from 'react-native';

const supabaseUrl = process.env.EXPO_PUBLIC_SUPABASE_URL;
const supabaseAnonKey = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY;

export const hasSupabaseConfig = Boolean(supabaseUrl && supabaseAnonKey);
const configuredRedirectUrl = process.env.EXPO_PUBLIC_AUTH_REDIRECT_URL?.trim();
const browserOrigin = typeof window !== 'undefined' && window.location
  ? window.location.origin
  : undefined;
const nativeRedirectUrl = configuredRedirectUrl && !/^https?:\/\/localhost(?::\d+)?$/i.test(configuredRedirectUrl)
  ? configuredRedirectUrl
  : 'vizbuy://auth';

export const authRedirectUrl = configuredRedirectUrl
  ? Platform.OS === 'web' ? configuredRedirectUrl : nativeRedirectUrl
  : Platform.OS === 'web' ? browserOrigin ?? 'http://localhost:8081' : 'vizbuy://auth';

export const supabase = hasSupabaseConfig
  ? createClient(supabaseUrl!, supabaseAnonKey!, {
      auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true },
    })
  : null;
