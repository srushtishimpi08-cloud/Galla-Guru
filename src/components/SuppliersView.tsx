import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  Calendar,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  ExternalLink,
  Loader2,
  MessageSquare,
  Phone,
  Plus,
  Share2,
  Sparkles,
  Truck,
  UserPlus,
  X,
} from 'lucide-react';
import {
  buildSupplierDraftMessage,
  buildSupplierInviteMessage,
  buildWhatsAppLink,
  computeSupplierMetrics,
  daysDiff,
  formatDisplayDate,
} from '../lib/analytics.ts';
import { TRANSLATIONS } from '../lib/i18n.ts';
import type {
  DeliveryOrder,
  DeliveryStatus,
  Language,
  OrderChatMessage,
  PasteMessageProposal,
  Supplier,
  UnitType,
} from '../types/shop.ts';

interface SuppliersViewProps {
  shopName: string;
  suppliers: Supplier[];
  deliveries: DeliveryOrder[];
  orderMessages: OrderChatMessage[];
  language: Language;
  onMarkDelivered: (order: DeliveryOrder, receivedQuantity?: number) => void;
  onAddOrder: (order: Omit<DeliveryOrder, 'id'>) => void;
  onAddSupplier: (supplier: Omit<Supplier, 'id'>) => void;
  onRespondCounterProposal: (order: DeliveryOrder, accept: boolean) => void;
  onApplyParsedUpdate: (proposal: PasteMessageProposal) => void;
  onOpenOrderChat: (order: DeliveryOrder) => void;
  onOpenSupplierPortal: (token: string) => void;
  onOrderBackupPo?: (order: DeliveryOrder) => void;
}

