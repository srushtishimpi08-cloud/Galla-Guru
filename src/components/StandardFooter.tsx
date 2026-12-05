import React from 'react';
import { Store } from 'lucide-react';
import type { Language } from '../types/shop.ts';

interface StandardFooterProps {
  language: Language;
  variant?: 'default' | 'landing';
  className?: string;
}

const FOOTER_COPY: Record<
  Language,
  {
    brand: string;
    tagline: string;
    origin: string;
    copyright: string;
  }
> = {
  en: {
    brand: 'Galla Guru / गल्ला गुरू',
    tagline: 'Every shop, smarter.',
    origin: 'Made in Pune',
    copyright: '© 2026 Galla Guru',
  },
  hinglish: {
    brand: 'Galla Guru / गल्ला गुरू',
    tagline: 'Har dukaan, ab smart.',
    origin: 'Made in Pune',
    copyright: '© 2026 Galla Guru',
  },
  hi: {
    brand: 'Galla Guru / गल्ला गुरू',
    tagline: 'हर दुकान, अब स्मार्ट.',
    origin: 'पुणे में निर्मित · Made in Pune',
    copyright: '© 2026 गल्ला गुरू',
  },
  mr: {
    brand: 'Galla Guru / गल्ला गुरू',
    tagline: 'प्रत्येक दुकान, आता स्मार्ट.',
    origin: 'पुण्यात घडवलेले · Made in Pune',
    copyright: '© 2026 गल्ला गुरू',
  },
};

export const StandardFooter: React.FC<StandardFooterProps> = ({
  language,
  variant = 'default',
  className = '',
}) => {
  const copy = FOOTER_COPY[language];

  if (variant === 'landing') {
    return (
      <footer
        className={`relative z-10 border-t border-[#E2D6C3] dark:border-[#3A2F27] bg-[#FAF6EE]/95 dark:bg-[#14110F]/95 ${className}`}
      >
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-7 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-2.5 font-display font-bold text-base text-[#1C1714] dark:text-[#F4EBDD]">
            <Store className="w-4 h-4 text-[#C77A00] dark:text-[#F5B82E] shrink-0" />
            <span>{copy.brand}</span>
          </div>

          <p className="text-xs sm:text-sm text-[#5C5043] dark:text-[#BFB2A0] text-left sm:text-center">
            {copy.tagline}
          </p>

          <div className="flex items-center gap-3 text-xs sm:text-sm font-semibold text-[#24756B] dark:text-[#2F8F83] shrink-0">
            <span className="inline-flex items-center gap-2">
              <span
                className="inline-block w-1.5 h-1.5 rounded-full bg-[#24756B] dark:bg-[#2F8F83]"
                aria-hidden="true"
              />
              <span>{copy.origin}</span>
            </span>
            <span className="text-[#8A7D6D] dark:text-[#8E8272] font-normal">· {copy.copyright}</span>
          </div>
        </div>
      </footer>
    );
  }

  return (
    <footer
      className={`border-t border-slate-200/80 dark:border-slate-800/80 bg-white/80 dark:bg-slate-900/80 backdrop-blur-xs ${className}`}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 text-xs">
        <div className="flex items-center gap-2 font-display font-bold text-slate-900 dark:text-slate-100">
          <Store className="w-3.5 h-3.5 text-[#C77A00] dark:text-[#F5B82E] shrink-0" />
          <span>{copy.brand}</span>
        </div>

        <p className="text-slate-600 dark:text-slate-400 text-left sm:text-center">
          {copy.tagline}
        </p>

        <div className="flex items-center gap-2.5 text-slate-500 dark:text-slate-400 shrink-0">
          <span className="inline-flex items-center gap-1.5 font-medium text-[#24756B] dark:text-[#2F8F83]">
            <span
              className="inline-block w-1.5 h-1.5 rounded-full bg-[#24756B] dark:bg-[#2F8F83]"
              aria-hidden="true"
            />
            <span>{copy.origin}</span>
          </span>
          <span>· {copy.copyright}</span>
        </div>
      </div>
    </footer>
  );
};
