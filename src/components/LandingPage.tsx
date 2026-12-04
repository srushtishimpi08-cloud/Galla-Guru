import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowRight,
  BellRing,
  Bot,
  Camera,
  IndianRupee,
  Mic,
  Store,
  Truck,
} from 'lucide-react';
import type { Language } from '../types/shop.ts';

interface LandingPageProps {
  language: Language;
  onChangeLanguage: (lang: Language) => void;
  onGetStarted: () => void;
  onLogin: () => void;
  onTryDemo: () => void;
}

interface LandingFeatureItem {
  id: 'voice' | 'bill' | 'supplier' | 'upi' | 'alerts' | 'guru';
  title: string;
  desc: string;
}

interface LandingCopy {
  brandLabel: string;
  navFeatures: string;
  navHowItWorks: string;
  loginBtn: string;
  signUpBtn: string;
  heroTitleEn: string;
  heroTitleDeva: string;
  tagline: string;
  heroSubheading: string;
  getStartedBtn: string;
  tryDemoBtn: string;
  illustrationCaption: string;
  featuresTitleLead: string;
  featuresTitleAccent: string;
  features: LandingFeatureItem[];
  howItWorksLead: string;
  howItWorksAccent: string;
  howItWorksSteps: string[];
  whyItMattersText: string;
  finalCtaLead: string;
  finalCtaAccent: string;
  finalCtaEnd: string;
  footerMadeInPune: string;
}

