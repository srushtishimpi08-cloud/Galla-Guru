import React, { useEffect, useState } from 'react';
import { ArrowLeft, ArrowRight, Loader2, Moon, Phone, Store, Sun, Truck } from 'lucide-react';
import { TRANSLATIONS } from '../lib/i18n.ts';
import type { Language, UserRole } from '../types/shop.ts';
import {
  ChaiCupSvg,
  DagdushethArchSvg,
  ModakSvg,
  PuneriPatyaHeading,
} from './PuneriIllustrations.tsx';
import { StandardFooter } from './StandardFooter.tsx';

export type AuthMode = 'login' | 'signup';

interface AuthScreenProps {
  mode: AuthMode;
  language: Language;
  theme?: 'light' | 'dark';
  authBusy?: boolean;
  initialRole?: UserRole;
  lockRole?: boolean;
  inviteShopName?: string;
  onChangeMode: (mode: AuthMode) => void;
  onChangeLanguage: (lang: Language) => void;
  onToggleTheme?: () => void;
  onBackHome: () => void;
  onGoogleContinue: (role: UserRole) => Promise<void>;
  onPhoneVerified: (payload: {
    ownerName: string;
    ownerPhone: string;
    mode: AuthMode;
    role: UserRole;
  }) => void;
  onContinueAsGuest: (role: UserRole) => void;
}

const DEMO_CODE = '123456';

