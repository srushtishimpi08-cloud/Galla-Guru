import React, { useEffect, useRef, useState } from 'react';
import {
  CheckCircle2,
  Compass,
  Copy,
  ExternalLink,
  Loader2,
  MapPin,
  MessageSquare,
  Mic,
  MicOff,
  RotateCcw,
  Send,
  Sparkles,
  Volume2,
} from 'lucide-react';
import { buildWhatsAppLink } from '../lib/analytics.ts';
import { TRANSLATIONS } from '../lib/i18n.ts';
import type {
  GrowthMission,
  GuruActionRecord,
  GuruChatResponse,
  Language,
  ShopState,
} from '../types/shop.ts';

interface ChatMessage {
  id: string;
  role: 'user' | 'model';
  text: string;
  actions?: GuruActionRecord[];
  groundingLinks?: Array<{ title: string; uri: string }>;
  previousState?: ShopState;
  undone?: boolean;
}

interface GuruAssistantViewProps {
  shopState: ShopState;
  language: Language;
  onApplyState: (nextState: ShopState) => void;
}

interface BrowserSpeechRecognition {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  start: () => void;
  stop: () => void;
  onresult: ((ev: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onerror: ((ev: { error: string }) => void) | null;
  onend: (() => void) | null;
}

export const GuruAssistantView: React.FC<GuruAssistantViewProps> = ({
  shopState,
  language,
  onApplyState,
}) => {
  const t = TRANSLATIONS[language];
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [listening, setListening] = useState(false);
  const [micError, setMicError] = useState<string | null>(null);
  const [autoSpeak, setAutoSpeak] = useState(true);

  const [scanningIntel, setScanningIntel] = useState(false);
  const [executingMissionId, setExecutingMissionId] = useState<string | null>(null);
  const [intelNotice, setIntelNotice] = useState<string | null>(null);
  const [copiedMissionId, setCopiedMissionId] = useState<string | null>(null);

  const recognitionRef = useRef<BrowserSpeechRecognition | null>(null);
  const scrollEndRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    scrollEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, loading]);

