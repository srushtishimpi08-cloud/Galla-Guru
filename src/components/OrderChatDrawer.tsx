import React, { useEffect, useRef, useState } from 'react';
import { Loader2, MessageSquare, Send, X } from 'lucide-react';
import { formatDisplayDate } from '../lib/analytics.ts';
import type {
  DeliveryOrder,
  Language,
  OrderChatMessage,
  UserRole,
} from '../types/shop.ts';

interface OrderChatDrawerProps {
  order: DeliveryOrder;
  shopId: string;
  senderRole: UserRole;
  senderName: string;
  supplierToken?: string;
  messages: OrderChatMessage[];
  language: Language;
  onMessageAdded: (msg: OrderChatMessage) => void;
  onClose: () => void;
}

export const OrderChatDrawer: React.FC<OrderChatDrawerProps> = ({
  order,
  shopId,
  senderRole,
  senderName,
  supplierToken,
  messages,
  language,
  onMessageAdded,
  onClose,
}) => {
  const [text, setText] = useState('');
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const endRef = useRef<HTMLDivElement | null>(null);

  const orderMessages = messages
    .filter((m) => m.orderId === order.id)
    .sort((a, b) => a.timestamp.localeCompare(b.timestamp));

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [orderMessages.length]);

  const quickReplies =
    senderRole === 'shopkeeper'
      ? ['Please deliver earlier', 'Confirm delivery date', 'Send invoice']
      : [
          'Confirmed for scheduled date',
          'Dispatched today',
          'Partial stock ready — please check proposal',
        ];

  const sendMessage = async (msgText: string) => {
    const clean = msgText.trim();
    if (!clean || sending) return;
    setSending(true);
    setError(null);
    try {
      const res = await fetch(`/api/orders/${encodeURIComponent(order.id)}/chat`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          shopId,
          senderRole,
          senderName,
          text: clean,
          token: supplierToken,
        }),
      });
      const data = (await res.json()) as { message?: OrderChatMessage; error?: string };
      if (!res.ok || !data.message) {
        throw new Error(data.error || 'Could not send message.');
      }
      onMessageAdded(data.message);
      setText('');
    } catch (err) {
      // Offline fallback: still add local message if shopkeeper
      if (senderRole === 'shopkeeper') {
        onMessageAdded({
          id: `chat_local_${Date.now()}`,
          orderId: order.id,
          shopId,
          supplierId: order.supplierId,
          senderRole,
          senderName,
          text: clean,
          timestamp: new Date().toISOString(),
          readByShopkeeper: true,
          readBySupplier: false,
        });
        setText('');
      } else {
        setError(err instanceof Error ? err.message : 'Unable to send message right now.');
      }
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/50">
      <div className="w-full max-w-md bg-white dark:bg-slate-900 border-l border-slate-200 dark:border-slate-800 h-full flex flex-col shadow-2xl">
        {/* Header */}
        <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex items-start justify-between gap-3">
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <MessageSquare className="w-4 h-4 text-blue-700 dark:text-blue-400 shrink-0" />
              <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-50 truncate">
                {order.itemName} ({order.quantity} {order.unit})
              </h3>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 truncate">
              {order.supplierName} · Expected {formatDisplayDate(order.expectedDate, language)} ·{' '}
              <span className="font-medium text-slate-700 dark:text-slate-300">{order.status}</span>
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close chat"
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Messages */}
        <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-slate-50/50 dark:bg-slate-950/30">
          {orderMessages.length === 0 ? (
            <div className="py-10 text-center text-xs text-slate-500 dark:text-slate-400">
              No messages on this order yet. Use a quick reply or type a message below.
            </div>
          ) : (
            orderMessages.map((msg) => {
              const isMe = msg.senderRole === senderRole;
              return (
                <div
                  key={msg.id}
                  className={`flex ${isMe ? 'justify-end' : 'justify-start'}`}
                >
                  <div
                    className={`max-w-[82%] rounded-xl px-3.5 py-2.5 text-xs space-y-1 ${
                      isMe
                        ? 'bg-blue-700 text-white'
                        : 'bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100'
                    }`}
                  >
                    <p
                      className={`text-[10px] font-semibold ${
                        isMe ? 'text-blue-100' : 'text-slate-500 dark:text-slate-400'
                      }`}
                    >
                      {msg.senderName} ({msg.senderRole})
                    </p>
                    <p className="text-sm leading-relaxed">{msg.text}</p>
                    <p
                      className={`text-[10px] font-mono ${
                        isMe ? 'text-blue-100/80' : 'text-slate-400'
                      }`}
                    >
                      {new Date(msg.timestamp).toLocaleTimeString('en-IN', {
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </p>
                  </div>
                </div>
              );
            })
          )}
          <div ref={endRef} />
        </div>

        {/* Quick Replies + Input */}
        <div className="p-4 border-t border-slate-200 dark:border-slate-800 space-y-3 bg-white dark:bg-slate-900">
          <div className="flex flex-wrap gap-1.5">
            {quickReplies.map((qr) => (
              <button
                key={qr}
                type="button"
                disabled={sending}
                onClick={() => void sendMessage(qr)}
                className="px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 cursor-pointer"
              >
                {qr}
              </button>
            ))}
          </div>

          {error && <p className="text-xs text-red-600 dark:text-red-400">{error}</p>}

          <form
            onSubmit={(e) => {
              e.preventDefault();
              void sendMessage(text);
            }}
            className="flex items-center gap-2"
          >
            <input
              type="text"
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder="Write a message about this order..."
              className="flex-1 px-3.5 py-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
            <button
              type="submit"
              disabled={sending || !text.trim()}
              className="inline-flex items-center justify-center px-4 py-2.5 rounded-lg bg-blue-700 hover:bg-blue-800 text-white text-sm font-semibold disabled:opacity-50 cursor-pointer"
            >
              {sending ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};
