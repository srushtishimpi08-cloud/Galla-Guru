import type {
  DeliveryOrder,
  ExpenseEntry,
  HeatmapCell,
  InventoryItem,
  Language,
  NoteReminderStatus,
  OrderChatMessage,
  ShopAnalytics,
  ShopNote,
  ShopProfile,
  ShopState,
  SmartAlert,
  StockoutRiskInfo,
  Supplier,
  SupplierShopRestockRisk,
  UpiAppType,
  UpiTransaction,
} from '../types/shop.ts';

function toDateKey(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function formatDisplayDate(dateStr: string, lang: Language = 'en'): string {
  const d = new Date(dateStr.includes('T') ? dateStr : `${dateStr}T00:00:00`);
  if (Number.isNaN(d.getTime())) return dateStr;
  const locale = lang === 'hi' ? 'hi-IN' : lang === 'mr' ? 'mr-IN' : 'en-IN';
  return d.toLocaleDateString(locale, { day: 'numeric', month: 'short' });
}

export function daysDiff(fromDateStr: string, toDateStr: string): number {
  const a = new Date(`${fromDateStr.slice(0, 10)}T00:00:00`);
  const b = new Date(`${toDateStr.slice(0, 10)}T00:00:00`);
  return Math.round((b.getTime() - a.getTime()) / (1000 * 60 * 60 * 24));
}

export function computeDistanceKm(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLng = ((lng2 - lng1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLng / 2) *
      Math.sin(dLng / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Number((R * c).toFixed(2));
}

const DAY_NAMES: Record<Language, string[]> = {
  en: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'],
  hinglish: ['Ravi', 'Som', 'Mangal', 'Budh', 'Guru', 'Shukra', 'Shani'],
  hi: ['रवि', 'सोम', 'मंगल', 'बुध', 'गुरु', 'शुक्र', 'शनि'],
  mr: ['रवि', 'सोम', 'मंगळ', 'बुध', 'गुरु', 'शुक्र', 'शनि'],
};

export function computeShopAnalytics(
  transactions: UpiTransaction[],
  expenses: ExpenseEntry[],
  inventory: InventoryItem[],
  deliveries: DeliveryOrder[],
  language: Language = 'en',
  now: Date = new Date()
): ShopAnalytics {
  const todayKey = toDateKey(now);
  const yesterdayDate = new Date(now);
  yesterdayDate.setDate(now.getDate() - 1);
  const yesterdayKey = toDateKey(yesterdayDate);

  const weekStartDate = new Date(now);
  weekStartDate.setDate(now.getDate() - 6);
  const weekStartKey = toDateKey(weekStartDate);

  const lastWeekStartDate = new Date(now);
  lastWeekStartDate.setDate(now.getDate() - 13);
  const lastWeekStartKey = toDateKey(lastWeekStartDate);

  const lastWeekEndDate = new Date(now);
  lastWeekEndDate.setDate(now.getDate() - 7);
  const lastWeekEndKey = toDateKey(lastWeekEndDate);

  const monthPrefix = todayKey.slice(0, 7);

  let todayEarnings = 0;
  let yesterdayEarnings = 0;
  let thisWeekEarnings = 0;
  let lastWeekEarnings = 0;
  let thisMonthRevenue = 0;
  let totalSales = 0;

  const customerCounts: Record<string, number> = {};
  const dailyMap: Record<string, { amount: number; count: number }> = {};
  const appMap: Record<UpiAppType, { amount: number; count: number }> = {
    PhonePe: { amount: 0, count: 0 },
    GPay: { amount: 0, count: 0 },
    Paytm: { amount: 0, count: 0 },
    BHIM: { amount: 0, count: 0 },
    Cash: { amount: 0, count: 0 },
    Other: { amount: 0, count: 0 },
  };

  const heatmapGrid: HeatmapCell[] = [];
  for (let d = 0; d < 7; d++) {
    for (let h = 0; h < 24; h++) {
      heatmapGrid.push({ dayIndex: d, hour: h, amount: 0, count: 0 });
    }
  }

  const itemMentions: Record<string, number> = {};
  let earliestDate = todayKey;

  for (const tx of transactions) {
    const dt = new Date(tx.timestamp);
    const dateKey = Number.isNaN(dt.getTime()) ? tx.timestamp.slice(0, 10) : toDateKey(dt);
    const amt = Number(tx.amount) || 0;

    if (dateKey < earliestDate) earliestDate = dateKey;

    totalSales += amt;
    if (dateKey === todayKey) todayEarnings += amt;
    if (dateKey === yesterdayKey) yesterdayEarnings += amt;
    if (dateKey >= weekStartKey && dateKey <= todayKey) thisWeekEarnings += amt;
    if (dateKey >= lastWeekStartKey && dateKey <= lastWeekEndKey) lastWeekEarnings += amt;
    if (dateKey.startsWith(monthPrefix)) thisMonthRevenue += amt;

    const custKey = tx.customerId || tx.customerName || 'walk-in';
    customerCounts[custKey] = (customerCounts[custKey] || 0) + 1;

    if (!dailyMap[dateKey]) dailyMap[dateKey] = { amount: 0, count: 0 };
    dailyMap[dateKey].amount += amt;
    dailyMap[dateKey].count += 1;

    const app = appMap[tx.upiApp] ? tx.upiApp : 'Other';
    appMap[app].amount += amt;
    appMap[app].count += 1;

    if (!Number.isNaN(dt.getTime())) {
      const cellIdx = dt.getDay() * 24 + dt.getHours();
      if (heatmapGrid[cellIdx]) {
        heatmapGrid[cellIdx].amount += amt;
        heatmapGrid[cellIdx].count += 1;
      }
    }

    const summaryLower = (tx.itemSummary || '').toLowerCase();
    for (const item of inventory) {
      const firstWord = item.name.toLowerCase().split(/[\s(]/)[0];
      if (firstWord && firstWord.length >= 3 && summaryLower.includes(firstWord)) {
        itemMentions[item.id] = (itemMentions[item.id] || 0) + 1;
      }
    }
  }

  const totalExpenses = expenses.reduce((sum, e) => sum + (Number(e.amount) || 0), 0);
  const estimatedProfit = totalSales - totalExpenses;

  const weekChangePct =
    lastWeekEarnings > 0
      ? Math.round(((thisWeekEarnings - lastWeekEarnings) / lastWeekEarnings) * 100)
      : thisWeekEarnings > 0
      ? 100
      : 0;

  const uniqueCustomerIds = Object.keys(customerCounts);
  const uniqueCustomers = uniqueCustomerIds.length;
  const repeatCustomers = uniqueCustomerIds.filter((id) => customerCounts[id] > 1).length;
  const averageBill = transactions.length > 0 ? Math.round(totalSales / transactions.length) : 0;

  const dailyTrend = Object.entries(dailyMap)
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([date, val]) => ({ date, amount: Math.round(val.amount), count: val.count }));

  const bestDays = [...dailyTrend].sort((a, b) => b.amount - a.amount).slice(0, 5);

  const hourTotals = new Array(24).fill(0);
  const dayTotals = new Array(7).fill(0);
  for (const cell of heatmapGrid) {
    hourTotals[cell.hour] += cell.amount;
    dayTotals[cell.dayIndex] += cell.amount;
  }

  let peakHour = 18;
  let maxHourVal = -1;
  for (let h = 0; h < 24; h++) {
    if (hourTotals[h] > maxHourVal) {
      maxHourVal = hourTotals[h];
      peakHour = h;
    }
  }

  let peakDay = 6;
  let maxDayVal = -1;
  for (let d = 0; d < 7; d++) {
    if (dayTotals[d] > maxDayVal) {
      maxDayVal = dayTotals[d];
      peakDay = d;
    }
  }

  const formatHour = (h: number) => {
    const suffix = h >= 12 ? 'PM' : 'AM';
    const hr = h % 12 === 0 ? 12 : h % 12;
    return `${hr} ${suffix}`;
  };

  const peakHoursLabel =
    transactions.length > 0 ? `${formatHour(peakHour)} – ${formatHour((peakHour + 2) % 24)}` : '—';
  const peakDayLabel = transactions.length > 0 ? DAY_NAMES[language][peakDay] : '—';

  const upiBreakdown = (Object.entries(appMap) as [UpiAppType, { amount: number; count: number }][])
    .filter(([, v]) => v.count > 0)
    .map(([app, v]) => ({ app, amount: Math.round(v.amount), count: v.count }))
    .sort((a, b) => b.amount - a.amount);

  const spanDays = Math.max(1, daysDiff(earliestDate, todayKey) + 1);
  const itemDailyVelocity: Record<string, number> = {};
  for (const item of inventory) {
    const mentioned = itemMentions[item.id] || 0;
    const baseRate =
      mentioned > 0
        ? (mentioned * 1.4) / Math.min(spanDays, 90)
        : item.reorderLevel > 0
        ? item.reorderLevel / 6
        : 0.6;
    itemDailyVelocity[item.id] = Number(Math.max(0.5, baseRate).toFixed(2));
  }

  const lowStockItems = inventory.filter((item) => item.quantity > 0 && item.quantity <= item.reorderLevel);
  const outOfStockCount = inventory.filter((item) => item.quantity <= 0).length;

  // Deterministic "Sales protected by Galla Guru this month"
  // 1) Stockouts avoided: low/out-of-stock SKUs with an active PO or auto-drafted reorder or incoming digital invoice
  let stockoutsAvoidedCount = 0;
  let stockoutsAvoidedValue = 0;
  for (const item of inventory) {
    const firstWord = item.name.toLowerCase().split(/[\s(]/)[0];
    const hasActivePo = deliveries.some(
      (d) =>
        d.status !== 'Delivered' &&
        (d.itemName.toLowerCase() === item.name.toLowerCase() ||
          (firstWord.length >= 3 && d.itemName.toLowerCase().includes(firstWord)))
    );
    const hasIncomingInvoice = (item.incomingQty || 0) > 0;
    const isAtRisk = item.quantity <= item.reorderLevel;
    if ((isAtRisk && hasActivePo) || hasIncomingInvoice) {
      stockoutsAvoidedCount += 1;
      const unitsProtected = Math.max(4, Math.min(item.reorderLevel || 8, 12));
      const sellPrice = item.sellingPrice > 0 ? item.sellingPrice : 65;
      stockoutsAvoidedValue += Math.round(unitsProtected * sellPrice * 0.65);
    }
  }

  // 2) Delays caught early: delayed / counter-proposed / preponed shifts flagged with backup or schedule alert
  let delaysCaughtCount = 0;
  let delaysCaughtValue = 0;
  for (const d of deliveries) {
    if (d.status === 'Delayed' || d.status === 'CounterProposed') {
      delaysCaughtCount += 1;
      const gapDays = d.stockoutRiskDuringDelay?.gapDays ?? 1.5;
      const dailyAtRisk = Math.max(250, Math.round((d.amount || 1200) * 0.45));
      delaysCaughtValue += Math.round(dailyAtRisk + gapDays * Math.max(150, averageBill || 180));
    }
  }

  const salesProtectedThisMonth = Math.round(stockoutsAvoidedValue + delaysCaughtValue);

  const smartAdvice = buildSmartAdvice(
    inventory,
    deliveries,
    itemDailyVelocity,
    peakDayLabel,
    language,
    todayKey
  );

  return {
    todayEarnings: Math.round(todayEarnings),
    yesterdayEarnings: Math.round(yesterdayEarnings),
    thisWeekEarnings: Math.round(thisWeekEarnings),
    lastWeekEarnings: Math.round(lastWeekEarnings),
    weekChangePct,
    thisMonthRevenue: Math.round(thisMonthRevenue),
    totalSales: Math.round(totalSales),
    totalExpenses: Math.round(totalExpenses),
    estimatedProfit: Math.round(estimatedProfit),
    salesProtectedThisMonth,
    salesProtectedBreakdown: {
      stockoutsAvoidedValue: Math.round(stockoutsAvoidedValue),
      delaysCaughtValue: Math.round(delaysCaughtValue),
      stockoutsAvoidedCount,
      delaysCaughtCount,
    },
    uniqueCustomers,
    repeatCustomers,
    averageBill,
    txCount: transactions.length,
    dailyTrend,
    heatmap: heatmapGrid,
    peakHoursLabel,
    peakDayLabel,
    bestDays,
    upiBreakdown,
    itemDailyVelocity,
    lowStockItems,
    outOfStockCount,
    smartAdvice,
  };
}

export interface CategorizedDeliveries {
  arrivingToday: DeliveryOrder[];
  postponed: DeliveryOrder[];
  preponed: DeliveryOrder[];
  upcoming: DeliveryOrder[];
}

export function categorizeDeliveries(
  deliveries: DeliveryOrder[],
  todayKey: string = toDateKey(new Date())
): CategorizedDeliveries {
  const arrivingToday: DeliveryOrder[] = [];
  const postponed: DeliveryOrder[] = [];
  const preponed: DeliveryOrder[] = [];
  const upcoming: DeliveryOrder[] = [];

  for (const d of deliveries) {
    if (d.status === 'Delivered') continue;

    const isPostponed =
      d.status === 'Delayed' ||
      Boolean(d.originalDate && d.expectedDate > d.originalDate) ||
      Boolean(d.proposedDate && d.proposedDate > d.expectedDate) ||
      d.expectedDate < todayKey;

    const isPreponed =
      !isPostponed &&
      (Boolean(d.originalDate && d.expectedDate < d.originalDate) ||
        Boolean(d.proposedDate && d.proposedDate < d.expectedDate));

    const isToday =
      d.expectedDate === todayKey ||
      d.status === 'OutForDelivery';

    if (isPostponed) {
      postponed.push(d);
    } else if (isPreponed) {
      preponed.push(d);
    } else if (isToday) {
      arrivingToday.push(d);
    } else {
      upcoming.push(d);
    }
  }

  return { arrivingToday, postponed, preponed, upcoming };
}

export function recalculateDelayRiskAndSubstitutes(
  order: DeliveryOrder,
  inventory: InventoryItem[],
  suppliers: Supplier[],
  analytics: ShopAnalytics,
  todayKey: string = toDateKey(new Date())
): StockoutRiskInfo | undefined {
  const firstWord = order.itemName.toLowerCase().split(/[\s(]/)[0];
  const invItem =
    inventory.find((i) => i.name.toLowerCase() === order.itemName.toLowerCase()) ||
    inventory.find((i) => firstWord.length >= 3 && i.name.toLowerCase().includes(firstWord));

  const currentStock = invItem ? invItem.quantity : 0;
  const burnRate = invItem ? Math.max(0.5, analytics.itemDailyVelocity[invItem.id] || 1) : 1.5;
  const daysOfStockLeft = Number((currentStock / burnRate).toFixed(1));
  const waitDays = Math.max(1, daysDiff(todayKey, order.expectedDate));
  const gapDays = Math.max(0, Number((waitDays - daysOfStockLeft).toFixed(1)));

  const altSupplier =
    suppliers.find(
      (s) =>
        s.id !== order.supplierId &&
        s.connectionStatus === 'Connected' &&
        (s.itemsSupplied.some((it) => it.toLowerCase().includes(firstWord)) ||
          (invItem?.category && s.itemsSupplied.join(' ').toLowerCase().includes(invItem.category.toLowerCase())))
    ) || suppliers.find((s) => s.id !== order.supplierId && s.connectionStatus === 'Connected');

  const substituteSuggestion = altSupplier
    ? gapDays > 0
      ? `Stockout risk of ${gapDays} day(s) during delay. Split 50% emergency PO to ${altSupplier.name} (${altSupplier.typicalDeliveryTime || 'Next day'}).`
      : `Buffer covers wait window (~${daysOfStockLeft}d left), or keep ${altSupplier.name} as backup.`
    : `Keep alternative local brand ready; ${daysOfStockLeft} days of stock left vs ${waitDays} days wait.`;

  return {
    daysOfStockLeft,
    gapDays,
    currentStock,
    unit: invItem?.unit || order.unit,
    substituteSuggestion,
    alternateSupplierId: altSupplier?.id,
    alternateSupplierName: altSupplier?.name,
  };
}

export function computeShopRestockRisksForSupplier(
  shopState: ShopState,
  supplier: Supplier,
  analytics: ShopAnalytics
): SupplierShopRestockRisk[] {
  const sLat = supplier.lat ?? shopState.shop.lat;
  const sLng = supplier.lng ?? shopState.shop.lng;
  const distanceKm = computeDistanceKm(sLat, sLng, shopState.shop.lat, shopState.shop.lng);

  const supTokens = supplier.itemsSupplied.map((i) => i.toLowerCase().split(/[\s(]/)[0]).filter(Boolean);

  const risks: SupplierShopRestockRisk[] = [];
  for (const item of shopState.inventory) {
    const matchesSupplier =
      item.supplierName.toLowerCase().includes(supplier.name.toLowerCase().split(/\s+/)[0]) ||
      supTokens.some((tok) => tok.length >= 3 && item.name.toLowerCase().includes(tok));

    const rate = analytics.itemDailyVelocity[item.id] || 0.8;
    const daysLeft = Number((item.quantity / Math.max(0.25, rate)).toFixed(1));
    const isAtRisk = item.quantity <= item.reorderLevel || daysLeft <= 4;

    if ((matchesSupplier || item.quantity <= item.reorderLevel) && isAtRisk) {
      const suggestedOrderQty = Math.max(10, Math.round(item.reorderLevel * 2.5 - item.quantity));
      risks.push({
        shopId: shopState.shop.id,
        shopName: shopState.shop.shopName,
        shopAddress: shopState.shop.address,
        distanceKm,
        itemId: item.id,
        itemName: item.name,
        currentQty: item.quantity,
        reorderLevel: item.reorderLevel,
        unit: item.unit,
        dailyBurnRate: rate,
        daysLeft,
        suggestedOrderQty,
        estimatedValue: Math.round((item.costPrice || 40) * suggestedOrderQty),
      });
    }
  }

  return risks.sort((a, b) => a.daysLeft - b.daysLeft);
}

function buildSmartAdvice(
  inventory: InventoryItem[],
  deliveries: DeliveryOrder[],
  velocity: Record<string, number>,
  peakDayLabel: string,
  language: Language,
  todayKey: string
): string {
  const urgentItem = [...inventory]
    .filter((i) => i.quantity > 0)
    .sort((a, b) => a.quantity / (velocity[a.id] || 1) - b.quantity / (velocity[b.id] || 1))[0];

  if (!urgentItem) {
    if (language === 'hi') return 'दैनिक बिक्री और स्टॉक पर नज़र रखने के लिए अपना UPI स्टेटमेंट अपलोड करें या डेमो डेटा लोड करें।';
    if (language === 'mr') return 'दैनंदिन विक्री आणि स्टॉक पाहण्यासाठी UPI स्टेटमेंट अपलोड करा किंवा डेमो डेटा लोड करा.';
    if (language === 'hinglish') return 'Daily sales aur stock track karne ke liye UPI statement upload karein ya demo data load karein.';
    return 'Upload your UPI statement or load demo data to unlock autonomous stock and delivery insights.';
  }

  const rate = velocity[urgentItem.id] || 1;
  const daysLeft = Math.max(1, Math.round(urgentItem.quantity / rate));
  const pendingOrder = deliveries.find(
    (d) =>
      d.status !== 'Delivered' &&
      d.itemName.toLowerCase().includes(urgentItem.name.toLowerCase().split(/[\s(]/)[0])
  );

  if (pendingOrder) {
    const daysUntilDelivery = daysDiff(todayKey, pendingOrder.expectedDate);
    const formattedDate = formatDisplayDate(pendingOrder.expectedDate, language);
    if (daysUntilDelivery > daysLeft) {
      if (language === 'hi') {
        return `${urgentItem.name} की बिक्री ${peakDayLabel} को सबसे तेज़ होती है। केवल ~${daysLeft} दिन का स्टॉक बचा है, जबकि ${pendingOrder.supplierName} से डिलीवरी ${formattedDate} को है।`;
      }
      if (language === 'mr') {
        return `${urgentItem.name} ची विक्री ${peakDayLabel} ला सर्वाधिक होते. फक्त ~${daysLeft} दिवसांचा स्टॉक शिल्लक आहे, आणि ${pendingOrder.supplierName} कडून डिलिव्हरी ${formattedDate} ला आहे.`;
      }
      if (language === 'hinglish') {
        return `${urgentItem.name} ${peakDayLabel} ko sabse tez bikta hai. Sirf ~${daysLeft} din ka stock bacha hai, jabki ${pendingOrder.supplierName} ki delivery ${formattedDate} ko hai. Backup PO bhejein.`;
      }
      return `${urgentItem.name} sells fastest around ${peakDayLabel}, only ~${daysLeft} days of stock left, and the next delivery from ${pendingOrder.supplierName} is on ${formattedDate}.`;
    }
    if (language === 'hi') {
      return `${urgentItem.name} का ~${daysLeft} दिन का स्टॉक बचा है और ${pendingOrder.supplierName} से ${pendingOrder.quantity} ${pendingOrder.unit} की डिलीवरी ${formattedDate} को तय है।`;
    }
    if (language === 'mr') {
      return `${urgentItem.name} चा ~${daysLeft} दिवसांचा स्टॉक शिल्लक आहे आणि ${pendingOrder.supplierName} कडून ${pendingOrder.quantity} ${pendingOrder.unit} ची डिलिव्हरी ${formattedDate} ला निश्चित आहे.`;
    }
    if (language === 'hinglish') {
      return `${urgentItem.name} ka ~${daysLeft} din ka stock bacha hai aur ${pendingOrder.supplierName} se ${pendingOrder.quantity} ${pendingOrder.unit} ${formattedDate} ko aane wala hai.`;
    }
    return `${urgentItem.name} has ~${daysLeft} days of stock left, and ${pendingOrder.quantity} ${pendingOrder.unit} from ${pendingOrder.supplierName} is scheduled for ${formattedDate}.`;
  }

  if (language === 'hi') {
    return `${urgentItem.name} की बिक्री ${peakDayLabel} को सबसे ज़्यादा होती है और अभी केवल ~${daysLeft} दिन का स्टॉक (${urgentItem.quantity} ${urgentItem.unit}) बचा है।`;
  }
  if (language === 'mr') {
    return `${urgentItem.name} ची विक्री ${peakDayLabel} ला सर्वाधिक होते आणि फक्त ~${daysLeft} दिवसांचा स्टॉक (${urgentItem.quantity} ${urgentItem.unit}) शिल्लक आहे.`;
  }
  if (language === 'hinglish') {
    return `${urgentItem.name} ${peakDayLabel} ko sabse zyada bikta hai aur abhi sirf ~${daysLeft} din ka stock (${urgentItem.quantity} ${urgentItem.unit}) bacha hai. Auto-PO queue karein.`;
  }
  return `${urgentItem.name} sells fastest around ${peakDayLabel} with ~${daysLeft} days of stock (${urgentItem.quantity} ${urgentItem.unit}) remaining.`;
}

export function generateSmartAlerts(
  _shop: ShopProfile,
  inventory: InventoryItem[],
  deliveries: DeliveryOrder[],
  suppliers: Supplier[],
  analytics: ShopAnalytics,
  dismissedAlertKeys: string[],
  language: Language = 'en',
  orderMessages: OrderChatMessage[] = [],
  now: Date = new Date()
): SmartAlert[] {
  const todayKey = toDateKey(now);
  const alerts: SmartAlert[] = [];

  const supplierPhoneMap: Record<string, string> = {};
  for (const s of suppliers) {
    supplierPhoneMap[s.name.toLowerCase()] = s.phone;
  }

  // 0. Incoming Auto-Pushed Supplier Invoices ready for 1-tap Stock In
  for (const item of inventory) {
    if (item.incomingQty && item.incomingQty > 0) {
      const key = `incoming-${item.id}-${item.incomingInvoiceRef || 'inv'}`;
      if (!dismissedAlertKeys.includes(key)) {
        const title =
          language === 'hi'
            ? `${item.name} (+${item.incomingQty} ${item.unit}) का डिजिटल बिल सप्लायर से आ गया है`
            : language === 'mr'
            ? `${item.name} (+${item.incomingQty} ${item.unit}) चे डिजिटल बिल पुरवठादाराकडून आले आहे`
            : language === 'hinglish'
            ? `${item.name} (+${item.incomingQty} ${item.unit}) ka digital bill supplier se auto-push hua hai`
            : `Incoming invoice ${item.incomingInvoiceRef || ''} pushed for ${item.name} (+${item.incomingQty} ${item.unit})`;
        alerts.push({
          key,
          priority: 'info',
          title,
          detail: `${item.supplierName} · Verify batch & stock in with one tap`,
          actionType: 'verify_incoming',
          itemId: item.id,
          itemName: item.name,
          supplierName: item.supplierName,
          deliveryId: item.incomingOrderId,
        });
      }
    }
  }

  // 1. Supplier Delayed Deliveries with Stockout Risk & Substitute Suggestion
  for (const d of deliveries) {
    if (d.status === 'Delayed') {
      const key = `delayed-${d.id}-${d.expectedDate}`;
      if (!dismissedAlertKeys.includes(key)) {
        const fromStr = d.originalDate ? formatDisplayDate(d.originalDate, language) : '';
        const toStr = formatDisplayDate(d.expectedDate, language);
        const risk = d.stockoutRiskDuringDelay;
        const title =
          language === 'hi'
            ? `${d.supplierName} ने ${d.itemName} डिलीवरी${fromStr ? ` ${fromStr} से` : ''} ${toStr} तक टाल दी`
            : language === 'mr'
            ? `${d.supplierName} ने ${d.itemName} डिलिव्हरी${fromStr ? ` ${fromStr} वरून` : ''} ${toStr} पर्यंत पुढे ढकलली`
            : language === 'hinglish'
            ? `${d.supplierName} ne ${d.itemName} delivery ${toStr} tak delay kar di`
            : `${d.supplierName} delayed ${d.itemName} delivery${fromStr ? ` from ${fromStr}` : ''} to ${toStr}`;

        const detailParts = [`${d.quantity} ${d.unit}`];
        if (d.reason) detailParts.push(`Reason: ${d.reason}`);
        if (risk && risk.gapDays > 0) {
          detailParts.push(`Stockout risk: ${risk.gapDays}d gap (${risk.substituteSuggestion})`);
        } else if (risk) {
          detailParts.push(risk.substituteSuggestion);
        }

        alerts.push({
          key,
          priority: 'critical',
          title,
          detail: detailParts.join(' · '),
          actionType: risk?.alternateSupplierName ? 'order_substitute' : 'open_chat',
          deliveryId: d.id,
          itemName: d.itemName,
          supplierName: d.supplierName,
          supplierPhone: supplierPhoneMap[d.supplierName.toLowerCase()],
          alternateSupplierName: risk?.alternateSupplierName,
          suggestedQty: Math.max(10, Math.round(d.quantity * 0.5)),
        });
      }
    }

    // 2. Supplier Counter-Proposals
    if (d.status === 'CounterProposed') {
      const key = `proposal-${d.id}-${d.updatedAt || ''}`;
      if (!dismissedAlertKeys.includes(key)) {
        const title =
          language === 'hi'
            ? `${d.supplierName} ने ${d.itemName} ऑर्डर में बदलाव का प्रस्ताव दिया`
            : language === 'mr'
            ? `${d.supplierName} ने ${d.itemName} ऑर्डरसाठी नवीन प्रस्ताव दिला`
            : language === 'hinglish'
            ? `${d.supplierName} ne ${d.itemName} PO par counter-proposal bheja hai`
            : `${d.supplierName} counter-proposed changes on ${d.itemName}`;
        const parts: string[] = [];
        if (d.proposedDate) parts.push(`Date: ${formatDisplayDate(d.proposedDate, language)}`);
        if (d.proposedQuantity && d.proposedQuantity !== d.quantity) {
          parts.push(`Qty: ${d.proposedQuantity}/${d.quantity} ${d.unit}`);
        }
        if (d.proposedAmount && d.proposedAmount !== d.amount) {
          parts.push(`₹${d.proposedAmount.toLocaleString('en-IN')}`);
        }
        if (d.proposalNote) parts.push(d.proposalNote);
        alerts.push({
          key,
          priority: 'warning',
          title,
          detail: parts.join(' · ') || 'Review supplier proposal',
          actionType: 'review_proposal',
          deliveryId: d.id,
          itemName: d.itemName,
          supplierName: d.supplierName,
          supplierPhone: supplierPhoneMap[d.supplierName.toLowerCase()],
        });
      }
    }
  }

  // 3. Unread supplier messages
  for (const msg of orderMessages) {
    if (msg.senderRole === 'supplier' && !msg.readByShopkeeper) {
      const key = `chat-${msg.id}`;
      if (!dismissedAlertKeys.includes(key)) {
        const order = deliveries.find((d) => d.id === msg.orderId);
        const title =
          language === 'hi'
            ? `${msg.senderName} का नया संदेश (${order?.itemName || 'ऑर्डर'})`
            : language === 'mr'
            ? `${msg.senderName} कडून नवीन संदेश (${order?.itemName || 'ऑर्डर'})`
            : `New message from ${msg.senderName}${order ? ` (${order.itemName})` : ''}`;
        alerts.push({
          key,
          priority: 'info',
          title,
          detail: msg.text,
          actionType: 'open_chat',
          deliveryId: msg.orderId,
          supplierName: msg.senderName,
          itemName: order?.itemName,
        });
      }
    }
  }

  // 4. Overdue deliveries (Critical)
  for (const d of deliveries) {
    if (d.status !== 'Delivered' && d.status !== 'Delayed') {
      const diff = daysDiff(d.expectedDate, todayKey);
      if (diff > 0) {
        const key = `overdue-${d.id}`;
        if (!dismissedAlertKeys.includes(key)) {
          const title =
            language === 'hi'
              ? `${d.supplierName} से डिलीवरी ${diff} दिन लेट है`
              : language === 'mr'
              ? `${d.supplierName} कडून डिलिव्हरी ${diff} दिवस उशिरा आहे`
              : language === 'hinglish'
              ? `${d.supplierName} ki delivery ${diff} din overdue hai`
              : `Delivery from ${d.supplierName} is overdue by ${diff} day${diff > 1 ? 's' : ''}`;
          const detail = `${d.itemName} · ${d.quantity} ${d.unit} (${formatDisplayDate(d.expectedDate, language)})`;
          alerts.push({
            key,
            priority: 'critical',
            title,
            detail,
            actionType: 'mark_received',
            deliveryId: d.id,
            itemName: d.itemName,
            supplierName: d.supplierName,
            supplierPhone: supplierPhoneMap[d.supplierName.toLowerCase()],
          });
        }
      }
    }
  }

  // 5. Out-of-stock & Low-stock items (with N-day depletion forecast)
  for (const item of inventory) {
    if (item.quantity <= 0) {
      const key = `out-${item.id}`;
      if (!dismissedAlertKeys.includes(key)) {
        const title =
          language === 'hi'
            ? `${item.name} का स्टॉक खत्म हो गया है`
            : language === 'mr'
            ? `${item.name} चा स्टॉक संपला आहे`
            : language === 'hinglish'
            ? `${item.name} ka stock khatam ho gaya hai (0 bache)`
            : `${item.name} is out of stock (0 left)`;
        const detail = `${item.category} · ${item.supplierName}`;
        alerts.push({
          key,
          priority: 'critical',
          title,
          detail,
          actionType: 'reorder',
          itemId: item.id,
          itemName: item.name,
          supplierName: item.supplierName,
          supplierPhone: supplierPhoneMap[item.supplierName.toLowerCase()],
          suggestedQty: Math.max(10, item.reorderLevel * 3),
        });
      }
    } else if (item.quantity <= item.reorderLevel) {
      const key = `low-${item.id}`;
      if (!dismissedAlertKeys.includes(key)) {
        const rate = analytics.itemDailyVelocity[item.id] || 0.5;
        const daysLeft = Math.max(1, Math.round(item.quantity / rate));
        const title =
          language === 'hi'
            ? `${item.name} लगभग खत्म हो रहा है (${item.quantity} ${item.unit} बचे हैं)`
            : language === 'mr'
            ? `${item.name} संपत आला आहे (${item.quantity} ${item.unit} शिल्लक)`
            : language === 'hinglish'
            ? `${item.name} khatam hone wala hai (${item.quantity} ${item.unit} bache)`
            : `${item.name} is almost finished (${item.quantity} ${item.unit} left)`;
        const detail =
          language === 'hi'
            ? `मौजूदा बिक्री दर पर ~${daysLeft} दिनों में खत्म हो जाएगा · ${item.supplierName}`
            : language === 'mr'
            ? `सध्याच्या विक्री दराने ~${daysLeft} दिवसांत संपेल · ${item.supplierName}`
            : `~${daysLeft} days left at burn rate (${rate}/day) · ${item.supplierName}`;
        alerts.push({
          key,
          priority: 'warning',
          title,
          detail,
          actionType: 'reorder',
          itemId: item.id,
          itemName: item.name,
          supplierName: item.supplierName,
          supplierPhone: supplierPhoneMap[item.supplierName.toLowerCase()],
          suggestedQty: Math.max(10, item.reorderLevel * 2),
        });
      }
    }
  }

  // 6. Active Dispatched / Packed / OutForDelivery / Pending orders
  for (const d of deliveries) {
    if (d.status !== 'Delivered' && d.status !== 'Delayed' && d.status !== 'CounterProposed') {
      const diffFromToday = daysDiff(todayKey, d.expectedDate);
      if (diffFromToday >= 0 && diffFromToday <= 7) {
        const key = `upcoming-${d.id}-${d.status}`;
        if (!dismissedAlertKeys.includes(key)) {
          const dateLabel =
            diffFromToday === 0
              ? language === 'hi' || language === 'mr'
                ? 'आज'
                : 'Today'
              : formatDisplayDate(d.expectedDate, language);
          const isTransit =
            d.status === 'Dispatched' || d.status === 'OutForDelivery' || d.status === 'Packed';
          const title = isTransit
            ? `${d.itemName} (${d.quantity} ${d.unit}) is ${d.status} from ${d.supplierName} — arrives ${dateLabel}`
            : d.status === 'Pending'
            ? `${d.itemName} from ${d.supplierName} (${dateLabel})${d.autoDraftedByAgent ? ' · Auto-drafted PO' : ''} — awaiting supplier`
            : `${d.itemName} stock arrives from ${d.supplierName} on ${dateLabel}`;
          const detail = `₹${d.amount.toLocaleString('en-IN')} · ${d.status}`;
          alerts.push({
            key,
            priority: isTransit || diffFromToday === 0 ? 'warning' : 'info',
            title,
            detail,
            actionType: isTransit && diffFromToday === 0 ? 'mark_received' : 'open_chat',
            deliveryId: d.id,
            itemName: d.itemName,
            supplierName: d.supplierName,
            supplierPhone: supplierPhoneMap[d.supplierName.toLowerCase()],
          });
        }
      }
    }
  }

  const orderWeight = { critical: 0, warning: 1, info: 2 };
  return alerts.sort((a, b) => orderWeight[a.priority] - orderWeight[b.priority]);
}

export function computeSupplierMetrics(
  supplierId: string,
  deliveries: DeliveryOrder[],
  todayKey: string = toDateKey(new Date())
) {
  const supOrders = deliveries.filter((d) => d.supplierId === supplierId);
  const completed = supOrders.filter((d) => d.status === 'Delivered');
  const delayed = supOrders.filter(
    (d) =>
      d.status === 'Delayed' ||
      (d.status !== 'Delivered' && daysDiff(d.expectedDate, todayKey) > 0)
  );
  const onTimeCount = Math.max(0, supOrders.length - delayed.length);
  const onTimeRate =
    supOrders.length > 0 ? Math.round((onTimeCount / supOrders.length) * 100) : 100;

  return {
    totalOrders: supOrders.length,
    completedOrders: completed.length,
    delayedOrders: delayed.length,
    onTimeRate,
  };
}

export function buildWhatsAppLink(phone: string | undefined, message: string): string {
  const digits = (phone || '').replace(/\D/g, '');
  const formatted = digits.length === 10 ? `91${digits}` : digits;
  const base = formatted ? `https://wa.me/${formatted}` : 'https://wa.me/';
  return `${base}?text=${encodeURIComponent(message)}`;
}

export function buildSupplierDraftMessage(
  supplierName: string,
  itemName: string,
  qty: number,
  unit: string,
  shopName: string,
  language: Language
): string {
  if (language === 'hi') {
    return `नमस्ते ${supplierName} जी, ${shopName} से बोल रहे हैं। कृपया ${itemName} के ${qty} ${unit} की सप्लाई भेजने का कष्ट करें। धन्यवाद!`;
  }
  if (language === 'mr') {
    return `नमस्कार ${supplierName}, ${shopName} मधून बोलत आहोत. कृपया ${itemName} चे ${qty} ${unit} पाठवावे ही विनंती. धन्यवाद!`;
  }
  if (language === 'hinglish') {
    return `Namaste ${supplierName} ji, ${shopName} se bol rahe hain. Kripya ${itemName} ke ${qty} ${unit} jaldi bhej dijiye. Dhanyawad!`;
  }
  return `Hello ${supplierName}, this is ${shopName}. Please arrange ${qty} ${unit} of ${itemName} at your earliest convenience. Thank you!`;
}

export function buildSupplierInviteMessage(
  supplierName: string,
  shopName: string,
  inviteUrl: string,
  language: Language
): string {
  if (language === 'hi') {
    return `नमस्ते ${supplierName} जी, ${shopName} अब Galla Guru पर है। ऑर्डर कन्फर्म करने और डिलीवरी अपडेट भेजने के लिए इस लिंक से जुड़ें: ${inviteUrl}`;
  }
  if (language === 'mr') {
    return `नमस्कार ${supplierName}, ${shopName} आता Galla Guru वर आहे. ऑर्डर कन्फर्म करण्यासाठी आणि डिलिव्हरी अपडेट देण्यासाठी या लिंकवर जोडा: ${inviteUrl}`;
  }
  if (language === 'hinglish') {
    return `Namaste ${supplierName} ji, ${shopName} ab Galla Guru par hai. Live orders confirm aur dispatch update bhejne ke liye is link se judein: ${inviteUrl}`;
  }
  return `Hello ${supplierName}, ${shopName} uses Galla Guru for orders and delivery updates. Open this link to connect and manage orders (no password needed): ${inviteUrl}`;
}

export function parseCsvTransactions(csvText: string): UpiTransaction[] {
  const lines = csvText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
  if (lines.length < 2) return [];

  const splitRow = (row: string): string[] => {
    const result: string[] = [];
    let current = '';
    let inQuotes = false;
    for (let i = 0; i < row.length; i++) {
      const ch = row[i];
      if (ch === '"') {
        inQuotes = !inQuotes;
      } else if (ch === ',' && !inQuotes) {
        result.push(current.trim());
        current = '';
      } else {
        current += ch;
      }
    }
    result.push(current.trim());
    return result;
  };

  const headers = splitRow(lines[0]).map((h) => h.toLowerCase());
  const findCol = (candidates: string[]) =>
    headers.findIndex((h) => candidates.some((c) => h.includes(c)));

  const dateCol = findCol(['date', 'time', 'timestamp', 'created']);
  const amtCol = findCol(['amount', 'amt', 'credit', 'value', 'rs', 'inr']);
  const custCol = findCol(['customer', 'name', 'payer', 'sender', 'party']);
  const appCol = findCol(['app', 'mode', 'upi', 'method', 'channel']);
  const itemCol = findCol(['item', 'note', 'remark', 'description', 'narration']);

  const parsed: UpiTransaction[] = [];
  for (let i = 1; i < lines.length; i++) {
    const cols = splitRow(lines[i]);
    if (cols.length < 2) continue;

    const rawAmt = amtCol >= 0 ? cols[amtCol] : cols[1];
    const cleanAmt = Number(String(rawAmt || '').replace(/[^0-9.-]/g, ''));
    if (!Number.isFinite(cleanAmt) || cleanAmt <= 0) continue;

    const rawDate = dateCol >= 0 ? cols[dateCol] : cols[0];
    const parsedDate = new Date(rawDate);
    const timestamp = Number.isNaN(parsedDate.getTime())
      ? new Date().toISOString()
      : parsedDate.toISOString();

    const rawApp = (appCol >= 0 ? cols[appCol] : 'PhonePe') || 'PhonePe';
    let upiApp: UpiAppType = 'Other';
    if (/phonepe/i.test(rawApp)) upiApp = 'PhonePe';
    else if (/gpay|google/i.test(rawApp)) upiApp = 'GPay';
    else if (/paytm/i.test(rawApp)) upiApp = 'Paytm';
    else if (/bhim/i.test(rawApp)) upiApp = 'BHIM';
    else if (/cash/i.test(rawApp)) upiApp = 'Cash';

    const customerName = (custCol >= 0 ? cols[custCol] : '') || `Customer ${i}`;
    parsed.push({
      id: `csv_${Date.now()}_${i}`,
      timestamp,
      amount: Math.round(cleanAmt),
      customerName,
      customerId: customerName.toLowerCase().replace(/[^a-z0-9]/g, '_') || `cust_${i}`,
      upiApp,
      itemSummary: (itemCol >= 0 ? cols[itemCol] : '') || 'UPI Payment',
      source: 'csv',
    });
  }

  return parsed;
}

export function getIstTodayKey(): string {
  try {
    return new Intl.DateTimeFormat('en-CA', {
      timeZone: 'Asia/Kolkata',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).format(new Date());
  } catch {
    return new Date().toISOString().slice(0, 10);
  }
}

export function getIstTimeHHMM(): string {
  try {
    return new Intl.DateTimeFormat('en-GB', {
      timeZone: 'Asia/Kolkata',
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    }).format(new Date());
  } catch {
    return '09:00';
  }
}

export function addOneDayIso(dateStr: string): string {
  const base = new Date(`${dateStr.slice(0, 10)}T00:00:00Z`);
  if (Number.isNaN(base.getTime())) return getIstTodayKey();
  base.setUTCDate(base.getUTCDate() + 1);
  return base.toISOString().slice(0, 10);
}

export function getEffectiveNoteDate(note: ShopNote): string | undefined {
  return note.snoozedUntil || note.date || undefined;
}

export function getNoteReminderStatus(
  note: ShopNote,
  todayKey: string = getIstTodayKey()
): NoteReminderStatus {
  if (note.done) return 'done';
  const eff = getEffectiveNoteDate(note);
  if (!eff) return 'upcoming';
  if (eff === todayKey) return 'today';
  if (eff < todayKey) return 'missed';
  return 'upcoming';
}

export function isNoteAlertDueToday(
  note: ShopNote,
  todayKey: string = getIstTodayKey()
): { due: boolean; isDayBeforeHeadsUp: boolean } {
  if (note.done) return { due: false, isDayBeforeHeadsUp: false };
  const eff = getEffectiveNoteDate(note);
  if (!eff) return { due: false, isDayBeforeHeadsUp: false };
  if (eff === todayKey) {
    return { due: true, isDayBeforeHeadsUp: false };
  }
  if (note.type === 'delivery' && note.dayBeforeHeadsUp !== false && daysDiff(todayKey, eff) === 1) {
    return { due: true, isDayBeforeHeadsUp: true };
  }
  return { due: false, isDayBeforeHeadsUp: false };
}

export function buildGoogleCalendarUrl(note: ShopNote): string {
  const effDate = (getEffectiveNoteDate(note) || getIstTodayKey()).replace(/-/g, '');
  const startHHMM = (note.time || note.reminderTime || '09:00').replace(':', '').slice(0, 4).padEnd(4, '0');
  const startHr = Math.min(22, Math.max(0, Number(startHHMM.slice(0, 2)) || 9));
  const startMin = Math.min(59, Math.max(0, Number(startHHMM.slice(2, 4)) || 0));
  const endHr = startHr + 1;
  const startStr = `${effDate}T${String(startHr).padStart(2, '0')}${String(startMin).padStart(2, '0')}00`;
  const endStr = `${effDate}T${String(endHr).padStart(2, '0')}${String(startMin).padStart(2, '0')}00`;

  const detailsParts = [
    note.rawText,
    note.supplierName ? `Supplier: ${note.supplierName}` : '',
    note.itemName ? `Item: ${note.itemName}` : '',
    'Created with Galla Guru Notebook',
  ].filter(Boolean);

  const params = new URLSearchParams({
    action: 'TEMPLATE',
    text: note.title || 'Galla Guru Reminder',
    dates: `${startStr}/${endStr}`,
    details: detailsParts.join('\n'),
  });
  return `https://calendar.google.com/calendar/render?${params.toString()}`;
}

