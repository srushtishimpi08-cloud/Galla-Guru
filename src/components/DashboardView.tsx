import React, { useState } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  ArrowDownRight,
  ArrowUpRight,
  BellRing,
  Bot,
  CheckCircle2,
  Clock,
  Compass,
  FileCheck2,
  Info,
  Lightbulb,
  MessageSquare,
  Package,
  RefreshCw,
  Send,
  Sparkles,
  Truck,
  X,
} from 'lucide-react';
import { buildWhatsAppLink, formatDisplayDate } from '../lib/analytics.ts';
import { TRANSLATIONS } from '../lib/i18n.ts';
import type {
  DeliveryOrder,
  GrowthMission,
  InventoryItem,
  Language,
  ShopAnalytics,
  ShopState,
  SmartAlert,
} from '../types/shop.ts';
import { BestDaysList, PeakHoursHeatmap, SalesTrendChart } from './AnalyticsCharts.tsx';

interface DashboardViewProps {
  state: ShopState;
  analytics: ShopAnalytics;
  alerts: SmartAlert[];
  language: Language;
  onAlertAction: (alert: SmartAlert) => void;
  onDismissAlert: (alertKey: string) => void;
  onMarkDeliveryReceived: (delivery: DeliveryOrder) => void;
  onMessageSupplier: (supplierName: string, itemName: string, qty: number, unit: string) => void;
  onOpenOrderChat: (order: DeliveryOrder) => void;
  onOpenSupplierPortal: () => void;
  onNavigate: (tab: 'sales' | 'inventory' | 'suppliers' | 'assistant') => void;
  onVerifyIncomingStock?: (item: InventoryItem) => void;
  onOrderBackupPo?: (order: DeliveryOrder) => void;
  onExecuteMission?: (mission: GrowthMission) => void;
  onSendKhataReminder?: (accountId: string) => void;
}