const LANDING_COPY: Record<Language, LandingCopy> = {
  en: {
    brandLabel: 'Galla Guru / गल्ला गुरू',
    navFeatures: 'Features',
    navHowItWorks: 'How it works',
    loginBtn: 'Login',
    signUpBtn: 'Sign up',
    heroTitleEn: 'Galla Guru',
    heroTitleDeva: 'गल्ला गुरू',
    tagline: 'Every shop, smarter.',
    heroSubheading:
      "Your shop's AI business partner. Track stock, suppliers and UPI sales in one place.",
    getStartedBtn: 'Get started',
    tryDemoBtn: 'Try the demo',
    illustrationCaption: 'Puneri Patya · Modak · Pune Metro · Chai',
    featuresTitleLead: 'What Galla Guru does for your ',
    featuresTitleAccent: 'shop',
    features: [
      {
        id: 'voice',
        title: 'Voice in your language',
        desc: 'Speak your stock and sales in Marathi, Hindi or English.',
      },
      {
        id: 'bill',
        title: 'Photograph your bill',
        desc: 'Gemini reads supplier invoices and builds your item list.',
      },
      {
        id: 'supplier',
        title: 'Supplier connection',
        desc: 'Wholesalers update delivery dates and delays, and you see alerts instantly.',
      },
      {
        id: 'upi',
        title: 'UPI sales insights',
        desc: 'Busiest hours, best days, earnings and profit.',
      },
      {
        id: 'alerts',
        title: 'Smart stock alerts',
        desc: 'Know what is running out before it does.',
      },
      {
        id: 'guru',
        title: 'Guru advisor',
        desc: 'Simple advice that connects your sales, stock and deliveries.',
      },
    ],
    howItWorksLead: 'How it ',
    howItWorksAccent: 'works',
    howItWorksSteps: [
      'Sign up',
      'Add your stock by voice or bill photo',
      'Connect your suppliers',
      'Get alerts and advice',
    ],
    whyItMattersText:
      'Local shopkeepers lose real sales every week to unexpected stock-outs and silent supplier delays—Galla Guru spots both before your shelves run empty.',
    finalCtaLead: 'Start running your shop ',
    finalCtaAccent: 'smarter',
    finalCtaEnd: ' today.',
    footerMadeInPune: 'Made in Pune',
  },
  hinglish: {
    brandLabel: 'Galla Guru / गल्ला गुरू',
    navFeatures: 'Features',
    navHowItWorks: 'Kaise kaam karta hai',
    loginBtn: 'Login',
    signUpBtn: 'Sign up',
    heroTitleEn: 'Galla Guru',
    heroTitleDeva: 'गल्ला गुरू',
    tagline: 'Har dukaan, ab smart.',
    heroSubheading:
      'Aapki dukaan ka AI business partner. Stock, suppliers aur UPI bikri ek hi jagah track karein.',
    getStartedBtn: 'Get started',
    tryDemoBtn: 'Try the demo',
    illustrationCaption: 'Puneri Patya · Modak · Pune Metro · Chai',
    featuresTitleLead: 'Galla Guru aapki ',
    featuresTitleAccent: 'dukaan ke liye',
    features: [
      {
        id: 'voice',
        title: 'Apni bhasha mein aawaz se entry',
        desc: 'Marathi, Hindi ya English mein bolkar stock aur bikri darj karein.',
      },
      {
        id: 'bill',
        title: 'Bill ki photo kheechein',
        desc: 'Gemini supplier bill padhkar aapki item list khud bana deta hai.',
      },
      {
        id: 'supplier',
        title: 'Supplier connection',
        desc: 'Wholesalers delivery date ya delay update karte hain aur aapko turant alert milta hai.',
      },
      {
        id: 'upi',
        title: 'UPI sales insights',
        desc: 'Sabse bheed wale ghante, best din, kamai aur munafa ek nazar mein.',
      },
      {
        id: 'alerts',
        title: 'Smart stock alerts',
        desc: 'Koi bhi saaman khatam hone se pehle hi jaan lein.',
      },
      {
        id: 'guru',
        title: 'Guru advisor',
        desc: 'Aasan salah jo aapki bikri, stock aur deliveries ko aapas mein jodti hai.',
      },
    ],
    howItWorksLead: 'Kaise kaam ',
    howItWorksAccent: 'karta hai',
    howItWorksSteps: [
      'Sign up karein',
      'Aawaz ya bill photo se stock jodein',
      'Apne suppliers connect karein',
      'Alerts aur smart salah paayein',
    ],
    whyItMattersText:
      'Har hafte dukandar bina pata chale stock khatam hone aur supplier ki deri se grahak kho dete hain — Galla Guru dono ko samay se pehle rokta hai.',
    finalCtaLead: 'Aaj hi apni dukaan ko ',
    finalCtaAccent: 'smart tareeke se',
    finalCtaEnd: ' chalayein.',
    footerMadeInPune: 'Made in Pune',
  },
  hi: {
    brandLabel: 'Galla Guru / गल्ला गुरू',
    navFeatures: 'सुविधाएँ',
    navHowItWorks: 'कैसे काम करता है',
    loginBtn: 'लॉगिन',
    signUpBtn: 'साइन अप',
    heroTitleEn: 'Galla Guru',
    heroTitleDeva: 'गल्ला गुरू',
    tagline: 'हर दुकान, अब स्मार्ट.',
    heroSubheading:
      'आपकी दुकान का AI बिज़नेस पार्टनर। स्टॉक, सप्लायर और UPI बिक्री एक ही जगह ट्रैक करें।',
    getStartedBtn: 'शुरू करें',
    tryDemoBtn: 'डेमो देखें',
    illustrationCaption: 'पुणेरी पाटी · मोदक · पुणे मेट्रो · चाय',
    featuresTitleLead: 'गल्ला गुरु आपकी दुकान के लिए ',
    featuresTitleAccent: 'क्या करता है',
    features: [
      {
        id: 'voice',
        title: 'आपकी भाषा में आवाज़ से एंट्री',
        desc: 'मराठी, हिंदी या अंग्रेज़ी में बोलकर अपना स्टॉक और बिक्री दर्ज करें।',
      },
      {
        id: 'bill',
        title: 'बिल की फोटो लें',
        desc: 'Gemini सप्लायर का बिल पढ़कर खुद आपके सामान की सूची बना देता है।',
      },
      {
        id: 'supplier',
        title: 'सप्लायर से सीधा जुड़ाव',
        desc: 'होलसेलर डिलीवरी की तारीख या देरी अपडेट करते हैं और आपको तुरंत अलर्ट मिलता है।',
      },
      {
        id: 'upi',
        title: 'UPI बिक्री की पूरी समझ',
        desc: 'सबसे व्यस्त समय, सबसे अच्छे दिन, कुल कमाई और मुनाफ़ा साफ देखें।',
      },
      {
        id: 'alerts',
        title: 'स्मार्ट स्टॉक अलर्ट',
        desc: 'कोई भी सामान खत्म होने से पहले ही समय पर जानकारी पाएं।',
      },
      {
        id: 'guru',
        title: 'गुरु सलाहकार',
        desc: 'सरल और सटीक सलाह जो आपकी बिक्री, स्टॉक और डिलीवरी को आपस में जोड़ती है।',
      },
    ],
    howItWorksLead: 'यह कैसे ',
    howItWorksAccent: 'काम करता है',
    howItWorksSteps: [
      'साइन अप करें',
      'आवाज़ या बिल की फोटो से स्टॉक जोड़ें',
      'अपने सप्लायर जोड़ें',
      'समय पर अलर्ट और सलाह पाएं',
    ],
    whyItMattersText:
      'हर हफ्ते स्थानीय दुकानदार अचानक माल खत्म होने और सप्लायर की देरी की वजह से बिक्री खो देते हैं — गल्ला गुरु समय रहते दोनों का समाधान देता है।',
    finalCtaLead: 'आज ही अपनी दुकान को और ',
    finalCtaAccent: 'स्मार्ट',
    finalCtaEnd: ' बनाएं।',
    footerMadeInPune: 'पुणे में निर्मित · Made in Pune',
  },
  mr: {
    brandLabel: 'Galla Guru / गल्ला गुरू',
    navFeatures: 'वैशिष्ट्ये',
    navHowItWorks: 'हे कसे चालते',
    loginBtn: 'लॉगिन',
    signUpBtn: 'साइन अप',
    heroTitleEn: 'Galla Guru',
    heroTitleDeva: 'गल्ला गुरू',
    tagline: 'प्रत्येक दुकान, आता स्मार्ट.',
    heroSubheading:
      'तुमच्या दुकानाचा AI बिझनेस पार्टनर. साठा, पुरवठादार आणि UPI विक्री एकाच ठिकाणी पहा.',
    getStartedBtn: 'सुरू करा',
    tryDemoBtn: 'डेमो पहा',
    illustrationCaption: 'पुणेरी पाटी · मोदक · पुणे मेट्रो · चहा',
    featuresTitleLead: 'गल्ला गुरू तुमच्या दुकानासाठी ',
    featuresTitleAccent: 'काय करतो',
    features: [
      {
        id: 'voice',
        title: 'तुमच्या भाषेत आवाजातून नोंद',
        desc: 'मराठी, हिंदी किंवा इंग्रजीत बोलून तुमचा साठा आणि विक्री नोंदवा.',
      },
      {
        id: 'bill',
        title: 'बिलाचा फोटो काढा',
        desc: 'Gemini होलसेल बिलाचे वाचन करून वस्तूंची यादी आपोआप तयार करतो.',
      },
      {
        id: 'supplier',
        title: 'पुरवठादारांशी थेट जोडणी',
        desc: 'होलसेलर डिलिव्हरीची तारीख किंवा विलंब अपडेट करतात आणि तुम्हाला लगेच अलर्ट मिळतो.',
      },
      {
        id: 'upi',
        title: 'UPI विक्रीचे विश्लेषण',
        desc: 'गर्दीचे तास, सर्वाधिक विक्रीचे दिवस, कमाई आणि नफा एका दृष्टिक्षेपात.',
      },
      {
        id: 'alerts',
        title: 'स्मार्ट साठा सूचना',
        desc: 'कोणतीही वस्तू संपण्यापूर्वीच तिची वेळेवर माहिती मिळवा.',
      },
      {
        id: 'guru',
        title: 'गुरू सल्लागार',
        desc: 'तुमची विक्री, साठा आणि डिलिव्हरी यांना जोडणारा सोपा व अचूक सल्ला.',
      },
    ],
    howItWorksLead: 'हे कसे ',
    howItWorksAccent: 'काम करते',
    howItWorksSteps: [
      'साइन अप करा',
      'आवाज किंवा बिलाच्या फोटोने साठा जोडा',
      'तुमचे पुरवठादार जोडा',
      'अलर्ट आणि सल्ला मिळवा',
    ],
    whyItMattersText:
      'माल अचानक संपल्यामुळे आणि पुरवठादारांच्या उशिरामुळे दुकानदारांचे दर आठवड्याला मोठे नुकसान होते — गल्ला गुरू दोन्ही संकटे आधीच टाळतो.',
    finalCtaLead: 'आजच तुमचे दुकान अधिक ',
    finalCtaAccent: 'स्मार्टपणे',
    finalCtaEnd: ' चालवायला सुरुवात करा.',
    footerMadeInPune: 'पुण्यात घडवलेले · Made in Pune',
  },
};

