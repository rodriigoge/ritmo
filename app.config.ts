import type { ConfigContext, ExpoConfig } from 'expo/config';
import { withAndroidManifest, type ConfigPlugin } from 'expo/config-plugins';

/**
 * Lets the daily reminder use exact alarms on Android.
 *
 * expo-notifications only calls setExactAndAllowWhileIdle when the app may
 * schedule exact alarms; otherwise it falls back to an inexact alarm that
 * Doze and app standby push back by minutes or hours, or skip for the day.
 * USE_EXACT_ALARM is granted at install on Android 13+; on 12 and 12L
 * SCHEDULE_EXACT_ALARM (granted by default there) does the same job.
 */
const withExactAlarms: ConfigPlugin = (config) =>
  withAndroidManifest(config, (mod) => {
    const manifest = mod.modResults.manifest;
    const wanted: { name: string; maxSdkVersion?: string }[] = [
      { name: 'android.permission.SCHEDULE_EXACT_ALARM', maxSdkVersion: '32' },
      { name: 'android.permission.USE_EXACT_ALARM' },
    ];
    const permissions = (manifest['uses-permission'] ??= []);
    for (const { name, maxSdkVersion } of wanted) {
      const existing = permissions.find((p) => p.$['android:name'] === name);
      const attributes = {
        'android:name': name,
        ...(maxSdkVersion ? { 'android:maxSdkVersion': maxSdkVersion } : {}),
      };
      if (existing) Object.assign(existing.$, attributes);
      else permissions.push({ $: attributes });
    }
    return mod;
  });

// Extends app.json with values that come from .env (see supabase/README.md).
export default ({ config }: ConfigContext): ExpoConfig => {
  const iosUrlScheme = process.env.EXPO_PUBLIC_GOOGLE_IOS_URL_SCHEME;
  return withExactAlarms({
    ...config,
    name: config.name ?? 'Ritmo',
    slug: config.slug ?? 'ritmo',
    plugins: [
      ...(config.plugins ?? []),
      // Android needs no plugin options; iOS needs the reversed client ID
      // as a URL scheme so Google can return to the app.
      ...(iosUrlScheme
        ? [
            ['@react-native-google-signin/google-signin', { iosUrlScheme }] as [
              string,
              { iosUrlScheme: string },
            ],
          ]
        : []),
    ],
  });
};
