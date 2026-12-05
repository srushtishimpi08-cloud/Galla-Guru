export type Language = 'en' | 'hinglish' | 'hi' | 'mr';

export type ShopType = 'kirana' | 'clothing' | 'medical' | 'electronics' | 'other';

export type UnitType = 'kg' | 'pcs' | 'packet' | 'litre' | 'box' | 'strip';

export type UpiAppType = 'PhonePe' | 'GPay' | 'Paytm' | 'BHIM' | 'Other' | 'Cash';

export type ExpenseCategory = 'Supplier' | 'Rent' | 'Electricity' | 'Staff' | 'Transport' | 'Other';

export type DeliveryStatus =
  | 'Pending'
  | 'Confirmed'
  | 'Packed'
  | 'OutForDelivery'
  | 'Dispatched'
  | 'Delivered'
  | 'Delayed'
  | 'CounterProposed';

export type UserRole = 'shopkeeper' | 'supplier';

export interface ShopProfile {
  id: string;
  ownerUid?: string;
  ownerName: string;
  ownerPhone: string;
  shopName: string;
  address: string;
  shopPhone?: string;
  placeId?: string;
  lat: number;
  lng: number;
  radiusMeters?: number;
  shopType: ShopType;
  language: Language;
  mfaEnabled?: boolean;
  syncVersion: number;
  createdAt: string;
  updatedAt: string;
}

export interface InventoryItem {
  id: string;
  name: string;
  category: string;
  quantity: number;
  unit: UnitType;
  size?: string;
  batchNumber?: string;
  expiryDate?: string;
  incomingQty?: number;
  incomingInvoiceRef?: string;
  incomingOrderId?: string;
  reorderLevel: number;
  costPrice: number;
  sellingPrice: number;
  supplierName: string;
  syncVersion: number;
  updatedAt: string;
}

export interface ParsedStockDraftItem {
  id: string;
  name: string;
  category: string;
  quantity: number;
  unit: UnitType;
  size?: string;
  batchNumber?: string;
  expiryDate?: string;
  reorderLevel: number;
  costPrice: number;
  sellingPrice: number;
  supplierName: string;
  isEstimate?: boolean;
  confidenceNote?: string;
}

export interface UpiTransaction {
  id: string;
  timestamp: string;
  amount: number;
  customerName: string;
  customerId: string;
  upiApp: UpiAppType;
  itemSummary: string;
  source: 'demo' | 'csv' | 'ocr' | 'manual' | 'assistant';
}

export interface ExpenseEntry {
  id: string;
  date: string;
  category: ExpenseCategory;
  amount: number;
  note: string;
}

export interface Supplier {
  id: string;
  name: string;
  businessName?: string;
  phone: string;
  itemsSupplied: string[];
  typicalDeliveryTime?: string;
  inviteToken?: string;
  connectionStatus?: 'Invited' | 'Connected' | 'Offline';
  connectedAt?: string;
  warehouseAddress?: string;
  lat?: number;
  lng?: number;
  radiusMeters?: number;
}

export interface DispatchedInvoice {
  invoiceNo: string;
  dispatchedAt: string;
  autoPushedToInventory: boolean;
  batchNumber?: string;
  expiryDate?: string;
  totalAmount: number;
  lineItems: Array<{
    itemName: string;
    quantity: number;
    unit: UnitType;
    unitCost: number;
    batchNumber?: string;
    expiryDate?: string;
  }>;
}

export interface StockoutRiskInfo {
  daysOfStockLeft: number;
  gapDays: number;
  currentStock: number;
  unit: UnitType;
  substituteSuggestion: string;
  alternateSupplierId?: string;
  alternateSupplierName?: string;
}

export interface DeliveryOrder {
  id: string;
  supplierId: string;
  supplierName: string;
  itemName: string;
  quantity: number;
  unit: UnitType;
  amount: number;
  expectedDate: string;
  originalDate?: string;
  status: DeliveryStatus;
  reason?: string;
  proposedDate?: string;
  proposedQuantity?: number;
  proposedAmount?: number;
  proposalNote?: string;
  receivedQuantity?: number;
  autoDraftedByAgent?: boolean;
  dispatchedInvoice?: DispatchedInvoice;
  stockoutRiskDuringDelay?: StockoutRiskInfo;
  updatedBy?: UserRole;
  updatedAt?: string;
}

export interface OrderChatMessage {
  id: string;
  orderId: string;
  shopId: string;
  supplierId: string;
  senderRole: UserRole;
  senderName: string;
  text: string;
  timestamp: string;
  readByShopkeeper?: boolean;
  readBySupplier?: boolean;
}

export interface PasteMessageProposal {
  supplierId?: string;
  supplierName: string;
  orderId?: string;
  itemName: string;
  newStatus: DeliveryStatus;
  newExpectedDate: string;
  reason?: string;
  proposedQuantity?: number;
  proposedAmount?: number;
  summary: string;
  confidence: 'high' | 'medium' | 'low';
}

export type AutonomousAgentName =
  | 'InvoiceVisionAgent'
  | 'UpiDepletionAgent'
  | 'AutonomousReorderAgent'
  | 'SupplyChainSyncAgent'
  | 'GuruGrowthAgent'
  | 'KhatabookRiskAgent';

export interface AgentExecutionEvent {
  id: string;
  agentName: AutonomousAgentName;
  title: string;
  detail: string;
  timestamp: string;
  status: 'executed' | 'queued' | 'alert';
  targetRole: UserRole | 'both';
  orderId?: string;
}