export const AuthScreen: React.FC<AuthScreenProps> = ({
  mode,
  language,
  theme = 'light',
  authBusy = false,
  initialRole = 'shopkeeper',
  lockRole = false,
  inviteShopName,
  onChangeMode,
  onChangeLanguage,
  onToggleTheme,
  onBackHome,
  onGoogleContinue,
  onPhoneVerified,
  onContinueAsGuest,
}) => {
  const t = TRANSLATIONS[language];
  const [role, setRole] = useState<UserRole>(initialRole);
  const [ownerName, setOwnerName] = useState('');
  const [phone, setPhone] = useState('');
  const [otpStep, setOtpStep] = useState(false);
  const [otpInput, setOtpInput] = useState(DEMO_CODE);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    setRole(initialRole);
  }, [initialRole]);

  const handlePhoneSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanPhone = phone.replace(/\D/g, '');
    if (mode === 'signup' && !ownerName.trim()) {
      setErrorMsg(t.ownerNameLabel);
      return;
    }
    if (!/^\d{10}$/.test(cleanPhone)) {
      setErrorMsg(t.phoneValidationError);
      return;
    }

    if (!otpStep) {
      setErrorMsg(null);
      setPhone(cleanPhone);
      setOtpStep(true);
      return;
    }

    if (otpInput.trim() !== DEMO_CODE) {
      setErrorMsg(`Demo code: ${DEMO_CODE}`);
      return;
    }

    setErrorMsg(null);
    onPhoneVerified({
      ownerName: ownerName.trim() || (role === 'supplier' ? 'Supplier' : 'Shopkeeper'),
      ownerPhone: cleanPhone,
      mode,
      role,
    });
  };

  return (
    <div className="min-h-screen bg-[#FFF8E7] dark:bg-slate-950 text-slate-900 dark:text-slate-100 flex flex-col">
      <div className="gg-paithani-strip" />

      <header className="w-full bg-white/95 dark:bg-slate-900/95 border-b border-amber-200/80 dark:border-slate-800 px-4 sm:px-8 py-3 flex items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onBackHome}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 dark:text-slate-300 hover:text-[#C1272D] cursor-pointer whitespace-nowrap"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>{t.backToHome}</span>
          </button>
          <span className="text-slate-300 dark:text-slate-700">|</span>
          <div className="flex items-center gap-2 font-display font-bold text-base text-[#6E141B] dark:text-amber-200 whitespace-nowrap">
            <span className="w-7 h-7 rounded-lg bg-gradient-to-br from-[#F2A900] to-[#C1272D] text-white flex items-center justify-center">
              <Store className="w-3.5 h-3.5" />
            </span>
            <span>{t.appName}</span>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {onToggleTheme && (
            <button
              type="button"
              onClick={onToggleTheme}
              aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
              title={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
              className="p-2 rounded-lg border border-amber-200/80 dark:border-slate-700 bg-amber-50/70 dark:bg-slate-800 text-[#6E141B] dark:text-amber-200 hover:bg-amber-100 dark:hover:bg-slate-700 cursor-pointer shrink-0"
            >
              {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>
          )}
          <div className="flex items-center gap-0.5 p-0.5 bg-amber-100/70 dark:bg-slate-800 rounded-lg border border-amber-200/70 dark:border-slate-700">
            {(['en', 'hinglish', 'hi', 'mr'] as Language[]).map((code) => (
              <button
                key={code}
                type="button"
                onClick={() => onChangeLanguage(code)}
                className={`px-2 py-1 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                  language === code
                    ? 'bg-white dark:bg-slate-900 text-[#6E141B] dark:text-amber-200 shadow-xs'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                {code === 'en' ? 'EN' : code === 'hinglish' ? 'Hinglish' : code === 'hi' ? 'हिंदी' : 'मराठी'}
              </button>
            ))}
          </div>
        </div>
      </header>

      <main className="flex-1 flex items-center justify-center px-4 py-8 sm:py-12">
        <div className="w-full max-w-4xl grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
          {/* Left Heritage Panel */}
          <div className="lg:col-span-5 bg-white dark:bg-slate-900 border border-amber-200/80 dark:border-slate-800 rounded-2xl p-6 flex flex-col justify-between gap-6 shadow-xs">
            <PuneriPatyaHeading
              kicker="तुमचा गल्ला, तुमचा गुरू"
              title={mode === 'login' ? t.loginBtn : t.getStartedBtn}
              subtitle={mode === 'login' ? t.authLoginSubtitle : t.authSignupSubtitle}
            />

            <div className="flex items-center justify-around py-4 text-[#6E141B] dark:text-amber-200">
              <ChaiCupSvg className="w-12 h-12" />
              <DagdushethArchSvg className="w-24 h-24" />
              <ModakSvg className="w-12 h-12" />
            </div>

            <p className="text-xs text-slate-500 dark:text-slate-400 text-center">
              {authBusy ? t.puneriLoadingText : t.puneriTagline}
            </p>
          </div>

          {/* Right Form Card */}
          <div className="lg:col-span-7 bg-white dark:bg-slate-900 border border-amber-200/80 dark:border-slate-800 rounded-2xl p-6 sm:p-8 shadow-xs space-y-5">
            {/* Login / Sign up Toggle */}
            <div className="flex items-center justify-between gap-3 border-b border-amber-100 dark:border-slate-800 pb-4">
              <h2 className="text-xl font-display font-bold text-[#6E141B] dark:text-amber-100">
                {mode === 'login' ? t.authLoginTitle : t.authSignupTitle}
              </h2>
              <div className="inline-flex p-0.5 rounded-lg bg-amber-100/70 dark:bg-slate-800 shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    onChangeMode('login');
                    setOtpStep(false);
                    setErrorMsg(null);
                  }}
                  className={`px-3 py-1 text-xs font-semibold rounded-md cursor-pointer ${
                    mode === 'login'
                      ? 'bg-white dark:bg-slate-900 text-[#6E141B] dark:text-amber-200 shadow-xs'
                      : 'text-slate-600 dark:text-slate-400'
                  }`}
                >
                  {t.loginBtn}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onChangeMode('signup');
                    setOtpStep(false);
                    setErrorMsg(null);
                  }}
                  className={`px-3 py-1 text-xs font-semibold rounded-md cursor-pointer ${
                    mode === 'signup'
                      ? 'bg-white dark:bg-slate-900 text-[#6E141B] dark:text-amber-200 shadow-xs'
                      : 'text-slate-600 dark:text-slate-400'
                  }`}
                >
                  {t.getStartedBtn}
                </button>
              </div>
            </div>

            {lockRole && role === 'supplier' && (
              <div className="rounded-xl border border-teal-200 dark:border-teal-800 bg-teal-50/70 dark:bg-teal-950/30 px-3.5 py-2.5 text-xs text-teal-900 dark:text-teal-200 flex items-center gap-2">
                <Truck className="w-4 h-4 shrink-0 text-teal-700 dark:text-teal-400" />
                <span>
                  {inviteShopName
                    ? `${t.supplierConnectTitle}: ${inviteShopName}`
                    : t.supplierConnectTitle}
                </span>
              </div>
            )}

            {/* Explicit Role Selector: Shopkeeper vs Supplier */}
            <div className="space-y-2">
              <p className="text-xs font-semibold text-slate-600 dark:text-slate-400">
                {t.roleSelectorTitle}
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <button
                  type="button"
                  disabled={lockRole}
                  onClick={() => setRole('shopkeeper')}
                  className={`text-left p-3 rounded-xl border transition-colors flex items-start gap-2.5 cursor-pointer disabled:cursor-default ${
                    role === 'shopkeeper'
                      ? 'border-[#C1272D] bg-[#FFF8E7] dark:bg-amber-950/30 dark:border-[#F5B82E]'
                      : 'border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700 opacity-75'
                  }`}
                >
                  <span
                    className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${
                      role === 'shopkeeper'
                        ? 'bg-[#C1272D] text-white dark:bg-[#F5B82E] dark:text-[#14110F]'
                        : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    <Store className="w-4 h-4" />
                  </span>
                  <span className="min-w-0">
                    <span className="block text-sm font-bold text-slate-900 dark:text-slate-50">
                      {t.roleShopkeeperCard}
                    </span>
                    <span className="block text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 leading-snug">
                      {t.roleShopkeeperDesc}
                    </span>
                  </span>
                </button>

                <button
                  type="button"
                  disabled={lockRole}
                  onClick={() => setRole('supplier')}
                  className={`text-left p-3 rounded-xl border transition-colors flex items-start gap-2.5 cursor-pointer disabled:cursor-default ${
                    role === 'supplier'
                      ? 'border-[#24756B] bg-teal-50/60 dark:bg-teal-950/30 dark:border-[#2F8F83]'
                      : 'border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700 opacity-75'
                  }`}
                >
                  <span
                    className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${
                      role === 'supplier'
                        ? 'bg-[#24756B] text-white dark:bg-[#2F8F83] dark:text-[#14110F]'
                        : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    <Truck className="w-4 h-4" />
                  </span>
                  <span className="min-w-0">
                    <span className="block text-sm font-bold text-slate-900 dark:text-slate-50">
                      {t.roleSupplierCard}
                    </span>
                    <span className="block text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 leading-snug">
                      {t.roleSupplierDesc}
                    </span>
                  </span>
                </button>
              </div>
            </div>

            {/* Option 1: Continue with Google */}
            <button
              type="button"
              disabled={authBusy}
              onClick={() => void onGoogleContinue(role)}
              className="w-full flex items-center justify-center gap-3 px-4 py-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-sm font-semibold text-slate-900 dark:text-slate-100 transition-colors cursor-pointer disabled:opacity-60 min-h-[46px]"
            >
              {authBusy ? (
                <Loader2 className="w-4 h-4 animate-spin text-[#C1272D]" />
              ) : (
                <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                  <path
                    fill="#4285F4"
                    d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
                  />
                  <path
                    fill="#34A853"
                    d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
                  />
                  <path
                    fill="#FBBC05"
                    d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
                  />
                  <path
                    fill="#EA4335"
                    d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
                  />
                </svg>
              )}
              <span>{authBusy ? t.puneriLoadingText : t.continueWithGoogle}</span>
            </button>

            <div className="flex items-center gap-3 text-xs text-slate-500 dark:text-slate-400">
              <div className="h-px flex-1 bg-slate-200 dark:bg-slate-800" />
              <span>{t.authOrDivider}</span>
              <div className="h-px flex-1 bg-slate-200 dark:bg-slate-800" />
            </div>

            {/* Option 2: Phone number + Demo verification code */}
            <form onSubmit={handlePhoneSubmit} className="space-y-4">
              {mode === 'signup' && (
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                    {t.ownerNameLabel}
                  </label>
                  <input
                    type="text"
                    required
                    value={ownerName}
                    onChange={(e) => setOwnerName(e.target.value)}
                    placeholder={t.ownerNamePlaceholder}
                    className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm focus:outline-none focus:ring-2 focus:ring-[#F2A900]"
                  />
                </div>
              )}

              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                  {t.ownerPhoneLabel}
                </label>
                <div className="flex">
                  <span className="inline-flex items-center px-3 rounded-l-lg border border-r-0 border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-500 text-sm font-mono">
                    +91
                  </span>
                  <input
                    type="tel"
                    inputMode="numeric"
                    maxLength={10}
                    required
                    value={phone}
                    onChange={(e) => {
                      setPhone(e.target.value.replace(/\D/g, '').slice(0, 10));
                      setOtpStep(false);
                    }}
                    placeholder={t.ownerPhonePlaceholder}
                    className="flex-1 px-3.5 py-2.5 rounded-r-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm font-mono tabular-nums focus:outline-none focus:ring-2 focus:ring-[#F2A900]"
                  />
                </div>
              </div>

              {otpStep && (
                <div className="rounded-xl border border-amber-200 dark:border-amber-800 bg-[#FFF8E7] dark:bg-amber-950/30 p-4 space-y-2">
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <span className="text-xs font-semibold text-[#6E141B] dark:text-amber-200">
                      {t.demoOtpTitle}
                    </span>
                    <span className="font-mono text-xs font-bold px-2.5 py-0.5 rounded bg-white dark:bg-slate-900 border border-amber-300 dark:border-amber-700 text-[#C1272D] dark:text-amber-300">
                      Demo code: {DEMO_CODE}
                    </span>
                  </div>
                  <p className="text-xs text-slate-600 dark:text-slate-400">
                    {t.demoOtpSubtitle}
                  </p>
                  <input
                    type="text"
                    inputMode="numeric"
                    maxLength={6}
                    value={otpInput}
                    onChange={(e) => setOtpInput(e.target.value.replace(/\D/g, '').slice(0, 6))}
                    className="w-40 px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono text-base tracking-widest text-center focus:outline-none focus:ring-2 focus:ring-[#F2A900]"
                  />
                </div>
              )}

              {errorMsg && (
                <p className="text-xs text-[#C1272D] dark:text-red-400 font-medium">{errorMsg}</p>
              )}

              <button
                type="submit"
                className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-[#C1272D] hover:bg-[#9F1E23] text-white text-sm font-semibold transition-colors cursor-pointer min-h-[46px]"
              >
                <Phone className="w-4 h-4" />
                <span>{otpStep ? t.verifyOtpBtn : t.nextStep}</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </form>

            {/* Option 3: Continue as guest (demo) + mode switch */}
            <div className="pt-4 border-t border-amber-100 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <button
                type="button"
                onClick={() => onContinueAsGuest(role)}
                className="px-4 py-2 rounded-lg border border-amber-300 dark:border-slate-700 bg-[#FFF8E7] dark:bg-slate-800 text-xs font-semibold text-[#6E141B] dark:text-amber-200 hover:bg-amber-100/70 dark:hover:bg-slate-700 cursor-pointer whitespace-nowrap"
              >
                {role === 'supplier' ? t.demoAsSupplier : t.demoAsShopkeeper}
              </button>

              <button
                type="button"
                onClick={() => {
                  onChangeMode(mode === 'login' ? 'signup' : 'login');
                  setOtpStep(false);
                  setErrorMsg(null);
                }}
                className="text-xs font-medium text-[#C1272D] dark:text-amber-300 hover:underline cursor-pointer text-left sm:text-right"
              >
                {mode === 'login' ? t.switchToSignup : t.switchToLogin}
              </button>
            </div>
          </div>
        </div>
      </main>
      <StandardFooter language={language} />
    </div>
  );
};

