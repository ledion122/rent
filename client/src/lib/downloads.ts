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
  // macOS builds come from the "Desktop release" GitHub workflow (Apple Silicon and Intel).
  mac: import.meta.env.VITE_DOWNLOAD_MAC_URL ?? `${RELEASES}/Rrugo-mac-arm64.dmg`,
  macIntel: import.meta.env.VITE_DOWNLOAD_MAC_INTEL_URL ?? `${RELEASES}/Rrugo-mac-x64.dmg`,
  // iPhone installs the web app to the home screen; set this once the app is on the App Store.
  ios: import.meta.env.VITE_DOWNLOAD_IOS_URL ?? '',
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

/** True when the site is running as an installed app (home screen / desktop install). */
export function isStandalone(): boolean {
  if (typeof window === 'undefined') return false;
  return window.matchMedia?.('(display-mode: standalone)').matches || (navigator as { standalone?: boolean }).standalone === true;
}
