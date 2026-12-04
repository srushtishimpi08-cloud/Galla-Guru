import React, { useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  CheckCircle2,
  Edit3,
  FileText,
  Loader2,
  MinusCircle,
  Plus,
  Search,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { TRANSLATIONS } from '../lib/i18n.ts';
import type { InventoryItem, Language, ShopState, ShopType, UnitType } from '../types/shop.ts';
import { ChaiCupSvg } from './PuneriIllustrations.tsx';

interface InventoryViewProps {
  items: InventoryItem[];
  suppliers: string[];
  language: Language;
  shopId?: string;
  shopType?: ShopType;
  onAddItem: (item: Omit<InventoryItem, 'id' | 'syncVersion' | 'updatedAt'>) => void;
  onUpdateItem: (item: InventoryItem) => void;
  onDeleteItem: (id: string) => void;
  onRecordSale: (item: InventoryItem, qtySold: number) => void;
  onVerifyIncomingStock?: (item: InventoryItem) => void;
  onStateUpdatedFromInvoice?: (nextState: ShopState, summary: string) => void;
}

type StatusFilter = 'all' | 'healthy' | 'low' | 'out';

function fileToBase64Payload(file: File): Promise<{ mimeType: string; data: string }> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = String(reader.result || '');
      const commaIdx = result.indexOf(',');
      const data = commaIdx >= 0 ? result.slice(commaIdx + 1) : result;
      resolve({ mimeType: file.type || 'image/jpeg', data });
    };
    reader.onerror = () => reject(new Error('Failed to read file.'));
    reader.readAsDataURL(file);
  });
}

function isExpiringSoon(expiryDate?: string): boolean {
  if (!expiryDate) return false;
  const expMs = new Date(`${expiryDate.slice(0, 10)}T00:00:00`).getTime();
  if (Number.isNaN(expMs)) return false;
  const days = Math.ceil((expMs - Date.now()) / 86400000);
  return days <= 45;
}