export interface KhataAccount {
  id: string;
  customerName: string;
  customerPhone: string;
  balanceDue: number;
  daysOverdue: number;
  lastPurchaseItem: string;
  reminderSentAt?: string;
  upiPayLink?: string;
}

export interface LocalPoi {
  name: string;
  category: string;
  uri?: string;
}

export interface LocalSkuGap {
  itemName: string;
  category: string;
  unit: UnitType;
  suggestedQty: number;
  costPrice: number;
  sellingPrice: number;
  reason: string;
  preferredSupplier: string;
}

export interface NeighborhoodIntel {
  analyzedAt: string;
  radiusMeters: number;
  neighborhoodType: string;
  summary: string;
  footfallPeakNote: string;
  localPois: LocalPoi[];
  skuGaps: LocalSkuGap[];
  groundingLinks?: Array<{ title: string; uri: string }>;
}

export interface GrowthMission {
  id: string;
  type: 'add_local_sku_po' | 'peak_hour_promo' | 'khatabook_recovery';
  title: string;
  insight: string;
  actionLabel: string;
  executed?: boolean;
  executedSummary?: string;
  promoCard?: {
    headline: string;
    offerText: string;
    whatsappCopy: string;
    validHours: string;
  };
  payload?: Record<string, unknown>;
}

export type NoteType = 'delivery' | 'payment' | 'order' | 'general';

export type NoteReminderStatus = 'upcoming' | 'today' | 'done' | 'missed';

export interface ShopNote {
  id: string;
  rawText: string;
  title: string;
  type: NoteType;
  supplierId?: string;
  supplierName?: string;
  itemName?: string;
  date?: string; // YYYY-MM-DD
  time?: string; // HH:mm
  reminderTime?: string; // HH:mm (default 09:00)
  dayBeforeHeadsUp?: boolean;
  snoozedUntil?: string; // YYYY-MM-DD
  linkedDeliveryId?: string;
  done: boolean;
  isSample?: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface SupplierSession {
  supplierId?: string;
  name: string;
  phone: string;
  warehouseAddress?: string;
  lat: number;
  lng: number;
  radiusMeters: number;
  itemsSupplied: string[];
  inviteToken?: string;
  shopId?: string;
  ownerUid?: string;
  isDemo?: boolean;
}

export interface ShopState {
  shop: ShopProfile;
  inventory: InventoryItem[];
  transactions: UpiTransaction[];
  expenses: ExpenseEntry[];
  suppliers: Supplier[];
  deliveries: DeliveryOrder[];
  orderMessages: OrderChatMessage[];
  dismissedAlertKeys: string[];
  notes?: ShopNote[];
  khataAccounts?: KhataAccount[];
  neighborhoodIntel?: NeighborhoodIntel;
  growthMissions?: GrowthMission[];
  agentEvents?: AgentExecutionEvent[];
  isSampleData?: boolean;
}

export type AlertPriority = 'critical' | 'warning' | 'info';

export type AlertActionType =
  | 'reorder'
  | 'message_supplier'
  | 'mark_received'
  | 'review_proposal'
  | 'open_chat'
  | 'verify_incoming'
  | 'order_substitute';

export interface SmartAlert {
  key: string;
  priority: AlertPriority;
  title: string;
  detail: string;
  actionType: AlertActionType;
  itemId?: string;
  itemName?: string;
  supplierName?: string;
  supplierPhone?: string;
  deliveryId?: string;
  suggestedQty?: number;
  alternateSupplierName?: string;
}

export interface HeatmapCell {
  dayIndex: number; // 0 = Sun ... 6 = Sat
  hour: number; // 0..23
  amount: number;
  count: number;
}

export interface DailySalePoint {
  date: string;
  amount: number;
  count: number;
}

export interface SalesProtectedBreakdown {
  stockoutsAvoidedValue: number;
  delaysCaughtValue: number;
  stockoutsAvoidedCount: number;
  delaysCaughtCount: number;
}

export interface GuruTip {
  title: string;
  detail: string;
  category: 'restock' | 'promo' | 'bestseller';
}

export interface ShopAnalytics {
  todayEarnings: number;
  yesterdayEarnings: number;
  thisWeekEarnings: number;
  lastWeekEarnings: number;
  weekChangePct: number;
  thisMonthRevenue: number;
  totalSales: number;
  totalExpenses: number;
  estimatedProfit: number;
  salesProtectedThisMonth: number;
  salesProtectedBreakdown: SalesProtectedBreakdown;
  uniqueCustomers: number;
  repeatCustomers: number;
  averageBill: number;
  txCount: number;
  dailyTrend: DailySalePoint[];
  heatmap: HeatmapCell[];
  peakHoursLabel: string;
  peakDayLabel: string;
  bestDays: DailySalePoint[];
  upiBreakdown: { app: UpiAppType; amount: number; count: number }[];
  itemDailyVelocity: Record<string, number>;
  lowStockItems: InventoryItem[];
  outOfStockCount: number;
  smartAdvice: string;
}

export interface GuruActionRecord {
  id: string;
  toolName: string;
  summary: string;
  whatsappUrl?: string;
  canUndo: boolean;
}

export interface GuruChatResponse {
  reply: string;
  actions: GuruActionRecord[];
  groundingLinks?: Array<{ title: string; uri: string }>;
  updatedState?: ShopState;
  previousState?: ShopState;
}

export interface SupplierShopRestockRisk {
  shopId: string;
  shopName: string;
  shopAddress: string;
  distanceKm: number;
  itemId: string;
  itemName: string;
  currentQty: number;
  reorderLevel: number;
  unit: UnitType;
  dailyBurnRate: number;
  daysLeft: number;
  suggestedOrderQty: number;
  estimatedValue: number;
}