export const SuppliersView: React.FC<SuppliersViewProps> = ({
  shopName,
  suppliers,
  deliveries,
  orderMessages,
  language,
  onMarkDelivered,
  onAddOrder,
  onAddSupplier,
  onRespondCounterProposal,
  onApplyParsedUpdate,
  onOpenOrderChat,
  onOpenSupplierPortal,
  onOrderBackupPo,
}) => {
  const t = TRANSLATIONS[language];
  const [activeTab, setActiveTab] = useState<'deliveries' | 'suppliers'>('deliveries');
  const [viewMode, setViewMode] = useState<'timeline' | 'table'>('timeline');

  const [orderModalOpen, setOrderModalOpen] = useState(false);
  const [supplierModalOpen, setSupplierModalOpen] = useState(false);
  const [inviteModalSup, setInviteModalSup] = useState<Supplier | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  // Confirm received quantity modal
  const [receiveTarget, setReceiveTarget] = useState<DeliveryOrder | null>(null);
  const [receiveQtyInput, setReceiveQtyInput] = useState('');

  // Paste-a-Message state
  const [pastedText, setPastedText] = useState('');
  const [parsingMsg, setParsingMsg] = useState(false);
  const [parseError, setParseError] = useState<string | null>(null);
  const [proposal, setProposal] = useState<PasteMessageProposal | null>(null);

  const [waDraft, setWaDraft] = useState<{
    supplierName: string;
    phone: string;
    text: string;
  } | null>(null);

  const [orderSupplierId, setOrderSupplierId] = useState(suppliers[0]?.id || '');
  const [orderItem, setOrderItem] = useState('');
  const [orderQty, setOrderQty] = useState('20');
  const [orderUnit, setOrderUnit] = useState<UnitType>('kg');
  const [orderAmount, setOrderAmount] = useState('1500');
  const [orderDate, setOrderDate] = useState(new Date().toISOString().slice(0, 10));

  const [supName, setSupName] = useState('');
  const [supBizName, setSupBizName] = useState('');
  const [supPhone, setSupPhone] = useState('');
  const [supItems, setSupItems] = useState('');
  const [supLeadTime, setSupLeadTime] = useState('2 days');

  const todayKey = new Date().toISOString().slice(0, 10);

  const sortedDeliveries = useMemo(
    () => [...deliveries].sort((a, b) => a.expectedDate.localeCompare(b.expectedDate)),
    [deliveries]
  );

  const groupedByDate = useMemo(() => {
    const groups: Array<{ date: string; orders: DeliveryOrder[] }> = [];
    for (const d of sortedDeliveries) {
      const last = groups[groups.length - 1];
      if (last && last.date === d.expectedDate) {
        last.orders.push(d);
      } else {
        groups.push({ date: d.expectedDate, orders: [d] });
      }
    }
    return groups;
  }, [sortedDeliveries]);

  const unreadByOrder = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const m of orderMessages) {
      if (m.senderRole === 'supplier' && !m.readByShopkeeper) {
        counts[m.orderId] = (counts[m.orderId] || 0) + 1;
      }
    }
    return counts;
  }, [orderMessages]);

  const openWaDraft = (supplierName: string, itemName: string, qty: number, unit: string) => {
    const sup = suppliers.find((s) => s.name.toLowerCase() === supplierName.toLowerCase());
    const text = buildSupplierDraftMessage(supplierName, itemName, qty, unit, shopName, language);
    setWaDraft({ supplierName, phone: sup?.phone || '', text });
  };

  const getInviteUrl = (sup: Supplier) => {
    const base = typeof window !== 'undefined' ? window.location.origin : '';
    const token = sup.inviteToken || sup.id;
    return `${base}/?invite=${encodeURIComponent(token)}`;
  };

  const handleCopyInvite = async (sup: Supplier) => {
    try {
      await navigator.clipboard.writeText(getInviteUrl(sup));
      setCopiedId(sup.id);
      setTimeout(() => setCopiedId(null), 2000);
    } catch {
      // Ignore
    }
  };

  const handleParsePastedMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!pastedText.trim()) return;
    setParsingMsg(true);
    setParseError(null);
    try {
      const res = await fetch('/api/suppliers/parse-message', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          text: pastedText.trim(),
          suppliers,
          deliveries,
          language,
        }),
      });
      const data = (await res.json()) as { proposal?: PasteMessageProposal; error?: string };
      if (!res.ok || !data.proposal) {
        throw new Error(data.error || 'Could not extract supplier update.');
      }
      setProposal(data.proposal);
    } catch (err) {
      setParseError(err instanceof Error ? err.message : 'Unable to parse message right now.');
    } finally {
      setParsingMsg(false);
    }
  };

  const handleOrderSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const sup = suppliers.find((s) => s.id === orderSupplierId) || suppliers[0];
    if (!orderItem.trim()) return;
    onAddOrder({
      supplierId: sup?.id || 'sup_custom',
      supplierName: sup?.name || 'Supplier',
      itemName: orderItem.trim(),
      quantity: Math.max(1, Number(orderQty) || 1),
      unit: orderUnit,
      amount: Math.max(0, Number(orderAmount) || 0),
      expectedDate: orderDate,
      status: 'Pending',
    });
    setOrderItem('');
    setOrderModalOpen(false);
  };

  const handleSupplierSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!supName.trim()) return;
    const token = `gg_sup_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    onAddSupplier({
      name: supName.trim(),
      businessName: supBizName.trim() || supName.trim(),
      phone: supPhone.replace(/\D/g, '').slice(0, 10),
      itemsSupplied: supItems
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean),
      typicalDeliveryTime: supLeadTime.trim() || '2 days',
      inviteToken: token,
      connectionStatus: 'Invited',
    });
    setSupName('');
    setSupBizName('');
    setSupPhone('');
    setSupItems('');
    setSupLeadTime('2 days');
    setSupplierModalOpen(false);
  };

  const openReceiveConfirm = (order: DeliveryOrder) => {
    setReceiveTarget(order);
    setReceiveQtyInput(String(order.proposedQuantity || order.quantity));
  };

  const renderStatusLabel = (order: DeliveryOrder) => {
    const overdueDays = order.status !== 'Delivered' ? daysDiff(order.expectedDate, todayKey) : 0;
    if (order.status === 'Delivered') {
      return (
        <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700 dark:text-emerald-400">
          <CheckCircle2 className="w-3.5 h-3.5" />
          <span>{t.deliveredLabel}</span>
        </span>
      );
    }
    if (order.status === 'CounterProposed') {
      return (
        <span className="inline-flex items-center gap-1 text-xs font-medium text-blue-700 dark:text-blue-400">
          <AlertCircle className="w-3.5 h-3.5" />
          <span>{t.counterProposedLabel}</span>
        </span>
      );
    }
    if (overdueDays > 0 || order.status === 'Delayed') {
      return (
        <span className="inline-flex items-center gap-1 text-xs font-medium text-red-600 dark:text-red-400">
          <Clock className="w-3.5 h-3.5" />
          <span>
            {order.status === 'Delayed'
              ? `${t.delayedLabel}${order.reason ? ` (${order.reason})` : ''}`
              : `${t.overdueLabel} (${overdueDays}d)`}
          </span>
        </span>
      );
    }
    if (order.status === 'OutForDelivery') {
      return (
        <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700 dark:text-emerald-400">
          <Truck className="w-3.5 h-3.5" />
          <span>{t.outForDeliveryLabel}</span>
        </span>
      );
    }
    if (order.status === 'Packed') {
      return (
        <span className="inline-flex items-center gap-1 text-xs font-medium text-blue-700 dark:text-blue-400">
          <CheckCircle2 className="w-3.5 h-3.5" />
          <span>{t.packedLabel}</span>
        </span>
      );
    }
    if (order.status === 'Dispatched') {
      return (
        <span className="inline-flex items-center gap-1 text-xs font-medium text-blue-700 dark:text-blue-400">
          <Truck className="w-3.5 h-3.5" />
          <span>{t.dispatchedLabel}</span>
        </span>
      );
    }
    if (order.status === 'Confirmed') {
      return (
        <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700 dark:text-emerald-400">
          <Check className="w-3.5 h-3.5" />
          <span>{t.confirmedLabel}</span>
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1 text-xs font-medium text-amber-700 dark:text-amber-400">
        <Truck className="w-3.5 h-3.5" />
        <span>{t.pendingLabel}</span>
      </span>
    );
  };

  return (
    <div className="space-y-5">
      {/* Top Action Bar */}
      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 shadow-xs flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2 flex-wrap">
          <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg">
            <button
              type="button"
              onClick={() => setActiveTab('deliveries')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md cursor-pointer ${
                activeTab === 'deliveries'
                  ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-50 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              {t.deliveriesTab} ({deliveries.length})
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('suppliers')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md cursor-pointer ${
                activeTab === 'suppliers'
                  ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-50 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              {t.suppliersTab} ({suppliers.length})
            </button>
          </div>

          {activeTab === 'deliveries' && (
            <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg">
              <button
                type="button"
                onClick={() => setViewMode('timeline')}
                className={`px-2.5 py-1 text-xs font-medium rounded-md cursor-pointer ${
                  viewMode === 'timeline'
                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-50 shadow-xs'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                {t.timelineView}
              </button>
              <button
                type="button"
                onClick={() => setViewMode('table')}
                className={`px-2.5 py-1 text-xs font-medium rounded-md cursor-pointer ${
                  viewMode === 'table'
                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-50 shadow-xs'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                {t.tableView}
              </button>
            </div>
          )}
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          {suppliers[0] && (
            <button
              type="button"
              onClick={() => onOpenSupplierPortal(suppliers[0].inviteToken || suppliers[0].id)}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-blue-200 dark:border-blue-800 bg-blue-50/70 dark:bg-blue-950/40 text-blue-700 dark:text-blue-300 text-xs font-semibold hover:bg-blue-100/70 cursor-pointer"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              <span>{t.openSupplierPortalBtn}</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => setSupplierModalOpen(true)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
          >
            <UserPlus className="w-4 h-4" />
            <span>{t.addSupplierBtn}</span>
          </button>
          <button
            type="button"
            onClick={() => setOrderModalOpen(true)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-blue-700 hover:bg-blue-800 text-white text-xs font-semibold cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>{t.addOrderBtn}</span>
          </button>
        </div>
      </section>

      {/* Paste-a-Message Panel (Offline Supplier WhatsApp/SMS Parser) */}
      {activeTab === 'deliveries' && (
        <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 shadow-xs space-y-4">
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <div>
              <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-50">
                {t.pasteMessageTitle}
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                For suppliers who reply on WhatsApp or SMS — extract date, status & reason, then confirm before updating.
              </p>
            </div>
            <div className="flex items-center gap-2 text-xs">
              <button
                type="button"
                onClick={() =>
                  setPastedText('Gupta Wholesale: Wheat delivery 2 din late aayega due to truck issue')
                }
                className="text-blue-700 dark:text-blue-400 hover:underline cursor-pointer"
              >
                Try sample HI/EN
              </button>
            </div>
          </div>

          <form onSubmit={handleParsePastedMessage} className="flex flex-col sm:flex-row gap-2.5">
            <input
              type="text"
              value={pastedText}
              onChange={(e) => setPastedText(e.target.value)}
              placeholder={t.pasteMessagePlaceholder}
              className="flex-1 px-3.5 py-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
            <button
              type="submit"
              disabled={parsingMsg || !pastedText.trim()}
              className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-blue-700 hover:bg-blue-800 text-white text-xs font-semibold disabled:opacity-50 cursor-pointer shrink-0"
            >
              {parsingMsg ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Sparkles className="w-4 h-4" />
              )}
              <span>{t.parseMessageBtn}</span>
            </button>
          </form>

          {parseError && <p className="text-xs text-red-600 dark:text-red-400">{parseError}</p>}

          {/* Editable Confirmation Card before applying */}
          {proposal && (
            <div className="rounded-xl border border-blue-200 dark:border-blue-900 bg-blue-50/60 dark:bg-blue-950/30 p-4 space-y-3">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-sm font-semibold text-slate-900 dark:text-slate-50">
                    {proposal.summary}
                  </p>
                  <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">
                    Review and edit extracted details before updating your schedule:
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setProposal(null)}
                  className="text-slate-400 hover:text-slate-700 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-4 gap-2.5 text-xs">
                <div>
                  <label className="block text-[11px] text-slate-500 mb-1">Supplier</label>
                  <input
                    type="text"
                    value={proposal.supplierName}
                    onChange={(e) => setProposal({ ...proposal, supplierName: e.target.value })}
                    className="w-full px-2.5 py-1.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-slate-500 mb-1">Item</label>
                  <input
                    type="text"
                    value={proposal.itemName}
                    onChange={(e) => setProposal({ ...proposal, itemName: e.target.value })}
                    className="w-full px-2.5 py-1.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-slate-500 mb-1">Status</label>
                  <select
                    value={proposal.newStatus}
                    onChange={(e) =>
                      setProposal({ ...proposal, newStatus: e.target.value as DeliveryStatus })
                    }
                    className="w-full px-2.5 py-1.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
                  >
                    <option value="Confirmed">Confirmed</option>
                    <option value="Packed">Packed</option>
                    <option value="OutForDelivery">Out for Delivery</option>
                    <option value="Dispatched">Dispatched</option>
                    <option value="Delayed">Delayed</option>
                    <option value="Delivered">Delivered</option>
                    <option value="CounterProposed">CounterProposed</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] text-slate-500 mb-1">Expected Date</label>
                  <input
                    type="date"
                    value={proposal.newExpectedDate}
                    onChange={(e) => setProposal({ ...proposal, newExpectedDate: e.target.value })}
                    className="w-full px-2.5 py-1.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono"
                  />
                </div>
              </div>

              <div className="flex items-center justify-between gap-3 flex-wrap">
                <input
                  type="text"
                  value={proposal.reason || ''}
                  onChange={(e) => setProposal({ ...proposal, reason: e.target.value })}
                  placeholder="Optional reason (e.g. truck breakdown)"
                  className="flex-1 min-w-[200px] px-2.5 py-1.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs"
                />
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setProposal(null)}
                    className="px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-medium cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onApplyParsedUpdate(proposal);
                      setProposal(null);
                      setPastedText('');
                    }}
                    className="px-4 py-1.5 rounded-lg bg-blue-700 hover:bg-blue-800 text-white text-xs font-semibold cursor-pointer"
                  >
                    {t.applyUpdateBtn}
                  </button>
                </div>
              </div>
            </div>
          )}
        </section>
      )}

      {/* Deliveries Timeline View */}
      {activeTab === 'deliveries' && viewMode === 'timeline' && (
        <section className="space-y-4">
          {groupedByDate.map((group) => {
            const diff = daysDiff(todayKey, group.date);
            const hasOverdue = group.orders.some((o) => o.status !== 'Delivered' && diff < 0);
            return (
              <div
                key={group.date}
                className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 shadow-xs"
              >
                <div className="flex items-center justify-between gap-2 pb-3 mb-3 border-b border-slate-100 dark:border-slate-800">
                  <div className="flex items-center gap-2">
                    <Calendar
                      className={`w-4 h-4 ${
                        hasOverdue ? 'text-red-600 dark:text-red-400' : 'text-blue-700 dark:text-blue-400'
                      }`}
                    />
                    <span className="text-sm font-semibold text-slate-900 dark:text-slate-50">
                      {formatDisplayDate(group.date, language)}
                    </span>
                    <span className="text-xs text-slate-500 dark:text-slate-400 font-mono">
                      · {group.date}
                    </span>
                  </div>
                  {hasOverdue && (
                    <span className="text-xs font-semibold text-red-600 dark:text-red-400">
                      {t.overdueLabel}
                    </span>
                  )}
                </div>

                <div className="divide-y divide-slate-100 dark:divide-slate-800">
                  {group.orders.map((order) => {
                    const unreadCount = unreadByOrder[order.id] || 0;
                    return (
                      <div key={order.id} className="py-3 space-y-2.5">
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                          <div>
                            <p className="text-sm font-medium text-slate-900 dark:text-slate-100">
                              {order.supplierName} — {order.itemName} ({order.quantity} {order.unit})
                              {order.autoDraftedByAgent && (
                                <span className="ml-2 text-xs font-normal text-blue-700 dark:text-blue-400">
                                  · {t.autoDraftedLabel}
                                </span>
                              )}
                            </p>
                            <div className="flex flex-wrap items-center gap-2 mt-1 text-xs text-slate-500 dark:text-slate-400">
                              <span className="font-mono tabular-nums">
                                ₹{order.amount.toLocaleString('en-IN')}
                              </span>
                              <span aria-hidden="true">·</span>
                              {renderStatusLabel(order)}
                              {order.dispatchedInvoice && (
                                <>
                                  <span aria-hidden="true">·</span>
                                  <span className="font-mono text-emerald-700 dark:text-emerald-400">
                                    {order.dispatchedInvoice.invoiceNo}
                                    {order.dispatchedInvoice.batchNumber
                                      ? ` · Batch ${order.dispatchedInvoice.batchNumber}`
                                      : ''}
                                  </span>
                                </>
                              )}
                              {order.originalDate && order.originalDate !== order.expectedDate && (
                                <span className="text-xs text-slate-400">
                                  (was {formatDisplayDate(order.originalDate, language)})
                                </span>
                              )}
                            </div>
                          </div>

                          <div className="flex flex-wrap items-center gap-2 shrink-0">
                            <button
                              type="button"
                              onClick={() => onOpenOrderChat(order)}
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
                            >
                              <MessageSquare className="w-3.5 h-3.5 text-blue-700 dark:text-blue-400" />
                              <span>
                                {t.actionOpenChat}
                                {unreadCount > 0 ? ` (${unreadCount})` : ''}
                              </span>
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                openWaDraft(
                                  order.supplierName,
                                  order.itemName,
                                  order.quantity,
                                  order.unit
                                )
                              }
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
                            >
                              <span>{t.whatsappBtn}</span>
                            </button>
                            {order.status !== 'Delivered' && (
                              <button
                                type="button"
                                onClick={() => openReceiveConfirm(order)}
                                className="px-3 py-1.5 rounded-lg bg-blue-700 hover:bg-blue-800 text-white text-xs font-semibold cursor-pointer"
                              >
                                {t.markDeliveredBtn}
                              </button>
                            )}
                          </div>
                        </div>

                        {/* Delay Stockout Risk & Backup PO Action */}
                        {order.status === 'Delayed' && order.stockoutRiskDuringDelay && (
                          <div className="rounded-lg bg-red-50/70 dark:bg-red-950/30 border border-red-200 dark:border-red-900 p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                            <p className="text-xs text-red-700 dark:text-red-300">
                              {order.stockoutRiskDuringDelay.substituteSuggestion}
                            </p>
                            {order.stockoutRiskDuringDelay.alternateSupplierName && onOrderBackupPo && (
                              <button
                                type="button"
                                onClick={() => onOrderBackupPo(order)}
                                className="px-3 py-1.5 rounded-lg bg-red-700 hover:bg-red-800 text-white text-xs font-semibold shrink-0 cursor-pointer"
                              >
                                {t.orderBackupPoBtn}
                              </button>
                            )}
                          </div>
                        )}

                        {/* Supplier Counter-Proposal Banner */}
                        {order.status === 'CounterProposed' && (
                          <div className="rounded-lg bg-blue-50 dark:bg-blue-950/30 border border-blue-200 dark:border-blue-900 p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                            <div className="text-xs text-slate-700 dark:text-slate-200 space-y-0.5">
                              <p className="font-semibold text-blue-900 dark:text-blue-200">
                                Supplier Counter-Proposal:
                              </p>
                              <p>
                                {order.proposedQuantity ? `Qty: ${order.proposedQuantity} ${order.unit}` : ''}
                                {order.proposedAmount ? ` · ₹${order.proposedAmount.toLocaleString('en-IN')}` : ''}
                                {order.proposedDate ? ` · Date: ${formatDisplayDate(order.proposedDate, language)}` : ''}
                              </p>
                              {order.proposalNote && (
                                <p className="text-slate-500 dark:text-slate-400">{order.proposalNote}</p>
                              )}
                            </div>
                            <div className="flex items-center gap-2 shrink-0">
                              <button
                                type="button"
                                onClick={() => onRespondCounterProposal(order, false)}
                                className="px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-medium cursor-pointer"
                              >
                                Reject
                              </button>
                              <button
                                type="button"
                                onClick={() => onRespondCounterProposal(order, true)}
                                className="px-3 py-1.5 rounded-lg bg-blue-700 hover:bg-blue-800 text-white text-xs font-semibold cursor-pointer"
                              >
                                Accept proposal
                              </button>
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </section>
      )}

      {/* Deliveries Table View */}
      {activeTab === 'deliveries' && viewMode === 'table' && (
        <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl shadow-xs overflow-x-auto">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 text-xs text-slate-500 dark:text-slate-400">
                <th className="py-3 px-4 font-medium">Expected Date</th>
                <th className="py-3 px-4 font-medium">Supplier</th>
                <th className="py-3 px-4 font-medium">Item</th>
                <th className="py-3 px-4 font-medium text-right">Qty</th>
                <th className="py-3 px-4 font-medium text-right">Amount</th>
                <th className="py-3 px-4 font-medium">Status</th>
                <th className="py-3 px-4 font-medium text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {sortedDeliveries.map((order) => (
                <tr key={order.id}>
                  <td className="py-3 px-4 font-mono tabular-nums text-xs text-slate-600 dark:text-slate-300 whitespace-nowrap">
                    {formatDisplayDate(order.expectedDate, language)}
                  </td>
                  <td className="py-3 px-4 font-medium text-slate-900 dark:text-slate-100 whitespace-nowrap">
                    {order.supplierName}
                  </td>
                  <td className="py-3 px-4 text-slate-700 dark:text-slate-300 whitespace-nowrap">
                    {order.itemName}
                  </td>
                  <td className="py-3 px-4 text-right font-mono tabular-nums whitespace-nowrap">
                    {order.quantity} {order.unit}
                  </td>
                  <td className="py-3 px-4 text-right font-mono tabular-nums whitespace-nowrap">
                    ₹{order.amount.toLocaleString('en-IN')}
                  </td>
                  <td className="py-3 px-4 whitespace-nowrap">{renderStatusLabel(order)}</td>
                  <td className="py-3 px-4 text-right whitespace-nowrap">
                    <div className="inline-flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => onOpenOrderChat(order)}
                        className="px-2.5 py-1 rounded-md border border-slate-300 dark:border-slate-700 text-xs cursor-pointer"
                      >
                        {t.actionOpenChat}
                      </button>
                      {order.status !== 'Delivered' && (
                        <button
                          type="button"
                          onClick={() => openReceiveConfirm(order)}
                          className="px-2.5 py-1 rounded-md bg-blue-700 text-white text-xs font-medium cursor-pointer"
                        >
                          {t.markDeliveredBtn}
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      )}

      {/* Suppliers Directory */}
      {activeTab === 'suppliers' && (
        <section className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {suppliers.map((sup) => {
            const metrics = computeSupplierMetrics(sup.id, deliveries, todayKey);
            return (
              <div
                key={sup.id}
                className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 shadow-xs flex flex-col justify-between gap-4"
              >
                <div className="space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h3 className="text-base font-semibold text-slate-900 dark:text-slate-50">
                        {sup.name}
                      </h3>
                      {sup.businessName && sup.businessName !== sup.name && (
                        <p className="text-xs text-slate-500 dark:text-slate-400">{sup.businessName}</p>
                      )}
                    </div>
                    <span
                      className={`text-[11px] font-semibold px-2 py-0.5 rounded ${
                        sup.connectionStatus === 'Connected'
                          ? 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-400'
                          : sup.connectionStatus === 'Invited'
                          ? 'bg-blue-50 dark:bg-blue-950/40 text-blue-700 dark:text-blue-400'
                          : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400'
                      }`}
                    >
                      {sup.connectionStatus || 'Invited'}
                    </span>
                  </div>

                  {sup.phone ? (
                    <a
                      href={`tel:+91${sup.phone}`}
                      className="inline-flex items-center gap-1.5 text-xs text-blue-700 dark:text-blue-400 font-mono hover:underline"
                    >
                      <Phone className="w-3.5 h-3.5" />
                      <span>+91 {sup.phone}</span>
                    </a>
                  ) : (
                    <p className="text-xs text-slate-400">No phone added</p>
                  )}

                  <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                    {sup.itemsSupplied.join(' · ') || 'General stock'}
                  </p>

                  <div className="pt-2 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
                    <span>
                      Orders: <strong className="font-mono text-slate-800 dark:text-slate-200">{metrics.totalOrders}</strong>
                    </span>
                    <span>
                      On-time:{' '}
                      <strong className="font-mono text-slate-800 dark:text-slate-200">
                        {metrics.onTimeRate}%
                      </strong>
                    </span>
                    <span>{sup.typicalDeliveryTime || '2 days'}</span>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setInviteModalSup(sup)}
                    className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg border border-blue-200 dark:border-blue-800 text-xs font-medium text-blue-700 dark:text-blue-300 hover:bg-blue-50/70 cursor-pointer"
                  >
                    <Share2 className="w-3.5 h-3.5" />
                    <span>{t.inviteSupplierBtn}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      openWaDraft(sup.name, sup.itemsSupplied[0] || 'stock', 10, 'units')
                    }
                    className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-medium text-slate-800 dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
                  >
                    <MessageSquare className="w-3.5 h-3.5 text-emerald-600" />
                    <span>{t.whatsappBtn}</span>
                  </button>
                </div>
              </div>
            );
          })}
        </section>
      )}

      {/* Confirm Received Quantity Modal */}
      {receiveTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              onMarkDelivered(receiveTarget, Math.max(0, Number(receiveQtyInput) || receiveTarget.quantity));
              setReceiveTarget(null);
            }}
            className="w-full max-w-sm rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 shadow-xl space-y-4"
          >
            <h3 className="text-base font-semibold text-slate-900 dark:text-slate-50">
              Confirm received stock
            </h3>
            <p className="text-xs text-slate-600 dark:text-slate-400">
              {receiveTarget.itemName} from {receiveTarget.supplierName}. Edit if actual quantity received differs:
            </p>
            <div>
              <label className="block text-xs text-slate-500 mb-1">
                Quantity received ({receiveTarget.unit})
              </label>
              <input
                type="number"
                min={0}
                step="any"
                required
                value={receiveQtyInput}
                onChange={(e) => setReceiveQtyInput(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm font-mono"
              />
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setReceiveTarget(null)}
                className="px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-xs cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded-lg bg-blue-700 hover:bg-blue-800 text-white text-xs font-semibold cursor-pointer"
              >
                Add to inventory
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Invite Supplier Modal */}
      {inviteModalSup && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-md rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 shadow-xl space-y-4">
            <h3 className="text-base font-semibold text-slate-900 dark:text-slate-50">
              {t.inviteSupplierBtn} — {inviteModalSup.name}
            </h3>
            <p className="text-xs text-slate-600 dark:text-slate-400">
              Your supplier opens this link, confirms name and phone, and sees all orders from {shopName}.
            </p>
            <div className="rounded-lg bg-slate-100 dark:bg-slate-800 p-3 text-xs font-mono break-all text-slate-800 dark:text-slate-200">
              {getInviteUrl(inviteModalSup)}
            </div>
            <div className="flex flex-wrap items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => void handleCopyInvite(inviteModalSup)}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-medium cursor-pointer"
              >
                <Copy className="w-3.5 h-3.5" />
                <span>{copiedId === inviteModalSup.id ? t.linkCopiedLabel : t.copyLinkBtn}</span>
              </button>
              <a
                href={buildWhatsAppLink(
                  inviteModalSup.phone,
                  buildSupplierInviteMessage(
                    inviteModalSup.name,
                    shopName,
                    getInviteUrl(inviteModalSup),
                    language
                  )
                )}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold"
              >
                <MessageSquare className="w-3.5 h-3.5" />
                <span>Share WhatsApp</span>
              </a>
              <button
                type="button"
                onClick={() => {
                  const tok = inviteModalSup.inviteToken || inviteModalSup.id;
                  setInviteModalSup(null);
                  onOpenSupplierPortal(tok);
                }}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-blue-700 hover:bg-blue-800 text-white text-xs font-semibold cursor-pointer"
              >
                <ExternalLink className="w-3.5 h-3.5" />
                <span>{t.openSupplierPortalBtn}</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* WhatsApp Message Draft Modal */}
      {waDraft && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-md rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 shadow-xl space-y-4">
            <h3 className="text-base font-semibold text-slate-900 dark:text-slate-50">
              {t.whatsappBtn} — {waDraft.supplierName}
            </h3>
            <textarea
              rows={4}
              value={waDraft.text}
              onChange={(e) => setWaDraft({ ...waDraft, text: e.target.value })}
              className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm"
            />
            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setWaDraft(null)}
                className="px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-medium cursor-pointer"
              >
                Cancel
              </button>
              <a
                href={buildWhatsAppLink(waDraft.phone, waDraft.text)}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => setWaDraft(null)}
                className="px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold"
              >
                Open WhatsApp
              </a>
            </div>
          </div>
        </div>
      )}

      {/* Add Order Modal */}
      {orderModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <form
            onSubmit={handleOrderSubmit}
            className="w-full max-w-md rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 shadow-xl space-y-4"
          >
            <h3 className="text-base font-semibold text-slate-900 dark:text-slate-50">
              {t.addOrderBtn}
            </h3>
            <div className="space-y-3">
              <div>
                <label className="block text-xs text-slate-500 mb-1">Supplier</label>
                <select
                  value={orderSupplierId}
                  onChange={(e) => setOrderSupplierId(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm"
                >
                  {suppliers.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs text-slate-500 mb-1">Item *</label>
                <input
                  type="text"
                  required
                  value={orderItem}
                  onChange={(e) => setOrderItem(e.target.value)}
                  placeholder="e.g. Wheat (गेहूं)"
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm"
                />
              </div>
              <div className="grid grid-cols-3 gap-2">
                <input
                  type="number"
                  min={1}
                  required
                  value={orderQty}
                  onChange={(e) => setOrderQty(e.target.value)}
                  placeholder="Qty"
                  className="px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm font-mono"
                />
                <select
                  value={orderUnit}
                  onChange={(e) => setOrderUnit(e.target.value as UnitType)}
                  className="px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm"
                >
                  {(['kg', 'pcs', 'packet', 'litre', 'box', 'strip'] as UnitType[]).map((u) => (
                    <option key={u} value={u}>
                      {u}
                    </option>
                  ))}
                </select>
                <input
                  type="number"
                  min={0}
                  value={orderAmount}
                  onChange={(e) => setOrderAmount(e.target.value)}
                  placeholder="₹ Amount"
                  className="px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm font-mono"
                />
              </div>
              <div>
                <label className="block text-xs text-slate-500 mb-1">Expected Delivery Date</label>
                <input
                  type="date"
                  required
                  value={orderDate}
                  onChange={(e) => setOrderDate(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm font-mono"
                />
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setOrderModalOpen(false)}
                className="px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-xs cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded-lg bg-blue-700 text-white text-xs font-semibold cursor-pointer"
              >
                Save order
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Add Supplier Modal */}
      {supplierModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <form
            onSubmit={handleSupplierSubmit}
            className="w-full max-w-md rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 shadow-xl space-y-4"
          >
            <h3 className="text-base font-semibold text-slate-900 dark:text-slate-50">
              {t.addSupplierBtn}
            </h3>
            <div className="space-y-3">
              <input
                type="text"
                required
                value={supName}
                onChange={(e) => setSupName(e.target.value)}
                placeholder="Business name * (e.g. Gupta Wholesale)"
                className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm"
              />
              <input
                type="text"
                value={supBizName}
                onChange={(e) => setSupBizName(e.target.value)}
                placeholder="Contact person (optional)"
                className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm"
              />
              <input
                type="tel"
                maxLength={10}
                value={supPhone}
                onChange={(e) => setSupPhone(e.target.value.replace(/\D/g, '').slice(0, 10))}
                placeholder="10-digit WhatsApp / phone"
                className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm font-mono"
              />
              <input
                type="text"
                value={supItems}
                onChange={(e) => setSupItems(e.target.value)}
                placeholder="Items supplied (comma separated)"
                className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm"
              />
              <input
                type="text"
                value={supLeadTime}
                onChange={(e) => setSupLeadTime(e.target.value)}
                placeholder="Typical delivery time (e.g. 2 days)"
                className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm"
              />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setSupplierModalOpen(false)}
                className="px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-xs cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded-lg bg-blue-700 text-white text-xs font-semibold cursor-pointer"
              >
                Save supplier
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
