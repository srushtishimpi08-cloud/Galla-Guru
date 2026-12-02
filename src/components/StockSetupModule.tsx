import React, { useRef, useState } from 'react';
import {
  AlertTriangle,
  Camera,
  Check,
  ClipboardList,
  FileText,
  Loader2,
  Mic,
  MicOff,
  Plus,
  Sparkles,
  Trash2,
  Upload,
} from 'lucide-react';
import { STARTER_ITEMS_BY_SHOP_TYPE, starterToDraftItem } from '../lib/demoSeed.ts';
import { TRANSLATIONS } from '../lib/i18n.ts';
import type {
  Language,
  ParsedStockDraftItem,
  ShopType,
  UnitType,
} from '../types/shop.ts';

interface StockSetupModuleProps {
  shopType: ShopType;
  language: Language;
  draftItems: ParsedStockDraftItem[];
  supplierNames?: string[];
  onChangeItems: (items: ParsedStockDraftItem[]) => void;
}

interface BrowserSpeechRecognition {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  continuous?: boolean;
  start: () => void;
  stop: () => void;
  onresult: ((ev: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onerror: ((ev: { error: string }) => void) | null;
  onend: (() => void) | null;
}

type ActiveInputTab = 'voice' | 'photo' | 'manual';

export const StockSetupModule: React.FC<StockSetupModuleProps> = ({
  shopType,
  language,
  draftItems,
  supplierNames = [],
  onChangeItems,
}) => {
  const t = TRANSLATIONS[language];
  const [activeTab, setActiveTab] = useState<ActiveInputTab>('voice');

  // Voice state
  const [listening, setListening] = useState(false);
  const [transcript, setTranscript] = useState('');
  const [voiceLoading, setVoiceLoading] = useState(false);
  const [voiceError, setVoiceError] = useState<string | null>(null);
  const recognitionRef = useRef<BrowserSpeechRecognition | null>(null);

  // Photo state
  const [selectedPhotos, setSelectedPhotos] = useState<
    Array<{ name: string; base64: string; mimeType: string }>
  >([]);
  const [photoLoading, setPhotoLoading] = useState(false);
  const [photoError, setPhotoError] = useState<string | null>(null);
  const [hasPhotoEstimates, setHasPhotoEstimates] = useState(() =>
    draftItems.some((i) => i.isEstimate)
  );
  const photoInputRef = useRef<HTMLInputElement | null>(null);

  const starterItems = STARTER_ITEMS_BY_SHOP_TYPE[shopType] || STARTER_ITEMS_BY_SHOP_TYPE.kirana;

  const isStarterChecked = (name: string) =>
    draftItems.some((i) => i.name.toLowerCase() === name.toLowerCase());

  const toggleStarterItem = (starter: (typeof starterItems)[number]) => {
    const exists = isStarterChecked(starter.name);
    if (exists) {
      onChangeItems(draftItems.filter((i) => i.name.toLowerCase() !== starter.name.toLowerCase()));
    } else {
      onChangeItems([...draftItems, starterToDraftItem(starter, supplierNames[0] || '')]);
    }
  };

  const mergeNewDraftItems = (incoming: ParsedStockDraftItem[], fromPhoto = false) => {
    const next = [...draftItems];
    for (const item of incoming) {
      const existingIdx = next.findIndex(
        (d) =>
          d.name.toLowerCase() === item.name.toLowerCase() &&
          (d.size || '') === (item.size || '')
      );
      if (existingIdx >= 0) {
        next[existingIdx] = {
          ...next[existingIdx],
          quantity: item.quantity,
          unit: item.unit,
          size: item.size || next[existingIdx].size,
          batchNumber: item.batchNumber || next[existingIdx].batchNumber,
          expiryDate: item.expiryDate || next[existingIdx].expiryDate,
          supplierName: item.supplierName || next[existingIdx].supplierName,
          costPrice: item.costPrice || next[existingIdx].costPrice,
          sellingPrice: item.sellingPrice || next[existingIdx].sellingPrice,
          reorderLevel: item.reorderLevel || next[existingIdx].reorderLevel,
          isEstimate: fromPhoto || next[existingIdx].isEstimate,
          confidenceNote: item.confidenceNote || next[existingIdx].confidenceNote,
        };
      } else {
        next.push(item);
      }
    }
    if (fromPhoto) setHasPhotoEstimates(true);
    onChangeItems(next);
  };

  const handleToggleMic = () => {
    setVoiceError(null);
    if (listening && recognitionRef.current) {
      recognitionRef.current.stop();
      setListening(false);
      return;
    }

    const win = window as unknown as {
      SpeechRecognition?: new () => BrowserSpeechRecognition;
      webkitSpeechRecognition?: new () => BrowserSpeechRecognition;
    };
    const SpeechRec = win.SpeechRecognition || win.webkitSpeechRecognition;

    if (!SpeechRec) {
      setVoiceError(
        'Live microphone speech-to-text works best in Chrome or Edge. You can also type or paste what you sell below.'
      );
      return;
    }

    try {
      const rec = new SpeechRec();
      rec.lang = language === 'hi' ? 'hi-IN' : language === 'mr' ? 'mr-IN' : 'en-IN';
      rec.interimResults = false;
      rec.maxAlternatives = 1;

      rec.onresult = (ev) => {
        const spoken = ev.results?.[0]?.[0]?.transcript || '';
        setListening(false);
        if (spoken.trim()) {
          setTranscript((prev) => (prev.trim() ? `${prev.trim()}, ${spoken.trim()}` : spoken.trim()));
        }
      };

      rec.onerror = (ev) => {
        setListening(false);
        if (ev.error === 'not-allowed' || ev.error === 'service-not-allowed') {
          setVoiceError(
            'Microphone access was denied. Please allow mic permission in your browser or type your stock list below.'
          );
        } else {
          setVoiceError('Could not catch speech clearly. Please speak again or type in the box below.');
        }
      };

      rec.onend = () => setListening(false);

      recognitionRef.current = rec;
      setListening(true);
      rec.start();
    } catch {
      setListening(false);
      setVoiceError('Could not start microphone. You can type your stock list below.');
    }
  };

  const handleParseTranscript = async () => {
    const clean = transcript.trim();
    if (!clean) return;
    setVoiceLoading(true);
    setVoiceError(null);
    try {
      const res = await fetch('/api/stock/parse-speech', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ transcript: clean, shopType, language }),
      });
      const data = (await res.json()) as { items?: ParsedStockDraftItem[]; error?: string };
      if (!res.ok) {
        throw new Error(data.error || 'Could not parse spoken stock.');
      }
      if (!data.items || data.items.length === 0) {
        setVoiceError('No products detected. Try mentioning item names with quantities like "20 kg wheat, 30 soap".');
      } else {
        mergeNewDraftItems(data.items, false);
        setTranscript('');
      }
    } catch (err) {
      setVoiceError(
        err instanceof Error ? err.message : 'Unable to parse right now. Check connection or use Manual Add.'
      );
    } finally {
      setVoiceLoading(false);
    }
  };

  const handlePhotoFilesSelected = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    setPhotoError(null);

    const allowed = ['image/png', 'image/jpeg', 'image/webp', 'application/pdf'];
    const loaded: Array<{ name: string; base64: string; mimeType: string }> = [];

    for (const file of Array.from(files).slice(0, 5)) {
      if (!allowed.includes(file.type)) {
        setPhotoError('Please select PNG, JPG, WebP images or PDF wholesale bills.');
        continue;
      }
      const base64 = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result || ''));
        reader.onerror = () => reject(new Error('Failed to read file'));
        reader.readAsDataURL(file);
      });
      loaded.push({ name: file.name, base64, mimeType: file.type });
    }

    if (loaded.length > 0) {
      setSelectedPhotos((prev) => [...prev, ...loaded].slice(0, 5));
    }
  };

  const handleAnalyzePhotos = async () => {
    if (selectedPhotos.length === 0) return;
    setPhotoLoading(true);
    setPhotoError(null);
    try {
      const res = await fetch('/api/agents/invoice-vision', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          images: selectedPhotos.map((p) => ({ base64: p.base64, mimeType: p.mimeType })),
          shopType,
        }),
      });
      const data = (await res.json()) as { items?: ParsedStockDraftItem[]; error?: string };
      if (!res.ok) {
        throw new Error(data.error || 'Could not read photo or PDF.');
      }
      if (!data.items || data.items.length === 0) {
        setPhotoError('No clear items spotted in this document. Please try a brighter photo or Manual Add.');
      } else {
        mergeNewDraftItems(data.items, true);
      }
    } catch (err) {
      setPhotoError(
        err instanceof Error ? err.message : 'Unreadable file. Try a clearer image/PDF or add manually.'
      );
    } finally {
      setPhotoLoading(false);
    }
  };

  const handleAddBlankRow = () => {
    const blank: ParsedStockDraftItem = {
      id: `manual_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      name: '',
      category: shopType === 'clothing' ? 'Apparel' : 'General',
      quantity: 10,
      unit: shopType === 'clothing' ? 'pcs' : 'kg',
      size: shopType === 'clothing' ? 'M' : undefined,
      reorderLevel: 3,
      costPrice: 0,
      sellingPrice: 0,
      supplierName: supplierNames[0] || '',
    };
    onChangeItems([...draftItems, blank]);
  };

  const updateRow = (id: string, patch: Partial<ParsedStockDraftItem>) => {
    onChangeItems(
      draftItems.map((item) => {
        if (item.id !== id) return item;
        const updated = { ...item, ...patch };
        if (patch.quantity !== undefined && patch.reorderLevel === undefined) {
          // Keep user reorder if already customized, otherwise keep within sensible bounds
          updated.reorderLevel = item.reorderLevel;
        }
        return updated;
      })
    );
  };

  const removeRow = (id: string) => {
    onChangeItems(draftItems.filter((item) => item.id !== id));
  };

  const voiceExample =
    shopType === 'clothing'
      ? 'jeans 30 pieces size 32 at 800, trousers 20 pieces at 600, cotton kurtas 15 pieces size L'
      : '20 kg wheat, 15 kg rice, 30 soap, 12 shampoo, 40 biscuit packets, 10 tea';

  return (
    <div className="space-y-5">
      {/* Three Equally Prominent Options */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <button
          type="button"
          onClick={() => setActiveTab('voice')}
          className={`flex flex-col items-start gap-2 p-4 rounded-xl border text-left transition-all cursor-pointer ${
            activeTab === 'voice'
              ? 'border-blue-700 bg-blue-50/70 dark:bg-blue-950/40 ring-1 ring-blue-700'
              : 'border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/60'
          }`}
        >
          <span className="w-9 h-9 rounded-lg bg-blue-700 text-white flex items-center justify-center">
            <Mic className="w-5 h-5" />
          </span>
          <div>
            <p className="text-sm font-semibold text-slate-900 dark:text-slate-50">
              {t.voiceSetupTitle}
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              EN · Hinglish · हिंदी · मराठी
            </p>
          </div>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('photo')}
          className={`flex flex-col items-start gap-2 p-4 rounded-xl border text-left transition-all cursor-pointer ${
            activeTab === 'photo'
              ? 'border-blue-700 bg-blue-50/70 dark:bg-blue-950/40 ring-1 ring-blue-700'
              : 'border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/60'
          }`}
        >
          <span className="w-9 h-9 rounded-lg bg-blue-700 text-white flex items-center justify-center">
            <Camera className="w-5 h-5" />
          </span>
          <div>
            <p className="text-sm font-semibold text-slate-900 dark:text-slate-50">
              {t.photoSetupTitle}
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Shelf photos or GST bill PDFs
            </p>
          </div>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('manual')}
          className={`flex flex-col items-start gap-2 p-4 rounded-xl border text-left transition-all cursor-pointer ${
            activeTab === 'manual'
              ? 'border-blue-700 bg-blue-50/70 dark:bg-blue-950/40 ring-1 ring-blue-700'
              : 'border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/60'
          }`}
        >
          <span className="w-9 h-9 rounded-lg bg-blue-700 text-white flex items-center justify-center">
            <ClipboardList className="w-5 h-5" />
          </span>
          <div>
            <p className="text-sm font-semibold text-slate-900 dark:text-slate-50">
              {t.manualSetupTitle}
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Starter checklist & quick table
            </p>
          </div>
        </button>
      </div>

      {/* a) VOICE PANEL */}
      {activeTab === 'voice' && (
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-800/30 p-4 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center gap-4">
            <button
              type="button"
              onClick={handleToggleMic}
              className={`w-16 h-16 rounded-2xl flex items-center justify-center shrink-0 transition-colors cursor-pointer ${
                listening
                  ? 'bg-red-600 text-white'
                  : 'bg-blue-700 hover:bg-blue-800 text-white shadow-sm'
              }`}
              aria-label={t.speakPrompt}
            >
              {listening ? <MicOff className="w-7 h-7" /> : <Mic className="w-7 h-7" />}
            </button>
            <div className="space-y-1">
              <p className="text-sm font-semibold text-slate-900 dark:text-slate-50">
                {listening ? t.listeningLabel : t.voiceSetupPrompt}
              </p>
              <p className="text-xs text-slate-600 dark:text-slate-400">
                Speak in English, Hindi, Marathi, or mixed. Example:{' '}
                <button
                  type="button"
                  onClick={() => setTranscript(voiceExample)}
                  className="text-blue-700 dark:text-blue-400 underline cursor-pointer text-left"
                >
                  "{voiceExample}"
                </button>
              </p>
            </div>
          </div>

          {voiceError && (
            <div className="rounded-lg bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-900 px-3 py-2 text-xs text-amber-800 dark:text-amber-300">
              {voiceError}
            </div>
          )}

          <div className="space-y-2">
            <textarea
              rows={2}
              value={transcript}
              onChange={(e) => setTranscript(e.target.value)}
              placeholder={`Speak or type here: "${voiceExample}"`}
              className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
            <div className="flex justify-end">
              <button
                type="button"
                disabled={voiceLoading || !transcript.trim()}
                onClick={() => void handleParseTranscript()}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-blue-700 hover:bg-blue-800 text-white text-xs font-semibold disabled:opacity-50 cursor-pointer"
              >
                {voiceLoading ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Sparkles className="w-4 h-4" />
                )}
                <span>{voiceLoading ? 'Parsing items...' : 'Extract stock items'}</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* b) PHOTO PANEL */}
      {activeTab === 'photo' && (
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-800/30 p-4 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <p className="text-sm font-semibold text-slate-900 dark:text-slate-50">
                {t.photoSetupTitle}
              </p>
              <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">
                {t.photoSetupHint}
              </p>
            </div>

            <input
              ref={photoInputRef}
              type="file"
              accept="image/png,image/jpeg,image/webp,application/pdf"
              multiple
              className="hidden"
              onChange={(e) => void handlePhotoFilesSelected(e.target.files)}
            />
            <button
              type="button"
              onClick={() => photoInputRef.current?.click()}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-semibold text-slate-800 dark:text-slate-100 hover:bg-slate-50 cursor-pointer shrink-0"
            >
              <Upload className="w-4 h-4 text-blue-700 dark:text-blue-400" />
              <span>Select photos / bill PDF (up to 5)</span>
            </button>
          </div>

          <div className="rounded-lg bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-900 px-3 py-2 flex items-center gap-2 text-xs text-amber-800 dark:text-amber-300">
            <AlertTriangle className="w-4 h-4 shrink-0" />
            <span>{t.photoEstimateBanner}</span>
          </div>

          {photoError && (
            <p className="text-xs text-red-600 dark:text-red-400">{photoError}</p>
          )}

          {selectedPhotos.length > 0 && (
            <div className="space-y-3">
              <div className="flex flex-wrap gap-2">
                {selectedPhotos.map((p, idx) => (
                  <div
                    key={`${p.name}_${idx}`}
                    className="relative w-24 h-20 rounded-lg overflow-hidden border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 flex items-center justify-center"
                  >
                    {p.mimeType === 'application/pdf' ? (
                      <div className="p-2 text-center">
                        <FileText className="w-6 h-6 text-blue-700 dark:text-blue-400 mx-auto" />
                        <span className="block text-[10px] font-medium text-slate-600 dark:text-slate-300 truncate max-w-[78px] mt-1">
                          {p.name}
                        </span>
                      </div>
                    ) : (
                      <img
                        src={p.base64}
                        alt={p.name}
                        className="w-full h-full object-cover"
                      />
                    )}
                    <button
                      type="button"
                      onClick={() =>
                        setSelectedPhotos((prev) => prev.filter((_, i) => i !== idx))
                      }
                      aria-label="Remove file"
                      className="absolute top-1 right-1 w-5 h-5 rounded-full bg-slate-900/75 text-white text-xs flex items-center justify-center cursor-pointer"
                    >
                      ×
                    </button>
                  </div>
                ))}
              </div>
              <div className="flex justify-end">
                <button
                  type="button"
                  disabled={photoLoading}
                  onClick={() => void handleAnalyzePhotos()}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-blue-700 hover:bg-blue-800 text-white text-xs font-semibold disabled:opacity-50 cursor-pointer"
                >
                  {photoLoading ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Sparkles className="w-4 h-4" />
                  )}
                  <span>
                    {photoLoading ? 'Extracting SKUs & Batch #...' : `Run Invoice Vision (${selectedPhotos.length} file${selectedPhotos.length > 1 ? 's' : ''})`}
                  </span>
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* c) MANUAL / STARTER CHECKLIST */}
      {activeTab === 'manual' && (
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-800/30 p-4 space-y-3">
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <p className="text-xs font-medium text-slate-700 dark:text-slate-300">
              {t.starterChecklistLabel}
            </p>
            <button
              type="button"
              onClick={() => {
                const toAdd = starterItems
                  .filter((s) => !isStarterChecked(s.name))
                  .map((s) => starterToDraftItem(s, supplierNames[0] || ''));
                if (toAdd.length > 0) {
                  onChangeItems([...draftItems, ...toAdd]);
                }
              }}
              className="text-xs font-medium text-blue-700 dark:text-blue-400 hover:underline cursor-pointer"
            >
              Select all starter items
            </button>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
            {starterItems.map((starter) => {
              const checked = isStarterChecked(starter.name);
              return (
                <button
                  key={starter.name}
                  type="button"
                  onClick={() => toggleStarterItem(starter)}
                  className={`flex items-center gap-2 px-3 py-2 rounded-lg border text-xs font-medium text-left transition-colors cursor-pointer ${
                    checked
                      ? 'border-blue-700 bg-blue-50 dark:bg-blue-950/40 text-blue-800 dark:text-blue-200'
                      : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 hover:bg-slate-50'
                  }`}
                >
                  <span
                    className={`w-4 h-4 rounded border flex items-center justify-center shrink-0 ${
                      checked
                        ? 'bg-blue-700 border-blue-700 text-white'
                        : 'border-slate-300 dark:border-slate-600'
                    }`}
                  >
                    {checked && <Check className="w-3 h-3" />}
                  </span>
                  <span className="truncate">{starter.name}</span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* EDITABLE CONFIRMATION TABLE */}
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden">
        <div className="px-4 py-3 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3 flex-wrap">
          <div>
            <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-50">
              Stock confirmation list ({draftItems.length} item{draftItems.length === 1 ? '' : 's'})
            </h3>
            {hasPhotoEstimates && (
              <p className="text-xs text-amber-700 dark:text-amber-400 mt-0.5">
                {t.photoEstimateBanner}
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={handleAddBlankRow}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add row</span>
          </button>
        </div>

        {draftItems.length === 0 ? (
          <div className="p-6 text-center text-xs text-slate-500 dark:text-slate-400">
            No items added yet. Speak your stock, upload a shelf photo, pick starter items, or click "Add row".
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/50 text-slate-500 dark:text-slate-400">
                  <th className="py-2 px-3 font-medium">Item *</th>
                  <th className="py-2 px-2 font-medium">Category</th>
                  <th className="py-2 px-2 font-medium w-20">Qty</th>
                  <th className="py-2 px-2 font-medium w-24">Unit</th>
                  {shopType === 'clothing' && <th className="py-2 px-2 font-medium w-20">Size</th>}
                  <th className="py-2 px-2 font-medium w-20">Sell (₹)</th>
                  <th className="py-2 px-2 font-medium w-20">Reorder</th>
                  <th className="py-2 px-2 font-medium w-24">Batch #</th>
                  <th className="py-2 px-2 font-medium w-28">Expiry</th>
                  <th className="py-2 px-2 font-medium">Supplier</th>
                  <th className="py-2 px-2 font-medium w-10" />
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {draftItems.map((item) => (
                  <tr key={item.id}>
                    <td className="py-2 px-3">
                      <input
                        type="text"
                        value={item.name}
                        onChange={(e) => updateRow(item.id, { name: e.target.value })}
                        placeholder="Item name"
                        className="w-full min-w-[120px] px-2 py-1.5 rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs"
                      />
                      {item.isEstimate && (
                        <span className="block text-[10px] text-amber-700 dark:text-amber-400 mt-0.5">
                          Estimated — verify count
                        </span>
                      )}
                    </td>
                    <td className="py-2 px-2">
                      <input
                        type="text"
                        value={item.category}
                        onChange={(e) => updateRow(item.id, { category: e.target.value })}
                        className="w-full min-w-[85px] px-2 py-1.5 rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs"
                      />
                    </td>
                    <td className="py-2 px-2">
                      <input
                        type="number"
                        min={0}
                        step="any"
                        value={item.quantity}
                        onChange={(e) =>
                          updateRow(item.id, { quantity: Math.max(0, Number(e.target.value) || 0) })
                        }
                        className="w-20 px-2 py-1.5 rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-mono"
                      />
                    </td>
                    <td className="py-2 px-2">
                      <select
                        value={item.unit}
                        onChange={(e) => updateRow(item.id, { unit: e.target.value as UnitType })}
                        className="w-24 px-2 py-1.5 rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs"
                      >
                        {(['kg', 'pcs', 'packet', 'litre', 'box', 'strip'] as UnitType[]).map((u) => (
                          <option key={u} value={u}>
                            {u}
                          </option>
                        ))}
                      </select>
                    </td>
                    {shopType === 'clothing' && (
                      <td className="py-2 px-2">
                        <input
                          type="text"
                          value={item.size || ''}
                          onChange={(e) => updateRow(item.id, { size: e.target.value })}
                          placeholder="M / 32"
                          className="w-20 px-2 py-1.5 rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs"
                        />
                      </td>
                    )}
                    <td className="py-2 px-2">
                      <input
                        type="number"
                        min={0}
                        value={item.sellingPrice}
                        onChange={(e) =>
                          updateRow(item.id, {
                            sellingPrice: Math.max(0, Number(e.target.value) || 0),
                          })
                        }
                        className="w-20 px-2 py-1.5 rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-mono"
                      />
                    </td>
                    <td className="py-2 px-2">
                      <input
                        type="number"
                        min={0}
                        value={item.reorderLevel}
                        onChange={(e) =>
                          updateRow(item.id, {
                            reorderLevel: Math.max(0, Number(e.target.value) || 0),
                          })
                        }
                        className="w-20 px-2 py-1.5 rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-mono"
                      />
                    </td>
                    <td className="py-2 px-2">
                      <input
                        type="text"
                        value={item.batchNumber || ''}
                        onChange={(e) => updateRow(item.id, { batchNumber: e.target.value })}
                        placeholder="Batch"
                        className="w-24 px-2 py-1.5 rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-mono"
                      />
                    </td>
                    <td className="py-2 px-2">
                      <input
                        type="text"
                        value={item.expiryDate || ''}
                        onChange={(e) => updateRow(item.id, { expiryDate: e.target.value })}
                        placeholder="YYYY-MM-DD"
                        className="w-28 px-2 py-1.5 rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-mono"
                      />
                    </td>
                    <td className="py-2 px-2">
                      <input
                        type="text"
                        value={item.supplierName}
                        onChange={(e) => updateRow(item.id, { supplierName: e.target.value })}
                        placeholder="Optional"
                        className="w-full min-w-[100px] px-2 py-1.5 rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs"
                      />
                    </td>
                    <td className="py-2 px-2 text-right">
                      <button
                        type="button"
                        onClick={() => removeRow(item.id)}
                        aria-label="Remove item"
                        className="p-1 text-slate-400 hover:text-red-600 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};
