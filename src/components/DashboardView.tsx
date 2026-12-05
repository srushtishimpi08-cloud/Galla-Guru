import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  ArrowRight,
  BellRing,
  BookOpen,
  Bot,
  Check,
  CheckCircle2,
  Clock,
  FileCheck2,
  HelpCircle,
  Info,
  Lightbulb,
  MessageSquare,
  Package,
  Phone,
  RefreshCw,
  Send,
  ShieldCheck,
  Sparkles,
  Truck,
  X,
} from 'lucide-react';
import {
  addOneDayIso,
  categorizeDeliveries,
  formatDisplayDate,
  getIstTodayKey,
  isNoteAlertDueToday,
} from '../lib/analytics.ts';
import { TRANSLATIONS } from '../lib/i18n.ts';
import type { StoreThemeTokens } from '../lib/themes.ts';
import type {
  DeliveryOrder,
  GuruTip,
  InventoryItem,
  Language,
  ShopAnalytics,
  ShopNote,
  ShopState,
  SmartAlert,
} from '../types/shop.ts';
import { ChaiCupSvg, ModakSvg } from './PuneriIllustrations.tsx';

interface DashboardViewProps {
  state: ShopState;
  analytics: ShopAnalytics;
  alerts: SmartAlert[];
  language: Language;
  storeTheme: StoreThemeTokens;
  onAlertAction: (alert: SmartAlert) => void;
  onDismissAlert: (alertKey: string) => void;
  onMarkDeliveryReceived: (delivery: DeliveryOrder) => void;
  onSendStockRequest: (payload: { supplierId: string; requestText: string; itemId?: string }) => Promise<void> | void;
  onOpenOrderChat: (order: DeliveryOrder) => void;
  onNavigate: (tab: 'sales' | 'inventory' | 'suppliers' | 'notebook' | 'assistant') => void;
  onVerifyIncomingStock?: (item: InventoryItem) => void;
  onOrderBackupPo?: (order: DeliveryOrder) => void;
  onToggleNoteDone: (noteId: string) => void;
  onMarkNoteDone?: (noteId: string) => void;
  onSnoozeNote: (noteId: string) => void;
  onMarkDeliveryNoteReceived: (note: ShopNote) => void;
}

function buildFallbackTips(
  state: ShopState,
  analytics: ShopAnalytics,
  language: Language
): GuruTip[] {
  const lowItem =
    state.inventory.find((i) => i.quantity <= 0) ||
    state.inventory.find((i) => i.quantity <= i.reorderLevel) ||
    state.inventory[0];
  const topItem = state.inventory[0];
  const todayKey = new Date().toISOString().slice(0, 10);

  if (language === 'mr') {
    return [
      {
        category: 'restock',
        title: lowItem ? `${lowItem.name} तातडीने मागवा` : 'वीकेंड आधी साठा तपासा',
        detail: lowItem
          ? `${lowItem.quantity} ${lowItem.unit} शिल्लक आहेत. ${analytics.peakDayLabel} च्या गर्दीपूर्वी ${lowItem.supplierName} कडे ऑर्डर टाका.`
          : 'नेहमीच्या वेगवान वस्तूंचा साठा आठवड्याच्या शेवटी वाढवा.',
      },
      {
        category: 'promo',
        title: `${analytics.peakHoursLabel} दरम्यान कॉम्बो ऑफर द्या`,
        detail: 'गर्दीच्या वेळेत स्लो-मूव्हिंग माल चहा किंवा बिस्किटांसोबत बंडल करून विक्री वाढवा.',
      },
      {
        category: 'bestseller',
        title: `${analytics.repeatCustomers} नियमित ग्राहक सांभाळा`,
        detail: topItem
          ? `${topItem.name} सारख्या लोकप्रिय वस्तू नेहमी उपलब्ध ठेवा आणि उधारीसाठी UPI लिंक पाठवा.`
          : `सरासरी बिल ₹${analytics.averageBill} आहे — UPI बिलावर ५% कॅशबॅक कॉम्बो फायदेशीर ठरेल.`,
      },
    ];
  }

  if (language === 'hi') {
    return [
      {
        category: 'restock',
        title: lowItem ? `${lowItem.name} का स्टॉक जल्दी मंगवाएं` : 'वीकेंड से पहले रीस्टॉक करें',
        detail: lowItem
          ? `केवल ${lowItem.quantity} ${lowItem.unit} बचे हैं। ${analytics.peakDayLabel} की भीड़ से पहले ${lowItem.supplierName} को ऑर्डर भेजें।`
          : 'सबसे तेज बिकने वाले आइटम का स्टॉक पहले से पूरा रखें।',
      },
      {
        category: 'promo',
        title: `${analytics.peakHoursLabel} के लिए कॉम्बो ऑफर चलाएं`,
        detail: 'शाम के व्यस्त समय में कम बिकने वाले सामान को रोज़मर्रा के सामान के साथ बंडल करें।',
      },
      {
        category: 'bestseller',
        title: `${analytics.repeatCustomers} नियमित ग्राहकों से बिक्री बढ़ाएं`,
        detail: `आपका औसत बिल ₹${analytics.averageBill} है और आज ${state.deliveries.filter((d) => d.expectedDate === todayKey && d.status !== 'Delivered').length} डिलीवरी तय हैं।`,
      },
    ];
  }

  if (language === 'hinglish') {
    return [
      {
        category: 'restock',
        title: lowItem ? `${lowItem.name} rush se pehle mangwayein` : 'Weekend rush se pehle restock karein',
        detail: lowItem
          ? `Sirf ${lowItem.quantity} ${lowItem.unit} bache hain. ${analytics.peakDayLabel} ki bheed se pehle ${lowItem.supplierName} ko PO bhejein.`
          : 'Fast-moving items ka buffer stock ready rakhein.',
      },
      {
        category: 'promo',
        title: `${analytics.peakHoursLabel} peak hours mein slow-day combo`,
        detail: 'Slow-moving items ko tea, snacks ya daily staples ke saath ₹15 combo discount par push karein.',
      },
      {
        category: 'bestseller',
        title: `Top sellers & ${analytics.repeatCustomers} repeat grahak`,
        detail: `Average bill ₹${analytics.averageBill} hai — repeat grahakon ko WhatsApp par instant UPI Khata link bhejein.`,
      },
    ];
  }

  return [
    {
      category: 'restock',
      title: lowItem ? `Restock ${lowItem.name} before ${analytics.peakDayLabel}` : 'Restock fast movers early',
      detail: lowItem
        ? `Only ${lowItem.quantity} ${lowItem.unit} left. Queue a PO to ${lowItem.supplierName} ahead of your ${analytics.peakDayLabel} rush.`
        : 'Keep core fast-moving SKUs buffered before weekend footfall.',
    },
    {
      category: 'promo',
      title: `Run a ${analytics.peakHoursLabel} bundle offer`,
      detail: 'Pair slower-moving inventory with high-velocity daily staples during your busiest UPI window.',
    },
    {
      category: 'bestseller',
      title: `${analytics.repeatCustomers} repeat buyers · ₹${analytics.averageBill} avg bill`,
      detail: topItem
        ? `Keep ${topItem.name} stocked at all times and clear overdue Khata balances with 1-tap UPI links.`
        : 'Maintain stock consistency on top sellers to lift average basket size.',
    },
  ];
}