  const speakText = (text: string) => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    try {
      window.speechSynthesis.cancel();
      const utter = new SpeechSynthesisUtterance(text);
      const targetLang = language === 'hi' ? 'hi-IN' : language === 'mr' ? 'mr-IN' : 'en-IN';
      utter.lang = targetLang;
      const voices = window.speechSynthesis.getVoices();
      const matched =
        voices.find((v) => v.lang.toLowerCase().startsWith(targetLang.toLowerCase().slice(0, 2))) ||
        voices.find((v) => v.lang.toLowerCase().includes('in'));
      if (matched) utter.voice = matched;
      window.speechSynthesis.speak(utter);
    } catch {
      // Ignore TTS error if blocked
    }
  };

  const handleRunNeighborhoodScan = async () => {
    if (scanningIntel) return;
    setScanningIntel(true);
    setIntelNotice(null);
    try {
      const res = await fetch('/api/agents/neighborhood-scan', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ shopId: shopState.shop.id }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        state?: ShopState;
        growthMissions?: GrowthMission[];
        error?: string;
      };
      if (!res.ok || !data.state) {
        throw new Error(data.error || 'Neighborhood scan failed.');
      }
      onApplyState(data.state);
      setIntelNotice(
        `Scanned ${shopState.shop.radiusMeters || 500}m around ${shopState.shop.shopName} and generated ${data.growthMissions?.length || 0} executable missions.`
      );
    } catch (err) {
      setIntelNotice(err instanceof Error ? err.message : 'Unable to scan neighborhood.');
    } finally {
      setScanningIntel(false);
    }
  };

  const handleExecuteMission = async (mission: GrowthMission) => {
    if (executingMissionId || mission.executed) return;
    setExecutingMissionId(mission.id);
    setIntelNotice(null);
    try {
      const res = await fetch('/api/agents/execute-mission', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ shopId: shopState.shop.id, missionId: mission.id }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        mission?: GrowthMission;
        state?: ShopState;
        error?: string;
      };
      if (!res.ok || !data.state) {
        throw new Error(data.error || 'Mission execution failed.');
      }
      onApplyState(data.state);
      setIntelNotice(data.mission?.executedSummary || `Executed ${mission.title}`);
    } catch (err) {
      setIntelNotice(err instanceof Error ? err.message : 'Unable to execute mission.');
    } finally {
      setExecutingMissionId(null);
    }
  };

  const sendMessage = async (textToSend: string, spokenInput = false) => {
    const clean = textToSend.trim();
    if (!clean || loading) return;

    const userMsg: ChatMessage = {
      id: `msg_u_${Date.now()}`,
      role: 'user',
      text: clean,
    };

    const nextMessages = [...messages, userMsg];
    setMessages(nextMessages);
    setInput('');
    setMicError(null);
    setLoading(true);

    try {
      const res = await fetch('/api/guru/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: clean,
          language,
          shopState,
          history: nextMessages.slice(-8).map((m) => ({ role: m.role, text: m.text })),
        }),
      });
      const data = (await res.json()) as GuruChatResponse & { error?: string };
      if (!res.ok) {
        throw new Error(data.error || 'Assistant request failed.');
      }

      if (data.updatedState) {
        onApplyState(data.updatedState);
      }

      const modelMsg: ChatMessage = {
        id: `msg_m_${Date.now()}`,
        role: 'model',
        text: data.reply,
        actions: data.actions,
        groundingLinks: data.groundingLinks,
        previousState: data.previousState,
      };
      setMessages((prev) => [...prev, modelMsg]);

      if (spokenInput && autoSpeak) {
        speakText(data.reply);
      }
    } catch (err) {
      setMessages((prev) => [
        ...prev,
        {
          id: `msg_err_${Date.now()}`,
          role: 'model',
          text:
            err instanceof Error
              ? err.message
              : 'Sorry, could not connect to Guru Assistant right now.',
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  const toggleMic = () => {
    setMicError(null);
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
      setMicError(
        'Voice input is not supported in this browser. Please type your message below (Chrome or Edge recommended).'
      );
      return;
    }

    try {
      const rec = new SpeechRec();
      rec.lang = language === 'hi' ? 'hi-IN' : language === 'mr' ? 'mr-IN' : 'en-IN';
      rec.interimResults = false;
      rec.maxAlternatives = 1;

      rec.onresult = (ev) => {
        const transcript = ev.results?.[0]?.[0]?.transcript || '';
        setListening(false);
        if (transcript.trim()) {
          void sendMessage(transcript, true);
        }
      };

      rec.onerror = (ev) => {
        setListening(false);
        if (ev.error === 'not-allowed' || ev.error === 'service-not-allowed') {
          setMicError(
            'Microphone permission was denied. Please allow mic access in your browser address bar or type below.'
          );
        } else {
          setMicError('Could not hear clearly. Please try speaking again or type your message.');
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
      setMicError('Could not start microphone.');
    }
  };

  const handleUndo = (msgId: string) => {
    const target = messages.find((m) => m.id === msgId);
    if (!target || !target.previousState || target.undone) return;
    onApplyState(target.previousState);
    setMessages((prev) =>
      prev.map((m) => (m.id === msgId ? { ...m, undone: true } : m))
    );
  };

  const intel = shopState.neighborhoodIntel;
  const missions = shopState.growthMissions || [];

  return (
    <div className="space-y-5">
      {/* HYPERLOCAL GOOGLE MAPS NEIGHBORHOOD INTELLIGENCE & GROWTH MISSIONS */}
      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 shadow-xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <Compass className="w-5 h-5 text-blue-700 dark:text-blue-400" />
              <h2 className="text-base font-semibold text-slate-900 dark:text-slate-50">
                {t.growthMissionsTitle}
              </h2>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 flex items-center gap-1.5">
              <MapPin className="w-3.5 h-3.5 shrink-0" />
              <span className="font-mono tabular-nums">
                {shopState.shop.lat.toFixed(4)}, {shopState.shop.lng.toFixed(4)} · {shopState.shop.radiusMeters || 500}m
              </span>
              {intel && <span>· {intel.neighborhoodType}</span>}
            </p>
          </div>

          <button
            type="button"
            disabled={scanningIntel}
            onClick={() => void handleRunNeighborhoodScan()}
            className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-lg bg-blue-700 hover:bg-blue-800 text-white text-xs font-semibold disabled:opacity-50 cursor-pointer shrink-0"
          >
            {scanningIntel ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Sparkles className="w-4 h-4" />
            )}
            <span>{scanningIntel ? 'Scanning Google Maps...' : t.scanNeighborhoodBtn}</span>
          </button>
        </div>

        {intelNotice && (
          <p className="text-xs text-blue-700 dark:text-blue-300 bg-blue-50/70 dark:bg-blue-950/30 rounded-lg px-3 py-2">
            {intelNotice}
          </p>
        )}

        {intel && (
          <div className="rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 p-4 space-y-2.5 text-xs">
            <p className="text-slate-800 dark:text-slate-100 leading-relaxed">{intel.summary}</p>
            <p className="text-slate-600 dark:text-slate-300">
              <strong className="text-slate-800 dark:text-slate-100">Peak Footfall:</strong>{' '}
              {intel.footfallPeakNote}
            </p>
            {intel.localPois && intel.localPois.length > 0 && (
              <p className="text-slate-500 dark:text-slate-400">
                Nearby POIs: {intel.localPois.map((p) => `${p.name} (${p.category})`).join(' · ')}
              </p>
            )}
            {intel.groundingLinks && intel.groundingLinks.length > 0 && (
              <div className="flex flex-wrap items-center gap-3 pt-1">
                {intel.groundingLinks.slice(0, 4).map((lnk, idx) => (
                  <a
                    key={`${lnk.uri}_${idx}`}
                    href={lnk.uri}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-blue-700 dark:text-blue-400 hover:underline font-medium"
                  >
                    <ExternalLink className="w-3 h-3" />
                    <span>{lnk.title}</span>
                  </a>
                ))}
              </div>
            )}
          </div>
        )}

        {missions.length > 0 && (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            {missions.map((mission) => {
              const busy = executingMissionId === mission.id;
              return (
                <div
                  key={mission.id}
                  className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-3.5 flex flex-col justify-between gap-3"
                >
                  <div className="space-y-1.5">
                    <h3 className="text-xs font-semibold text-slate-900 dark:text-slate-50">
                      {mission.title}
                    </h3>
                    <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                      {mission.insight}
                    </p>
                    {mission.promoCard && (
                      <div className="rounded-lg bg-slate-50 dark:bg-slate-800/70 p-2.5 text-[11px] space-y-1">
                        <p className="font-semibold text-blue-700 dark:text-blue-400">
                          {mission.promoCard.headline}
                        </p>
                        <p className="text-slate-600 dark:text-slate-300">
                          {mission.promoCard.offerText}
                        </p>
                        <div className="flex items-center gap-2 pt-1">
                          <button
                            type="button"
                            onClick={async () => {
                              try {
                                await navigator.clipboard.writeText(mission.promoCard?.whatsappCopy || '');
                                setCopiedMissionId(mission.id);
                                setTimeout(() => setCopiedMissionId(null), 1800);
                              } catch {
                                // Ignore
                              }
                            }}
                            className="inline-flex items-center gap-1 text-slate-600 dark:text-slate-300 hover:underline cursor-pointer"
                          >
                            <Copy className="w-3 h-3" />
                            <span>{copiedMissionId === mission.id ? 'Copied' : 'Copy Copy'}</span>
                          </button>
                          <a
                            href={buildWhatsAppLink('', mission.promoCard.whatsappCopy)}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 text-emerald-700 dark:text-emerald-400 hover:underline"
                          >
                            <MessageSquare className="w-3 h-3" />
                            <span>WhatsApp</span>
                          </a>
                        </div>
                      </div>
                    )}
                    {mission.executed && mission.executedSummary && (
                      <p className="text-[11px] text-emerald-700 dark:text-emerald-400 font-medium">
                        {mission.executedSummary}
                      </p>
                    )}
                  </div>

                  <button
                    type="button"
                    disabled={Boolean(mission.executed) || busy}
                    onClick={() => void handleExecuteMission(mission)}
                    className={`w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold cursor-pointer ${
                      mission.executed
                        ? 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-400'
                        : 'bg-blue-700 hover:bg-blue-800 text-white disabled:opacity-50'
                    }`}
                  >
                    {busy ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : mission.executed ? (
                      <CheckCircle2 className="w-3.5 h-3.5" />
                    ) : null}
                    <span>{mission.executed ? 'Executed' : mission.actionLabel}</span>
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* VOICE & CONVERSATIONAL GURU CONSOLE */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl shadow-xs flex flex-col h-[calc(100vh-19rem)] min-h-[420px]">
        <div className="p-5 border-b border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-50">
              {t.guruTitle}
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">{t.guruSubtitle}</p>
          </div>

          <label className="inline-flex items-center gap-2 text-xs text-slate-600 dark:text-slate-300 cursor-pointer shrink-0">
            <input
              type="checkbox"
              checked={autoSpeak}
              onChange={(e) => setAutoSpeak(e.target.checked)}
              className="rounded border-slate-300 text-blue-700 focus:ring-blue-600"
            />
            <span>Auto-speak voice replies</span>
          </label>
        </div>

        {/* Chat Messages */}
        <div className="flex-1 overflow-y-auto p-5 space-y-4">
          {messages.length === 0 && (
            <div className="max-w-xl mx-auto py-6 text-center space-y-4">
              <p className="text-sm text-slate-600 dark:text-slate-300">{t.speakPrompt}</p>
              <div className="flex flex-wrap justify-center gap-2">
                {t.samplePrompts.map((prompt) => (
                  <button
                    key={prompt}
                    type="button"
                    onClick={() => void sendMessage(prompt)}
                    className="px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 hover:bg-slate-100 dark:hover:bg-slate-800 text-xs font-medium text-slate-700 dark:text-slate-200 cursor-pointer text-left"
                  >
                    {prompt}
                  </button>
                ))}
              </div>
            </div>
          )}

          {messages.map((msg) => (
            <div
              key={msg.id}
              className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
            >
              <div
                className={`max-w-[85%] sm:max-w-lg rounded-xl px-4 py-3 text-sm space-y-2.5 ${
                  msg.role === 'user'
                    ? 'bg-blue-700 text-white'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-900 dark:text-slate-100'
                }`}
              >
                <p className="whitespace-pre-line leading-relaxed">{msg.text}</p>

                {msg.groundingLinks && msg.groundingLinks.length > 0 && (
                  <div className="flex flex-wrap gap-2 pt-1 text-xs">
                    {msg.groundingLinks.slice(0, 4).map((lnk, idx) => (
                      <a
                        key={`${lnk.uri}_${idx}`}
                        href={lnk.uri}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-blue-700 dark:text-blue-400 hover:underline"
                      >
                        <ExternalLink className="w-3 h-3" />
                        <span>{lnk.title}</span>
                      </a>
                    ))}
                  </div>
                )}

                {msg.role === 'model' && (
                  <div className="flex items-center gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => speakText(msg.text)}
                      className="inline-flex items-center gap-1 text-xs text-slate-600 dark:text-slate-300 hover:text-blue-700 dark:hover:text-blue-400 cursor-pointer"
                    >
                      <Volume2 className="w-3.5 h-3.5" />
                      <span>{t.readAloudBtn}</span>
                    </button>
                  </div>
                )}

                {/* Action Confirmation Cards with Undo */}
                {msg.actions && msg.actions.length > 0 && (
                  <div className="space-y-2 pt-1">
                    {msg.actions.map((act) => (
                      <div
                        key={act.id}
                        className="rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 p-3 text-xs space-y-2"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="flex items-start gap-2 min-w-0">
                            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                            <span className="text-slate-800 dark:text-slate-100 font-medium break-words">
                              {act.summary}
                            </span>
                          </div>
                          {act.canUndo && msg.previousState && (
                            <button
                              type="button"
                              disabled={msg.undone}
                              onClick={() => handleUndo(msg.id)}
                              className="inline-flex items-center gap-1 px-2 py-1 rounded border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-50 shrink-0 cursor-pointer"
                            >
                              <RotateCcw className="w-3 h-3" />
                              <span>{msg.undone ? t.undoneLabel : t.undoBtn}</span>
                            </button>
                          )}
                        </div>

                        {act.whatsappUrl && (
                          <a
                            href={act.whatsappUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded bg-emerald-600 hover:bg-emerald-700 text-white font-medium"
                          >
                            <MessageSquare className="w-3.5 h-3.5" />
                            <span>Open WhatsApp</span>
                          </a>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          ))}

          {loading && (
            <div className="flex justify-start">
              <div className="rounded-xl bg-slate-100 dark:bg-slate-800 px-4 py-3 text-xs text-slate-600 dark:text-slate-300 flex items-center gap-2">
                <Loader2 className="w-4 h-4 animate-spin text-blue-700" />
                <span>Thinking...</span>
              </div>
            </div>
          )}

          <div ref={scrollEndRef} />
        </div>

        {/* Input & Voice Bar */}
        <div className="p-4 border-t border-slate-200 dark:border-slate-800 space-y-2">
          {micError && (
            <p className="text-xs text-amber-700 dark:text-amber-400">{micError}</p>
          )}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void sendMessage(input, false);
            }}
            className="flex items-center gap-2"
          >
            <button
              type="button"
              onClick={toggleMic}
              aria-label={t.speakPrompt}
              className={`p-3 rounded-xl border transition-colors shrink-0 cursor-pointer ${
                listening
                  ? 'bg-red-600 border-red-600 text-white'
                  : 'border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800'
              }`}
            >
              {listening ? <MicOff className="w-5 h-5" /> : <Mic className="w-5 h-5" />}
            </button>

            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder={listening ? t.listeningLabel : t.guruPlaceholder}
              className="flex-1 px-4 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600 min-h-[44px]"
            />

            <button
              type="submit"
              disabled={loading || !input.trim()}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-blue-700 hover:bg-blue-800 text-white text-sm font-semibold disabled:opacity-50 shrink-0 cursor-pointer min-h-[44px]"
            >
              <Send className="w-4 h-4" />
              <span className="hidden sm:inline">{t.sendBtn}</span>
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};