const FEATURE_ICON_MAP: Record<LandingFeatureItem['id'], React.ReactNode> = {
  voice: <Mic className="w-5 h-5" />,
  bill: <Camera className="w-5 h-5" />,
  supplier: <Truck className="w-5 h-5" />,
  upi: <IndianRupee className="w-5 h-5" />,
  alerts: <BellRing className="w-5 h-5" />,
  guru: <Bot className="w-5 h-5" />,
};

interface RevealBlockProps {
  children: React.ReactNode;
  delayMs?: number;
  className?: string;
}

const RevealBlock: React.FC<RevealBlockProps> = ({ children, delayMs = 0, className = '' }) => {
  const ref = useRef<HTMLDivElement | null>(null);
  const [revealed, setRevealed] = useState(false);

  useEffect(() => {
    const node = ref.current;
    if (!node) {
      setRevealed(true);
      return;
    }
    if (typeof IntersectionObserver === 'undefined') {
      setRevealed(true);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            setRevealed(true);
            observer.disconnect();
            break;
          }
        }
      },
      { threshold: 0.08, rootMargin: '0px 0px -24px 0px' }
    );

    observer.observe(node);
    const safetyTimer = window.setTimeout(() => setRevealed(true), 1200);
    return () => {
      observer.disconnect();
      window.clearTimeout(safetyTimer);
    };
  }, []);

  return (
    <div
      ref={ref}
      style={{ transitionDelay: `${delayMs}ms` }}
      className={`gg-reveal ${revealed ? 'gg-revealed' : ''} ${className}`}
    >
      {children}
    </div>
  );
};

/**
 * Custom warm-charcoal + saffron (#F5B82E) + warm-cream (#F4EBDD) + sparing teal (#2F8F83)
 * inline SVG tableau combining:
 * - Small shop front with a Puneri patya signboard
 * - Modak
 * - Pune Metro train on track
 * - Chai cup with rising steam
 */
