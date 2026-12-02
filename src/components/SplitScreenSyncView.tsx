import React, { useState } from 'react';
import {
  AlertTriangle,
  Bot,
  CheckCircle2,
  Columns2,
  FileCheck2,
  Package,
  RefreshCw,
  Store,
  Truck,
} from 'lucide-react';
import { formatDisplayDate } from '../lib/analytics.ts';
import { TRANSLATIONS } from '../lib/i18n.ts';
import type {
  DeliveryOrder,
  InventoryItem,
  Language,
  ShopAnalytics,
  ShopState,
  SmartAlert,
} from '../types/shop.ts';
import { SupplierPortalView } from './SupplierPortalView.tsx';

interface SplitScreenSyncViewProps {
  state: ShopState;
  analytics: ShopAnalytics;
  alerts: SmartAlert[];
  language: Language;
  onChangeLanguage: (lang: Language) => void;
  onAlertAction: (alert: SmartAlert) => void;
  onVerifyIncomingStock: (item: InventoryItem) => void;
  onOrderBackupPo: (order: DeliveryOrder) => void;
  onQuickReorder: (item: InventoryItem) => void;
  onSwitchToFullShopkeeper: () => void;
}

export const SplitScreenSyncView: React.FC<SplitScreenSyncViewProps> = ({
  state,
  analytics,
  alerts,
  language,
  onChangeLanguage,
  onAlertAction,
  onVerifyIncomingStock,
  onOrderBackupPo,
  onQuickReorder,
  onSwitchToFullShopkeeper,
}) => {
  const t = TRANSLATIONS[language];
  const [mobilePane, setMobilePane] = useState<'shopkeeper' | 'supplier'>('shopkeeper');

  const incomingItems = state.inventory.filter((i) => (i.incomingQty || 0) > 0);
  const lowOrOutItems = state.inventory
    .filter((i) => i.quantity <= i.reorderLevel)
    .sort((a, b) => a.quantity - b.quantity)
    .slice(0, 6);
  const activeOrders = state.deliveries
    .filter((d) => d.status !== 'Delivered')
    .sort((a, b) => a.expectedDate.localeCompare(b.expectedDate))
    .slice(0, 6);

  return (
    <div className="space-y-4">
      {/* Split-Screen Header Strip */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-xs">
        <div className="flex items-center gap-2.5">
          <Columns2 className="w-5 h-5 text-blue-700 dark:text-blue-400 shrink-0" />
          <div>
            <h1 className="text-sm font-semibold text-slate-900 dark:text-slate-50">
              {t.splitSyncMode} — Real-Time Dual Portal
            </h1>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Click Packed, Out for Delivery, or Delay +24h on the right to watch the Shopkeeper side update instantaneously.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {/* Mobile pane toggle */}
          <div className="inline-flex xl:hidden p-1 rounded-lg bg-slate-100 dark:bg-slate-800">
            <button
              type="button"
              onClick={() => setMobilePane('shopkeeper')}
              className={`px-2.5 py-1 rounded text-xs font-semibold cursor-pointer ${
                mobilePane === 'shopkeeper'
                  ? 'bg-white dark:bg-slate-900 text-blue-700 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              Shopkeeper
            </button>
            <button
              type="button"
              onClick={() => setMobilePane('supplier')}
              className={`px-2.5 py-1 rounded text-xs font-semibold cursor-pointer ${
                mobilePane === 'supplier'
                  ? 'bg-white dark:bg-slate-900 text-blue-700 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              Supplier
            </button>
          </div>

          <button
            type="button"
            onClick={onSwitchToFullShopkeeper}
            className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
          >
            Full Shopkeeper View
          </button>
        </div>
      </div>

      {/* Side-by-Side Live Panes */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-5 items-start">
        {/* LEFT PANE: SHOPKEEPER LIVE PORTAL */}
        <div
          className={`space-y-4 ${
            mobilePane === 'shopkeeper' ? 'block' : 'hidden xl:block'
          }`}
        >
          <div className="flex items-center justify-between px-1">
            <span className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-blue-700 dark:text-blue-400">
              <Store className="w-4 h-4" />
              <span>Left · {t.roleShopkeeper} ({state.shop.shopName})</span>
            </span>
            <span className="text-xs font-mono tabular-nums text-slate-500">
              Today ₹{analytics.todayEarnings.toLocaleString('en-IN')} · {alerts.length} alerts
            </span>
          </div>

          {/* Incoming Auto-Pushed Invoices */}
          {incomingItems.length > 0 && (
            <section className="bg-emerald-50/70 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-900 rounded-xl p-4 space-y-2.5">
              <div className="flex items-center gap-2 text-xs font-semibold text-emerald-800 dark:text-emerald-300">
                <FileCheck2 className="w-4 h-4" />
                <span>{t.incomingStockTitle} (Auto-Pushed from Supplier)</span>
              </div>
              {incomingItems.map((item) => (
                <div
                  key={item.id}
                  className="bg-white dark:bg-slate-900 rounded-lg border border-emerald-200 dark:border-emerald-800 px-3 py-2.5 flex items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-slate-900 dark:text-slate-50">
                      {item.name} (+{item.incomingQty} {item.unit})
                    </p>
                    <p className="text-[11px] text-slate-500 font-mono">
                      {item.incomingInvoiceRef || 'Digital Invoice'} · {item.supplierName}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => onVerifyIncomingStock(item)}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold cursor-pointer shrink-0"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>{t.verifyStockInBtn}</span>
                  </button>
                </div>
              ))}
            </section>
          )}

          {/* Live Purchase Orders & Delay Stockout Risk */}
          <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 shadow-xs space-y-3">
            <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-50 flex items-center gap-2">
              <Truck className="w-4 h-4 text-blue-700 dark:text-blue-400" />
              <span>Live Purchase Orders & Sync Status</span>
            </h2>
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {activeOrders.map((order) => (
                <div key={order.id} className="py-2.5 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-slate-900 dark:text-slate-100 truncate">
                        {order.itemName} ({order.quantity} {order.unit})
                        {order.autoDraftedByAgent && (
                          <span className="ml-1.5 font-normal text-blue-700 dark:text-blue-400">
                            · {t.autoDraftedLabel}
                          </span>
                        )}
                      </p>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                        {order.supplierName} · {formatDisplayDate(order.expectedDate, language)}
                      </p>
                    </div>
                    <span
                      className={`text-xs font-semibold shrink-0 ${
                        order.status === 'Delayed'
                          ? 'text-red-600 dark:text-red-400'
                          : order.status === 'OutForDelivery' || order.status === 'Packed' || order.status === 'Dispatched'
                          ? 'text-emerald-700 dark:text-emerald-400'
                          : 'text-blue-700 dark:text-blue-400'
                      }`}
                    >
                      {order.status}
                    </span>
                  </div>

                  {order.status === 'Delayed' && order.stockoutRiskDuringDelay && (
                    <div className="rounded-lg bg-red-50/70 dark:bg-red-950/30 border border-red-200 dark:border-red-900 p-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                      <div className="text-[11px] text-red-700 dark:text-red-300 flex items-start gap-1.5">
                        <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                        <span>{order.stockoutRiskDuringDelay.substituteSuggestion}</span>
                      </div>
                      {order.stockoutRiskDuringDelay.alternateSupplierName && (
                        <button
                          type="button"
                          onClick={() => onOrderBackupPo(order)}
                          className="px-2.5 py-1 rounded bg-red-700 hover:bg-red-800 text-white text-[11px] font-semibold shrink-0 cursor-pointer"
                        >
                          {t.orderBackupPoBtn}
                        </button>
                      )}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </section>

          {/* Low Stock Watchlist */}
          <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 shadow-xs space-y-2.5">
            <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-50 flex items-center gap-2">
              <Package className="w-4 h-4 text-blue-700 dark:text-blue-400" />
              <span>Live Stock Levels ({lowOrOutItems.length} low/critical)</span>
            </h2>
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {lowOrOutItems.map((item) => (
                <div key={item.id} className="py-2 flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-xs font-medium text-slate-900 dark:text-slate-100 truncate">
                      {item.name}
                    </p>
                    <p className="text-[11px] text-slate-500 truncate">{item.supplierName}</p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <span className="text-xs font-mono tabular-nums font-semibold text-amber-700 dark:text-amber-400">
                      {item.quantity} {item.unit}
                    </span>
                    <button
                      type="button"
                      onClick={() => onQuickReorder(item)}
                      className="inline-flex items-center gap-1 px-2 py-1 rounded border border-slate-200 dark:border-slate-700 text-[11px] font-medium hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
                    >
                      <RefreshCw className="w-3 h-3" />
                      <span>Queue PO</span>
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </section>

          {/* Autonomous Agent Execution Stream */}
          <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 shadow-xs space-y-2.5">
            <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-50 flex items-center gap-2">
              <Bot className="w-4 h-4 text-blue-700 dark:text-blue-400" />
              <span>{t.agentActivityTitle}</span>
            </h2>
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {(state.agentEvents || []).slice(0, 5).map((evt) => (
                <div key={evt.id} className="py-2 text-xs">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-slate-800 dark:text-slate-200">{evt.title}</span>
                    <span className="font-mono text-[10px] text-slate-400 shrink-0">{evt.agentName}</span>
                  </div>
                  <p className="text-slate-500 dark:text-slate-400 mt-0.5">{evt.detail}</p>
                </div>
              ))}
              {alerts.slice(0, 2).map((al) => (
                <div key={al.key} className="py-2 flex items-center justify-between gap-2 text-xs">
                  <span className="text-slate-700 dark:text-slate-300 truncate">{al.title}</span>
                  <button
                    type="button"
                    onClick={() => onAlertAction(al)}
                    className="text-blue-700 dark:text-blue-400 font-medium shrink-0 cursor-pointer hover:underline"
                  >
                    Act
                  </button>
                </div>
              ))}
            </div>
          </section>
        </div>

        {/* RIGHT PANE: SUPPLIER LIVE PORTAL */}
        <div
          className={`space-y-3 ${
            mobilePane === 'supplier' ? 'block' : 'hidden xl:block'
          }`}
        >
          <div className="flex items-center justify-between px-1">
            <span className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-blue-700 dark:text-blue-400">
              <Truck className="w-4 h-4" />
              <span>Right · {t.roleSupplier}</span>
            </span>
            <span className="text-xs text-slate-500">Live SSE Connected</span>
          </div>

          <SupplierPortalView
            inviteToken="demo"
            shopId={state.shop.id}
            embedded
            language={language}
            onChangeLanguage={onChangeLanguage}
          />
        </div>
      </div>
    </div>
  );
};
