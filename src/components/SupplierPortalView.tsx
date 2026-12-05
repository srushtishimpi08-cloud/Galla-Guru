import React, { useCallback, useEffect, useState } from 'react';
import {
  AlertTriangle,
  Calendar,
  CheckCircle2,
  Clock,
  FileCheck2,
  Loader2,
  LogOut,
  MapPin,
  MessageSquare,
  Moon,
  PackageCheck,
  Phone,
  Radar,
  Send,
  Store,
  Sun,
  Truck,
} from 'lucide-react';
import { formatDisplayDate } from '../lib/analytics.ts';
import { TRANSLATIONS } from '../lib/i18n.ts';
import type {
  AgentExecutionEvent,
  DeliveryOrder,
  DeliveryStatus,
  Language,
  OrderChatMessage,
  ShopProfile,
  Supplier,
  SupplierShopRestockRisk,
} from '../types/shop.ts';
import { OrderChatDrawer } from './OrderChatDrawer.tsx';
import { StandardFooter } from './StandardFooter.tsx';

interface ConnectedShopSummary {
  shopId: string;
  shopName: string;
  address: string;
  ownerPhone?: string;
  supplierId: string;
  pendingOrdersCount: number;
}

interface SupplierPortalViewProps {
  inviteToken: string;
  shopId?: string;
  preferredSupplierId?: string;
  supplierProfile?: { name?: string; phone?: string };
  isSample?: boolean;
  language: Language;
  theme?: 'light' | 'dark';
  onChangeLanguage: (lang: Language) => void;
  onToggleTheme?: () => void;
  onLogout?: () => void;
}

interface OrderDraftState {
  status: DeliveryStatus;
  expectedDate: string;
  reason: string;
  proposeMode: boolean;
  proposedDate: string;
  proposedQuantity: string;
  proposedAmount: string;
  proposalNote: string;
}

const DELAY_REASONS = [
  'Highway transport delay (24 hrs)',
  'Wholesale stock awaiting arrival',
  'Rain / local traffic disruption',
  'Festival rush',
];