export const DashboardView: React.FC<DashboardViewProps> = ({
  state,
  analytics,
  alerts,
  language,
  onAlertAction,
  onDismissAlert,
  onMarkDeliveryReceived,
  onMessageSupplier,
  onOpenOrderChat,
  onOpenSupplierPortal,
  onNavigate,
  onVerifyIncomingStock,
  onOrderBackupPo,
  onExecuteMission,
  onSendKhataReminder,
}) => {
  const t = TRANSLATIONS[language];
  const [promoPreview, setPromoPreview] = useState<GrowthMission | null>(null);

  const incomingItems = state.inventory.filter((i) => (i.incomingQty || 0) > 0);
  const agentEvents = (state.agentEvents || []).slice(0, 5);
  const growthMissions = (state.growthMissions || []).slice(0, 3);
  const khataAccounts = (state.khataAccounts || []).slice(0, 4);

  const upcomingDeliveries = state.deliveries
    .filter((d) => d.status !== 'Delivered')
    .sort((a, b) => a.expectedDate.localeCompare(b.expectedDate))
    .slice(0, 5);

  const priorityStyles = {
    critical: {
      row: 'bg-red-50/70 dark:bg-red-950/30 border-red-200 dark:border-red-900/70',
      icon: <AlertCircle className="w-4 h-4 text-red-600 dark:text-red-400 shrink-0 mt-0.5" />,
      label: 'text-red-700 dark:text-red-300',
    },
    warning: {
      row: 'bg-amber-50/70 dark:bg-amber-950/30 border-amber-200 dark:border-amber-900/70',
      icon: <AlertTriangle className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />,
      label: 'text-amber-800 dark:text-amber-300',
    },
    info: {
      row: 'bg-blue-50/60 dark:bg-blue-950/30 border-blue-200 dark:border-blue-900/70',
      icon: <Info className="w-4 h-4 text-blue-700 dark:text-blue-400 shrink-0 mt-0.5" />,
      label: 'text-blue-800 dark:text-blue-300',
    },
  };

  return (
    <div className="space-y-6">
      {/* AUTO-PUSHED INCOMING STOCK BANNER */}
      {incomingItems.length > 0 && (
        <section className="bg-emerald-50/80 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-900 rounded-xl p-4 shadow-xs space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-sm font-semibold text-emerald-800 dark:text-emerald-300">
              <FileCheck2 className="w-4 h-4" />
              <span>{t.incomingStockTitle}</span>
              <span className="font-mono text-xs tabular-nums">· {incomingItems.length}</span>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('inventory')}
              className="text-xs font-medium text-emerald-800 dark:text-emerald-300 hover:underline cursor-pointer"
            >
              {t.viewAll}
            </button>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
            {incomingItems.map((item) => (
              <div
                key={item.id}
                className="rounded-lg bg-white dark:bg-slate-900 border border-emerald-200 dark:border-emerald-800 px-3.5 py-2.5 flex items-center justify-between gap-3"
              >
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-slate-900 dark:text-slate-100 truncate">
                    {item.name} (+{item.incomingQty} {item.unit})
                  </p>
                  <p className="text-[11px] font-mono text-slate-500 dark:text-slate-400 truncate">
                    {item.incomingInvoiceRef || 'Digital Invoice'} · {item.supplierName}
                  </p>
                </div>
                {onVerifyIncomingStock && (
                  <button
                    type="button"
                    onClick={() => onVerifyIncomingStock(item)}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold shrink-0 cursor-pointer"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>{t.verifyStockInBtn}</span>
                  </button>
                )}
              </div>
            ))}
          </div>
        </section>
      )}

      {/* A) ALERTS & MESSAGES PANEL (first thing seen on opening) */}
      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 shadow-xs">
        <div className="flex items-center justify-between gap-4 mb-4">
          <div className="flex items-center gap-2.5">
            <BellRing className="w-5 h-5 text-blue-700 dark:text-blue-400" />
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-50">
              {t.alertsTitle}
            </h2>
            <span className="text-xs text-slate-500 dark:text-slate-400 font-mono tabular-nums">
              · {alerts.length}
            </span>
          </div>
          <button
            type="button"
            onClick={onOpenSupplierPortal}
            className="text-xs font-medium text-blue-700 dark:text-blue-400 hover:underline cursor-pointer"
          >
            {t.openSupplierPortalBtn}
          </button>
        </div>

        {alerts.length === 0 ? (
          <div className="flex items-center gap-2.5 text-sm text-slate-600 dark:text-slate-400 py-3">
            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
            <span>{t.alertsEmpty}</span>
          </div>
        ) : (
          <div className="space-y-2.5">
            {alerts.map((alert) => {
              const st = priorityStyles[alert.priority];
              const actionLabel =
                alert.actionType === 'verify_incoming'
                  ? t.actionVerifyIncoming
                  : alert.actionType === 'order_substitute'
                  ? t.actionOrderSubstitute
                  : alert.actionType === 'reorder'
                  ? t.actionReorder
                  : alert.actionType === 'mark_received'
                  ? t.actionMarkReceived
                  : alert.actionType === 'review_proposal'
                  ? t.actionReviewProposal
                  : alert.actionType === 'open_chat'
                  ? t.actionOpenChat
                  : t.actionMessageSupplier;

              return (
                <div
                  key={alert.key}
                  className={`flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-lg border px-4 py-3 ${st.row}`}
                >
                  <div className="flex items-start gap-3 min-w-0">
                    {st.icon}
                    <div className="min-w-0">
                      <p className={`text-sm font-medium ${st.label}`}>{alert.title}</p>
                      <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5 truncate">
                        {alert.detail}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0 self-end sm:self-center">
                    <button
                      type="button"
                      onClick={() => onAlertAction(alert)}
                      className="px-3 py-1.5 rounded-md bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-xs font-medium text-slate-800 dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap cursor-pointer"
                    >
                      {actionLabel}
                    </button>
                    <button
                      type="button"
                      onClick={() => onDismissAlert(alert.key)}
                      aria-label={t.actionDismiss}
                      title={t.actionDismiss}
                      className="p-1.5 rounded-md text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200 hover:bg-white/60 dark:hover:bg-slate-800 cursor-pointer"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* SMART ADVICE CARD (Connecting Sales + Stock + Deliveries) */}
      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-start gap-3">
          <div className="w-9 h-9 rounded-lg bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-400 flex items-center justify-center shrink-0">
            <Lightbulb className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-50">
              {t.smartAdviceTitle}
            </h3>
            <p className="text-sm text-slate-600 dark:text-slate-300 mt-0.5 leading-relaxed">
              {analytics.smartAdvice}
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => onNavigate('assistant')}
          className="px-3.5 py-2 rounded-lg bg-blue-700 hover:bg-blue-800 text-white text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer self-start sm:self-center"
        >
          {t.navAssistant}
        </button>
      </section>

      {/* B) KPI CARDS */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 shadow-xs">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">{t.kpiTodayEarnings}</p>
          <p className="mt-2 text-2xl font-bold font-mono tabular-nums text-slate-900 dark:text-slate-50">
            ₹{analytics.todayEarnings.toLocaleString('en-IN')}
          </p>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 shadow-xs">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">{t.kpiThisWeek}</p>
          <p className="mt-2 text-2xl font-bold font-mono tabular-nums text-slate-900 dark:text-slate-50">
            ₹{analytics.thisWeekEarnings.toLocaleString('en-IN')}
          </p>
          <div className="mt-1 flex items-center gap-1 text-xs font-medium">
            {analytics.weekChangePct >= 0 ? (
              <span className="inline-flex items-center gap-0.5 text-emerald-700 dark:text-emerald-400 font-mono tabular-nums">
                <ArrowUpRight className="w-3.5 h-3.5" />+{analytics.weekChangePct}%
              </span>
            ) : (
              <span className="inline-flex items-center gap-0.5 text-red-600 dark:text-red-400 font-mono tabular-nums">
                <ArrowDownRight className="w-3.5 h-3.5" />{analytics.weekChangePct}%
              </span>
            )}
            <span className="text-slate-500 dark:text-slate-400">{t.kpiVsLastWeek}</span>
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 shadow-xs">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">{t.kpiThisMonth}</p>
          <p className="mt-2 text-2xl font-bold font-mono tabular-nums text-slate-900 dark:text-slate-50">
            ₹{analytics.thisMonthRevenue.toLocaleString('en-IN')}
          </p>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 shadow-xs">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">{t.kpiExpenses}</p>
          <p className="mt-2 text-2xl font-bold font-mono tabular-nums text-slate-900 dark:text-slate-50">
            ₹{analytics.totalExpenses.toLocaleString('en-IN')}
          </p>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 shadow-xs">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">{t.kpiProfit}</p>
          <p
            className={`mt-2 text-2xl font-bold font-mono tabular-nums ${
              analytics.estimatedProfit >= 0
                ? 'text-emerald-700 dark:text-emerald-400'
                : 'text-red-600 dark:text-red-400'
            }`}
          >
            ₹{analytics.estimatedProfit.toLocaleString('en-IN')}
          </p>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 shadow-xs">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">{t.kpiCustomers}</p>
          <p className="mt-2 text-2xl font-bold font-mono tabular-nums text-slate-900 dark:text-slate-50">
            {analytics.uniqueCustomers}
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 font-mono tabular-nums">
            {analytics.repeatCustomers} {t.repeatLabel}
          </p>
        </div>
      </section>

      {/* C) UPI ANALYTICS */}
      <section className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 shadow-xs space-y-6">
          <div className="flex items-center justify-between gap-4">
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-50">
              {t.salesTrendTitle}
            </h2>
            <button
              type="button"
              onClick={() => onNavigate('sales')}
              className="text-xs font-medium text-blue-700 dark:text-blue-400 hover:underline cursor-pointer"
            >
              {t.viewAll}
            </button>
          </div>

          <SalesTrendChart data={analytics.dailyTrend} language={language} compact />

          <div className="pt-4 border-t border-slate-200 dark:border-slate-800">
            <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-50 mb-3">
              {t.busiestHoursTitle}
            </h3>
            <PeakHoursHeatmap heatmap={analytics.heatmap} language={language} />
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 shadow-xs flex flex-col justify-between gap-6">
          <div>
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-50 mb-4">
              {t.bestDaysTitle}
            </h2>
            <BestDaysList days={analytics.bestDays} language={language} />
          </div>

          <div className="pt-4 border-t border-slate-200 dark:border-slate-800 space-y-2 text-xs text-slate-600 dark:text-slate-300">
            <div className="flex items-center justify-between">
              <span>Peak hours</span>
              <span className="font-mono font-semibold text-slate-900 dark:text-slate-100">
                {analytics.peakHoursLabel}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span>{t.averageBillLabel}</span>
              <span className="font-mono font-semibold text-slate-900 dark:text-slate-100">
                ₹{analytics.averageBill.toLocaleString('en-IN')}
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* D) STOCK SUMMARY & E) UPCOMING DELIVERIES */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 shadow-xs">
          <div className="flex items-center justify-between gap-4 mb-4">
            <div className="flex items-center gap-2">
              <Package className="w-4 h-4 text-blue-700 dark:text-blue-400" />
              <h2 className="text-base font-semibold text-slate-900 dark:text-slate-50">
                {t.stockSummaryTitle}
              </h2>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('inventory')}
              className="text-xs font-medium text-blue-700 dark:text-blue-400 hover:underline cursor-pointer"
            >
              {t.viewAll}
            </button>
          </div>

          <div className="flex items-center gap-4 text-xs text-slate-600 dark:text-slate-300 pb-3 mb-3 border-b border-slate-200 dark:border-slate-800">
            <span className="font-mono tabular-nums text-red-600 dark:text-red-400 font-semibold">
              {analytics.outOfStockCount} {t.outOfStockLabel}
            </span>
            <span aria-hidden="true">·</span>
            <span className="font-mono tabular-nums text-amber-700 dark:text-amber-400 font-semibold">
              {analytics.lowStockItems.length} {t.lowStockLabel}
            </span>
          </div>

          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {state.inventory
              .filter((item) => item.quantity <= item.reorderLevel)
              .sort((a, b) => a.quantity - b.quantity)
              .slice(0, 5)
              .map((item) => (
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
                          ? 'text-red-600 dark:text-red-400'
                          : 'text-amber-700 dark:text-amber-400'
                      }`}
                    >
                      {item.quantity} {item.unit}
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        onMessageSupplier(
                          item.supplierName,
                          item.name,
                          Math.max(10, item.reorderLevel * 2),
                          item.unit
                        )
                      }
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
                    >
                      <RefreshCw className="w-3 h-3" />
                      <span>{t.actionReorder}</span>
                    </button>
                  </div>
                </div>
              ))}
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 shadow-xs">
          <div className="flex items-center justify-between gap-4 mb-4">
            <div className="flex items-center gap-2">
              <Truck className="w-4 h-4 text-blue-700 dark:text-blue-400" />
              <h2 className="text-base font-semibold text-slate-900 dark:text-slate-50">
                {t.upcomingDeliveriesTitle}
              </h2>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('suppliers')}
              className="text-xs font-medium text-blue-700 dark:text-blue-400 hover:underline cursor-pointer"
            >
              {t.viewAll}
            </button>
          </div>

          {upcomingDeliveries.length === 0 ? (
            <p className="text-sm text-slate-500 dark:text-slate-400 py-4">
              No pending deliveries scheduled.
            </p>
          ) : (
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {upcomingDeliveries.map((del) => {
                const isOverdue = del.expectedDate < new Date().toISOString().slice(0, 10);
                return (
                  <div key={del.id} className="py-2.5 space-y-2">
                    <div className="flex items-center justify-between gap-3">
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <p className="text-sm font-medium text-slate-900 dark:text-slate-100 truncate">
                            {del.itemName} ({del.quantity} {del.unit})
                          </p>
                          {del.autoDraftedByAgent && (
                            <span className="text-[11px] text-blue-700 dark:text-blue-400 font-medium">
                              · {t.autoDraftedLabel}
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-slate-500 dark:text-slate-400 flex flex-wrap items-center gap-1.5 mt-0.5">
                          <Clock className="w-3 h-3 shrink-0" />
                          <span
                            className={
                              isOverdue || del.status === 'Delayed'
                                ? 'text-red-600 dark:text-red-400 font-medium'
                                : ''
                            }
                          >
                            {formatDisplayDate(del.expectedDate, language)}
                            {del.status === 'Delayed'
                              ? ` (${t.delayedLabel}${del.reason ? `: ${del.reason}` : ''})`
                              : isOverdue
                              ? ` (${t.overdueLabel})`
                              : ` · ${del.status}`}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span className="truncate">{del.supplierName}</span>
                          {del.dispatchedInvoice && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span className="font-mono text-emerald-700 dark:text-emerald-400">
                                {del.dispatchedInvoice.invoiceNo}
                              </span>
                            </>
                          )}
                        </p>
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => onOpenOrderChat(del)}
                          title={t.actionOpenChat}
                          className="p-1.5 rounded-md border border-slate-200 dark:border-slate-700 text-blue-700 dark:text-blue-400 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
                        >
                          <MessageSquare className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onMarkDeliveryReceived(del)}
                          className="px-2.5 py-1 rounded-md bg-blue-700 hover:bg-blue-800 text-white text-xs font-medium cursor-pointer"
                        >
                          {t.actionMarkReceived}
                        </button>
                      </div>
                    </div>

                    {del.status === 'Delayed' && del.stockoutRiskDuringDelay && (
                      <div className="rounded-lg bg-red-50/70 dark:bg-red-950/30 border border-red-200 dark:border-red-900 px-3 py-2 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
                        <span className="text-red-700 dark:text-red-300">
                          {del.stockoutRiskDuringDelay.substituteSuggestion}
                        </span>
                        {del.stockoutRiskDuringDelay.alternateSupplierName && onOrderBackupPo && (
                          <button
                            type="button"
                            onClick={() => onOrderBackupPo(del)}
                            className="px-2.5 py-1 rounded bg-red-700 hover:bg-red-800 text-white text-[11px] font-semibold shrink-0 cursor-pointer"
                          >
                            {t.orderBackupPoBtn}
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </section>

      {/* F) AUTONOMOUS AGENTS ACTIVITY & HYPERLOCAL MISSIONS + KHATA CREDIT */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Autonomous Agents Activity Stream */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 shadow-xs space-y-3">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <Bot className="w-4 h-4 text-blue-700 dark:text-blue-400" />
              <h2 className="text-base font-semibold text-slate-900 dark:text-slate-50">
                {t.autonomousAgentsTitle}
              </h2>
            </div>
            <span className="text-xs font-mono text-slate-400 tabular-nums">
              {agentEvents.length} recent
            </span>
          </div>

          {agentEvents.length === 0 ? (
            <p className="text-xs text-slate-500 dark:text-slate-400 py-3">
              Autonomous agents monitor UPI velocity, wholesale bills, and supplier delays in real time.
            </p>
          ) : (
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {agentEvents.map((evt) => (
                <div key={evt.id} className="py-2.5 space-y-0.5">
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="font-semibold text-slate-900 dark:text-slate-100">
                      {evt.title}
                    </span>
                    <span className="font-mono text-[11px] text-blue-700 dark:text-blue-400 shrink-0">
                      {evt.agentName}
                    </span>
                  </div>
                  <p className="text-xs text-slate-500 dark:text-slate-400">{evt.detail}</p>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Growth Missions & Overdue Khata Credit */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 shadow-xs space-y-4">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <Compass className="w-4 h-4 text-blue-700 dark:text-blue-400" />
              <h2 className="text-base font-semibold text-slate-900 dark:text-slate-50">
                {t.growthMissionsTitle}
              </h2>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('assistant')}
              className="text-xs font-medium text-blue-700 dark:text-blue-400 hover:underline cursor-pointer"
            >
              {t.scanNeighborhoodBtn}
            </button>
          </div>

          {growthMissions.length > 0 && (
            <div className="space-y-2">
              {growthMissions.map((m) => (
                <div
                  key={m.id}
                  className="rounded-lg border border-slate-200 dark:border-slate-800 px-3 py-2.5 flex items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-slate-900 dark:text-slate-100 truncate">
                      {m.title}
                    </p>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                      {m.executed ? m.executedSummary || 'Executed' : m.insight}
                    </p>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    {m.promoCard && (
                      <button
                        type="button"
                        onClick={() => setPromoPreview(m)}
                        className="px-2 py-1 rounded border border-slate-200 dark:border-slate-700 text-[11px] font-medium hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
                      >
                        Shelf Talker
                      </button>
                    )}
                    {onExecuteMission && (
                      <button
                        type="button"
                        disabled={Boolean(m.executed)}
                        onClick={() => onExecuteMission(m)}
                        className={`px-2.5 py-1 rounded text-[11px] font-semibold cursor-pointer ${
                          m.executed
                            ? 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-400'
                            : 'bg-blue-700 hover:bg-blue-800 text-white'
                        }`}
                      >
                        {m.executed ? 'Done' : m.actionLabel}
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}

          {khataAccounts.length > 0 && (
            <div className="pt-3 border-t border-slate-100 dark:border-slate-800 space-y-2">
              <p className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                {t.khataRiskTitle}
              </p>
              <div className="divide-y divide-slate-100 dark:divide-slate-800">
                {khataAccounts.map((acc) => (
                  <div key={acc.id} className="py-2 flex items-center justify-between gap-3 text-xs">
                    <div className="min-w-0">
                      <p className="font-medium text-slate-900 dark:text-slate-100 truncate">
                        {acc.customerName} ·{' '}
                        <span className="font-mono tabular-nums font-semibold text-red-600 dark:text-red-400">
                          ₹{acc.balanceDue.toLocaleString('en-IN')}
                        </span>
                      </p>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 font-mono">
                        {acc.daysOverdue}d overdue · {acc.lastPurchaseItem}
                      </p>
                    </div>
                    {onSendKhataReminder && (
                      <button
                        type="button"
                        onClick={() => onSendKhataReminder(acc.id)}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-slate-200 dark:border-slate-700 text-[11px] font-medium text-blue-700 dark:text-blue-400 hover:bg-slate-50 dark:hover:bg-slate-800 shrink-0 cursor-pointer"
                      >
                        <Send className="w-3 h-3" />
                        <span>{acc.reminderSentAt ? 'Resend UPI' : 'Send UPI'}</span>
                      </button>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </section>

      {/* Shelf Talker Promo Preview Modal */}
      {promoPreview && promoPreview.promoCard && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-md rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 shadow-xl space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-blue-700 dark:text-blue-400" />
                <h3 className="text-base font-semibold text-slate-900 dark:text-slate-50">
                  Shelf Talker & WhatsApp Offer
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setPromoPreview(null)}
                className="text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="rounded-xl border-2 border-dashed border-blue-600 p-4 text-center space-y-1.5 bg-blue-50/40 dark:bg-blue-950/20">
              <p className="text-[11px] font-mono uppercase tracking-wide text-blue-700 dark:text-blue-400">
                {promoPreview.promoCard.validHours}
              </p>
              <p className="text-lg font-bold text-slate-900 dark:text-slate-50">
                {promoPreview.promoCard.headline}
              </p>
              <p className="text-sm text-slate-700 dark:text-slate-200">
                {promoPreview.promoCard.offerText}
              </p>
            </div>

            <div className="rounded-lg bg-slate-100 dark:bg-slate-800 p-3 text-xs text-slate-700 dark:text-slate-200">
              {promoPreview.promoCard.whatsappCopy}
            </div>

            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setPromoPreview(null)}
                className="px-3.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-medium cursor-pointer"
              >
                Close
              </button>
              <a
                href={buildWhatsAppLink('', promoPreview.promoCard.whatsappCopy)}
                target="_blank"
                rel="noopener noreferrer"
                className="px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold"
              >
                Share on WhatsApp
              </a>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
