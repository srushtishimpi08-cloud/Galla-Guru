import React, { useMemo, useRef, useState } from 'react';
import {
  Bell,
  BookOpen,
  Calendar,
  CalendarPlus,
  Check,
  Clock,
  Loader2,
  Mic,
  MicOff,
  PackageCheck,
  Phone,
  Sparkles,
  Trash2,
  Truck,
} from 'lucide-react';
import {
  addOneDayIso,
  buildGoogleCalendarUrl,
  formatDisplayDate,
  getEffectiveNoteDate,
  getIstTodayKey,
  getNoteReminderStatus,
} from '../lib/analytics.ts';
import { TRANSLATIONS } from '../lib/i18n.ts';
import {
  isNotificationSupported,
  requestAlertPermission,
} from '../lib/notifications.ts';
import type { StoreThemeTokens } from '../lib/themes.ts';
import type {
  InventoryItem,
  Language,
  NoteType,
  ShopNote,
  Supplier,
} from '../types/shop.ts';

interface NotebookViewProps {
  notes: ShopNote[];
  suppliers: Supplier[];
  inventory: InventoryItem[];
  language: Language;
  storeTheme: StoreThemeTokens;
  onSaveNote: (
    note: Omit<ShopNote, 'id' | 'createdAt' | 'updatedAt'> & { id?: string }
  ) => void;
  onToggleNoteDone: (noteId: string) => void;
  onSnoozeNote: (noteId: string) => void;
  onDeleteNote: (noteId: string) => void;
  onMarkDeliveryNoteReceived: (note: ShopNote) => void;
}

interface SpeechRecognitionInstance {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  start: () => void;
  stop: () => void;
  onresult: ((ev: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onerror: ((ev: { error?: string }) => void) | null;
  onend: (() => void) | null;
}

interface DraftConfirmation {
  rawText: string;
  title: string;
  type: NoteType;
  supplierId: string;
  supplierName: string;
  itemName: string;
  date: string;
  time: string;
  reminderTime: string;
  dayBeforeHeadsUp: boolean;
}

const NOTE_TYPE_LABELS: Record<NoteType, string> = {
  delivery: 'Delivery',
  payment: 'Payment',
  order: 'Order',
  general: 'General',
};

export const NotebookView: React.FC<NotebookViewProps> = ({
  notes,
  suppliers,
  inventory,
  language,
  storeTheme,
  onSaveNote,
  onToggleNoteDone,
  onSnoozeNote,
  onDeleteNote,
  onMarkDeliveryNoteReceived,
}) => {
  const t = TRANSLATIONS[language];
  const todayKey = getIstTodayKey();

  const [rawText, setRawText] = useState('');
  const [parsing, setParsing] = useState(false);
  const [parseError, setParseError] = useState<string | null>(null);
  const [draft, setDraft] = useState<DraftConfirmation | null>(null);
  const [editingDateForId, setEditingDateForId] = useState<string | null>(null);
  const [inlineDateVal, setInlineDateVal] = useState(todayKey);

  // Voice input state
  const [listening, setListening] = useState(false);
  const [voiceError, setVoiceError] = useState<string | null>(null);
  const recognitionRef = useRef<SpeechRecognitionInstance | null>(null);

  // Browser notification state
  const notifSupported = isNotificationSupported();
  const [notifPermission, setNotifPermission] = useState<string>(() =>
    notifSupported ? Notification.permission : 'unsupported'
  );

  const supplierByIdOrName = useMemo(() => {
    const map = new Map<string, Supplier>();
    for (const s of suppliers) {
      map.set(s.id, s);
      map.set(s.name.toLowerCase(), s);
    }
    return map;
  }, [suppliers]);

  const handleToggleVoice = () => {
    setVoiceError(null);
    if (listening && recognitionRef.current) {
      recognitionRef.current.stop();
      setListening(false);
      return;
    }

    const w = window as unknown as {
      SpeechRecognition?: new () => SpeechRecognitionInstance;
      webkitSpeechRecognition?: new () => SpeechRecognitionInstance;
    };
    const SpeechRec = w.SpeechRecognition || w.webkitSpeechRecognition;
    if (!SpeechRec) {
      setVoiceError('Voice dictation is not supported in this browser. Please type your note.');
      return;
    }

    try {
      const rec = new SpeechRec();
      rec.lang = language === 'mr' ? 'mr-IN' : language === 'hi' ? 'hi-IN' : 'en-IN';
      rec.interimResults = false;
      rec.maxAlternatives = 1;
      rec.onresult = (ev) => {
        const spoken = ev.results?.[0]?.[0]?.transcript || '';
        if (spoken) {
          setRawText((prev) => (prev.trim() ? `${prev.trim()} ${spoken}` : spoken));
        }
      };
      rec.onerror = (ev) => {
        setListening(false);
        if (ev?.error === 'not-allowed' || ev?.error === 'service-not-allowed') {
          setVoiceError('Microphone permission denied. Enable mic access in browser settings or type below.');
        } else {
          setVoiceError('Could not capture voice cleanly. Please try again or type your note.');
        }
      };
      rec.onend = () => {
        setListening(false);
      };
      recognitionRef.current = rec;
      setListening(true);
      rec.start();
    } catch {
      setListening(false);
      setVoiceError('Voice input could not start. Please type your note.');
    }
  };

  const handleParseNote = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const text = rawText.trim();
    if (!text) return;

    setParsing(true);
    setParseError(null);

    try {
      const res = await fetch('/api/notes/parse', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          text,
          suppliers: suppliers.map((s) => ({ id: s.id, name: s.name })),
          inventoryItems: inventory.map((i) => i.name),
          language,
        }),
      });
      const data = (await res.json()) as {
        note?: {
          title: string;
          type: NoteType;
          supplierId?: string;
          supplierName?: string;
          itemName?: string;
          date?: string;
          time?: string;
          reminderTime?: string;
          dayBeforeHeadsUp?: boolean;
        };
        error?: string;
      };

