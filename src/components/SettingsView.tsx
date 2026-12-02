import React, { useState } from 'react';
import type { User } from 'firebase/auth';
import {
  Bell,
  Cloud,
  LogOut,
  MapPin,
  Moon,
  RefreshCw,
  ShieldCheck,
  Store,
  Sun,
} from 'lucide-react';
import { TRANSLATIONS } from '../lib/i18n.ts';
import { isNotificationSupported, requestAlertPermission } from '../lib/notifications.ts';
import type { Language, ShopProfile } from '../types/shop.ts';
import { PWAInstallButton } from './PWAControls.tsx';

interface SettingsViewProps {
  shop: ShopProfile;
  language: Language;
  theme: 'light' | 'dark';
  firebaseUser: User | null;
  syncStatus: string | null;
  onChangeLanguage: (lang: Language) => void;
  onToggleTheme: (theme: 'light' | 'dark') => void;
  onToggleMfa: (enabled: boolean) => void;
  onGoogleSignIn: () => Promise<void>;
  onGoogleSignOut: () => Promise<void>;
  onSyncNow: () => Promise<void>;
  onResetDemoData: () => void;
  onEditShopSetup: () => void;
  onLogout: () => void;
}

export const SettingsView: React.FC<SettingsViewProps> = ({
  shop,
  language,
  theme,
  firebaseUser,
  syncStatus,
  onChangeLanguage,
  onToggleTheme,
  onToggleMfa,
  onGoogleSignIn,
  onGoogleSignOut,
  onSyncNow,
  onResetDemoData,
  onEditShopSetup,
  onLogout,
}) => {
  const t = TRANSLATIONS[language];
  const [notifPermission, setNotifPermission] = useState<string>(
    isNotificationSupported() ? Notification.permission : 'unsupported'
  );
  const [authLoading, setAuthLoading] = useState(false);

  const handleEnableNotifs = async () => {
    const res = await requestAlertPermission();
    setNotifPermission(res);
  };

  return (
    <div className="max-w-3xl space-y-6">
      {/* Shop Profile Summary */}
      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 shadow-xs space-y-4">
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-xl bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-400 flex items-center justify-center shrink-0">
              <Store className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-semibold text-slate-900 dark:text-slate-50">
                {shop.shopName}
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                {shop.ownerName} · +91 {shop.ownerPhone} · {t.shopTypes[shop.shopType]}
              </p>
              <p className="text-xs text-slate-600 dark:text-slate-300 mt-1 flex items-center gap-1">
                <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                <span>
                  {shop.address} ({shop.lat.toFixed(4)}, {shop.lng.toFixed(4)} · {shop.radiusMeters || 500}m {t.radiusLabel})
                </span>
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={onEditShopSetup}
              className="px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap cursor-pointer"
            >
              Update shop
            </button>
            <button
              type="button"
              onClick={onLogout}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-red-200 dark:border-red-900 bg-red-50/70 dark:bg-red-950/30 text-xs font-medium text-red-700 dark:text-red-300 hover:bg-red-100/70 whitespace-nowrap cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>{t.logoutBtn}</span>
            </button>
          </div>
        </div>
      </section>

      {/* Preferences: Language, Dark Mode, Push Alerts, PWA Install */}
      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 shadow-xs divide-y divide-slate-100 dark:divide-slate-800">
        <div className="pb-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <p className="text-sm font-medium text-slate-900 dark:text-slate-100">Language</p>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Applies to labels, WhatsApp drafts, and Guru Assistant.
            </p>
          </div>
          <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg self-start">
            {(['en', 'hinglish', 'hi', 'mr'] as Language[]).map((code) => (
              <button
                key={code}
                type="button"
                onClick={() => onChangeLanguage(code)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md cursor-pointer ${
                  language === code
                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-50 shadow-xs'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                {code === 'en'
                  ? 'English'
                  : code === 'hinglish'
                  ? 'Hinglish'
                  : code === 'hi'
                  ? 'हिंदी'
                  : 'मराठी'}
              </button>
            ))}
          </div>
        </div>

        <div className="py-4 flex items-center justify-between gap-3">
          <div>
            <p className="text-sm font-medium text-slate-900 dark:text-slate-100">
              {t.appearanceLabel}
            </p>
          </div>
          <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg">
            <button
              type="button"
              onClick={() => onToggleTheme('light')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md cursor-pointer ${
                theme === 'light'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-500 dark:text-slate-400'
              }`}
            >
              <Sun className="w-3.5 h-3.5" />
              <span>{t.lightMode}</span>
            </button>
            <button
              type="button"
              onClick={() => onToggleTheme('dark')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md cursor-pointer ${
                theme === 'dark'
                  ? 'bg-slate-900 text-slate-50 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              <Moon className="w-3.5 h-3.5" />
              <span>{t.darkMode}</span>
            </button>
          </div>
        </div>

        <div className="py-4 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <Bell className="w-4 h-4 text-blue-700 dark:text-blue-400" />
            <div>
              <p className="text-sm font-medium text-slate-900 dark:text-slate-100">
                {t.notificationsLabel}
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Real-time browser alerts for low stock and overdue deliveries.
              </p>
            </div>
          </div>

          {notifPermission === 'granted' ? (
            <span className="text-xs font-medium text-emerald-700 dark:text-emerald-400">
              {t.notificationsEnabled}
            </span>
          ) : (
            <button
              type="button"
              disabled={notifPermission === 'unsupported'}
              onClick={handleEnableNotifs}
              className="px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-medium hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-50 cursor-pointer"
            >
              {t.enableNotifications}
            </button>
          )}
        </div>

        <div className="pt-4 flex items-center justify-between gap-3 flex-wrap">
          <PWAInstallButton label={t.installAppBtn} />
          <button
            type="button"
            onClick={onResetDemoData}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>{t.resetDemoBtn}</span>
          </button>
        </div>
      </section>

      {/* Cloud Backup (Firestore) & 2FA */}
      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 shadow-xs space-y-4">
        <div className="flex items-center gap-2">
          <Cloud className="w-4 h-4 text-blue-700 dark:text-blue-400" />
          <h3 className="text-base font-semibold text-slate-900 dark:text-slate-50">
            {t.cloudSyncTitle}
          </h3>
        </div>

        {firebaseUser ? (
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-lg bg-slate-50 dark:bg-slate-800/60 p-3.5">
            <div className="text-xs">
              <p className="font-medium text-slate-900 dark:text-slate-100">
                Signed in as {firebaseUser.email}
              </p>
              {syncStatus && (
                <p className="text-slate-500 dark:text-slate-400 mt-0.5">{syncStatus}</p>
              )}
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => void onSyncNow()}
                className="px-3 py-1.5 rounded-lg bg-blue-700 text-white text-xs font-medium cursor-pointer"
              >
                Sync now
              </button>
              <button
                type="button"
                onClick={() => void onGoogleSignOut()}
                className="px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-medium cursor-pointer"
              >
                {t.signOut}
              </button>
            </div>
          </div>
        ) : (
          <div className="flex items-center justify-between gap-3 flex-wrap">
            <p className="text-xs text-slate-600 dark:text-slate-400">
              Data is automatically cached offline on this device. Sign in with Google to sync across devices via Firestore.
            </p>
            <button
              type="button"
              disabled={authLoading}
              onClick={async () => {
                setAuthLoading(true);
                try {
                  await onGoogleSignIn();
                } finally {
                  setAuthLoading(false);
                }
              }}
              className="px-3.5 py-2 rounded-lg bg-blue-700 hover:bg-blue-800 text-white text-xs font-semibold disabled:opacity-50 cursor-pointer"
            >
              {authLoading ? '...' : t.signInGoogle}
            </button>
          </div>
        )}

        <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-blue-700 dark:text-blue-400" />
            <div>
              <p className="text-sm font-medium text-slate-900 dark:text-slate-100">{t.mfaTitle}</p>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Require a 6-digit verification code before opening shop records on new sessions.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => onToggleMfa(!shop.mfaEnabled)}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium border cursor-pointer ${
              shop.mfaEnabled
                ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-300 dark:border-emerald-800 text-emerald-800 dark:text-emerald-300'
                : 'border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200'
            }`}
          >
            {shop.mfaEnabled ? 'Enabled' : t.mfaEnableBtn}
          </button>
        </div>
      </section>
    </div>
  );
};
