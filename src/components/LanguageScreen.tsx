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
    <div className="min-h-screen bg-[#FFFDF8] dark:bg-slate-950 flex flex-col">
      <div className="gg-paithani-strip" />
      <div className="flex-1 flex flex-col items-center justify-center px-4 py-10">
        <div className="w-full max-w-4xl">
          <div className="mb-8 text-center">
            <div className="inline-flex items-center justify-center w-12 h-12 rounded-xl bg-gradient-to-br from-[#F2A900] to-[#C1272D] text-white mb-4 shadow-sm">
              <Languages className="w-6 h-6" />
            </div>
            <p className="text-sm font-semibold text-[#B45309] dark:text-amber-400 mb-1">
              {t.appName} · तुमचा गल्ला, तुमचा गुरू
            </p>
            <h1 className="text-3xl sm:text-4xl font-display font-bold tracking-tight text-slate-900 dark:text-slate-50 text-balance">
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
                  className={`text-left rounded-xl p-6 border transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500 cursor-pointer ${
                    isSelected
                      ? 'bg-white dark:bg-slate-900 border-[#D97706] dark:border-amber-500 ring-2 ring-amber-500/20 shadow-sm'
                      : 'bg-white dark:bg-slate-900 border-amber-200/70 dark:border-slate-800 hover:border-amber-400 dark:hover:border-slate-700'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2 mb-4">
                    <div>
                      <div className="text-2xl font-display font-bold text-slate-900 dark:text-slate-50">
                        {card.nativeLabel}
                      </div>
                      <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                        {card.englishLabel}
                      </div>
                    </div>
                    <div
                      className={`w-6 h-6 rounded-full flex items-center justify-center shrink-0 border ${
                        isSelected
                          ? 'bg-[#D97706] border-[#D97706] text-white'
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
              className="inline-flex items-center justify-center gap-2 px-8 py-3.5 rounded-xl bg-[#D97706] hover:bg-[#B45309] text-white font-semibold text-base shadow-sm transition-colors cursor-pointer min-h-[48px]"
            >
              <span>{t.continueBtn}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
