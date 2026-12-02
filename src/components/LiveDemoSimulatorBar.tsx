import React, { useState } from 'react';
import {
  ChevronDown,
  ChevronUp,
  Compass,
  FileText,
  IndianRupee,
  Loader2,
  Play,
  Truck,
} from 'lucide-react';
import type { Language, ShopState } from '../types/shop.ts';

type DemoScenario = 'supplier_delay' | 'upi_rush' | 'wholesale_invoice' | 'neighborhood_scan';

interface LiveDemoSimulatorBarProps {
  shopId: string;
  language: Language;
  onStateUpdated: (nextState: ShopState, summary: string) => void;
}

export const LiveDemoSimulatorBar: React.FC<LiveDemoSimulatorBarProps> = ({
  shopId,
  language,
  onStateUpdated,
}) => {
  const [expanded, setExpanded] = useState(false);
  const [runningScenario, setRunningScenario] = useState<DemoScenario | null>(null);
  const [lastSummary, setLastSummary] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const scenarios: Array<{
    id: DemoScenario;
    label: string;
    icon: React.ReactNode;
  }> = [
    {
      id: 'supplier_delay',
      label: language === 'hi' ? 'सप्लायर देरी (+24h)' : 'Supplier Delay (+24h)',
      icon: <Truck className="w-3.5 h-3.5 text-red-600 dark:text-red-400" />,
    },
    {
      id: 'upi_rush',
      label: language === 'hi' ? 'शाम UPI रश' : 'Evening UPI Rush',
      icon: <IndianRupee className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />,
    },
    {
      id: 'wholesale_invoice',
      label: language === 'hi' ? 'होलसेल GST बिल' : 'Wholesale Bill Scan',
      icon: <FileText className="w-3.5 h-3.5 text-blue-700 dark:text-blue-400" />,
    },
    {
      id: 'neighborhood_scan',
      label: language === 'hi' ? 'मैप्स डिमांड स्कैन' : 'Maps Demand Scan',
      icon: <Compass className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />,
    },
  ];

  const triggerScenario = async (scenario: DemoScenario) => {
    if (runningScenario) return;
    setRunningScenario(scenario);
    setErrorMsg(null);
    try {
      const res = await fetch('/api/demo/trigger', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ shopId, scenario }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        summary?: string;
        state?: ShopState;
        error?: string;
      };
      if (!res.ok || !data.state) {
        throw new Error(data.error || 'Could not run simulator scenario.');
      }
      const msg = data.summary || `Executed ${scenario}`;
      setLastSummary(msg);
      onStateUpdated(data.state, msg);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Simulator failed.');
    } finally {
      setRunningScenario(null);
    }
  };

  return (
    <div className="fixed bottom-3 right-3 z-40 max-w-[calc(100vw-1.5rem)]">
      {!expanded ? (
        <button
          type="button"
          onClick={() => setExpanded(true)}
          className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 shadow-lg border border-slate-700 dark:border-slate-300 text-xs font-semibold hover:bg-slate-800 dark:hover:bg-white cursor-pointer"
        >
          <Play className="w-3.5 h-3.5 text-blue-400 dark:text-blue-700" />
          <span>Live Demo Simulator</span>
          <ChevronUp className="w-3.5 h-3.5 opacity-80" />
        </button>
      ) : (
        <div className="w-[min(460px,calc(100vw-1.5rem))] rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 shadow-xl p-3 space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Play className="w-3.5 h-3.5 text-blue-700 dark:text-blue-400" />
              <span className="text-xs font-semibold text-slate-900 dark:text-slate-50">
                Live Demo Simulator
              </span>
              <span className="text-[11px] text-slate-500 dark:text-slate-400">
                · Trigger real agent loops
              </span>
            </div>
            <button
              type="button"
              onClick={() => setExpanded(false)}
              aria-label="Collapse demo simulator"
              className="p-1 rounded-md text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
            >
              <ChevronDown className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-2 gap-1.5">
            {scenarios.map((sc) => {
              const busy = runningScenario === sc.id;
              return (
                <button
                  key={sc.id}
                  type="button"
                  disabled={runningScenario !== null}
                  onClick={() => void triggerScenario(sc.id)}
                  className="flex items-center gap-1.5 px-2.5 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800/60 hover:bg-slate-100 dark:hover:bg-slate-800 text-xs font-medium text-slate-800 dark:text-slate-100 disabled:opacity-50 text-left cursor-pointer"
                >
                  {busy ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin text-blue-700 shrink-0" />
                  ) : (
                    <span className="shrink-0">{sc.icon}</span>
                  )}
                  <span className="truncate">{sc.label}</span>
                </button>
              );
            })}
          </div>

          {errorMsg && (
            <p className="text-[11px] text-red-600 dark:text-red-400">{errorMsg}</p>
          )}
          {lastSummary && !errorMsg && (
            <p className="text-[11px] text-slate-600 dark:text-slate-300 leading-snug bg-slate-50 dark:bg-slate-800/70 rounded-lg px-2.5 py-1.5">
              {lastSummary}
            </p>
          )}
        </div>
      )}
    </div>
  );
};