export const SupplierPortalView: React.FC<SupplierPortalViewProps> = ({
  inviteToken,
  shopId,
  preferredSupplierId,
  supplierProfile,
  isSample = false,
  language,
  theme = 'light',
  onChangeLanguage,
  onToggleTheme,
  onLogout,
}) => {
  const t = TRANSLATIONS[language];
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [activeShopId, setActiveShopId] = useState<string>(shopId || '');
  const [connectedShops, setConnectedShops] = useState<ConnectedShopSummary[]>([]);
  const [shop, setShop] = useState<Partial<ShopProfile> | null>(null);
  const [supplier, setSupplier] = useState<Supplier | null>(null);
  const [allSuppliers, setAllSuppliers] = useState<Supplier[]>([]);
  const [selectedSupplierId, setSelectedSupplierId] = useState<string>(preferredSupplierId || '');
  const [orders, setOrders] = useState<DeliveryOrder[]>([]);
  const [messages, setMessages] = useState<OrderChatMessage[]>([]);
  const [restockRisks, setRestockRisks] = useState<SupplierShopRestockRisk[]>([]);
  const [agentEvents, setAgentEvents] = useState<AgentExecutionEvent[]>([]);

  // Lightweight supplier connect state
  const [supName, setSupName] = useState(supplierProfile?.name || '');
  const [supPhone, setSupPhone] = useState(supplierProfile?.phone || '');
  const [otpInput, setOtpInput] = useState('4829');
  const [connecting, setConnecting] = useState(false);

  // Warehouse zone quick editor
  const [editingZone, setEditingZone] = useState(false);
  const [zoneAddress, setZoneAddress] = useState('');
  const [zoneRadius, setZoneRadius] = useState(5000);
  const [savingZone, setSavingZone] = useState(false);

  // Per-order inline edit state
  const [drafts, setDrafts] = useState<Record<string, OrderDraftState>>({});
  const [expandedOrderId, setExpandedOrderId] = useState<string | null>(null);
  const [savingOrderId, setSavingOrderId] = useState<string | null>(null);
  const [dispatchingRiskId, setDispatchingRiskId] = useState<string | null>(null);
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const [activeChatOrder, setActiveChatOrder] = useState<DeliveryOrder | null>(null);

  const showToast = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(null), 3500);
  };

  const fetchPortalData = useCallback(async () => {
    try {
      const qs = new URLSearchParams();
      if (activeShopId) qs.set('shopId', activeShopId);
      if (selectedSupplierId) qs.set('supplierId', selectedSupplierId);
      if (inviteToken && inviteToken !== 'demo') qs.set('token', inviteToken);
      if (supplierProfile?.phone) qs.set('supplierPhone', supplierProfile.phone);

      const res = await fetch(`/api/supplier/portal?${qs.toString()}`);
      const data = (await res.json()) as {
        shop?: Partial<ShopProfile>;
        supplier?: Supplier;
        allSuppliers?: Supplier[];
        connectedShops?: ConnectedShopSummary[];
        orders?: DeliveryOrder[];
        messages?: OrderChatMessage[];
        restockRisks?: SupplierShopRestockRisk[];
        agentEvents?: AgentExecutionEvent[];
        error?: string;
      };
      if (!res.ok || !data.supplier || !data.shop) {
        throw new Error(data.error || 'Supplier portal could not be loaded.');
      }

      setShop(data.shop);
      setActiveShopId((prev) => prev || data.shop!.id || '');
      setConnectedShops(data.connectedShops || []);
      setSupplier(data.supplier);
      setAllSuppliers(data.allSuppliers || [data.supplier]);
      setSelectedSupplierId((prev) => prev || data.supplier!.id);
      setSupName((prev) => prev || data.supplier?.name || '');
      setSupPhone((prev) => prev || data.supplier?.phone || '');
      setZoneAddress(data.supplier.warehouseAddress || '');
      setZoneRadius(data.supplier.radiusMeters || 5000);
      setOrders(data.orders || []);
      setMessages(data.messages || []);
      setRestockRisks(data.restockRisks || []);
      setAgentEvents(data.agentEvents || []);

      const nextDrafts: Record<string, OrderDraftState> = {};
      for (const o of data.orders || []) {
        nextDrafts[o.id] = {
          status: o.status,
          expectedDate: o.expectedDate,
          reason: o.reason || '',
          proposeMode: o.status === 'CounterProposed',
          proposedDate: o.proposedDate || o.expectedDate,
          proposedQuantity: String(o.proposedQuantity || o.quantity),
          proposedAmount: String(o.proposedAmount || o.amount),
          proposalNote: o.proposalNote || '',
        };
      }
      setDrafts(nextDrafts);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not load supplier portal.');
    } finally {
      setLoading(false);
    }
  }, [inviteToken, activeShopId, selectedSupplierId, supplierProfile?.phone]);

  useEffect(() => {
    void fetchPortalData();
  }, [fetchPortalData]);

  // Real-time SSE listener scoped to connected shop
  useEffect(() => {
    const targetShopId = shop?.id || shopId;
    if (!targetShopId) return;
    const es = new EventSource(`/api/realtime/${encodeURIComponent(targetShopId)}`);
    es.addEventListener('state:sync', () => {
      void fetchPortalData();
    });
    es.addEventListener('order:updated', () => {
      void fetchPortalData();
    });
    es.addEventListener('chat:message', (ev) => {
      try {
        const parsed = JSON.parse((ev as MessageEvent).data) as { message?: OrderChatMessage };
        if (parsed.message && parsed.message.supplierId === supplier?.id) {
          setMessages((prev) =>
            prev.some((m) => m.id === parsed.message!.id) ? prev : [...prev, parsed.message!]
          );
        }
      } catch {
        // Ignore parse error
      }
    });
    return () => {
      es.close();
    };
  }, [shop?.id, shopId, supplier?.id, fetchPortalData]);

  const handleConnect = async (e: React.FormEvent) => {
    e.preventDefault();
    const digits = supPhone.replace(/\D/g, '').slice(-10);
    if (!supName.trim() || !/^\d{10}$/.test(digits)) {
      setError('Please enter your name and a valid 10-digit mobile number.');
      return;
    }
    if (otpInput.trim() !== '4829') {
      setError('Enter demo code 4829 to verify.');
      return;
    }
    setConnecting(true);
    setError(null);
    try {
      const res = await fetch('/api/supplier/connect', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          token: supplier?.inviteToken || inviteToken,
          name: supName.trim(),
          phone: digits,
        }),
      });
      const data = (await res.json()) as {
        supplier?: Supplier;
        orders?: DeliveryOrder[];
        messages?: OrderChatMessage[];
        error?: string;
      };
      if (!res.ok || !data.supplier) {
        throw new Error(data.error || 'Connection failed.');
      }
      setSupplier(data.supplier);
      if (data.orders) setOrders(data.orders);
      if (data.messages) setMessages(data.messages);
      showToast('Connected! You can now dispatch orders and broadcast live updates.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to connect.');
    } finally {
      setConnecting(false);
    }
  };

  const handleQuickOrderAction = async (
    order: DeliveryOrder,
    nextStatus: DeliveryStatus,
    options?: { addDelayHours?: number; customReason?: string }
  ) => {
    if (!shop?.id || !supplier) return;
    setSavingOrderId(order.id);
    try {
      let nextExpectedDate = order.expectedDate;
      if (options?.addDelayHours) {
        const base = new Date(`${order.expectedDate.slice(0, 10)}T00:00:00`).getTime();
        const shifted = new Date(base + Math.ceil(options.addDelayHours / 24) * 86400000);
        nextExpectedDate = shifted.toISOString().slice(0, 10);
      }
      const res = await fetch('/api/supplier/order-update', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          shopId: shop.id,
          token: supplier.inviteToken || supplier.id,
          orderId: order.id,
          status: nextStatus,
          expectedDate: nextExpectedDate,
          reason:
            nextStatus === 'Delayed'
              ? options?.customReason || DELAY_REASONS[0]
              : undefined,
        }),
      });
      const data = (await res.json()) as { order?: DeliveryOrder; error?: string };
      if (!res.ok || !data.order) {
        throw new Error(data.error || 'Update failed.');
      }
      setOrders((prev) => prev.map((o) => (o.id === order.id ? data.order! : o)));
      const msg =
        nextStatus === 'Delayed'
          ? `Delay broadcast sent to ${shop.shopName} — stockout risk recalculated`
          : nextStatus === 'Packed' || nextStatus === 'OutForDelivery' || nextStatus === 'Dispatched'
          ? `${nextStatus} synced & invoice ${data.order.dispatchedInvoice?.invoiceNo || ''} auto-pushed`
          : `PO marked ${nextStatus} for ${shop.shopName}`;
      showToast(msg);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Could not update order.');
    } finally {
      setSavingOrderId(null);
    }
  };

  const handleSaveOrderUpdate = async (order: DeliveryOrder) => {
    if (!shop?.id || !supplier) return;
    const draft = drafts[order.id];
    if (!draft) return;

    setSavingOrderId(order.id);
    try {
      const targetStatus: DeliveryStatus = draft.proposeMode ? 'CounterProposed' : draft.status;
      const res = await fetch('/api/supplier/order-update', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          shopId: shop.id,
          token: supplier.inviteToken || supplier.id,
          orderId: order.id,
          status: targetStatus,
          expectedDate: draft.expectedDate,
          reason: targetStatus === 'Delayed' ? draft.reason || DELAY_REASONS[0] : undefined,
          proposedDate: draft.proposeMode ? draft.proposedDate : undefined,
          proposedQuantity: draft.proposeMode ? Number(draft.proposedQuantity) : undefined,
          proposedAmount: draft.proposeMode ? Number(draft.proposedAmount) : undefined,
          proposalNote: draft.proposeMode ? draft.proposalNote : undefined,
        }),
      });
      const data = (await res.json()) as { order?: DeliveryOrder; error?: string };
      if (!res.ok || !data.order) {
        throw new Error(data.error || 'Update failed.');
      }
      setOrders((prev) => prev.map((o) => (o.id === order.id ? data.order! : o)));
      setExpandedOrderId(null);
      showToast(`Live update pushed to ${shop.shopName}`);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Could not update order.');
    } finally {
      setSavingOrderId(null);
    }
  };

  const handleProactiveDispatch = async (risk: SupplierShopRestockRisk) => {
    if (!shop?.id || !supplier) return;
    setDispatchingRiskId(risk.itemId);
    try {
      const res = await fetch('/api/supplier/proactive-restock-offer', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          shopId: shop.id,
          supplierId: supplier.id,
          itemId: risk.itemId,
          quantity: risk.suggestedOrderQty,
          mode: 'OutForDelivery',
        }),
      });
      const data = (await res.json()) as { ok?: boolean; order?: DeliveryOrder; error?: string };
      if (!res.ok) throw new Error(data.error || 'Proactive dispatch failed.');
      showToast(`Dispatched ${risk.suggestedOrderQty} ${risk.unit} of ${risk.itemName} + auto-pushed invoice`);
      void fetchPortalData();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to dispatch proactive restock.');
    } finally {
      setDispatchingRiskId(null);
    }
  };

  const handleSaveZone = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!shop?.id || !supplier) return;
    setSavingZone(true);
    try {
      const res = await fetch('/api/supplier/location', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          shopId: shop.id,
          supplierId: supplier.id,
          warehouseAddress: zoneAddress,
          radiusMeters: zoneRadius,
        }),
      });
      if (res.ok) {
        setEditingZone(false);
        showToast('Warehouse delivery zone updated.');
        void fetchPortalData();
      }
    } finally {
      setSavingZone(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-[320px] flex items-center justify-center p-6">
        <Loader2 className="w-6 h-6 animate-spin text-blue-700" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 flex flex-col">
      <div className="gg-paithani-strip" />
      <header className="w-full border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-4 sm:px-8 py-3.5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 font-display font-bold text-base sm:text-lg min-w-0">
          <span className="w-8 h-8 rounded-lg bg-gradient-to-br from-[#24756B] to-[#2F8F83] text-white flex items-center justify-center shrink-0">
            <Truck className="w-4 h-4" />
          </span>
          <span className="truncate">{t.supplierPortalTitle}</span>
          {supplierProfile?.name && (
            <span className="hidden md:inline text-xs font-medium text-slate-500 dark:text-slate-400 truncate">
              · {supplierProfile.name}
            </span>
          )}
        </div>

        <div className="flex items-center gap-2 shrink-0 flex-wrap">
          {onToggleTheme && (
            <button
              type="button"
              onClick={onToggleTheme}
              aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
              title={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
              className="p-2 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer shrink-0"
            >
              {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>
          )}

          <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg shrink-0">
            {(['en', 'hinglish', 'hi', 'mr'] as Language[]).map((code) => (
              <button
                key={code}
                type="button"
                onClick={() => onChangeLanguage(code)}
                className={`px-2 py-1 text-xs font-medium rounded-md cursor-pointer whitespace-nowrap ${
                  language === code
                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-50 shadow-xs'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                {code === 'en' ? 'EN' : code === 'hinglish' ? 'Hinglish' : code === 'hi' ? 'हिंदी' : 'मराठी'}
              </button>
            ))}
          </div>

          {onLogout && (
            <button
              type="button"
              onClick={onLogout}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer whitespace-nowrap"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>{t.logoutBtn}</span>
            </button>
          )}
        </div>
      </header>

      <main className="flex-1 max-w-5xl w-full mx-auto px-4 py-6 space-y-6">
        {isSample && (
          <div className="rounded-xl border border-amber-200 dark:border-amber-800 bg-amber-50/80 dark:bg-amber-950/30 px-4 py-2.5 flex items-center justify-between gap-2 text-xs text-amber-900 dark:text-amber-200">
            <span className="font-semibold">{t.sampleDataBadge} — {t.supplierPortalLabel}</span>
            {onLogout && (
              <button
                type="button"
                onClick={onLogout}
                className="font-semibold underline hover:no-underline cursor-pointer"
              >
                {t.logoutBtn}
              </button>
            )}
          </div>
        )}

        {error && (
          <div className="rounded-xl border border-red-200 dark:border-red-900 bg-red-50 dark:bg-red-950/30 p-4 text-sm text-red-700 dark:text-red-300">
            {error}
          </div>
        )}

        {connectedShops.length > 0 && (
          <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 shadow-xs space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
                <Store className="w-3.5 h-3.5 text-teal-700 dark:text-teal-400" />
                <span>{t.connectedShopsTitle} ({connectedShops.length})</span>
              </h2>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
              {connectedShops.map((cs) => {
                const isSelected = cs.shopId === shop?.id;
                return (
                  <button
                    key={`${cs.shopId}_${cs.supplierId}`}
                    type="button"
                    onClick={() => {
                      setActiveShopId(cs.shopId);
                      setSelectedSupplierId(cs.supplierId);
                    }}
                    className={`text-left p-3 rounded-xl border transition-colors cursor-pointer ${
                      isSelected
                        ? 'border-blue-600 bg-blue-50/60 dark:bg-blue-950/30 dark:border-blue-500'
                        : 'border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/60'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-semibold text-slate-900 dark:text-slate-100 truncate">
                        {cs.shopName}
                      </span>
                      <span className="text-[11px] font-mono tabular-nums text-amber-700 dark:text-amber-300 shrink-0">
                        {cs.pendingOrdersCount} POs
                      </span>
                    </div>
                    <p className="text-xs text-slate-500 dark:text-slate-400 truncate mt-0.5">
                      {cs.address}
                    </p>
                  </button>
                );
              })}
            </div>
          </section>
        )}

        {shop && supplier && (
          <>
            {/* Distributor Selector & Warehouse Zone Card */}
            <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 sm:p-5 shadow-xs space-y-3">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-start gap-3 min-w-0">
                  <div className="w-9 h-9 rounded-lg bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-400 flex items-center justify-center shrink-0">
                    <Truck className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <select
                        value={selectedSupplierId}
                        onChange={(e) => setSelectedSupplierId(e.target.value)}
                        aria-label="Switch Supplier Account"
                        className="text-sm font-semibold text-slate-900 dark:text-slate-50 bg-transparent border border-slate-200 dark:border-slate-700 rounded-lg px-2.5 py-1 focus:outline-none focus:ring-2 focus:ring-blue-600 cursor-pointer"
                      >
                        {allSuppliers.map((s) => (
                          <option key={s.id} value={s.id}>
                            {s.name}
                          </option>
                        ))}
                      </select>
                      <span className="text-xs text-emerald-700 dark:text-emerald-400 font-medium">
                        · {supplier.connectionStatus || 'Connected'}
                      </span>
                    </div>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 flex flex-wrap items-center gap-1.5">
                      <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                      <span className="truncate">{supplier.warehouseAddress || 'Wholesale Distribution Hub'}</span>
                      <span>·</span>
                      <span className="font-mono tabular-nums text-blue-700 dark:text-blue-400">
                        Zone {Math.round((supplier.radiusMeters || 5000) / 1000)} km
                      </span>
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => setEditingZone((v) => !v)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
                  >
                    <Radar className="w-3.5 h-3.5 text-blue-700 dark:text-blue-400" />
                    <span>Delivery Zone</span>
                  </button>
                  {shop.ownerPhone && (
                    <a
                      href={`tel:+91${shop.ownerPhone}`}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
                    >
                      <Phone className="w-3.5 h-3.5 text-blue-700" />
                      <span className="font-mono tabular-nums">+91 {shop.ownerPhone}</span>
                    </a>
                  )}
                </div>
              </div>

              {editingZone && (
                <form onSubmit={handleSaveZone} className="pt-3 border-t border-slate-100 dark:border-slate-800 grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  <input
                    type="text"
                    value={zoneAddress}
                    onChange={(e) => setZoneAddress(e.target.value)}
                    placeholder="Warehouse location"
                    className="sm:col-span-2 px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs"
                  />
                  <div className="flex items-center gap-2">
                    <select
                      value={zoneRadius}
                      onChange={(e) => setZoneRadius(Number(e.target.value))}
                      className="flex-1 px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-mono"
                    >
                      <option value={2000}>2 km</option>
                      <option value={5000}>5 km</option>
                      <option value={10000}>10 km</option>
                    </select>
                    <button
                      type="submit"
                      disabled={savingZone}
                      className="px-3 py-1.5 rounded-lg bg-blue-700 text-white text-xs font-semibold cursor-pointer"
                    >
                      {savingZone ? '...' : 'Save'}
                    </button>
                  </div>
                </form>
              )}

              <div className="pt-2 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-xs text-slate-600 dark:text-slate-400">
                <span className="inline-flex items-center gap-1.5">
                  <Store className="w-3.5 h-3.5 text-slate-400" />
                  <span>
                    Serving <strong className="text-slate-900 dark:text-slate-100">{shop.shopName}</strong> ({shop.address})
                  </span>
                </span>
                <span className="font-mono tabular-nums text-[11px]">
                  {shop.lat?.toFixed(3)}, {shop.lng?.toFixed(3)}
                </span>
              </div>
            </section>

            {/* Lightweight Supplier Connect Form if Invited / Offline */}
            {supplier.connectionStatus !== 'Connected' && (
              <section className="bg-white dark:bg-slate-900 border border-blue-200 dark:border-blue-900 rounded-xl p-4 shadow-xs">
                <form onSubmit={handleConnect} className="space-y-3">
                  <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-50">
                    {t.supplierConnectTitle}
                  </h2>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                    <input
                      type="text"
                      required
                      value={supName}
                      onChange={(e) => setSupName(e.target.value)}
                      placeholder="Your name / agency"
                      className="px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs"
                    />
                    <input
                      type="tel"
                      maxLength={10}
                      required
                      value={supPhone}
                      onChange={(e) => setSupPhone(e.target.value.replace(/\D/g, '').slice(0, 10))}
                      placeholder="10-digit phone"
                      className="px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-mono"
                    />
                    <div className="flex items-center gap-2">
                      <input
                        type="text"
                        maxLength={4}
                        value={otpInput}
                        onChange={(e) => setOtpInput(e.target.value)}
                        className="w-20 px-2.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-mono text-center"
                      />
                      <button
                        type="submit"
                        disabled={connecting}
                        className="flex-1 px-3 py-2 rounded-lg bg-blue-700 hover:bg-blue-800 text-white text-xs font-semibold cursor-pointer"
                      >
                        {connecting ? '...' : 'Connect'}
                      </button>
                    </div>
                  </div>
                </form>
              </section>
            )}

            {/* LIVE INCOMING PURCHASE ORDERS (1-Tap Status & Invoice Auto-Push) */}
            <section className="space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-50">
                  {t.incomingPoFeedTitle} ({orders.length})
                </h2>
                <span className="text-xs text-slate-500 dark:text-slate-400">
                  1-tap updates sync live to shopkeeper
                </span>
              </div>

              {orders.length === 0 ? (
                <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 text-center text-xs text-slate-500">
                  No purchase orders queued for {supplier.name} right now.
                </div>
              ) : (
                <div className="space-y-3">
                  {orders.map((order) => {
                    const draft = drafts[order.id] || {
                      status: order.status,
                      expectedDate: order.expectedDate,
                      reason: order.reason || '',
                      proposeMode: order.status === 'CounterProposed',
                      proposedDate: order.proposedDate || order.expectedDate,
                      proposedQuantity: String(order.proposedQuantity || order.quantity),
                      proposedAmount: String(order.proposedAmount || order.amount),
                      proposalNote: order.proposalNote || '',
                    };
                    const orderMsgCount = messages.filter((m) => m.orderId === order.id).length;
                    const isBusy = savingOrderId === order.id;
                    const isExpanded = expandedOrderId === order.id;

                    const updateDraft = (patch: Partial<OrderDraftState>) =>
                      setDrafts((prev) => ({
                        ...prev,
                        [order.id]: { ...draft, ...patch },
                      }));

                    return (
                      <div
                        key={order.id}
                        className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 shadow-xs space-y-3"
                      >
                        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-2 pb-2.5 border-b border-slate-100 dark:border-slate-800">
                          <div>
                            <div className="flex flex-wrap items-center gap-2">
                              <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-50">
                                {order.itemName} ·{' '}
                                <span className="font-mono tabular-nums">
                                  {order.quantity} {order.unit}
                                </span>
                              </h3>
                              {order.autoDraftedByAgent && (
                                <span className="text-[11px] font-medium text-blue-700 dark:text-blue-400">
                                  · {t.autoDraftedLabel}
                                </span>
                              )}
                            </div>
                            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 flex flex-wrap items-center gap-2">
                              <span className="font-mono tabular-nums font-semibold text-slate-800 dark:text-slate-200">
                                ₹{order.amount.toLocaleString('en-IN')}
                              </span>
                              <span>·</span>
                              <span className="inline-flex items-center gap-1 font-mono tabular-nums">
                                <Calendar className="w-3 h-3" />
                                Due {formatDisplayDate(order.expectedDate, language)}
                              </span>
                              <span>·</span>
                              <span
                                className={`font-medium ${
                                  order.status === 'Delayed'
                                    ? 'text-red-600 dark:text-red-400'
                                    : order.status === 'Delivered'
                                    ? 'text-emerald-700 dark:text-emerald-400'
                                    : 'text-blue-700 dark:text-blue-400'
                                }`}
                              >
                                {order.status}
                              </span>
                            </p>
                          </div>

                          <div className="flex items-center gap-1.5 shrink-0">
                            <button
                              type="button"
                              onClick={() => setActiveChatOrder(order)}
                              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
                            >
                              <MessageSquare className="w-3.5 h-3.5 text-blue-700" />
                              <span className="font-mono tabular-nums">{orderMsgCount}</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => setExpandedOrderId(isExpanded ? null : order.id)}
                              className="px-2.5 py-1 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
                            >
                              {isExpanded ? 'Hide edit' : 'Edit / Counter'}
                            </button>
                          </div>
                        </div>

                        {/* Digital Invoice Auto-Push Confirmation */}
                        {order.dispatchedInvoice && (
                          <div className="text-xs text-emerald-700 dark:text-emerald-400 flex flex-wrap items-center gap-1.5 bg-emerald-50/70 dark:bg-emerald-950/30 rounded-lg px-3 py-2">
                            <FileCheck2 className="w-3.5 h-3.5 shrink-0" />
                            <span>
                              Digital Invoice <strong className="font-mono">{order.dispatchedInvoice.invoiceNo}</strong>{' '}
                              {order.dispatchedInvoice.batchNumber ? `· Batch ${order.dispatchedInvoice.batchNumber}` : ''}{' '}
                              auto-pushed to Shopkeeper inventory
                            </span>
                          </div>
                        )}

                        {/* Delay Stockout Warning */}
                        {order.status === 'Delayed' && order.stockoutRiskDuringDelay && (
                          <div className="text-xs text-red-700 dark:text-red-300 flex items-start gap-2 bg-red-50/70 dark:bg-red-950/30 rounded-lg px-3 py-2">
                            <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                            <span>
                              Shopkeeper alert triggered: {order.stockoutRiskDuringDelay.daysOfStockLeft}d stock left
                              {order.stockoutRiskDuringDelay.gapDays > 0
                                ? ` (${order.stockoutRiskDuringDelay.gapDays}d gap).`
                                : '.'}{' '}
                              {order.reason ? `Reason: ${order.reason}` : ''}
                            </span>
                          </div>
                        )}

                        {/* 1-Tap Action Pipeline */}
                        {order.status !== 'Delivered' && (
                          <div className="flex flex-wrap items-center gap-2">
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => void handleQuickOrderAction(order, 'Confirmed')}
                              className={`px-2.5 py-1.5 rounded-lg text-xs font-medium border cursor-pointer disabled:opacity-50 ${
                                order.status === 'Confirmed'
                                  ? 'bg-blue-700 text-white border-blue-700'
                                  : 'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800'
                              }`}
                            >
                              {t.oneTapConfirm}
                            </button>
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => void handleQuickOrderAction(order, 'Packed')}
                              className={`px-2.5 py-1.5 rounded-lg text-xs font-medium border cursor-pointer disabled:opacity-50 ${
                                order.status === 'Packed'
                                  ? 'bg-blue-700 text-white border-blue-700'
                                  : 'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800'
                              }`}
                            >
                              {t.oneTapPacked}
                            </button>
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => void handleQuickOrderAction(order, 'OutForDelivery')}
                              className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold border cursor-pointer disabled:opacity-50 ${
                                order.status === 'OutForDelivery' || order.status === 'Dispatched'
                                  ? 'bg-emerald-700 text-white border-emerald-700'
                                  : 'border-blue-200 dark:border-blue-800 bg-blue-50/70 dark:bg-blue-950/40 text-blue-700 dark:text-blue-300 hover:bg-blue-100'
                              }`}
                            >
                              <PackageCheck className="w-3.5 h-3.5" />
                              <span>{t.oneTapOutForDelivery}</span>
                            </button>
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() =>
                                void handleQuickOrderAction(order, 'Delayed', {
                                  addDelayHours: 48,
                                  customReason: DELAY_REASONS[0],
                                })
                              }
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium border border-red-200 dark:border-red-900 bg-red-50/60 dark:bg-red-950/30 text-red-700 dark:text-red-300 hover:bg-red-100 cursor-pointer disabled:opacity-50"
                            >
                              <Clock className="w-3.5 h-3.5" />
                              <span>{t.oneTapDelay24}</span>
                            </button>
                          </div>
                        )}

                        {/* Expandable Custom Status / Date / Counter-Proposal Drawer */}
                        {isExpanded && (
                          <div className="pt-3 border-t border-slate-100 dark:border-slate-800 space-y-3">
                            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                              <div>
                                <label className="block text-[11px] text-slate-500 mb-1">Status</label>
                                <select
                                  value={draft.status}
                                  onChange={(e) =>
                                    updateDraft({
                                      status: e.target.value as DeliveryStatus,
                                      proposeMode: false,
                                    })
                                  }
                                  className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs"
                                >
                                  <option value="Pending">Pending</option>
                                  <option value="Confirmed">Confirmed</option>
                                  <option value="Packed">Packed</option>
                                  <option value="OutForDelivery">Out for Delivery</option>
                                  <option value="Dispatched">Dispatched</option>
                                  <option value="Delivered">Delivered</option>
                                  <option value="Delayed">Delayed</option>
                                </select>
                              </div>
                              <div>
                                <label className="block text-[11px] text-slate-500 mb-1">Expected Date</label>
                                <input
                                  type="date"
                                  value={draft.expectedDate}
                                  onChange={(e) => updateDraft({ expectedDate: e.target.value })}
                                  className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-mono"
                                />
                              </div>
                              <div className="flex items-end">
                                <label className="inline-flex items-center gap-2 text-xs text-slate-700 dark:text-slate-300 cursor-pointer py-1.5">
                                  <input
                                    type="checkbox"
                                    checked={draft.proposeMode}
                                    onChange={(e) => updateDraft({ proposeMode: e.target.checked })}
                                    className="rounded border-slate-300 text-blue-700"
                                  />
                                  <span>Counter-propose qty / price</span>
                                </label>
                              </div>
                            </div>

                            {draft.status === 'Delayed' && !draft.proposeMode && (
                              <div className="space-y-2">
                                <div className="flex flex-wrap gap-1.5">
                                  {DELAY_REASONS.map((r) => (
                                    <button
                                      key={r}
                                      type="button"
                                      onClick={() => updateDraft({ reason: r })}
                                      className={`px-2 py-1 rounded text-[11px] cursor-pointer ${
                                        draft.reason === r
                                          ? 'bg-amber-700 text-white'
                                          : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300'
                                      }`}
                                    >
                                      {r}
                                    </button>
                                  ))}
                                </div>
                                <input
                                  type="text"
                                  value={draft.reason}
                                  onChange={(e) => updateDraft({ reason: e.target.value })}
                                  placeholder="Reason for delay..."
                                  className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs"
                                />
                              </div>
                            )}

                            {draft.proposeMode && (
                              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                                <input
                                  type="number"
                                  min={1}
                                  value={draft.proposedQuantity}
                                  onChange={(e) => updateDraft({ proposedQuantity: e.target.value })}
                                  placeholder="Avail qty"
                                  className="px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-mono"
                                />
                                <input
                                  type="number"
                                  min={0}
                                  value={draft.proposedAmount}
                                  onChange={(e) => updateDraft({ proposedAmount: e.target.value })}
                                  placeholder="Total ₹"
                                  className="px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-mono"
                                />
                                <input
                                  type="date"
                                  value={draft.proposedDate}
                                  onChange={(e) => updateDraft({ proposedDate: e.target.value })}
                                  className="px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-mono"
                                />
                                <input
                                  type="text"
                                  value={draft.proposalNote}
                                  onChange={(e) => updateDraft({ proposalNote: e.target.value })}
                                  placeholder="Note for shopkeeper"
                                  className="sm:col-span-3 px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs"
                                />
                              </div>
                            )}

                            <div className="flex justify-end">
                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={() => void handleSaveOrderUpdate(order)}
                                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-blue-700 hover:bg-blue-800 text-white text-xs font-semibold cursor-pointer"
                              >
                                <CheckCircle2 className="w-3.5 h-3.5" />
                                <span>Send live update</span>
                              </button>
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </section>

            {/* PREDICTED NEIGHBORHOOD RESTOCK ALERTS (Proactive Supplier Radar) */}
            <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 sm:p-5 shadow-xs space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-50 flex items-center gap-2">
                    <Radar className="w-4 h-4 text-blue-700 dark:text-blue-400" />
                    <span>{t.predictedRestockTitle}</span>
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    Nearby shops running low based on live UPI burn rate — dispatch proactively with 1 tap.
                  </p>
                </div>
              </div>

              {restockRisks.length === 0 ? (
                <p className="text-xs text-slate-500 py-2">
                  All neighborhood shops in your zone have comfortable buffer stock right now.
                </p>
              ) : (
                <div className="divide-y divide-slate-100 dark:divide-slate-800">
                  {restockRisks.map((risk) => (
                    <div
                      key={`${risk.shopId}_${risk.itemId}`}
                      className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                    >
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-slate-900 dark:text-slate-100">
                          {risk.itemName} — {risk.shopName}
                        </p>
                        <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 flex flex-wrap items-center gap-1.5">
                          <span className="font-mono tabular-nums text-red-600 dark:text-red-400 font-semibold">
                            {risk.currentQty} {risk.unit} left (~{risk.daysLeft}d)
                          </span>
                          <span>·</span>
                          <span className="font-mono tabular-nums">{risk.dailyBurnRate}/day</span>
                          <span>·</span>
                          <span className="font-mono tabular-nums">{risk.distanceKm} km away</span>
                          <span>·</span>
                          <span className="font-mono tabular-nums">
                            Suggest {risk.suggestedOrderQty} {risk.unit} (₹{risk.estimatedValue.toLocaleString('en-IN')})
                          </span>
                        </p>
                      </div>
                      <button
                        type="button"
                        disabled={dispatchingRiskId === risk.itemId}
                        onClick={() => void handleProactiveDispatch(risk)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-blue-700 hover:bg-blue-800 text-white text-xs font-semibold shrink-0 cursor-pointer disabled:opacity-50"
                      >
                        {dispatchingRiskId === risk.itemId ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        ) : (
                          <Send className="w-3.5 h-3.5" />
                        )}
                        <span>{t.proactiveOfferBtn}</span>
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </section>

            {/* Recent Sync Agent Events */}
            {agentEvents.length > 0 && (
              <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 shadow-xs space-y-2">
                <h3 className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                  Live Supply Chain Sync Log
                </h3>
                <div className="divide-y divide-slate-100 dark:divide-slate-800">
                  {agentEvents.slice(0, 4).map((evt) => (
                    <div key={evt.id} className="py-2 text-xs">
                      <p className="font-medium text-slate-800 dark:text-slate-200">{evt.title}</p>
                      <p className="text-slate-500 dark:text-slate-400">{evt.detail}</p>
                    </div>
                  ))}
                </div>
              </section>
            )}
          </>
        )}
      </main>

      {activeChatOrder && shop?.id && supplier && (
        <OrderChatDrawer
          order={activeChatOrder}
          shopId={shop.id}
          senderRole="supplier"
          senderName={supplier.name}
          supplierToken={supplier.inviteToken || supplier.id}
          messages={messages}
          language={language}
          onMessageAdded={(msg) =>
            setMessages((prev) => (prev.some((m) => m.id === msg.id) ? prev : [...prev, msg]))
          }
          onClose={() => setActiveChatOrder(null)}
        />
      )}

      {toastMsg && (
        <div className="fixed bottom-4 right-4 z-50 rounded-lg bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 px-4 py-2.5 text-xs font-medium shadow-lg">
          {toastMsg}
        </div>
      )}
      <StandardFooter language={language} />
    </div>
  );
};