const HeroSaffronScene: React.FC = () => (
  <svg
    viewBox="0 0 460 360"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className="w-full h-auto"
    role="img"
    aria-label="Puneri shop front with signboard, modak, Pune Metro train, and chai cup"
  >
    {/* Subtle concentric saffron & teal rings */}
    <circle cx="230" cy="155" r="138" stroke="#F5B82E" strokeOpacity="0.16" strokeWidth="1.2" strokeDasharray="4 6" />
    <circle cx="230" cy="155" r="106" stroke="#2F8F83" strokeOpacity="0.22" strokeWidth="1" />

    {/* Top Left: Modak motif */}
    <g transform="translate(26, 26)">
      <rect x="0" y="0" width="76" height="76" rx="16" fill="#14110F" stroke="#3A2F27" strokeWidth="1.5" />
      <path
        d="M38 15C38 15 55 31 55 44C55 53.5 47.4 60 38 60C28.6 60 21 53.5 21 44C21 31 38 15 38 15Z"
        stroke="#F5B82E"
        strokeWidth="2.1"
        strokeLinejoin="round"
        fill="#F5B82E"
        fillOpacity="0.1"
      />
      <path d="M38 15C35 28 33.5 44 33.5 59" stroke="#F4EBDD" strokeOpacity="0.85" strokeWidth="1.3" strokeLinecap="round" />
      <path d="M38 15C41 28 42.5 44 42.5 59" stroke="#F4EBDD" strokeOpacity="0.85" strokeWidth="1.3" strokeLinecap="round" />
      <path d="M25 49C31 52 45 52 51 49" stroke="#F5B82E" strokeOpacity="0.7" strokeWidth="1.3" strokeLinecap="round" />
    </g>

    {/* Top Right: Chai cup with steam */}
    <g transform="translate(358, 26)">
      <rect x="0" y="0" width="76" height="76" rx="16" fill="#14110F" stroke="#3A2F27" strokeWidth="1.5" />
      <path d="M29 22C29 18 33 17 33 13" stroke="#F4EBDD" strokeWidth="1.5" strokeLinecap="round" />
      <path d="M39 21C39 17 43 16 43 12" stroke="#F5B82E" strokeWidth="1.5" strokeLinecap="round" />
      <path
        d="M21 29H49V44C49 51.2 43.2 57 36 57H34C26.8 57 21 51.2 21 44V29Z"
        stroke="#F5B82E"
        strokeWidth="2.1"
        strokeLinejoin="round"
        fill="#F5B82E"
        fillOpacity="0.1"
      />
      <path d="M49 34H53.5C56.2 34 58.2 36 58.2 38.7C58.2 41.4 56.2 43.5 53.5 43.5H49" stroke="#F4EBDD" strokeWidth="1.8" strokeLinecap="round" />
      <path d="M16 61H54" stroke="#F5B82E" strokeWidth="2" strokeLinecap="round" />
    </g>

    {/* Center Focal: Small Shop Front with Puneri Patya Signboard */}
    <g transform="translate(112, 42)">
      {/* Puneri Patya signboard on roof */}
      <rect x="34" y="6" width="168" height="36" rx="6" fill="#14110F" stroke="#F5B82E" strokeWidth="2.2" />
      <rect x="39" y="11" width="158" height="26" rx="3" stroke="#3A2F27" strokeWidth="1.1" />
      <text
        x="118"
        y="29"
        textAnchor="middle"
        fill="#F4EBDD"
        fontSize="14"
        fontWeight="700"
        fontFamily="Noto Sans Devanagari, Baloo 2, sans-serif"
      >
        गल्ला गुरू
      </text>
      {/* Signboard struts */}
      <line x1="68" y1="42" x2="68" y2="54" stroke="#F5B82E" strokeWidth="2" />
      <line x1="168" y1="42" x2="168" y2="54" stroke="#F5B82E" strokeWidth="2" />

      {/* Shop Canopy / Awning */}
      <path
        d="M22 54H214L224 78H12L22 54Z"
        fill="#F5B82E"
        fillOpacity="0.15"
        stroke="#F5B82E"
        strokeWidth="2"
        strokeLinejoin="round"
      />
      {/* Scallops under awning */}
      <path
        d="M12 78C12 85 25 85 25 78C25 85 38 85 38 78C38 85 51 85 51 78C51 85 64 85 64 78C64 85 77 85 77 78C77 85 90 85 90 78C90 85 103 85 103 78C103 85 116 85 116 78C116 85 129 85 129 78C129 85 142 85 142 78C142 85 155 85 155 78C155 85 168 85 168 78C168 85 181 85 181 78C181 85 194 85 194 78C194 85 207 85 207 78C207 85 224 85 224 78"
        stroke="#F4EBDD"
        strokeOpacity="0.8"
        strokeWidth="1.5"
        strokeLinecap="round"
      />

      {/* Shop Body & Counter */}
      <rect x="24" y="84" width="188" height="106" rx="4" fill="#14110F" fillOpacity="0.72" stroke="#F5B82E" strokeWidth="2" />
      {/* Left Shelf Window */}
      <rect x="38" y="98" width="96" height="54" rx="4" stroke="#F4EBDD" strokeOpacity="0.85" strokeWidth="1.6" />
      <line x1="38" y1="125" x2="134" y2="125" stroke="#F5B82E" strokeOpacity="0.7" strokeWidth="1.4" />
      {/* Jars / Stock silhouettes */}
      <rect x="46" y="105" width="14" height="16" rx="3" stroke="#F5B82E" strokeWidth="1.4" />
      <rect x="66" y="103" width="16" height="18" rx="3" stroke="#2F8F83" strokeWidth="1.5" />
      <rect x="88" y="107" width="14" height="14" rx="3" stroke="#F4EBDD" strokeOpacity="0.8" strokeWidth="1.4" />
      <rect x="108" y="104" width="18" height="17" rx="3" stroke="#F5B82E" strokeWidth="1.4" />
      <rect x="48" y="132" width="18" height="15" rx="2" stroke="#F4EBDD" strokeOpacity="0.8" strokeWidth="1.4" />
      <rect x="74" y="130" width="22" height="17" rx="2" stroke="#F5B82E" strokeWidth="1.4" />
      <rect x="104" y="133" width="20" height="14" rx="2" stroke="#2F8F83" strokeWidth="1.5" />

      {/* Counter desk */}
      <rect x="34" y="158" width="104" height="14" rx="2" fill="#F5B82E" fillOpacity="0.16" stroke="#F5B82E" strokeWidth="1.5" />

      {/* Shop Door & QR Stand */}
      <rect x="150" y="98" width="48" height="92" rx="4" stroke="#F5B82E" strokeWidth="1.8" />
      <rect x="158" y="108" width="32" height="36" rx="2" stroke="#F4EBDD" strokeOpacity="0.65" strokeWidth="1.3" />
      <circle cx="158" cy="154" r="2.2" fill="#2F8F83" />
      {/* Shop ground plinth */}
      <line x1="12" y1="190" x2="224" y2="190" stroke="#F4EBDD" strokeWidth="2" strokeLinecap="round" />
    </g>

    {/* Bottom: Pune Metro Train on Elevated Track */}
    <g transform="translate(24, 248)">
      {/* Elevated viaduct rail */}
      <line x1="12" y1="68" x2="400" y2="68" stroke="#2F8F83" strokeWidth="2.2" strokeLinecap="round" />
      <line x1="28" y1="76" x2="384" y2="76" stroke="#3A2F27" strokeWidth="1.6" strokeLinecap="round" />
      {/* Viaduct pillars */}
      <line x1="88" y1="76" x2="88" y2="92" stroke="#3A2F27" strokeWidth="3" strokeLinecap="round" />
      <line x1="206" y1="76" x2="206" y2="92" stroke="#3A2F27" strokeWidth="3" strokeLinecap="round" />
      <line x1="324" y1="76" x2="324" y2="92" stroke="#3A2F27" strokeWidth="3" strokeLinecap="round" />

      {/* Streamlined Pune Metro Coaches */}
      <path
        d="M42 54H354C366 54 378 44 378 33C378 21 367 14 352 14H56C44 14 34 23 34 34V47C34 51 37.5 54 42 54Z"
        fill="#14110F"
        stroke="#F5B82E"
        strokeWidth="2.2"
        strokeLinejoin="round"
      />
      {/* Coach divider & muted teal speed stripe */}
      <line x1="198" y1="14" x2="198" y2="54" stroke="#3A2F27" strokeWidth="1.5" />
      <path d="M36 42H374" stroke="#2F8F83" strokeWidth="2" />
      {/* Coach windows */}
      <rect x="52" y="22" width="28" height="14" rx="3" stroke="#F4EBDD" strokeWidth="1.5" />
      <rect x="90" y="22" width="28" height="14" rx="3" stroke="#F4EBDD" strokeWidth="1.5" />
      <rect x="128" y="22" width="28" height="14" rx="3" stroke="#F4EBDD" strokeWidth="1.5" />
      <rect x="166" y="22" width="22" height="14" rx="3" stroke="#F4EBDD" strokeWidth="1.5" />
      <rect x="210" y="22" width="28" height="14" rx="3" stroke="#F4EBDD" strokeWidth="1.5" />
      <rect x="248" y="22" width="28" height="14" rx="3" stroke="#F4EBDD" strokeWidth="1.5" />
      <rect x="286" y="22" width="28" height="14" rx="3" stroke="#F4EBDD" strokeWidth="1.5" />
      <path d="M324 22H350C357 22 363 26.5 365 36H324V22Z" stroke="#F4EBDD" strokeWidth="1.5" strokeLinejoin="round" />
      {/* Headlight glow */}
      <circle cx="372" cy="46" r="2.8" fill="#F5B82E" />
      {/* Bogies / wheels */}
      <circle cx="82" cy="60" r="4.5" stroke="#BFB2A0" strokeWidth="1.6" />
      <circle cx="152" cy="60" r="4.5" stroke="#BFB2A0" strokeWidth="1.6" />
      <circle cx="246" cy="60" r="4.5" stroke="#BFB2A0" strokeWidth="1.6" />
      <circle cx="322" cy="60" r="4.5" stroke="#BFB2A0" strokeWidth="1.6" />
      {/* Motion dashes behind train */}
      <line x1="12" y1="30" x2="26" y2="30" stroke="#F5B82E" strokeOpacity="0.65" strokeWidth="1.6" strokeLinecap="round" />
      <line x1="18" y1="38" x2="28" y2="38" stroke="#2F8F83" strokeOpacity="0.85" strokeWidth="1.5" strokeLinecap="round" />
    </g>
  </svg>
);