export const InventoryView: React.FC<InventoryViewProps> = ({
  items,
  suppliers,
  language,
  shopId,
  shopType = 'kirana',
  onAddItem,
  onUpdateItem,
  onDeleteItem,
  onRecordSale,
  onVerifyIncomingStock,
  onStateUpdatedFromInvoice,
}) => {
  const t = TRANSLATIONS[language];
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<InventoryItem | null>(null);

  const [name, setName] = useState('');
  const [category, setCategory] = useState('');
  const [quantity, setQuantity] = useState('0');
  const [unit, setUnit] = useState<UnitType>('pcs');
  const [reorderLevel, setReorderLevel] = useState('10');
  const [costPrice, setCostPrice] = useState('0');
  const [sellingPrice, setSellingPrice] = useState('0');
  const [supplierName, setSupplierName] = useState('');
  const [batchNumber, setBatchNumber] = useState('');
  const [expiryDate, setExpiryDate] = useState('');

  // Invoice & Shelf Vision Modal state
  const [scanModalOpen, setScanModalOpen] = useState(false);
  const [scanFiles, setScanFiles] = useState<File[]>([]);
  const [scanning, setScanning] = useState(false);
  const [scanError, setScanError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const categories = useMemo(
    () => Array.from(new Set(items.map((i) => i.category))).sort(),
    [items]
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return items.filter((item) => {
      if (q) {
        const hit =
          item.name.toLowerCase().includes(q) ||
          item.category.toLowerCase().includes(q) ||
          item.supplierName.toLowerCase().includes(q) ||
          (item.batchNumber || '').toLowerCase().includes(q);
        if (!hit) return false;
      }
      if (categoryFilter !== 'all' && item.category !== categoryFilter) return false;
      if (statusFilter === 'out' && item.quantity > 0) return false;
      if (statusFilter === 'low' && (item.quantity <= 0 || item.quantity > item.reorderLevel))
        return false;
      if (statusFilter === 'healthy' && item.quantity <= item.reorderLevel) return false;
      return true;
    });
  }, [items, search, categoryFilter, statusFilter]);

  const openAdd = () => {
    setEditing(null);
    setName('');
    setCategory(categories[0] || 'General');
    setQuantity('10');
    setUnit('pcs');
    setReorderLevel('10');
    setCostPrice('50');
    setSellingPrice('75');
    setSupplierName(suppliers[0] || '');
    setBatchNumber('');
    setExpiryDate('');
    setModalOpen(true);
  };

  const openEdit = (item: InventoryItem) => {
    setEditing(item);
    setName(item.name);
    setCategory(item.category);
    setQuantity(String(item.quantity));
    setUnit(item.unit);
    setReorderLevel(String(item.reorderLevel));
    setCostPrice(String(item.costPrice));
    setSellingPrice(String(item.sellingPrice));
    setSupplierName(item.supplierName);
    setBatchNumber(item.batchNumber || '');
    setExpiryDate(item.expiryDate || '');
    setModalOpen(true);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    const payload = {
      name: name.trim(),
      category: category.trim() || 'General',
      quantity: Math.max(0, Number(quantity) || 0),
      unit,
      reorderLevel: Math.max(0, Number(reorderLevel) || 0),
      costPrice: Math.max(0, Number(costPrice) || 0),
      sellingPrice: Math.max(0, Number(sellingPrice) || 0),
      supplierName: supplierName.trim() || 'Direct',
      batchNumber: batchNumber.trim() || undefined,
      expiryDate: expiryDate.trim() || undefined,
    };
    if (editing) {
      onUpdateItem({
        ...editing,
        ...payload,
        syncVersion: editing.syncVersion + 1,
        updatedAt: new Date().toISOString(),
      });
    } else {
      onAddItem(payload);
    }
    setModalOpen(false);
  };

  const handleRunInvoiceVision = async (e: React.FormEvent) => {
    e.preventDefault();
    if (scanFiles.length === 0 || scanning) return;
    setScanning(true);
    setScanError(null);
    try {
      const encoded = await Promise.all(scanFiles.slice(0, 4).map(fileToBase64Payload));
      const res = await fetch('/api/agents/invoice-vision', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          images: encoded,
          shopType,
          shopId,
          autoApply: Boolean(shopId),
        }),
      });
      const data = (await res.json()) as {
        items?: Array<{ name: string; quantity: number; unit: string }>;
        applied?: boolean;
        updatedState?: ShopState;
        error?: string;
      };
      if (!res.ok) {
        throw new Error(data.error || 'Invoice Vision scan failed.');
      }
      if (data.updatedState && onStateUpdatedFromInvoice) {
        onStateUpdatedFromInvoice(
          data.updatedState,
          `Invoice Vision stocked ${data.items?.length || 0} item(s) into inventory.`
        );
      } else if (data.items && data.items.length > 0) {
        for (const item of data.items) {
          onAddItem({
            name: item.name,
            category: 'Invoice Scan',
            quantity: item.quantity,
            unit: (item.unit as UnitType) || 'pcs',
            reorderLevel: 5,
            costPrice: 0,
            sellingPrice: 0,
            supplierName: suppliers[0] || 'Wholesale Direct',
          });
        }
      }
      setScanFiles([]);
      setScanModalOpen(false);
    } catch (err) {
      setScanError(err instanceof Error ? err.message : 'Unable to parse invoice or shelf photo.');
    } finally {
      setScanning(false);
    }
  };

  const renderStatus = (item: InventoryItem) => {
    if (item.quantity <= 0) {
      return (
        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-red-600 dark:text-red-400">
          <AlertCircle className="w-3.5 h-3.5" />
          <span>{t.outOfStockLabel}</span>
        </span>
      );
    }
    if (item.quantity <= item.reorderLevel) {
      return (
        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-amber-700 dark:text-amber-400">
          <AlertTriangle className="w-3.5 h-3.5" />
          <span>{t.lowStockLabel}</span>
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-700 dark:text-emerald-400">
        <CheckCircle2 className="w-3.5 h-3.5" />
        <span>{t.healthyLabel}</span>
      </span>
    );
  };

  return (
    <div className="space-y-5">
      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 shadow-xs flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 flex-1">
          <div className="relative flex-1 max-w-sm">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={t.searchInventoryPlaceholder}
              className="w-full pl-9 pr-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
          </div>

          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm"
          >
            <option value="all">{t.filterAll}</option>
            {categories.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>

          <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg overflow-x-auto">
            {(['all', 'healthy', 'low', 'out'] as StatusFilter[]).map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => setStatusFilter(st)}
                className={`px-2.5 py-1 text-xs font-medium rounded-md whitespace-nowrap cursor-pointer ${
                  statusFilter === st
                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-50 shadow-xs'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                {st === 'all'
                  ? t.filterAll
                  : st === 'healthy'
                  ? t.healthyLabel
                  : st === 'low'
                  ? t.lowStockLabel
                  : t.outOfStockLabel}
              </button>
            ))}
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0 flex-wrap">
          <button
            type="button"
            onClick={() => {
              setScanError(null);
              setScanFiles([]);
              setScanModalOpen(true);
            }}
            className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-lg border border-blue-200 dark:border-blue-800 bg-blue-50/70 dark:bg-blue-950/40 text-blue-700 dark:text-blue-300 hover:bg-blue-100/70 text-xs font-semibold whitespace-nowrap cursor-pointer min-h-[38px]"
          >
            <FileText className="w-4 h-4" />
            <span>Scan Wholesale Bill (Photo / PDF)</span>
          </button>

          <button
            type="button"
            onClick={openAdd}
            className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg bg-blue-700 hover:bg-blue-800 text-white text-xs font-semibold whitespace-nowrap cursor-pointer min-h-[38px]"
          >
            <Plus className="w-4 h-4" />
            <span>{t.addItemBtn}</span>
          </button>
        </div>
      </section>

      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl shadow-xs overflow-hidden">
        {filtered.length === 0 ? (
          <div className="p-8 text-center space-y-3">
            <ChaiCupSvg className="w-11 h-11 mx-auto text-[#6E141B] dark:text-amber-200" />
            <p className="text-sm text-slate-500 dark:text-slate-400">
              {items.length === 0
                ? 'No stock items added yet. Scan a wholesale bill or add your first item.'
                : 'No inventory items match your filters.'}
            </p>
            <button
              type="button"
              onClick={openAdd}
              className="px-4 py-2 rounded-lg bg-blue-700 text-white text-xs font-semibold cursor-pointer"
            >
              {t.addItemBtn}
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 text-xs text-slate-500 dark:text-slate-400">
                  <th className="py-3 px-4 font-medium">{t.colItem}</th>
                  <th className="py-3 px-4 font-medium">{t.colCategory}</th>
                  <th className="py-3 px-4 font-medium">Batch # & Expiry</th>
                  <th className="py-3 px-4 font-medium text-right">{t.colQuantity}</th>
                  <th className="py-3 px-4 font-medium text-right">{t.colReorder}</th>
                  <th className="py-3 px-4 font-medium text-right">{t.colCost}</th>
                  <th className="py-3 px-4 font-medium text-right">{t.colSelling}</th>
                  <th className="py-3 px-4 font-medium">{t.colSupplier}</th>
                  <th className="py-3 px-4 font-medium">{t.colStatus}</th>
                  <th className="py-3 px-4 font-medium text-right">{t.colActions}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {filtered.map((item) => {
                  const expSoon = isExpiringSoon(item.expiryDate);
                  return (
                    <tr key={item.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/30">
                      <td className="py-3 px-4 font-medium text-slate-900 dark:text-slate-100 whitespace-nowrap">
                        <span>{item.name}</span>
                        {item.size && (
                          <span className="ml-1.5 text-xs font-normal text-slate-500 dark:text-slate-400">
                            ({item.size})
                          </span>
                        )}
                        {(item.incomingQty || 0) > 0 && (
                          <div className="mt-1 flex items-center gap-2 text-[11px] font-mono text-emerald-700 dark:text-emerald-400">
                            <span>
                              +{item.incomingQty} pending ({item.incomingInvoiceRef || 'INV'})
                            </span>
                            {onVerifyIncomingStock && (
                              <button
                                type="button"
                                onClick={() => onVerifyIncomingStock(item)}
                                className="px-2 py-0.5 rounded bg-emerald-700 hover:bg-emerald-800 text-white font-sans font-semibold cursor-pointer"
                              >
                                Stock In
                              </button>
                            )}
                          </div>
                        )}
                      </td>
                      <td className="py-3 px-4 text-slate-600 dark:text-slate-400 whitespace-nowrap">
                        {item.category}
                      </td>
                      <td className="py-3 px-4 font-mono tabular-nums text-xs whitespace-nowrap">
                        {item.batchNumber || item.expiryDate ? (
                          <span
                            className={
                              expSoon
                                ? 'text-amber-700 dark:text-amber-400 font-semibold'
                                : 'text-slate-600 dark:text-slate-300'
                            }
                          >
                            {item.batchNumber || '—'}
                            {item.expiryDate ? ` · Exp ${item.expiryDate}` : ''}
                          </span>
                        ) : (
                          <span className="text-slate-400">—</span>
                        )}
                      </td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums font-semibold text-slate-900 dark:text-slate-100 whitespace-nowrap">
                        {item.quantity} {item.unit}
                      </td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-500 dark:text-slate-400 whitespace-nowrap">
                        {item.reorderLevel} {item.unit}
                      </td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-600 dark:text-slate-300 whitespace-nowrap">
                        ₹{item.costPrice}
                      </td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-900 dark:text-slate-100 whitespace-nowrap">
                        ₹{item.sellingPrice}
                      </td>
                      <td className="py-3 px-4 text-slate-600 dark:text-slate-300 whitespace-nowrap">
                        {item.supplierName}
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap">{renderStatus(item)}</td>
                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            disabled={item.quantity <= 0}
                            onClick={() => onRecordSale(item, 1)}
                            title="Record 1 unit sold"
                            className="inline-flex items-center gap-1 px-2 py-1 rounded-md border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-40 cursor-pointer"
                          >
                            <MinusCircle className="w-3.5 h-3.5" />
                            <span>{t.recordSaleBtn}</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => openEdit(item)}
                            aria-label="Edit item"
                            className="p-1.5 rounded-md text-slate-500 hover:text-blue-700 dark:hover:text-blue-400 cursor-pointer"
                          >
                            <Edit3 className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onDeleteItem(item.id)}
                            aria-label="Delete item"
                            className="p-1.5 rounded-md text-slate-500 hover:text-red-600 cursor-pointer"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Invoice & Shelf Vision Modal */}
      {scanModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <form
            onSubmit={handleRunInvoiceVision}
            className="w-full max-w-md rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 shadow-xl space-y-4"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-semibold text-slate-900 dark:text-slate-50">
                Invoice & Shelf Vision Agent
              </h3>
              <button
                type="button"
                onClick={() => setScanModalOpen(false)}
                className="text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-xs text-slate-600 dark:text-slate-400">
              Upload a wholesale GST invoice (PDF or photo) or shelf snapshot. Gemini extracts SKUs, quantities, batch numbers, expiry dates, and updates live stock automatically.
            </p>

            <div
              onClick={() => fileInputRef.current?.click()}
              className="rounded-xl border-2 border-dashed border-slate-300 dark:border-slate-700 p-6 text-center cursor-pointer hover:border-blue-600 transition-colors"
            >
              <Upload className="w-6 h-6 text-blue-700 dark:text-blue-400 mx-auto mb-2" />
              <p className="text-xs font-medium text-slate-800 dark:text-slate-200">
                {scanFiles.length > 0
                  ? `${scanFiles.length} file(s) selected: ${scanFiles.map((f) => f.name).join(', ')}`
                  : 'Click to upload GST invoice PDF or shelf photo'}
              </p>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*,application/pdf"
                multiple
                onChange={(e) => {
                  const list = Array.from(e.target.files || []);
                  setScanFiles(list);
                }}
                className="hidden"
              />
            </div>

            {scanError && <p className="text-xs text-red-600 dark:text-red-400">{scanError}</p>}

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setScanModalOpen(false)}
                className="px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-medium cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={scanFiles.length === 0 || scanning}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-blue-700 hover:bg-blue-800 text-white text-xs font-semibold disabled:opacity-50 cursor-pointer"
              >
                {scanning && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                <span>{scanning ? 'Extracting SKUs...' : 'Extract & Auto-Stock'}</span>
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Add / Edit Item Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <form
            onSubmit={handleSave}
            className="w-full max-w-lg rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 shadow-xl space-y-4"
          >
            <h3 className="text-lg font-semibold text-slate-900 dark:text-slate-50">
              {editing ? 'Edit item' : t.addItemBtn}
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs text-slate-500 dark:text-slate-400 mb-1">
                  {t.colItem} *
                </label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs text-slate-500 dark:text-slate-400 mb-1">
                  {t.colCategory} *
                </label>
                <input
                  type="text"
                  required
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs text-slate-500 dark:text-slate-400 mb-1">
                  {t.colQuantity}
                </label>
                <input
                  type="number"
                  min={0}
                  step="any"
                  value={quantity}
                  onChange={(e) => setQuantity(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm font-mono"
                />
              </div>
              <div>
                <label className="block text-xs text-slate-500 dark:text-slate-400 mb-1">Unit</label>
                <select
                  value={unit}
                  onChange={(e) => setUnit(e.target.value as UnitType)}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm"
                >
                  {(['kg', 'pcs', 'packet', 'litre', 'box', 'strip'] as UnitType[]).map((u) => (
                    <option key={u} value={u}>
                      {u}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs text-slate-500 dark:text-slate-400 mb-1">
                  {t.colReorder}
                </label>
                <input
                  type="number"
                  min={0}
                  value={reorderLevel}
                  onChange={(e) => setReorderLevel(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm font-mono"
                />
              </div>
              <div>
                <label className="block text-xs text-slate-500 dark:text-slate-400 mb-1">
                  {t.colSupplier}
                </label>
                <input
                  type="text"
                  value={supplierName}
                  onChange={(e) => setSupplierName(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs text-slate-500 dark:text-slate-400 mb-1">
                  {t.colCost}
                </label>
                <input
                  type="number"
                  min={0}
                  value={costPrice}
                  onChange={(e) => setCostPrice(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm font-mono"
                />
              </div>
              <div>
                <label className="block text-xs text-slate-500 dark:text-slate-400 mb-1">
                  {t.colSelling}
                </label>
                <input
                  type="number"
                  min={0}
                  value={sellingPrice}
                  onChange={(e) => setSellingPrice(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm font-mono"
                />
              </div>
              <div>
                <label className="block text-xs text-slate-500 dark:text-slate-400 mb-1">
                  Batch # (optional)
                </label>
                <input
                  type="text"
                  value={batchNumber}
                  onChange={(e) => setBatchNumber(e.target.value)}
                  placeholder="e.g. B-2612"
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm font-mono"
                />
              </div>
              <div>
                <label className="block text-xs text-slate-500 dark:text-slate-400 mb-1">
                  Expiry Date (optional)
                </label>
                <input
                  type="date"
                  value={expiryDate}
                  onChange={(e) => setExpiryDate(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm font-mono"
                />
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-medium cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded-lg bg-blue-700 hover:bg-blue-800 text-white text-xs font-semibold cursor-pointer"
              >
                Save
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