export const DashboardView: React.FC<DashboardViewProps> = ({
  state,
  analytics,
  alerts,
  language,
  storeTheme,
  onAlertAction,
  onDismissAlert,
  onMarkDeliveryReceived,
  onSendStockRequest,
  onOpenOrderChat,
  onNavigate,
  onVerifyIncomingStock,
  onOrderBackupPo,
  onToggleNoteDone,
  onMarkNoteDone,
  onSnoozeNote,
  onMarkDeliveryNoteReceived,
}) => {
  const t = TRANSLATIONS[language];
  const [alertsDrawerOpen, setAlertsDrawerOpen] = useState(false);
  const [protectedInfoOpen, setProtectedInfoOpen] = useState(false);

  // Wholesaler quick stock request state (Card 4)
  const [selectedSupplierId, setSelectedSupplierId] = useState<string>(state.suppliers[0]?.id || '');
  const [quickRequestText, setQuickRequestText] = useState('');
  const [sendingRequest, setSendingRequest] = useState(false);

  // 3 Guru Advice Tips
  const fallbackTips = useMemo(
    () => buildFallbackTips(state, analytics, language),
    [state, analytics, language]
  );
  const [guruTips, setGuruTips] = useState<GuruTip[]>(fallbackTips);
  const [tipsLoading, setTipsLoading] = useState(false);

  useEffect(() => {
    setGuruTips(fallbackTips);
  }, [fallbackTips]);

  useEffect(() => {
    if (!selectedSupplierId && state.suppliers[0]?.id) {
      setSelectedSupplierId(state.suppliers[0].id);
    }
  }, [state.suppliers, selectedSupplierId]);

  const fetchFreshGuruTips = async () => {
    setTipsLoading(true);
    try {
      const res = await fetch('/api/guru/tips', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ state, analytics, language }),
      });
      if (res.ok) {
        const data = (await res.json()) as { tips?: GuruTip[] };
        if (Array.isArray(data.tips) && data.tips.length > 0) {
          setGuruTips(data.tips.slice(0, 3));
        }
      }
    } catch {
      // Keep deterministic grounded fallback
    } finally {
      setTipsLoading(false);
    }
  };

  const categorized = useMemo(() => categorizeDeliveries(state.deliveries), [state.deliveries]);
  const todayKey = getIstTodayKey();
  const tomorrowKey = addOneDayIso(todayKey);

  const dueNoteReminders = useMemo(
    () =>
      (state.notes || [])
        .map((note) => ({ note, alertInfo: isNoteAlertDueToday(note, todayKey) }))
        .filter((entry) => !entry.note.done && entry.alertInfo.due),
    [state.notes, todayKey]
  );

  const handleMarkReminderDone = (noteId: string) => {
    if (onMarkNoteDone) {
      onMarkNoteDone(noteId);
    } else {
      onToggleNoteDone(noteId);
    }
  };

  const getNoteSupplierPhone = (note: ShopNote): string | null => {
    const matchedSup =
      (note.supplierId ? state.suppliers.find((s) => s.id === note.supplierId) : undefined) ||
      (note.supplierName
        ? state.suppliers.find((s) =>
            s.name.toLowerCase().includes(note.supplierName!.toLowerCase().split(/\s+/)[0])
          )
        : undefined);
    const raw = (matchedSup?.phone || '').replace(/\D/g, '');
    return raw.length >= 10 ? `+91${raw.slice(-10)}` : null;
  };

  const tomorrowPrefix =
    language === 'mr'
      ? 'उद्या: '
      : language === 'hi'
      ? 'कल: '
      : language === 'hinglish'
      ? 'Kal: '
      : 'Tomorrow: ';
  const todayPrefix = `${t.reminderStatusToday}: `;

  const totalNotificationCount = dueNoteReminders.length + alerts.length;

  const incomingItems = state.inventory.filter((i) => (i.incomingQty || 0) > 0);
  const lowAndOutItems = useMemo(
    () =>
      state.inventory
        .filter((i) => i.quantity <= i.reorderLevel)
        .sort((a, b) => a.quantity - b.quantity),
    [state.inventory]
  );
  const healthyCount = Math.max(0, state.inventory.length - lowAndOutItems.length);
  const autoDraftedPos = state.deliveries.filter(
    (d) => d.status === 'Pending' && d.autoDraftedByAgent
  );

  const handleQuickRequestSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!quickRequestText.trim()) return;
    setSendingRequest(true);
    try {
      await onSendStockRequest({
        supplierId: selectedSupplierId || state.suppliers[0]?.id || 'sup_direct',
        requestText: quickRequestText.trim(),
      });
      setQuickRequestText('');
    } finally {
      setSendingRequest(false);
    }
  };

  const priorityIcons = {
    critical: <AlertCircle className="w-4 h-4 text-[#C1272D] dark:text-red-400 shrink-0 mt-0.5" />,
    warning: <AlertTriangle className="w-4 h-4 text-[#D97706] dark:text-amber-400 shrink-0 mt-0.5" />,
    info: <Info className="w-4 h-4 text-slate-600 dark:text-slate-300 shrink-0 mt-0.5" />,
  };

  const getAlertActionLabel = (alert: SmartAlert) => {
    if (alert.actionType === 'verify_incoming') return t.actionVerifyIncoming;
    if (alert.actionType === 'order_substitute') return t.actionOrderSubstitute;
    if (alert.actionType === 'reorder') return t.actionReorder;
    if (alert.actionType === 'mark_received') return t.actionMarkReceived;
    if (alert.actionType === 'review_proposal') return t.actionReviewProposal;
    if (alert.actionType === 'open_chat') return t.actionOpenChat;
    return t.actionMessageSupplier;
  };

  const renderDeliveryRow = (
    del: DeliveryOrder,
    tagText: string,
    tagClass: string
  ) => (
    <div key={del.id} className="py-2.5 flex items-center justify-between gap-3">
      <div className="min-w-0">
        <div className="flex items-center gap-2 flex-wrap">
          <p className="text-sm font-semibold text-slate-900 dark:text-slate-100 truncate">
            {del.itemName} · <span className="font-mono">{del.quantity} {del.unit}</span>
          </p>
          <span className={`text-[11px] font-medium ${tagClass}`}>
            · {tagText}
          </span>
        </div>
        <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 truncate">
          {del.supplierName} ·{' '}
          {del.originalDate && del.originalDate !== del.expectedDate
            ? `${formatDisplayDate(del.originalDate, language)} → ${formatDisplayDate(del.expectedDate, language)}`
            : formatDisplayDate(del.expectedDate, language)}
          {del.reason ? ` (${del.reason})` : ''}
        </p>
      </div>

      <div className="flex items-center gap-1.5 shrink-0">
        <button
          type="button"
          onClick={() => onOpenOrderChat(del)}
          title={t.actionOpenChat}
          className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
        >
          <MessageSquare className="w-3.5 h-3.5" />
        </button>
        {del.status === 'Delayed' && del.stockoutRiskDuringDelay?.alternateSupplierName && onOrderBackupPo && (
          <button
            type="button"
            onClick={() => onOrderBackupPo(del)}
            className="px-2 py-1 rounded-lg border border-red-200 dark:border-red-800 text-[#C1272D] dark:text-red-300 text-[11px] font-semibold hover:bg-red-50 dark:hover:bg-red-950/30 cursor-pointer whitespace-nowrap"
          >
            {t.orderBackupPoBtn}
          </button>
        )}
        <button
          type="button"
          onClick={() => onMarkDeliveryReceived(del)}
          title={t.actionMarkReceived}
          className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-semibold cursor-pointer whitespace-nowrap ${storeTheme.primaryBtn}`}
        >
          <Check className="w-3.5 h-3.5" />
          <span>{t.actionMarkReceived}</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="space-y-6">
      {/* 1. CALM GREETING HEADER */}
      <section
        className={`${storeTheme.cardBg} border ${storeTheme.greetingBorder} rounded-2xl overflow-hidden shadow-xs`}
      >
        <div className="gg-zari-hairline" />
        <div className="p-5 sm:p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2.5 flex-wrap">
              <h2 className="text-xl sm:text-2xl font-display font-bold text-slate-900 dark:text-slate-50">
                {t.greetingPrefix}, {state.shop.ownerName}!
              </h2>
              <span className={`text-xs font-medium ${storeTheme.accentText}`}>
                · {state.shop.shopName}
              </span>
            </div>
            <p className="text-sm text-slate-600 dark:text-slate-300">
              {t.puneriTagline}
            </p>
            <p className={`text-xs ${storeTheme.accentText}`}>
              {storeTheme.patyaQuip[language]}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 sm:gap-5 shrink-0">
            <div className={`px-4 py-2.5 rounded-xl border ${storeTheme.cardBorder} ${storeTheme.khataSurface}`}>
              <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                {t.kpiTodayEarnings}
              </p>
              <p className="text-xl font-bold font-mono tabular-nums text-slate-900 dark:text-slate-50">
                ₹{analytics.todayEarnings.toLocaleString('en-IN')}
              </p>
            </div>

            <div className="text-xs text-slate-600 dark:text-slate-300 space-y-1">
              <div className="flex items-center gap-1.5 font-medium text-slate-800 dark:text-slate-100">
                <Bot className={`w-4 h-4 ${storeTheme.accentText}`} />
                <span>{(state.agentEvents || []).length} autonomous checks active</span>
              </div>
              <p className="text-slate-500 dark:text-slate-400">
                {state.suppliers.filter((s) => s.connectionStatus === 'Connected').length} connected wholesalers · Peak {analytics.peakHoursLabel}
              </p>
            </div>

            <button
              type="button"
              onClick={() => onNavigate('notebook')}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold cursor-pointer whitespace-nowrap min-h-[40px] ${storeTheme.primaryBtn}`}
            >
              <BookOpen className="w-4 h-4" />
              <span>{t.addNoteBtn}</span>
            </button>
          </div>
        </div>
      </section>

      {/* 2. COMPACT 4-KPI STRIP (with Sales Protected + Formula Tooltip) */}
      <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className={`${storeTheme.cardBg} border ${storeTheme.cardBorder} rounded-xl p-4 shadow-xs`}>
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">{t.kpiThisMonth}</p>
          <p className="mt-1.5 text-2xl font-bold font-mono tabular-nums text-slate-900 dark:text-slate-50">
            ₹{analytics.thisMonthRevenue.toLocaleString('en-IN')}
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 font-mono tabular-nums">
            {analytics.weekChangePct >= 0 ? `+${analytics.weekChangePct}%` : `${analytics.weekChangePct}%`} {t.kpiVsLastWeek}
          </p>
        </div>

        <div className={`${storeTheme.cardBg} border ${storeTheme.cardBorder} rounded-xl p-4 shadow-xs`}>
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">{t.kpiProfit}</p>
          <p
            className={`mt-1.5 text-2xl font-bold font-mono tabular-nums ${
              analytics.estimatedProfit >= 0
                ? 'text-emerald-700 dark:text-emerald-400'
                : 'text-[#C1272D] dark:text-red-400'
            }`}
          >
            ₹{analytics.estimatedProfit.toLocaleString('en-IN')}
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 font-mono tabular-nums">
            {analytics.uniqueCustomers} {t.kpiCustomers} · {analytics.repeatCustomers} {t.repeatLabel}
          </p>
        </div>

        <div className={`${storeTheme.cardBg} border ${storeTheme.cardBorder} rounded-xl p-4 shadow-xs`}>
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">{t.stockSummaryTitle}</p>
          <p className="mt-1.5 text-2xl font-bold font-mono tabular-nums text-slate-900 dark:text-slate-50">
            {state.inventory.length} SKUs
          </p>
          <p className="mt-1 text-xs font-mono tabular-nums text-slate-600 dark:text-slate-300">
            <span className="text-emerald-700 dark:text-emerald-400">{healthyCount} {t.healthyLabel}</span>
            {' · '}
            <span className="text-[#C1272D] dark:text-red-400">
              {analytics.outOfStockCount + analytics.lowStockItems.length} {t.lowStockLabel}
            </span>
          </p>
        </div>

        {/* Sales Protected by Galla Guru This Month + Formula Popover */}
        <div
          className={`relative ${storeTheme.khataSurface} border ${storeTheme.greetingBorder} rounded-xl p-4 shadow-xs`}
        >
          <div className="flex items-start justify-between gap-2">
            <p className={`text-xs font-semibold ${storeTheme.accentText} flex items-center gap-1.5`}>
              <ShieldCheck className="w-4 h-4 shrink-0" />
              <span>{t.salesProtectedLabel}</span>
            </p>
            <button
              type="button"
              onClick={() => setProtectedInfoOpen((v) => !v)}
              aria-label="How this estimate is calculated"
              className="p-0.5 text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200 cursor-pointer shrink-0"
            >
              <HelpCircle className="w-4 h-4" />
            </button>
          </div>
          <p className="mt-1.5 text-2xl font-bold font-mono tabular-nums text-slate-900 dark:text-slate-50">
            ₹{analytics.salesProtectedThisMonth.toLocaleString('en-IN')}{' '}
            <span className="text-xs font-sans font-normal text-slate-500 dark:text-slate-400">
              (estimated)
            </span>
          </p>
          <p className="mt-1 text-xs text-slate-600 dark:text-slate-300 font-mono tabular-nums">
            {analytics.salesProtectedBreakdown.stockoutsAvoidedCount} stockouts · {analytics.salesProtectedBreakdown.delaysCaughtCount} delays caught
          </p>

          {protectedInfoOpen && (
            <div className="absolute right-3 top-12 z-30 w-72 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 shadow-lg p-3.5 text-xs space-y-2">
              <div className="flex items-center justify-between font-semibold text-slate-900 dark:text-slate-100">
                <span>Calculation Breakdown</span>
                <button
                  type="button"
                  onClick={() => setProtectedInfoOpen(false)}
                  className="text-slate-400 hover:text-slate-600 cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
              <p className="text-slate-600 dark:text-slate-300 leading-relaxed">
                {t.salesProtectedFormulaHint}
              </p>
              <div className="pt-1 border-t border-slate-100 dark:border-slate-800 space-y-1 font-mono tabular-nums">
                <div className="flex justify-between">
                  <span className="text-slate-500">Stockouts avoided ({analytics.salesProtectedBreakdown.stockoutsAvoidedCount})</span>
                  <span className="font-semibold">₹{analytics.salesProtectedBreakdown.stockoutsAvoidedValue.toLocaleString('en-IN')}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Delays caught ({analytics.salesProtectedBreakdown.delaysCaughtCount})</span>
                  <span className="font-semibold">₹{analytics.salesProtectedBreakdown.delaysCaughtValue.toLocaleString('en-IN')}</span>
                </div>
              </div>
            </div>
          )}
        </div>
      </section>

      {/* 3. FOUR CORE HIGH-CONTRAST INTERACTIVE CARDS */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* CARD 1: NOTIFICATIONS (सूचना / Alerts) */}
        <article
          className={`${storeTheme.cardBg} border ${storeTheme.cardBorder} rounded-2xl p-5 shadow-xs flex flex-col justify-between gap-4`}
        >
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <span className={`w-9 h-9 rounded-xl ${storeTheme.accentSoftBg} ${storeTheme.accentText} flex items-center justify-center shrink-0`}>
                  <BellRing className="w-4 h-4" />
                </span>
                <div>
                  <h3 className="text-base font-display font-bold text-slate-900 dark:text-slate-50">
                    {t.cardNotificationsTitle}
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {totalNotificationCount} unread · {dueNoteReminders.length > 0 ? `${dueNoteReminders.length} ${t.remindersTitle.toLowerCase()} · ` : ''}autonomous agent alerts
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setAlertsDrawerOpen(true)}
                className={`inline-flex items-center gap-1 text-xs font-semibold ${storeTheme.accentText} hover:underline whitespace-nowrap shrink-0 cursor-pointer`}
              >
                <span>{t.viewAll}</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>

            {dueNoteReminders.length > 0 && (
              <div className="space-y-2">
                {dueNoteReminders.slice(0, 2).map(({ note, alertInfo }) => {
                  const supPhone = getNoteSupplierPhone(note);
                  const effDate = note.snoozedUntil || note.date;
                  const isTomorrow = alertInfo.isDayBeforeHeadsUp || effDate === tomorrowKey;
                  const dueTag = isTomorrow ? tomorrowPrefix : todayPrefix;
                  return (
                    <div
                      key={note.id}
                      className={`rounded-xl border ${storeTheme.greetingBorder} ${storeTheme.khataSurface} px-3.5 py-2.5 space-y-2`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-start gap-2 min-w-0">
                          <BookOpen className={`w-4 h-4 ${storeTheme.accentText} shrink-0 mt-0.5`} />
                          <div className="min-w-0">
                            <p className="text-sm font-semibold text-slate-900 dark:text-slate-100 line-clamp-1">
                              {dueTag}
                              {note.title}
                            </p>
                            <p className="text-xs text-slate-600 dark:text-slate-300 line-clamp-1">
                              {note.supplierName ? `${note.supplierName} · ` : ''}
                              {note.itemName ? `${note.itemName} · ` : ''}
                              {effDate ? formatDisplayDate(effDate, language) : ''}
                              {note.time ? ` ${note.time}` : ''}
                            </p>
                          </div>
                        </div>
                      </div>
                      <div className="flex flex-wrap items-center gap-1.5">
                        {note.type === 'delivery' && (
                          <button
                            type="button"
                            onClick={() => onMarkDeliveryNoteReceived(note)}
                            className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold cursor-pointer whitespace-nowrap ${storeTheme.primaryBtn}`}
                          >
                            {t.markNoteReceivedBtn}
                          </button>
                        )}
                        {supPhone && (
                          <a
                            href={`tel:${supPhone}`}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-[11px] font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap"
                          >
                            <Phone className="w-3 h-3" />
                            <span>{t.callSupplierBtn}</span>
                          </a>
                        )}
                        <button
                          type="button"
                          onClick={() => onSnoozeNote(note.id)}
                          className="px-2.5 py-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-[11px] font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer whitespace-nowrap"
                        >
                          {t.snoozeOneDayBtn}
                        </button>
                        <button
                          type="button"
                          onClick={() => handleMarkReminderDone(note.id)}
                          className="px-2.5 py-1 rounded-lg border border-emerald-200 dark:border-emerald-800 text-[11px] font-medium text-emerald-700 dark:text-emerald-300 hover:bg-emerald-50 dark:hover:bg-emerald-950/30 cursor-pointer whitespace-nowrap"
                        >
                          {t.markNoteDoneBtn}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {totalNotificationCount === 0 ? (
              <div className="py-5 flex items-center gap-3 text-sm text-emerald-700 dark:text-emerald-400">
                <ChaiCupSvg className="w-9 h-9 text-[#6E141B] dark:text-amber-200 shrink-0" />
                <div>
                  <div className="flex items-center gap-1.5 font-medium">
                    <CheckCircle2 className="w-4 h-4 shrink-0" />
                    <span>{t.alertsEmpty}</span>
                  </div>
                </div>
              </div>
            ) : alerts.length > 0 ? (
              <div className="divide-y divide-slate-100 dark:divide-slate-800/80">
                {alerts.slice(0, dueNoteReminders.length > 0 ? 2 : 3).map((alert) => (
                  <div key={alert.key} className="py-2.5 flex items-start justify-between gap-3">
                    <div className="flex items-start gap-2.5 min-w-0">
                      {priorityIcons[alert.priority]}
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-slate-900 dark:text-slate-100 line-clamp-1">
                          {alert.title}
                        </p>
                        <p className="text-xs text-slate-500 dark:text-slate-400 line-clamp-1 mt-0.5">
                          {alert.detail}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => onAlertAction(alert)}
                        className="px-2.5 py-1 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap cursor-pointer"
                      >
                        {getAlertActionLabel(alert)}
                      </button>
                      <button
                        type="button"
                        onClick={() => onDismissAlert(alert.key)}
                        className="px-2 py-1 rounded-lg border border-emerald-200 dark:border-emerald-800 text-xs font-medium text-emerald-700 dark:text-emerald-300 hover:bg-emerald-50 dark:hover:bg-emerald-950/30 whitespace-nowrap cursor-pointer"
                      >
                        {t.markNoteDoneBtn}
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            ) : null}
          </div>

          <div className="pt-2 border-t border-slate-100 dark:border-slate-800/80 flex items-center justify-between text-xs">
            <span className="text-slate-500 dark:text-slate-400">
              Latest: {state.agentEvents?.[0]?.agentName || 'SupplyChainSyncAgent'}
            </span>
            <button
              type="button"
              onClick={() => setAlertsDrawerOpen(true)}
              className="font-semibold text-slate-800 dark:text-slate-200 hover:underline cursor-pointer"
            >
              Open Alerts Drawer ({totalNotificationCount})
            </button>
          </div>
        </article>

        {/* CARD 2: INVENTORY (साठा / Stock Health) */}
        <article
          className={`${storeTheme.cardBg} border ${storeTheme.cardBorder} rounded-2xl p-5 shadow-xs flex flex-col justify-between gap-4`}
        >
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <span className={`w-9 h-9 rounded-xl ${storeTheme.accentSoftBg} ${storeTheme.accentText} flex items-center justify-center shrink-0`}>
                  <Package className="w-4 h-4" />
                </span>
                <div>
                  <h3 className="text-base font-display font-bold text-slate-900 dark:text-slate-50">
                    {t.cardInventoryTitle}
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400 font-mono tabular-nums">
                    {healthyCount} {t.healthyLabel} · {analytics.lowStockItems.length} {t.lowStockLabel} · {analytics.outOfStockCount} {t.outOfStockLabel}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => onNavigate('inventory')}
                className={`inline-flex items-center gap-1 text-xs font-semibold ${storeTheme.accentText} hover:underline whitespace-nowrap shrink-0 cursor-pointer`}
              >
                <span>Open Inventory</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>

            {incomingItems.length > 0 && (
              <div className="rounded-xl bg-emerald-50/75 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800/70 px-3.5 py-2.5 flex items-center justify-between gap-3">
                <div className="flex items-center gap-2 min-w-0">
                  <FileCheck2 className="w-4 h-4 text-emerald-700 dark:text-emerald-400 shrink-0" />
                  <p className="text-xs font-semibold text-emerald-900 dark:text-emerald-200 truncate">
                    {incomingItems[0].name} (+{incomingItems[0].incomingQty} {incomingItems[0].unit}) · {incomingItems[0].incomingInvoiceRef || 'Bill'}
                  </p>
                </div>
                {onVerifyIncomingStock && (
                  <button
                    type="button"
                    onClick={() => onVerifyIncomingStock(incomingItems[0])}
                    className="px-2.5 py-1 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold shrink-0 cursor-pointer whitespace-nowrap"
                  >
                    {t.verifyStockInBtn}
                  </button>
                )}
              </div>
            )}

            <div className="divide-y divide-slate-100 dark:divide-slate-800/80">
              {lowAndOutItems.slice(0, 3).map((item) => (
                <div key={item.id} className="py-2.5 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-slate-900 dark:text-slate-100 truncate">
                      {item.name}
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                      {item.supplierName} · Reorder at {item.reorderLevel} {item.unit}
                    </p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <span
                      className={`text-xs font-mono tabular-nums font-semibold ${
                        item.quantity <= 0
                          ? 'text-[#C1272D] dark:text-red-400'
                          : 'text-[#D97706] dark:text-amber-400'
                      }`}
                    >
                      {item.quantity} {item.unit}
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        onSendStockRequest({
                          supplierId:
                            state.suppliers.find(
                              (s) => s.name.toLowerCase() === item.supplierName.toLowerCase()
                            )?.id || state.suppliers[0]?.id || '',
                          requestText: `${Math.max(10, item.reorderLevel * 2)} ${item.unit} ${item.name}`,
                          itemId: item.id,
                        })
                      }
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer whitespace-nowrap"
                    >
                      <RefreshCw className="w-3 h-3" />
                      <span>{t.actionReorder}</span>
                    </button>
                  </div>
                </div>
              ))}
              {lowAndOutItems.length === 0 && (
                <div className="py-4 flex items-center gap-3 text-sm text-slate-600 dark:text-slate-300">
                  <ModakSvg className="w-8 h-8 text-[#6E141B] dark:text-amber-200 shrink-0" />
                  <span>
                    {state.inventory.length === 0
                      ? 'No stock items added yet. Scan a bill or add items in Inventory.'
                      : `All ${state.inventory.length} items are above reorder thresholds.`}
                  </span>
                </div>
              )}
            </div>
          </div>

          <div className="pt-2 border-t border-slate-100 dark:border-slate-800/80 flex items-center justify-between text-xs">
            <span className="text-slate-500 dark:text-slate-400">
              Auto-updated via UPI & Shelf/Bill Vision
            </span>
            <button
              type="button"
              onClick={() => onNavigate('inventory')}
              className="font-semibold text-slate-800 dark:text-slate-200 hover:underline cursor-pointer"
            >
              Scan Bill / Edit Stock
            </button>
          </div>
        </article>

        {/* CARD 3: TODAY'S DELIVERIES (आजची डिलिव्हरी / Shipments) */}
        <article
          className={`${storeTheme.cardBg} border ${storeTheme.cardBorder} rounded-2xl p-5 shadow-xs flex flex-col justify-between gap-4`}
        >
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <span className={`w-9 h-9 rounded-xl ${storeTheme.accentSoftBg} ${storeTheme.accentText} flex items-center justify-center shrink-0`}>
                  <Truck className="w-4 h-4" />
                </span>
                <div>
                  <h3 className="text-base font-display font-bold text-slate-900 dark:text-slate-50">
                    {t.cardDeliveriesTitle}
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400 font-mono tabular-nums">
                    {categorized.arrivingToday.length} today · {categorized.postponed.length} postponed · {categorized.preponed.length} early
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => onNavigate('suppliers')}
                className={`inline-flex items-center gap-1 text-xs font-semibold ${storeTheme.accentText} hover:underline whitespace-nowrap shrink-0 cursor-pointer`}
              >
                <span>{t.viewAll}</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="divide-y divide-slate-100 dark:divide-slate-800/80">
              {categorized.arrivingToday.slice(0, 2).map((del) =>
                renderDeliveryRow(del, t.arrivingTodayLabel, 'text-emerald-700 dark:text-emerald-400')
              )}
              {categorized.preponed.slice(0, 2).map((del) =>
                renderDeliveryRow(del, t.preponedLabel, storeTheme.accentText)
              )}
              {categorized.postponed.slice(0, 2).map((del) =>
                renderDeliveryRow(del, t.postponedLabel, 'text-[#C1272D] dark:text-red-400')
              )}
              {categorized.arrivingToday.length === 0 &&
                categorized.preponed.length === 0 &&
                categorized.postponed.length === 0 && (
                  <div className="py-4 flex items-center gap-3 text-sm text-slate-500 dark:text-slate-400">
                    <ModakSvg className="w-8 h-8 text-[#6E141B] dark:text-amber-200 shrink-0" />
                    <span>No active deliveries scheduled for today.</span>
                  </div>
                )}
            </div>
          </div>

          <div className="pt-2 border-t border-slate-100 dark:border-slate-800/80 flex items-center justify-between text-xs">
            <span className="text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
              <Clock className="w-3.5 h-3.5" />
              Live synced with Wholesaler Portal
            </span>
            <button
              type="button"
              onClick={() => onNavigate('suppliers')}
              className="font-semibold text-slate-800 dark:text-slate-200 hover:underline cursor-pointer"
            >
              Delivery Timeline
            </button>
          </div>
        </article>

        {/* CARD 4: WHOLESALER STOCK REQUEST (माल मागणी / Auto-Reorder) */}
        <article
          className={`${storeTheme.cardBg} border ${storeTheme.cardBorder} rounded-2xl p-5 shadow-xs flex flex-col justify-between gap-4`}
        >
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <span className={`w-9 h-9 rounded-xl ${storeTheme.accentSoftBg} ${storeTheme.accentText} flex items-center justify-center shrink-0`}>
                  <Send className="w-4 h-4" />
                </span>
                <div>
                  <h3 className="text-base font-display font-bold text-slate-900 dark:text-slate-50">
                    {t.cardWholesalerReqTitle}
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400 font-mono tabular-nums">
                    {autoDraftedPos.length} auto-drafted POs · direct wholesaler sync
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => onNavigate('suppliers')}
                className={`inline-flex items-center gap-1 text-xs font-semibold ${storeTheme.accentText} hover:underline whitespace-nowrap shrink-0 cursor-pointer`}
              >
                <span>{t.viewAll}</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>

            <form onSubmit={(e) => void handleQuickRequestSubmit(e)} className="space-y-2.5">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                <select
                  value={selectedSupplierId}
                  onChange={(e) => setSelectedSupplierId(e.target.value)}
                  aria-label="Select wholesaler"
                  className="px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-medium text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-amber-500"
                >
                  {state.suppliers.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name}
                    </option>
                  ))}
                </select>
                <input
                  type="text"
                  value={quickRequestText}
                  onChange={(e) => setQuickRequestText(e.target.value)}
                  placeholder={t.quickRequestPlaceholder}
                  className="sm:col-span-2 px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-amber-500"
                />
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] text-slate-500 dark:text-slate-400">
                  No item-by-item form — sends directly as a live PO.
                </span>
                <button
                  type="submit"
                  disabled={sendingRequest || !quickRequestText.trim()}
                  className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-semibold disabled:opacity-50 cursor-pointer whitespace-nowrap ${storeTheme.primaryBtn}`}
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>{t.sendStockRequestBtn}</span>
                </button>
              </div>
            </form>

            {autoDraftedPos.length > 0 && (
              <div className="pt-2 border-t border-slate-100 dark:border-slate-800/80 divide-y divide-slate-100 dark:divide-slate-800/80">
                {autoDraftedPos.slice(0, 2).map((po) => (
                  <div key={po.id} className="py-2 flex items-center justify-between gap-2 text-xs">
                    <div className="min-w-0">
                      <p className="font-medium text-slate-900 dark:text-slate-100 truncate">
                        {po.itemName} ({po.quantity} {po.unit}) → {po.supplierName}
                      </p>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400">
                        {t.autoDraftedLabel} · ₹{po.amount.toLocaleString('en-IN')}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => onOpenOrderChat(po)}
                      className="px-2.5 py-1 rounded-lg border border-slate-200 dark:border-slate-700 text-[11px] font-medium hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer whitespace-nowrap"
                    >
                      {t.actionOpenChat}
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="pt-2 border-t border-slate-100 dark:border-slate-800/80 flex items-center justify-between text-xs">
            <span className="text-slate-500 dark:text-slate-400">
              Sent directly to your connected wholesalers
            </span>
            <button
              type="button"
              onClick={() => onNavigate('suppliers')}
              className="font-semibold text-slate-800 dark:text-slate-200 hover:underline cursor-pointer"
            >
              {t.navSuppliers}
            </button>
          </div>
        </article>
      </section>

      {/* 4. GURU ADVICE CARD (3 Grounded Smart Tips) */}
      <section className={`${storeTheme.cardBg} border ${storeTheme.cardBorder} rounded-2xl p-5 shadow-xs space-y-4`}>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <span className={`w-8 h-8 rounded-lg ${storeTheme.accentSoftBg} ${storeTheme.accentText} flex items-center justify-center shrink-0`}>
              <Lightbulb className="w-4 h-4" />
            </span>
            <div>
              <h3 className="text-base font-display font-bold text-slate-900 dark:text-slate-50">
                {t.guruThreeTipsTitle}
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {tipsLoading ? t.puneriLoadingText : analytics.smartAdvice}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={tipsLoading}
              onClick={() => void fetchFreshGuruTips()}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-50 cursor-pointer whitespace-nowrap"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>{tipsLoading ? t.puneriLoadingText : 'Refresh Tips'}</span>
            </button>
            <button
              type="button"
              onClick={() => onNavigate('assistant')}
              className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-semibold cursor-pointer whitespace-nowrap ${storeTheme.primaryBtn}`}
            >
              <span>{t.navAssistant}</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-1">
          {guruTips.map((tip, idx) => (
            <div
              key={idx}
              className={`rounded-xl ${storeTheme.khataSurface} border ${storeTheme.cardBorder} p-4 space-y-1.5`}
            >
              <p className={`text-[11px] font-mono uppercase tracking-wide ${storeTheme.accentText}`}>
                0{idx + 1} · {tip.category}
              </p>
              <h4 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                {tip.title}
              </h4>
              <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                {tip.detail}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* SLIDE-OVER NOTIFICATIONS DRAWER */}
      {alertsDrawerOpen && (
        <div className="fixed inset-0 z-50 flex justify-end bg-black/45">
          <div className="w-full max-w-md bg-white dark:bg-slate-900 h-full shadow-2xl border-l border-slate-200 dark:border-slate-800 flex flex-col">
            <div className="gg-paithani-strip" />
            <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <BellRing className={`w-4 h-4 ${storeTheme.accentText}`} />
                <h3 className="text-base font-display font-bold text-slate-900 dark:text-slate-50">
                  {t.alertsTitle} ({totalNotificationCount})
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setAlertsDrawerOpen(false)}
                className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-4 divide-y divide-slate-100 dark:divide-slate-800">
              {dueNoteReminders.map(({ note, alertInfo }) => {
                const supPhone = getNoteSupplierPhone(note);
                const effDate = note.snoozedUntil || note.date;
                const isTomorrow = alertInfo.isDayBeforeHeadsUp || effDate === tomorrowKey;
                return (
                  <div key={note.id} className="py-3.5 space-y-2.5 bg-amber-50/40 dark:bg-amber-950/15 -mx-4 px-4">
                    <div className="flex items-start gap-2.5">
                      <BookOpen className={`w-4 h-4 ${storeTheme.accentText} shrink-0 mt-0.5`} />
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                          {isTomorrow ? tomorrowPrefix : todayPrefix}
                          {note.title}
                        </p>
                        <p className="text-xs text-slate-600 dark:text-slate-300 mt-0.5">
                          {note.rawText}
                        </p>
                      </div>
                    </div>
                    <div className="flex flex-wrap items-center justify-end gap-1.5">
                      {note.type === 'delivery' && (
                        <button
                          type="button"
                          onClick={() => onMarkDeliveryNoteReceived(note)}
                          className={`px-2.5 py-1 rounded-lg text-xs font-semibold cursor-pointer ${storeTheme.primaryBtn}`}
                        >
                          {t.markNoteReceivedBtn}
                        </button>
                      )}
                      {supPhone && (
                        <a
                          href={`tel:${supPhone}`}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
                        >
                          <Phone className="w-3 h-3" />
                          <span>{t.callSupplierBtn}</span>
                        </a>
                      )}
                      <button
                        type="button"
                        onClick={() => onSnoozeNote(note.id)}
                        className="px-2.5 py-1 rounded-lg border border-slate-200 dark:border-slate-700 text-xs text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                      >
                        {t.snoozeOneDayBtn}
                      </button>
                      <button
                        type="button"
                        onClick={() => handleMarkReminderDone(note.id)}
                        className="px-2.5 py-1 rounded-lg border border-emerald-200 dark:border-emerald-800 text-xs font-medium text-emerald-700 dark:text-emerald-300 hover:bg-emerald-50 dark:hover:bg-emerald-950/30 cursor-pointer"
                      >
                        {t.markNoteDoneBtn}
                      </button>
                    </div>
                  </div>
                );
              })}

              {totalNotificationCount === 0 ? (
                <div className="py-10 text-center space-y-2 text-sm text-slate-500 dark:text-slate-400">
                  <ChaiCupSvg className="w-11 h-11 mx-auto text-[#6E141B] dark:text-amber-200" />
                  <p>{t.alertsEmpty}</p>
                </div>
              ) : (
                alerts.map((alert) => (
                  <div key={alert.key} className="py-3.5 space-y-2">
                    <div className="flex items-start gap-2.5">
                      {priorityIcons[alert.priority]}
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                          {alert.title}
                        </p>
                        <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">
                          {alert.detail}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => onDismissAlert(alert.key)}
                        className="px-2.5 py-1 rounded-lg text-xs text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                      >
                        {t.actionDismiss}
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          onAlertAction(alert);
                          setAlertsDrawerOpen(false);
                        }}
                        className={`px-3 py-1 rounded-lg text-xs font-semibold cursor-pointer ${storeTheme.primaryBtn}`}
                      >
                        {getAlertActionLabel(alert)}
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
