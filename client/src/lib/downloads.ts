/**
 * Where the Rrugo apps are downloaded from.
 * Set the VITE_DOWNLOAD_* variables to the real file URLs (for example GitHub Releases) when publishing;
 * an empty value shows the platform as "coming soon".
 */
export const APP_VERSION = import.meta.env.VITE_APP_VERSION || '1.0.0';

/** Large installers are published as assets of the latest GitHub release. */
const RELEASES = 'https://github.com/ledion122/rent/releases/latest/download';

export const DOWNLOADS = {
  windows: import.meta.env.VITE_DOWNLOAD_WINDOWS_URL ?? `${RELEASES}/Rrugo-Setup.exe`,
  // The APK is small, so it is served by the website itself (client/public/downloads).
  android: import.meta.env.VITE_DOWNLOAD_ANDROID_URL ?? '/downloads/Rrugo.apk',
  ios: import.meta.env.VITE_DOWNLOAD_IOS_URL ?? '',
  mac: import.meta.env.VITE_DOWNLOAD_MAC_URL ?? '',
} as const;

export type Platform = 'windows' | 'mac' | 'android' | 'ios' | 'other';

export function detectPlatform(): Platform {
  if (typeof navigator === 'undefined') return 'other';
  const ua = navigator.userAgent;
  if (/android/i.test(ua)) return 'android';
  if (/iphone|ipad|ipod/i.test(ua) || (/macintosh/i.test(ua) && navigator.maxTouchPoints > 1)) return 'ios';
  if (/windows/i.test(ua)) return 'windows';
  if (/macintosh|mac os x/i.test(ua)) return 'mac';
  return 'other';
}
