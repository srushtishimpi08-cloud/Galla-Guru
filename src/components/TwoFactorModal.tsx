import React, { useState } from 'react';
import { Lock, ShieldCheck } from 'lucide-react';
import { TRANSLATIONS } from '../lib/i18n.ts';
import type { Language } from '../types/shop.ts';

interface TwoFactorModalProps {
  language: Language;
  expectedCode: string;
  onVerified: () => void;
  onCancel: () => void;
}

export const TwoFactorModal: React.FC<TwoFactorModalProps> = ({
  language,
  expectedCode,
  onVerified,
  onCancel,
}) => {
  const t = TRANSLATIONS[language];
  const [code, setCode] = useState('');
  const [error, setError] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (code.trim() === expectedCode) {
      setError(false);
      onVerified();
    } else {
      setError(true);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <form
        onSubmit={handleSubmit}
        className="w-full max-w-sm rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 shadow-xl space-y-4"
      >
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-lg bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-400 flex items-center justify-center">
            <ShieldCheck className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              {t.mfaTitle}
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">{t.mfaVerifyPrompt}</p>
          </div>
        </div>

        <div className="rounded-lg bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 px-3 py-2 text-xs text-slate-600 dark:text-slate-300 flex items-center justify-between">
          <span>Verification code:</span>
          <span className="font-mono font-semibold text-slate-900 dark:text-slate-100 tracking-widest">
            {expectedCode}
          </span>
        </div>

        <div className="relative">
          <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            inputMode="numeric"
            maxLength={6}
            value={code}
            onChange={(e) => setCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
            placeholder="000000"
            className="w-full pl-9 pr-3 py-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 font-mono text-base tracking-widest focus:outline-none focus:ring-2 focus:ring-blue-600"
          />
        </div>

        {error && (
          <p className="text-xs text-red-600 dark:text-red-400">
            Invalid 6-digit code. Please try again.
          </p>
        )}

        <div className="flex items-center justify-end gap-2 pt-1">
          <button
            type="button"
            onClick={onCancel}
            className="px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-300 cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="submit"
            className="px-4 py-2 rounded-lg bg-blue-700 hover:bg-blue-800 text-white text-xs font-semibold cursor-pointer"
          >
            Verify
          </button>
        </div>
      </form>
    </div>
  );
};
