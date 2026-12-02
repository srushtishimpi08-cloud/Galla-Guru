import React, { useRef, useState } from 'react';
import {
  Database,
  FileSpreadsheet,
  ImageUp,
  Loader2,
  Plus,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { formatDisplayDate, parseCsvTransactions } from '../lib/analytics.ts';
import { TRANSLATIONS } from '../lib/i18n.ts';
import type {
  ExpenseCategory,
  ExpenseEntry,
  Language,
  ShopAnalytics,
  ShopState,
  UpiTransaction,
} from '../types/shop.ts';
import { BestDaysList, PeakHoursHeatmap, SalesTrendChart } from './AnalyticsCharts.tsx';

interface SalesUpiViewProps {
  state: ShopState;
  analytics: ShopAnalytics;
  language: Language;
  onAddTransactions: (txs: UpiTransaction[]) => void;
  onAddExpense: (exp: Omit<ExpenseEntry, 'id'>) => void;
  onDeleteExpense: (id: string) => void;
  onLoadDemoData: () => void;
}

export const SalesUpiView: React.FC<SalesUpiViewProps> = ({
  state,
  analytics,
  language,
  onAddTransactions,
  onAddExpense,
  onDeleteExpense,
  onLoadDemoData,
}) => {
  const t = TRANSLATIONS[language];
  const csvInputRef = useRef<HTMLInputElement | null>(null);
  const docInputRef = useRef<HTMLInputElement | null>(null);

  const [parsingDoc, setParsingDoc] = useState(false);
  const [uploadStatus, setUploadStatus] = useState<string | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);

  const [explaining, setExplaining] = useState(false);
  const [aiExplanation, setAiExplanation] = useState<string | null>(null);

  const [expCategory, setExpCategory] = useState<ExpenseCategory>('Supplier');
  const [expAmount, setExpAmount] = useState('');
  const [expNote, setExpNote] = useState('');
  const [expDate, setExpDate] = useState(new Date().toISOString().slice(0, 10));

  const handleCsvUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadError(null);
    setUploadStatus(null);
    try {
      const text = await file.text();
      const rows = parseCsvTransactions(text);
      if (rows.length === 0) {
        setUploadError('No valid rows found in CSV. Ensure columns include date and amount.');
        return;
      }
      onAddTransactions(rows);
      setUploadStatus(`Imported ${rows.length} transactions from ${file.name}.`);
    } catch {
      setUploadError('Could not read CSV file.');
    } finally {
      e.target.value = '';
    }
  };

  const handleImagePdfUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadError(null);
    setUploadStatus(null);
    setParsingDoc(true);
    try {
      const base64 = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result || ''));
        reader.onerror = () => reject(new Error('File read failed'));
        reader.readAsDataURL(file);
      });

      const res = await fetch('/api/upi/parse-document', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fileBase64: base64,
          mimeType: file.type || 'image/png',
          fileName: file.name,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Failed to parse document');
      }
      const rows = (data.transactions || []) as UpiTransaction[];
      if (rows.length === 0) {
        setUploadError('No UPI payment rows detected in this image/PDF.');
      } else {
        onAddTransactions(rows);
        setUploadStatus(`Extracted ${rows.length} UPI transactions from ${file.name}.`);
      }
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : 'Failed to parse screenshot/PDF.');
    } finally {
      setParsingDoc(false);
      e.target.value = '';
    }
  };

  const handleExplainNumbers = async () => {
    setExplaining(true);
    setUploadError(null);
    try {
      const res = await fetch('/api/upi/explain', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          shopName: state.shop.shopName,
          language,
          analytics: {
            todayEarnings: analytics.todayEarnings,
            thisWeekEarnings: analytics.thisWeekEarnings,
            weekChangePct: analytics.weekChangePct,
            thisMonthRevenue: analytics.thisMonthRevenue,
            totalSales: analytics.totalSales,
            totalExpenses: analytics.totalExpenses,
            estimatedProfit: analytics.estimatedProfit,
            averageBill: analytics.averageBill,
            uniqueCustomers: analytics.uniqueCustomers,
            repeatCustomers: analytics.repeatCustomers,
            peakHoursLabel: analytics.peakHoursLabel,
            peakDayLabel: analytics.peakDayLabel,
          },
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not generate explanation.');
      setAiExplanation(data.explanation);
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : 'Unable to explain numbers right now.');
    } finally {
      setExplaining(false);
    }
  };

  const handleExpenseSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const amt = Number(expAmount);
    if (!Number.isFinite(amt) || amt <= 0) return;
    onAddExpense({
      date: expDate,
      category: expCategory,
      amount: Math.round(amt),
      note: expNote.trim() || expCategory,
    });
    setExpAmount('');
    setExpNote('');
  };

  return (
    <div className="space-y-6">
      {/* Import & Demo Toolbar */}
      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 shadow-xs">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-50">
              {t.uploadUpiTitle}
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Supports PhonePe, Google Pay, Paytm CSV exports, payment screenshots, and bank PDF statements.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <input
              ref={csvInputRef}
              type="file"
              accept=".csv,text/csv"
              onChange={handleCsvUpload}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => csvInputRef.current?.click()}
              className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-medium text-slate-800 dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
            >
              <FileSpreadsheet className="w-4 h-4 text-blue-700 dark:text-blue-400" />
              <span>{t.uploadCsvBtn}</span>
            </button>

            <input
              ref={docInputRef}
              type="file"
              accept="image/png,image/jpeg,image/webp,application/pdf"
              onChange={handleImagePdfUpload}
              className="hidden"
            />
            <button
              type="button"
              disabled={parsingDoc}
              onClick={() => docInputRef.current?.click()}
              className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-medium text-slate-800 dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-50 cursor-pointer"
            >
              {parsingDoc ? (
                <Loader2 className="w-4 h-4 animate-spin text-blue-700" />
              ) : (
                <ImageUp className="w-4 h-4 text-blue-700 dark:text-blue-400" />
              )}
              <span>{t.uploadImagePdfBtn}</span>
            </button>

            <button
              type="button"
              onClick={onLoadDemoData}
              className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg bg-blue-700 hover:bg-blue-800 text-white text-xs font-semibold cursor-pointer"
            >
              <Database className="w-4 h-4" />
              <span>{t.loadDemoDataBtn}</span>
            </button>
          </div>
        </div>

        {parsingDoc && (
          <div className="mt-4 space-y-2 animate-pulse">
            <div className="h-3 w-48 bg-slate-200 dark:bg-slate-800 rounded" />
            <div className="h-3 w-full bg-slate-200 dark:bg-slate-800 rounded" />
          </div>
        )}
        {uploadStatus && (
          <p className="mt-3 text-xs text-emerald-700 dark:text-emerald-400 font-medium">{uploadStatus}</p>
        )}
        {uploadError && (
          <p className="mt-3 text-xs text-red-600 dark:text-red-400 font-medium">{uploadError}</p>
        )}
      </section>

      {/* Deterministic Summary Metrics */}
      <section className="grid grid-cols-2 lg:grid-cols-5 gap-4">
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4">
          <p className="text-xs text-slate-500 dark:text-slate-400">{t.totalSalesLabel}</p>
          <p className="mt-1.5 text-xl font-bold font-mono tabular-nums text-slate-900 dark:text-slate-50">
            ₹{analytics.totalSales.toLocaleString('en-IN')}
          </p>
        </div>
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4">
          <p className="text-xs text-slate-500 dark:text-slate-400">{t.averageBillLabel}</p>
          <p className="mt-1.5 text-xl font-bold font-mono tabular-nums text-slate-900 dark:text-slate-50">
            ₹{analytics.averageBill.toLocaleString('en-IN')}
          </p>
        </div>
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4">
          <p className="text-xs text-slate-500 dark:text-slate-400">{t.repeatCustomersLabel}</p>
          <p className="mt-1.5 text-xl font-bold font-mono tabular-nums text-slate-900 dark:text-slate-50">
            {analytics.repeatCustomers} / {analytics.uniqueCustomers}
          </p>
        </div>
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4">
          <p className="text-xs text-slate-500 dark:text-slate-400">{t.kpiExpenses}</p>
          <p className="mt-1.5 text-xl font-bold font-mono tabular-nums text-slate-900 dark:text-slate-50">
            ₹{analytics.totalExpenses.toLocaleString('en-IN')}
          </p>
        </div>
        <div className="col-span-2 lg:col-span-1 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4">
          <p className="text-xs text-slate-500 dark:text-slate-400">{t.kpiProfit}</p>
          <p
            className={`mt-1.5 text-xl font-bold font-mono tabular-nums ${
              analytics.estimatedProfit >= 0
                ? 'text-emerald-700 dark:text-emerald-400'
                : 'text-red-600 dark:text-red-400'
            }`}
          >
            ₹{analytics.estimatedProfit.toLocaleString('en-IN')}
          </p>
        </div>
      </section>

      {/* AI Explanation Bar */}
      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 shadow-xs space-y-3">
        <div className="flex items-center justify-between gap-4 flex-wrap">
          <div className="text-xs text-slate-600 dark:text-slate-400">
            Peak Day: <strong className="text-slate-900 dark:text-slate-100">{analytics.peakDayLabel}</strong> · Peak
            Hours: <strong className="text-slate-900 dark:text-slate-100 font-mono">{analytics.peakHoursLabel}</strong>
          </div>
          <button
            type="button"
            disabled={explaining}
            onClick={handleExplainNumbers}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg bg-slate-900 dark:bg-blue-700 hover:bg-slate-800 dark:hover:bg-blue-800 text-white text-xs font-medium disabled:opacity-50 cursor-pointer"
          >
            {explaining ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Sparkles className="w-3.5 h-3.5" />}
            <span>{t.explainNumbersBtn}</span>
          </button>
        </div>
        {aiExplanation && (
          <div className="rounded-lg bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 p-4 text-sm text-slate-800 dark:text-slate-200 whitespace-pre-line leading-relaxed">
            {aiExplanation}
          </div>
        )}
      </section>

      {/* Charts & Breakdown */}
      <section className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-6">
          <div>
            <h3 className="text-base font-semibold text-slate-900 dark:text-slate-50 mb-2">
              {t.salesTrendTitle}
            </h3>
            <SalesTrendChart data={analytics.dailyTrend} language={language} />
          </div>
          <div className="pt-4 border-t border-slate-200 dark:border-slate-800">
            <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-50 mb-3">
              {t.busiestHoursTitle}
            </h3>
            <PeakHoursHeatmap heatmap={analytics.heatmap} language={language} />
          </div>
        </div>

        <div className="space-y-6">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5">
            <h3 className="text-base font-semibold text-slate-900 dark:text-slate-50 mb-4">
              {t.bestDaysTitle}
            </h3>
            <BestDaysList days={analytics.bestDays} language={language} />
          </div>

          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5">
            <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-50 mb-3">
              Payment channels
            </h3>
            <div className="space-y-2.5">
              {analytics.upiBreakdown.map((ch) => (
                <div key={ch.app} className="flex items-center justify-between text-xs">
                  <span className="font-medium text-slate-700 dark:text-slate-300">{ch.app}</span>
                  <span className="font-mono tabular-nums text-slate-900 dark:text-slate-100">
                    ₹{ch.amount.toLocaleString('en-IN')} · {ch.count}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Expenses & Profit Ledger */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <form
          onSubmit={handleExpenseSubmit}
          className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-4"
        >
          <h3 className="text-base font-semibold text-slate-900 dark:text-slate-50">
            {t.addExpenseTitle}
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs text-slate-500 dark:text-slate-400 mb-1">
                {t.expenseCategoryLabel}
              </label>
              <select
                value={expCategory}
                onChange={(e) => setExpCategory(e.target.value as ExpenseCategory)}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm"
              >
                {(['Supplier', 'Rent', 'Electricity', 'Staff', 'Transport', 'Other'] as ExpenseCategory[]).map(
                  (cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  )
                )}
              </select>
            </div>
            <div>
              <label className="block text-xs text-slate-500 dark:text-slate-400 mb-1">
                {t.expenseAmountLabel}
              </label>
              <input
                type="number"
                min={1}
                required
                value={expAmount}
                onChange={(e) => setExpAmount(e.target.value)}
                placeholder="1500"
                className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm font-mono tabular-nums"
              />
            </div>
            <div>
              <label className="block text-xs text-slate-500 dark:text-slate-400 mb-1">Date</label>
              <input
                type="date"
                value={expDate}
                onChange={(e) => setExpDate(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm font-mono"
              />
            </div>
          </div>
          <div className="flex gap-3">
            <input
              type="text"
              value={expNote}
              onChange={(e) => setExpNote(e.target.value)}
              placeholder={t.expenseNoteLabel}
              className="flex-1 px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm"
            />
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-blue-700 hover:bg-blue-800 text-white text-xs font-semibold whitespace-nowrap cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>{t.saveExpenseBtn}</span>
            </button>
          </div>
        </form>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5">
          <h3 className="text-base font-semibold text-slate-900 dark:text-slate-50 mb-3">
            Recent expenses
          </h3>
          <div className="max-h-56 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800">
            {state.expenses.slice(0, 12).map((exp) => (
              <div key={exp.id} className="py-2 flex items-center justify-between gap-3 text-xs">
                <div className="min-w-0">
                  <p className="font-medium text-slate-900 dark:text-slate-100 truncate">
                    {exp.note}
                  </p>
                  <p className="text-slate-500 dark:text-slate-400">
                    {exp.category} · {formatDisplayDate(exp.date, language)}
                  </p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <span className="font-mono tabular-nums font-semibold text-slate-900 dark:text-slate-100">
                    ₹{exp.amount.toLocaleString('en-IN')}
                  </span>
                  <button
                    type="button"
                    onClick={() => onDeleteExpense(exp.id)}
                    className="p-1 text-slate-400 hover:text-red-600 cursor-pointer"
                    aria-label="Delete expense"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Recent UPI Transactions Table */}
      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 shadow-xs">
        <h3 className="text-base font-semibold text-slate-900 dark:text-slate-50 mb-4">
          Recent transactions ({state.transactions.length})
        </h3>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 text-xs text-slate-500 dark:text-slate-400">
                <th className="py-2.5 pr-4 font-medium">Date & Time</th>
                <th className="py-2.5 pr-4 font-medium">Customer</th>
                <th className="py-2.5 pr-4 font-medium">Items / Note</th>
                <th className="py-2.5 pr-4 font-medium">App</th>
                <th className="py-2.5 text-right font-medium">Amount</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {state.transactions.slice(0, 25).map((tx) => {
                const dt = new Date(tx.timestamp);
                return (
                  <tr key={tx.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                    <td className="py-2.5 pr-4 text-xs font-mono tabular-nums text-slate-600 dark:text-slate-400 whitespace-nowrap">
                      {Number.isNaN(dt.getTime())
                        ? tx.timestamp
                        : `${formatDisplayDate(tx.timestamp, language)} · ${dt.toLocaleTimeString('en-IN', {
                            hour: '2-digit',
                            minute: '2-digit',
                          })}`}
                    </td>
                    <td className="py-2.5 pr-4 text-slate-900 dark:text-slate-100 whitespace-nowrap">
                      {tx.customerName}
                    </td>
                    <td className="py-2.5 pr-4 text-slate-600 dark:text-slate-300 max-w-xs truncate">
                      {tx.itemSummary}
                    </td>
                    <td className="py-2.5 pr-4 text-xs text-slate-600 dark:text-slate-400">
                      {tx.upiApp}
                    </td>
                    <td className="py-2.5 text-right font-mono tabular-nums font-semibold text-slate-900 dark:text-slate-100 whitespace-nowrap">
                      ₹{tx.amount.toLocaleString('en-IN')}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
};
