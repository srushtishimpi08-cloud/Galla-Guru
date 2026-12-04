import type { Language, ShopType } from '../types/shop.ts';

export type StoreThemeId = 'kirana' | 'clothing' | 'classic';
export type StoreThemePreference = 'auto' | StoreThemeId;

export interface StoreThemeTokens {
  id: StoreThemeId;
  label: string;
  marathiSub: string;
  canvasBg: string;
  sidebarBg: string;
  headerBg: string;
  cardBg: string;
  khataSurface: string;
  cardBorder: string;
  activeNav: string;
  primaryBtn: string;
  accentText: string;
  accentSoftBg: string;
  kunkuBadgeText: string;
  kunkuSurface: string;
  logoBg: string;
  greetingBorder: string;
  patyaQuip: Record<Language, string>;
}

const THEME_TOKENS: Record<StoreThemeId, StoreThemeTokens> = {
  kirana: {
    id: 'kirana',
    label: 'Puneri Kirana',
    marathiSub: 'हळदी-कुंकू व सुती क्रीम थीम',
    canvasBg: 'bg-[#FFF8E7] dark:bg-[#12100D]',
    sidebarBg: 'bg-[#FFFDF6] dark:bg-[#1B1814]',
    headerBg: 'bg-[#FFFDF8]/95 dark:bg-[#1B1814]/95',
    cardBg: 'bg-white dark:bg-[#1B1814]',
    khataSurface: 'bg-[#FFF4D6]/70 dark:bg-[#26211A]',
    cardBorder: 'border-amber-200/80 dark:border-amber-900/40',
    activeNav: 'bg-amber-100/85 dark:bg-amber-900/40 text-[#6E141B] dark:text-amber-200 font-semibold',
    primaryBtn: 'bg-[#C1272D] hover:bg-[#9F1E23] text-white',
    accentText: 'text-[#6E141B] dark:text-amber-300',
    accentSoftBg: 'bg-[#FFF4D6] dark:bg-amber-950/50',
    kunkuBadgeText: 'text-[#C1272D] dark:text-red-400',
    kunkuSurface: 'bg-red-50/75 dark:bg-red-950/35 border-red-200 dark:border-red-900/60',
    logoBg: 'bg-gradient-to-br from-[#F2A900] to-[#C1272D] text-white',
    greetingBorder: 'border-[#F2A900]/50 dark:border-amber-800/60',
    patyaQuip: {
      en: 'Puneri Rule: Check stock before shelf goes empty.',
      hinglish: 'Puneri Patya: Maal khatam hone se pehle hi order nikalna chahiye.',
      hi: 'पुणेरी नियम: शेल्फ खाली होने से पहले ही अगला ऑर्डर तैयार रखें।',
      mr: 'पुणेरी पाटी: रॅक रिकामा होण्याआधीच माल मागवा — गल्ला कधीच थांबत नाही!',
    },
  },
  clothing: {
    id: 'clothing',
    label: 'Sleek Paithani',
    marathiSub: 'पैठणी मोरपिसी व जरी थीम',
    canvasBg: 'bg-[#FAF8F5] dark:bg-[#100E16]',
    sidebarBg: 'bg-[#F6F3FA] dark:bg-[#181423]',
    headerBg: 'bg-white/95 dark:bg-[#181423]/95',
    cardBg: 'bg-white dark:bg-[#181423]',
    khataSurface: 'bg-[#F5F0FA] dark:bg-[#221C31]',
    cardBorder: 'border-[#D4AF37]/45 dark:border-[#D4AF37]/25',
    activeNav: 'bg-[#0F4C5C]/10 dark:bg-[#0F4C5C]/35 text-[#0F4C5C] dark:text-teal-200 font-semibold',
    primaryBtn: 'bg-[#0F4C5C] hover:bg-[#0B3A47] text-white',
    accentText: 'text-[#0F4C5C] dark:text-teal-300',
    accentSoftBg: 'bg-purple-50 dark:bg-purple-950/40',
    kunkuBadgeText: 'text-[#831843] dark:text-pink-300',
    kunkuSurface: 'bg-rose-50/75 dark:bg-rose-950/35 border-rose-200 dark:border-rose-900/60',
    logoBg: 'bg-gradient-to-br from-[#0F4C5C] via-[#6B21A8] to-[#831843] text-[#FDE68A]',
    greetingBorder: 'border-[#D4AF37]/55 dark:border-[#D4AF37]/30',
    patyaQuip: {
      en: 'Paithani Weave: Keep trending sizes & festive weaves stocked.',
      hinglish: 'Paithani Touch: Trending sizes aur festive collection hamesha ready rakhein.',
      hi: 'पैठणी टच: त्यौहारी और चलने वाले साइज हमेशा तैयार रखें।',
      mr: 'पैठणी थाट: सणासुदीचा व चालणाऱ्या साइजचा साठा नेहमी सज्ज ठेवा!',
    },
  },
  classic: {
    id: 'classic',
    label: 'Puneri Classic',
    marathiSub: 'हळदी-कुंकू स्वच्छ थीम',
    canvasBg: 'bg-[#FFF8E7] dark:bg-slate-950',
    sidebarBg: 'bg-white dark:bg-slate-900',
    headerBg: 'bg-white/95 dark:bg-slate-900/95',
    cardBg: 'bg-white dark:bg-slate-900',
    khataSurface: 'bg-[#FFF4D6]/65 dark:bg-slate-800/50',
    cardBorder: 'border-amber-200/75 dark:border-slate-800',
    activeNav: 'bg-amber-50 dark:bg-amber-950/40 text-[#6E141B] dark:text-amber-300 font-semibold',
    primaryBtn: 'bg-[#C1272D] hover:bg-[#9F1E23] text-white',
    accentText: 'text-[#6E141B] dark:text-amber-300',
    accentSoftBg: 'bg-[#FFF4D6] dark:bg-amber-950/40',
    kunkuBadgeText: 'text-[#C1272D] dark:text-red-400',
    kunkuSurface: 'bg-red-50/70 dark:bg-red-950/30 border-red-200 dark:border-red-900/60',
    logoBg: 'bg-gradient-to-br from-[#F2A900] to-[#C1272D] text-white',
    greetingBorder: 'border-[#F2A900]/45 dark:border-slate-800',
    patyaQuip: {
      en: 'Calm ledger, faster restock — zero notebook hassle.',
      hinglish: 'Hisaab ek jagah, notebook ki chinta khatam.',
      hi: 'सारा हिसाब एक जगह — बिना किसी रजिस्टर या कॉपी के।',
      mr: 'तुमचा गल्ला, तुमचा गुरू — वही-खात्याची चिंता कायमची मिटली!',
    },
  },
};

export function resolveStoreTheme(
  shopType: ShopType | undefined,
  preference: StoreThemePreference = 'auto'
): StoreThemeTokens {
  if (preference !== 'auto') {
    return THEME_TOKENS[preference];
  }
  if (shopType === 'kirana') return THEME_TOKENS.kirana;
  if (shopType === 'clothing') return THEME_TOKENS.clothing;
  return THEME_TOKENS.classic;
}

export function getAllStoreThemeOptions(): Array<{ id: StoreThemePreference; label: string }> {
  return [
    { id: 'auto', label: 'Auto (Shop Type)' },
    { id: 'kirana', label: 'Puneri Kirana' },
    { id: 'clothing', label: 'Sleek Paithani' },
    { id: 'classic', label: 'Puneri Classic' },
  ];
}