const LANGUAGE_OPTIONS: Array<{ code: 'en' | 'hi' | 'mr'; label: string }> = [
  { code: 'en', label: 'English' },
  { code: 'hi', label: 'हिंदी' },
  { code: 'mr', label: 'मराठी' },
];

export const LandingPage: React.FC<LandingPageProps> = ({
  language,
  onChangeLanguage,
  onGetStarted,
  onLogin,
  onTryDemo,
}) => {
  const copy = LANDING_COPY[language] || LANDING_COPY.en;

  return (
    <div className="min-h-screen gg-landing-pattern text-[#F4EBDD] flex flex-col relative selection:bg-[#F5B82E] selection:text-[#14110F]">
      {/* Subtle warm dot-lattice backdrop overlay */}
      <div className="pointer-events-none fixed inset-0 gg-landing-lattice opacity-60" aria-hidden="true" />

      {/* Sticky Top Navbar */}
      <header className="sticky top-0 z-40 bg-[#14110F]/92 backdrop-blur-md border-b border-[#3A2F27]">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-3 flex items-center justify-between gap-2 sm:gap-4">
          {/* Logo on Left */}
          <a
            href="#top"
            className="flex items-center gap-2.5 font-display font-bold text-sm sm:text-lg text-[#F4EBDD] hover:text-[#F5B82E] transition-colors whitespace-nowrap shrink-0"
          >
            <span className="w-8 h-8 rounded-lg bg-[#1F1A17] border border-[#3A2F27] text-[#F5B82E] flex items-center justify-center shrink-0">
              <Store className="w-4 h-4" />
            </span>
            <span>{copy.brandLabel}</span>
          </a>

          {/* Navigation Links (Desktop) */}
          <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-[#BFB2A0]">
            <a
              href="#features"
              className="hover:text-[#F5B82E] transition-colors whitespace-nowrap"
            >
              {copy.navFeatures}
            </a>
            <a
              href="#how-it-works"
              className="hover:text-[#F5B82E] transition-colors whitespace-nowrap"
            >
              {copy.navHowItWorks}
            </a>
          </nav>

          {/* Language Switcher + Always-Visible Login & Sign up */}
          <div className="flex items-center gap-2 sm:gap-2.5 shrink-0">
            <div
              className="hidden sm:flex items-center gap-0.5 p-0.5 rounded-lg bg-[#1F1A17] border border-[#3A2F27]"
              role="group"
              aria-label="Language switcher"
            >
              {LANGUAGE_OPTIONS.map((opt) => {
                const isActive = language === opt.code;
                return (
                  <button
                    key={opt.code}
                    type="button"
                    onClick={() => onChangeLanguage(opt.code)}
                    className={`px-2.5 py-1 rounded-md text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                      isActive
                        ? 'bg-[#F5B82E] text-[#14110F]'
                        : 'text-[#BFB2A0] hover:text-[#F4EBDD]'
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              onClick={onLogin}
              className="px-3 sm:px-4 py-1.5 rounded-lg border border-[#F5B82E] text-[#F4EBDD] hover:bg-[#F5B82E]/12 text-xs sm:text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              {copy.loginBtn}
            </button>

            <button
              type="button"
              onClick={onGetStarted}
              className="px-3.5 sm:px-4 py-1.5 rounded-lg bg-[#F5B82E] hover:bg-[#F7C54F] text-[#14110F] text-xs sm:text-sm font-bold shadow-[0_0_20px_rgba(245,184,46,0.28)] hover:shadow-[0_0_26px_rgba(245,184,46,0.42)] transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              {copy.signUpBtn}
            </button>
          </div>
        </div>

        {/* Mobile Sub-Row inside Sticky Header */}
        <div className="sm:hidden border-t border-[#3A2F27] px-4 py-2 flex items-center justify-between gap-2 text-xs">
          <div className="flex items-center gap-4 font-medium text-[#BFB2A0]">
            <a href="#features" className="hover:text-[#F5B82E] whitespace-nowrap">
              {copy.navFeatures}
            </a>
            <a href="#how-it-works" className="hover:text-[#F5B82E] whitespace-nowrap">
              {copy.navHowItWorks}
            </a>
          </div>

          <div
            className="flex items-center gap-0.5 p-0.5 rounded-md bg-[#1F1A17] border border-[#3A2F27]"
            role="group"
            aria-label="Language switcher mobile"
          >
            {LANGUAGE_OPTIONS.map((opt) => {
              const isActive = language === opt.code;
              return (
                <button
                  key={opt.code}
                  type="button"
                  onClick={() => onChangeLanguage(opt.code)}
                  className={`px-2 py-0.5 rounded text-[11px] font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                    isActive
                      ? 'bg-[#F5B82E] text-[#14110F]'
                      : 'text-[#BFB2A0] hover:text-[#F4EBDD]'
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
        </div>
      </header>

      <main id="top" className="relative z-10 flex-1">
        {/* Hero Section */}
        <section className="max-w-6xl mx-auto px-4 sm:px-6 pt-10 pb-14 sm:pt-16 sm:pb-20">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
            <div className="lg:col-span-7 space-y-6">
              <div className="space-y-3">
                <h1 className="font-display font-extrabold text-4xl sm:text-5xl lg:text-[3.75rem] tracking-tight text-[#F4EBDD] leading-[1.08]">
                  {copy.heroTitleEn}{' '}
                  <span className="text-[#BFB2A0] font-normal">/</span>{' '}
                  <span className="text-[#F5B82E]">{copy.heroTitleDeva}</span>
                </h1>
                <p className="font-display font-bold text-xl sm:text-2xl text-[#F4EBDD] tracking-tight flex items-center gap-2.5">
                  <span className="inline-block w-2 h-2 bg-[#2F8F83] shrink-0" aria-hidden="true" />
                  <span>{copy.tagline}</span>
                </p>
              </div>

              <p className="text-base sm:text-lg text-[#BFB2A0] max-w-2xl leading-relaxed">
                {copy.heroSubheading}
              </p>

              <div className="pt-2 flex flex-wrap items-center gap-3.5">
                <button
                  type="button"
                  onClick={onGetStarted}
                  className="inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-xl bg-[#F5B82E] hover:bg-[#F7C54F] text-[#14110F] text-sm sm:text-base font-bold shadow-[0_0_26px_rgba(245,184,46,0.3)] hover:shadow-[0_0_34px_rgba(245,184,46,0.46)] transition-colors cursor-pointer min-h-[48px] whitespace-nowrap shrink-0"
                >
                  <span>{copy.getStartedBtn}</span>
                  <ArrowRight className="w-4 h-4" />
                </button>

                <button
                  type="button"
                  onClick={onTryDemo}
                  className="inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-xl border border-[#F5B82E]/80 text-[#F4EBDD] hover:bg-[#F5B82E]/10 hover:border-[#F5B82E] text-sm sm:text-base font-semibold transition-colors cursor-pointer min-h-[48px] whitespace-nowrap shrink-0"
                >
                  <span>{copy.tryDemoBtn}</span>
                </button>
              </div>
            </div>

            {/* Warm Saffron Line-Art Illustration (Shop front, Modak, Pune Metro, Chai Cup) */}
            <div className="lg:col-span-5">
              <div className="rounded-3xl bg-[#1F1A17] border border-[#3A2F27] p-4 sm:p-6 shadow-[0_24px_60px_rgba(0,0,0,0.45)]">
                <HeroSaffronScene />
                <p className="mt-2 text-center text-xs font-medium tracking-wide text-[#BFB2A0]">
                  {copy.illustrationCaption}
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Subtle Charcoal Divider Hairline */}
        <div className="max-w-6xl mx-auto px-4 sm:px-6" aria-hidden="true">
          <div className="h-px w-full bg-[#3A2F27]" />
        </div>

        {/* Features Section (6 Cards) */}
        <section id="features" className="max-w-6xl mx-auto px-4 sm:px-6 py-14 sm:py-20 space-y-10">
          <RevealBlock>
            <h2 className="font-display font-bold text-2xl sm:text-4xl text-[#F4EBDD] tracking-tight">
              {copy.featuresTitleLead}
              <span className="text-[#F5B82E]">{copy.featuresTitleAccent}</span>
            </h2>
          </RevealBlock>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {copy.features.map((feat, idx) => (
              <RevealBlock key={feat.id} delayMs={idx * 70}>
                <article className="h-full rounded-2xl bg-[#1F1A17] hover:bg-[#28211C] border border-[#3A2F27] hover:border-[#F5B82E]/50 p-6 transition-colors flex flex-col gap-3.5">
                  <div className="w-11 h-11 rounded-xl bg-[#28211C] border border-[#3A2F27] text-[#F5B82E] flex items-center justify-center shrink-0">
                    {FEATURE_ICON_MAP[feat.id]}
                  </div>
                  <h3 className="font-display font-bold text-lg text-[#F4EBDD] leading-snug">
                    {feat.title}
                  </h3>
                  <p className="text-sm text-[#BFB2A0] leading-relaxed">
                    {feat.desc}
                  </p>
                </article>
              </RevealBlock>
            ))}
          </div>
        </section>

        <div className="max-w-6xl mx-auto px-4 sm:px-6" aria-hidden="true">
          <div className="h-px w-full bg-[#3A2F27]" />
        </div>

        {/* How It Works Section (4 Steps connected by Muted Teal Metro Route Line) */}
        <section id="how-it-works" className="max-w-6xl mx-auto px-4 sm:px-6 py-14 sm:py-20 space-y-10">
          <RevealBlock>
            <h2 className="font-display font-bold text-2xl sm:text-4xl text-[#F4EBDD] tracking-tight">
              {copy.howItWorksLead}
              <span className="text-[#F5B82E]">{copy.howItWorksAccent}</span>
            </h2>
          </RevealBlock>

          {/* Desktop Metro Route Track + 4 Steps */}
          <RevealBlock delayMs={80}>
            <div className="relative">
              {/* Desktop Horizontal Metro Rail */}
              <div
                className="hidden lg:block absolute top-6 left-[12.5%] right-[12.5%] h-1.5 rounded-full bg-[#1F1A17] border-y border-[#3A2F27]"
                aria-hidden="true"
              >
                <div className="h-full w-full bg-[#2F8F83]/75 rounded-full" />
              </div>

              {/* Mobile Vertical Metro Spine */}
              <div
                className="lg:hidden absolute top-6 bottom-6 left-[23px] w-1 bg-[#2F8F83]/60 rounded-full"
                aria-hidden="true"
              />

              <ol className="grid grid-cols-1 lg:grid-cols-4 gap-5 lg:gap-6 relative">
                {copy.howItWorksSteps.map((stepTitle, idx) => (
                  <li
                    key={idx}
                    className="relative pl-14 lg:pl-0 flex flex-col lg:items-center lg:text-center gap-4"
                  >
                    {/* Metro Station Node (Muted Teal Accent #2F8F83) */}
                    <div className="absolute left-0 top-1 lg:static w-12 h-12 rounded-full bg-[#14110F] border-2 border-[#2F8F83] shadow-[0_0_16px_rgba(47,143,131,0.24)] flex items-center justify-center shrink-0 z-10">
                      <span className="font-mono text-sm font-bold text-[#2F8F83]">
                        0{idx + 1}
                      </span>
                    </div>

                    {/* Step Card */}
                    <div className="w-full rounded-2xl bg-[#1F1A17] border border-[#3A2F27] p-5 min-h-[104px] flex items-center lg:justify-center">
                      <p className="font-display font-bold text-base sm:text-lg text-[#F4EBDD] leading-snug">
                        {stepTitle}
                      </p>
                    </div>
                  </li>
                ))}
              </ol>
            </div>
          </RevealBlock>
        </section>

        {/* Why It Matters (Short Band) */}
        <section className="max-w-6xl mx-auto px-4 sm:px-6 pb-12 sm:pb-16">
          <RevealBlock>
            <div className="rounded-2xl bg-[#1F1A17] border border-[#3A2F27] p-6 sm:p-8 flex flex-col md:flex-row md:items-center justify-between gap-6">
              <p className="text-base sm:text-lg text-[#F4EBDD] leading-relaxed max-w-3xl">
                {copy.whyItMattersText}
              </p>
              <button
                type="button"
                onClick={onTryDemo}
                className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl border border-[#F5B82E] text-[#F4EBDD] hover:bg-[#F5B82E]/12 text-sm sm:text-base font-semibold transition-colors cursor-pointer min-h-[46px] whitespace-nowrap shrink-0"
              >
                <span>{copy.tryDemoBtn}</span>
                <ArrowRight className="w-4 h-4 text-[#F5B82E]" />
              </button>
            </div>
          </RevealBlock>
        </section>

        {/* Final Call to Action */}
        <section className="max-w-6xl mx-auto px-4 sm:px-6 py-12 sm:py-16">
          <RevealBlock>
            <div className="rounded-3xl bg-gradient-to-br from-[#1F1A17] via-[#231D19] to-[#28211C] border border-[#3A2F27] p-8 sm:p-12 text-center space-y-6 shadow-[0_24px_60px_rgba(0,0,0,0.4)]">
              <h2 className="font-display font-extrabold text-2xl sm:text-4xl text-[#F4EBDD] tracking-tight max-w-2xl mx-auto">
                {copy.finalCtaLead}
                <span className="text-[#F5B82E]">{copy.finalCtaAccent}</span>
                {copy.finalCtaEnd}
              </h2>
              <div className="flex flex-wrap items-center justify-center gap-3.5">
                <button
                  type="button"
                  onClick={onLogin}
                  className="inline-flex items-center justify-center px-6 py-3 rounded-xl border border-[#F5B82E] text-[#F4EBDD] hover:bg-[#F5B82E]/12 text-sm sm:text-base font-semibold transition-colors cursor-pointer min-h-[48px] whitespace-nowrap"
                >
                  {copy.loginBtn}
                </button>
                <button
                  type="button"
                  onClick={onGetStarted}
                  className="inline-flex items-center justify-center gap-2 px-7 py-3 rounded-xl bg-[#F5B82E] hover:bg-[#F7C54F] text-[#14110F] text-sm sm:text-base font-bold shadow-[0_0_26px_rgba(245,184,46,0.3)] hover:shadow-[0_0_34px_rgba(245,184,46,0.46)] transition-colors cursor-pointer min-h-[48px] whitespace-nowrap"
                >
                  <span>{copy.signUpBtn}</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          </RevealBlock>
        </section>
      </main>

      {/* Simple Footer */}
      <footer className="relative z-10 border-t border-[#3A2F27] bg-[#14110F]/95">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-7 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-2.5 font-display font-bold text-base text-[#F4EBDD]">
            <Store className="w-4 h-4 text-[#F5B82E]" />
            <span>{copy.brandLabel}</span>
          </div>

          <p className="text-xs sm:text-sm text-[#BFB2A0] text-left sm:text-center">
            {copy.tagline}
          </p>

          <p className="text-xs sm:text-sm font-semibold text-[#2F8F83] shrink-0 flex items-center gap-2">
            <span className="inline-block w-1.5 h-1.5 bg-[#2F8F83]" aria-hidden="true" />
            <span>{copy.footerMadeInPune}</span>
          </p>
        </div>
      </footer>
    </div>
  );
};