      if (!res.ok || !data.note) {
        throw new Error(data.error || 'Could not extract structured reminder.');
      }

      const matchedSup =
        (data.note.supplierId && supplierByIdOrName.get(data.note.supplierId)) ||
        (data.note.supplierName && supplierByIdOrName.get(data.note.supplierName.toLowerCase())) ||
        undefined;

      setDraft({
        rawText: text,
        title: data.note.title || text.slice(0, 80),
        type: data.note.type || 'general',
        supplierId: matchedSup?.id || data.note.supplierId || '',
        supplierName: matchedSup?.name || data.note.supplierName || '',
        itemName: data.note.itemName || '',
        date: data.note.date || '',
        time: data.note.time || '',
        reminderTime: data.note.reminderTime || '09:00',
        dayBeforeHeadsUp:
          data.note.dayBeforeHeadsUp ?? data.note.type === 'delivery',
      });
    } catch (err) {
      setParseError(
        err instanceof Error
          ? err.message
          : 'Auto-parse unavailable right now. Review & save manually below.'
      );
      setDraft({
        rawText: text,
        title: text.slice(0, 80),
        type: 'general',
        supplierId: '',
        supplierName: '',
        itemName: '',
        date: '',
        time: '',
        reminderTime: '09:00',
        dayBeforeHeadsUp: false,
      });
    } finally {
      setParsing(false);
    }
  };

  const handleConfirmSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!draft) return;

    const matchedSup =
      (draft.supplierId && supplierByIdOrName.get(draft.supplierId)) ||
      (draft.supplierName && supplierByIdOrName.get(draft.supplierName.toLowerCase())) ||
      undefined;

    onSaveNote({
      rawText: draft.rawText,
      title: draft.title.trim() || draft.rawText.slice(0, 80),
      type: draft.type,
      supplierId: matchedSup?.id || (draft.supplierId || undefined),
      supplierName: matchedSup?.name || (draft.supplierName.trim() || undefined),
      itemName: draft.itemName.trim() || undefined,
      date: draft.date.trim() || undefined,
      time: draft.time.trim() || undefined,
      reminderTime: draft.date.trim() ? draft.reminderTime || '09:00' : undefined,
      dayBeforeHeadsUp: draft.type === 'delivery' && Boolean(draft.date.trim()) && draft.dayBeforeHeadsUp,
      done: false,
      isSample: false,
    });

    setDraft(null);
    setRawText('');
    setParseError(null);
  };

  const datedReminders = useMemo(() => {
    return notes
      .filter((n) => Boolean(getEffectiveNoteDate(n)))
      .slice()
      .sort((a, b) => {
        if (a.done !== b.done) return a.done ? 1 : -1;
        const da = getEffectiveNoteDate(a) || '9999-12-31';
        const db = getEffectiveNoteDate(b) || '9999-12-31';
        return da.localeCompare(db);
      });
  }, [notes]);

  const plainNotes = useMemo(() => {
    return notes
      .filter((n) => !getEffectiveNoteDate(n))
      .slice()
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }, [notes]);

  const handleEnableNotifs = async () => {
    const res = await requestAlertPermission();
    setNotifPermission(res);
  };

  return (
    <div className="space-y-6">
      {/* Header + Notification Explainer */}
      <section className={`${storeTheme.cardBg} border ${storeTheme.cardBorder} rounded-2xl p-5 sm:p-6 shadow-xs space-y-4`}>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start gap-3">
            <span className={`w-10 h-10 rounded-xl ${storeTheme.accentSoftBg} ${storeTheme.accentText} flex items-center justify-center shrink-0`}>
              <BookOpen className="w-5 h-5" />
            </span>
            <div>
              <h2 className="text-xl font-display font-bold text-slate-900 dark:text-slate-50">
                {t.notebookTitle}
              </h2>
              <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 mt-0.5">
                {t.notebookSubtitle}
              </p>
            </div>
          </div>

          {notifSupported && notifPermission !== 'granted' && (
            <button
              type="button"
              onClick={() => void handleEnableNotifs()}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-amber-300 dark:border-amber-700 bg-amber-50 dark:bg-amber-950/40 text-xs font-semibold text-amber-900 dark:text-amber-200 hover:bg-amber-100/70 cursor-pointer whitespace-nowrap shrink-0"
            >
              <Bell className="w-3.5 h-3.5" />
              <span>{t.enableReminderNotifBtn}</span>
            </button>
          )}
        </div>

        {notifSupported && notifPermission === 'default' && (
          <p className="text-xs text-slate-500 dark:text-slate-400 bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-800 rounded-xl px-3.5 py-2">
            {t.reminderNotifExplainer}
          </p>
        )}

        {/* Composer Form */}
        <form onSubmit={(e) => void handleParseNote(e)} className="space-y-3">
          <textarea
            rows={3}
            value={rawText}
            onChange={(e) => setRawText(e.target.value)}
            placeholder={t.notebookPlaceholder}
            className="w-full px-4 py-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm sm:text-base text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-amber-500 resize-y"
          />

          <div className="flex flex-wrap items-center justify-between gap-2.5">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleToggleVoice}
                className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border text-xs font-semibold transition-colors cursor-pointer min-h-[40px] ${
                  listening
                    ? 'border-red-500 bg-red-50 dark:bg-red-950/40 text-red-700 dark:text-red-300'
                    : 'border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700'
                }`}
              >
                {listening ? <MicOff className="w-4 h-4 animate-pulse" /> : <Mic className="w-4 h-4" />}
                <span>{listening ? t.listeningLabel : t.notebookVoiceBtn}</span>
              </button>

              {voiceError && (
                <span className="text-xs text-red-600 dark:text-red-400">{voiceError}</span>
              )}
            </div>

            <button
              type="submit"
              disabled={parsing || !rawText.trim()}
              className={`inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-semibold disabled:opacity-50 cursor-pointer min-h-[42px] ${storeTheme.primaryBtn}`}
            >
              {parsing ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>{t.savingNoteLabel}</span>
                </>
              ) : (
                <>
                  <Sparkles className="w-4 h-4" />
                  <span>{t.parseNoteBtn}</span>
                </>
              )}
            </button>
          </div>
        </form>

        {parseError && (
          <p className="text-xs text-amber-800 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 rounded-lg px-3 py-2">
            {parseError}
          </p>
        )}

        {/* Editable Confirmation Card before Saving */}
        {draft && (
          <form
            onSubmit={handleConfirmSave}
            className="rounded-2xl border-2 border-amber-400/80 dark:border-amber-500/60 bg-amber-50/50 dark:bg-slate-900/90 p-4 sm:p-5 space-y-4"
          >
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-sm font-bold text-slate-900 dark:text-slate-50">
                Confirm Note & Reminder Details
              </h3>
              <button
                type="button"
                onClick={() => setDraft(null)}
                className="text-xs text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 cursor-pointer"
              >
                Cancel
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="sm:col-span-2">
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                  Title
                </label>
                <input
                  type="text"
                  required
                  value={draft.title}
                  onChange={(e) => setDraft({ ...draft, title: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                  Type
                </label>
                <select
                  value={draft.type}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      type: e.target.value as NoteType,
                      dayBeforeHeadsUp: e.target.value === 'delivery',
                    })
                  }
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm"
                >
                  <option value="delivery">Delivery</option>
                  <option value="payment">Payment</option>
                  <option value="order">Order</option>
                  <option value="general">General</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                  Supplier (links to Deliveries)
                </label>
                <select
                  value={draft.supplierId}
                  onChange={(e) => {
                    const sup = suppliers.find((s) => s.id === e.target.value);
                    setDraft({
                      ...draft,
                      supplierId: e.target.value,
                      supplierName: sup ? sup.name : draft.supplierName,
                    });
                  }}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm"
                >
                  <option value="">None / Other</option>
                  {suppliers.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                  Item (optional)
                </label>
                <input
                  type="text"
                  value={draft.itemName}
                  onChange={(e) => setDraft({ ...draft, itemName: e.target.value })}
                  placeholder="e.g. Wheat, Surf Excel"
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                    Date
                  </label>
                  <input
                    type="date"
                    value={draft.date}
                    onChange={(e) => setDraft({ ...draft, date: e.target.value })}
                    className="w-full px-2.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-mono"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                    Reminder Time
                  </label>
                  <input
                    type="time"
                    value={draft.reminderTime}
                    onChange={(e) => setDraft({ ...draft, reminderTime: e.target.value })}
                    className="w-full px-2.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-mono"
                  />
                </div>
              </div>
            </div>

            {!draft.date && (
              <div className="rounded-xl border border-amber-300 dark:border-amber-800 bg-white dark:bg-slate-800 px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="text-amber-900 dark:text-amber-200 font-medium">
                  {t.addDatePrompt}
                </span>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setDraft({ ...draft, date: todayKey })}
                    className="px-2.5 py-1 rounded-md border border-slate-300 dark:border-slate-700 font-semibold hover:bg-slate-50 dark:hover:bg-slate-700 cursor-pointer"
                  >
                    Today
                  </button>
                  <button
                    type="button"
                    onClick={() => setDraft({ ...draft, date: addOneDayIso(todayKey) })}
                    className="px-2.5 py-1 rounded-md border border-slate-300 dark:border-slate-700 font-semibold hover:bg-slate-50 dark:hover:bg-slate-700 cursor-pointer"
                  >
                    Tomorrow
                  </button>
                </div>
              </div>
            )}

            {draft.type === 'delivery' && draft.date && (
              <label className="flex items-center gap-2 text-xs text-slate-700 dark:text-slate-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={draft.dayBeforeHeadsUp}
                  onChange={(e) => setDraft({ ...draft, dayBeforeHeadsUp: e.target.checked })}
                  className="rounded border-slate-300 text-amber-600 focus:ring-amber-500"
                />
                <span>
                  Also alert a day before delivery & sync expected date with supplier delivery tracker
                </span>
              </label>
            )}

            <div className="flex justify-end gap-2">
              <button
                type="submit"
                className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold cursor-pointer ${storeTheme.primaryBtn}`}
              >
                <Check className="w-4 h-4" />
                <span>{t.saveNoteBtn}</span>
              </button>
            </div>
          </form>
        )}
      </section>

      {/* Dated Reminders Section */}
      <section className={`${storeTheme.cardBg} border ${storeTheme.cardBorder} rounded-2xl p-5 sm:p-6 shadow-xs space-y-4`}>
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-base font-display font-bold text-slate-900 dark:text-slate-50 flex items-center gap-2">
            <Calendar className="w-4 h-4 text-amber-600 dark:text-amber-400" />
            <span>
              {t.remindersTitle} ({datedReminders.length})
            </span>
          </h3>
        </div>

        {datedReminders.length === 0 ? (
          <p className="text-sm text-slate-500 dark:text-slate-400 py-4">{t.noRemindersYet}</p>
        ) : (
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {datedReminders.map((note) => {
              const status = getNoteReminderStatus(note, todayKey);
              const effDate = getEffectiveNoteDate(note) || '';
              const matchedSup =
                (note.supplierId ? supplierByIdOrName.get(note.supplierId) : undefined) ||
                (note.supplierName
                  ? supplierByIdOrName.get(note.supplierName.toLowerCase())
                  : undefined);

              const statusColor =
                status === 'done'
                  ? 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-800'
                  : status === 'today'
                  ? 'bg-amber-100 text-amber-900 border-amber-300 dark:bg-amber-950/60 dark:text-amber-200 dark:border-amber-700'
                  : status === 'missed'
                  ? 'bg-red-50 text-red-700 border-red-200 dark:bg-red-950/40 dark:text-red-300 dark:border-red-800'
                  : 'bg-slate-100 text-slate-700 border-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700';

              const statusLabel =
                status === 'done'
                  ? t.reminderStatusDone
                  : status === 'today'
                  ? t.reminderStatusToday
                  : status === 'missed'
                  ? t.reminderStatusMissed
                  : t.reminderStatusUpcoming;

              return (
                <div
                  key={note.id}
                  className={`py-4 flex flex-col md:flex-row md:items-center justify-between gap-3 ${
                    note.done ? 'opacity-65' : ''
                  }`}
                >
                  <div className="flex items-start gap-3 min-w-0">
                    <button
                      type="button"
                      onClick={() => onToggleNoteDone(note.id)}
                      aria-label={note.done ? 'Mark incomplete' : t.markNoteDoneBtn}
                      className={`mt-0.5 w-5 h-5 rounded border flex items-center justify-center shrink-0 cursor-pointer ${
                        note.done
                          ? 'bg-emerald-600 border-emerald-600 text-white'
                          : 'border-slate-300 dark:border-slate-600 hover:border-amber-600'
                      }`}
                    >
                      {note.done && <Check className="w-3.5 h-3.5" />}
                    </button>

                    <div className="min-w-0 space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className={`text-sm font-semibold ${note.done ? 'line-through text-slate-500' : 'text-slate-900 dark:text-slate-50'}`}>
                          {note.title}
                        </span>
                        <span className={`text-[11px] font-semibold px-2 py-0.5 rounded border ${statusColor}`}>
                          {statusLabel}
                        </span>
                        <span className="text-[11px] font-medium px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                          {NOTE_TYPE_LABELS[note.type]}
                        </span>
                        {note.isSample && (
                          <span className="text-[11px] font-medium text-amber-700 dark:text-amber-300">
                            · {t.sampleDataBadge}
                          </span>
                        )}
                      </div>

                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        “{note.rawText}”
                      </p>

                      <div className="flex flex-wrap items-center gap-3 text-xs text-slate-600 dark:text-slate-300 font-mono">
                        <span className="inline-flex items-center gap-1">
                          <Clock className="w-3.5 h-3.5 text-slate-400" />
                          <span>
                            {formatDisplayDate(effDate, language)} · {note.time || note.reminderTime || '09:00'}
                          </span>
                        </span>
                        {(note.supplierName || matchedSup?.name) && (
                          <span className="font-sans text-blue-700 dark:text-blue-400 inline-flex items-center gap-1">
                            <Truck className="w-3.5 h-3.5" />
                            <span>{matchedSup?.name || note.supplierName}</span>
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5 shrink-0 pl-8 md:pl-0">
                    {!note.done && note.type === 'delivery' && (
                      <button
                        type="button"
                        onClick={() => onMarkDeliveryNoteReceived(note)}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold cursor-pointer"
                      >
                        <PackageCheck className="w-3.5 h-3.5" />
                        <span>{t.markNoteReceivedBtn}</span>
                      </button>
                    )}

                    {matchedSup?.phone && (
                      <a
                        href={`tel:+91${matchedSup.phone}`}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
                      >
                        <Phone className="w-3.5 h-3.5 text-blue-600" />
                        <span>{t.callSupplierBtn}</span>
                      </a>
                    )}

                    {!note.done && (
                      <button
                        type="button"
                        onClick={() => onSnoozeNote(note.id)}
                        className="px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
                      >
                        {t.snoozeOneDayBtn}
                      </button>
                    )}

                    <a
                      href={buildGoogleCalendarUrl(note)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
                    >
                      <CalendarPlus className="w-3.5 h-3.5 text-amber-600" />
                      <span>{t.addToGoogleCalBtn}</span>
                    </a>

                    <button
                      type="button"
                      onClick={() => onDeleteNote(note.id)}
                      aria-label="Delete note"
                      className="p-1.5 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-950/30 cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Plain Notes Without Date */}
      {plainNotes.length > 0 && (
        <section className={`${storeTheme.cardBg} border ${storeTheme.cardBorder} rounded-2xl p-5 sm:p-6 shadow-xs space-y-3`}>
          <h3 className="text-sm font-display font-bold text-slate-800 dark:text-slate-200">
            {t.plainNotesTitle} ({plainNotes.length})
          </h3>
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {plainNotes.map((note) => (
              <div key={note.id} className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div className="min-w-0">
                  <p className={`text-sm font-semibold ${note.done ? 'line-through text-slate-500' : 'text-slate-900 dark:text-slate-100'}`}>
                    {note.title}
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">“{note.rawText}”</p>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  {editingDateForId === note.id ? (
                    <div className="flex items-center gap-1.5">
                      <input
                        type="date"
                        value={inlineDateVal}
                        onChange={(e) => setInlineDateVal(e.target.value)}
                        className="px-2 py-1 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-mono"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          onSaveNote({
                            ...note,
                            date: inlineDateVal,
                            reminderTime: note.reminderTime || '09:00',
                            dayBeforeHeadsUp: note.type === 'delivery',
                          });
                          setEditingDateForId(null);
                        }}
                        className="px-2.5 py-1 rounded bg-blue-700 text-white text-xs font-semibold cursor-pointer"
                      >
                        Save
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => {
                        setInlineDateVal(todayKey);
                        setEditingDateForId(note.id);
                      }}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
                    >
                      <Calendar className="w-3.5 h-3.5" />
                      <span>Add a date</span>
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => onDeleteNote(note.id)}
                    aria-label="Delete note"
                    className="p-1.5 rounded-lg text-slate-400 hover:text-red-600 cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
};
