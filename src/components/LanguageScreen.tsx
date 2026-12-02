import React from 'react';
import { ArrowRight, Check, Languages } from 'lucide-react';
import { TRANSLATIONS } from '../lib/i18n.ts';
import type { Language } from '../types/shop.ts';

interface LanguageScreenProps {
  selectedLanguage: Language;
  onSelectLanguage: (lang: Language) => void;
  onContinue: () => void;
}

const LANGUAGE_CARDS: Array<{
  code: Language;
  nativeLabel: string;
  englishLabel: string;
  sampleLine: string;
}> = [
  {
    code: 'en',
    nativeLabel: 'English',
    englishLabel: 'English (India)',
    sampleLine: 'Track UPI sales, inventory, and deliveries',
  },
  {
    code: 'hinglish',
    nativeLabel: 'Hinglish',
    englishLabel: 'Hindi + English',
    sampleLine: 'UPI bikri, stock aur supplier POs track karein',
  },
  {
    code: 'hi',
    nativeLabel: 'हिंदी',
    englishLabel: 'Hindi',
    sampleLine: 'UPI बिक्री, स्टॉक और डिलीवरी का हिसाब रखें',
  },
  {
    code: 'mr',
    nativeLabel: 'मराठी',
    englishLabel: 'Marathi',
    sampleLine: 'UPI विक्री, स्टॉक आणि डिलिव्हरीचा हिशोब ठेवा',
  },
];

export const LanguageScreen: React.FC<LanguageScreenProps> = ({
  selectedLanguage,
  onSelectLanguage,
  onContinue,
}) => {
  const t = TRANSLATIONS[selectedLanguage];

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 flex flex-col items-center justify-center px-4 py-10">
      <div className="w-full max-w-4xl">
        <div className="mb-8 text-center">
          <div className="inline-flex items-center justify-center w-12 h-12 rounded-xl bg-blue-700 text-white mb-4 shadow-sm">
            <Languages className="w-6 h-6" />
          </div>
          <p className="text-sm font-medium text-blue-700 dark:text-blue-400 mb-1">
            {t.appName}
          </p>
          <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-slate-900 dark:text-slate-50 text-balance">
            {t.chooseLanguageTitle}
          </h1>
          <p className="mt-2 text-base text-slate-600 dark:text-slate-400 max-w-xl mx-auto">
            {t.chooseLanguageSubtitle}
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
          {LANGUAGE_CARDS.map((card) => {
            const isSelected = selectedLanguage === card.code;
            return (
              <button
                key={card.code}
                type="button"
                onClick={() => onSelectLanguage(card.code)}
                className={`text-left rounded-xl p-6 border transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 cursor-pointer ${
                  isSelected
                    ? 'bg-white dark:bg-slate-900 border-blue-700 dark:border-blue-500 ring-2 ring-blue-700/15 shadow-sm'
                    : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700'
                }`}
              >
                <div className="flex items-start justify-between gap-2 mb-4">
                  <div>
                    <div className="text-2xl font-bold text-slate-900 dark:text-slate-50">
                      {card.nativeLabel}
                    </div>
                    <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                      {card.englishLabel}
                    </div>
                  </div>
                  <div
                    className={`w-6 h-6 rounded-full flex items-center justify-center shrink-0 border ${
                      isSelected
                        ? 'bg-blue-700 border-blue-700 text-white'
                        : 'border-slate-300 dark:border-slate-700 text-transparent'
                    }`}
                  >
                    <Check className="w-3.5 h-3.5" />
                  </div>
                </div>
                <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                  {card.sampleLine}
                </p>
              </button>
            );
          })}
        </div>

        <div className="flex justify-center">
          <button
            type="button"
            onClick={onContinue}
            className="inline-flex items-center justify-center gap-2 px-8 py-3.5 rounded-xl bg-blue-700 hover:bg-blue-800 text-white font-semibold text-base shadow-sm transition-colors cursor-pointer min-h-[48px]"
          >
            <span>{t.continueBtn}</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
};
