import 'dotenv/config';
import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI, Type, type FunctionDeclaration } from '@google/genai';
import {
  buildSupplierDraftMessage,
  buildWhatsAppLink,
  computeShopAnalytics,
  computeShopRestockRisksForSupplier,
  formatDisplayDate,
  recalculateDelayRiskAndSubstitutes,
} from './src/lib/analytics.ts';
import { createSeededShopState } from './src/lib/demoSeed.ts';
import type {
  AgentExecutionEvent,
  DeliveryOrder,
  DeliveryStatus,
  DispatchedInvoice,
  GrowthMission,
  GuruActionRecord,
  InventoryItem,
  Language,
  NeighborhoodIntel,
  OrderChatMessage,
  ParsedStockDraftItem,
  PasteMessageProposal,
  ShopState,
  ShopType,
  Supplier,
  UnitType,
  UpiTransaction,
} from './src/types/shop.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
app.use(express.json({ limit: '35mb' }));

const PORT = Number(process.env.PORT) || 3000;
const MODEL_ID = 'gemini-4-hydrogen';

function getAiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function normalizeUnit(raw: unknown): UnitType {
  const u = String(raw || 'pcs').toLowerCase().trim();
  if (u === 'kg' || u === 'kilo' || u === 'kilogram' || u === 'kgs') return 'kg';
  if (u === 'packet' || u === 'packets' || u === 'pkt' || u === 'pack') return 'packet';
  if (u === 'litre' || u === 'liter' || u === 'l' || u === 'ltr') return 'litre';
  if (u === 'box' || u === 'boxes' || u === 'carton') return 'box';
  if (u === 'strip' || u === 'strips' || u === 'patta') return 'strip';
  return 'pcs';
}

function normalizeStatus(raw: unknown): DeliveryStatus {
  const s = String(raw || 'Pending').trim();
  if (
    s === 'Pending' ||
    s === 'Confirmed' ||
    s === 'Packed' ||
    s === 'OutForDelivery' ||
    s === 'Dispatched' ||
    s === 'Delivered' ||
    s === 'Delayed' ||
    s === 'CounterProposed'
  ) {
    return s;
  }
  if (/pack/i.test(s)) return 'Packed';
  if (/out.*deliv|on.*way|rider/i.test(s)) return 'OutForDelivery';
  if (/confirm/i.test(s)) return 'Confirmed';
  if (/dispatch|ship|sent|nikal/i.test(s)) return 'Dispatched';
  if (/deliver|reach|mila|received/i.test(s)) return 'Delivered';
  if (/delay|late/i.test(s)) return 'Delayed';
  if (/counter|propos|partial/i.test(s)) return 'CounterProposed';
  return 'Pending';
}

// ---------------------------------------------------------------------------
// Server-Authoritative Real-Time Store & SSE Hub (Shopkeeper <-> Supplier)
// ---------------------------------------------------------------------------
const shopStore = new Map<string, ShopState>();
const sseClientsByShop = new Map<string, Set<express.Response>>();

// Pre-seed demo_shop_1 so Shopkeeper & Supplier demo portals work immediately
const initialDemo = createSeededShopState({ id: 'demo_shop_1', shopType: 'kirana' }, 'en');
shopStore.set(initialDemo.shop.id, initialDemo);

function broadcastToShop(shopId: string, eventName: string, payload: unknown) {
  const clients = sseClientsByShop.get(shopId);
  if (!clients || clients.size === 0) return;
  const serialized = `event: ${eventName}\ndata: ${JSON.stringify(payload)}\n\n`;
  for (const client of clients) {
    try {
      client.write(serialized);
    } catch {
      clients.delete(client);
    }
  }
}

function appendAgentEvent(
  state: ShopState,
  event: Omit<AgentExecutionEvent, 'id' | 'timestamp'>
): AgentExecutionEvent {
  const full: AgentExecutionEvent = {
    id: `evt_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    timestamp: new Date().toISOString(),
    ...event,
  };
  state.agentEvents = [full, ...(state.agentEvents || [])].slice(0, 40);
  return full;
}

function findSupplierForOrderOrItem(state: ShopState, item: InventoryItem): Supplier | undefined {
  const firstWord = (item.supplierName || '').toLowerCase().split(/\s+/)[0];
  return (
    state.suppliers.find((s) => firstWord && s.name.toLowerCase().includes(firstWord)) ||
    state.suppliers.find((s) =>
      s.itemsSupplied.some((it) => item.name.toLowerCase().includes(it.toLowerCase().split(/[\s(]/)[0]))
    ) ||
    state.suppliers[0]
  );
}

function runUpiDepletionAndAutoReorder(
  state: ShopState,
  newTransactions: UpiTransaction[]
): {
  nextState: ShopState;
  decrementedItems: Array<{ name: string; soldQty: number; remainingQty: number; unit: UnitType }>;
  autoDraftedOrders: DeliveryOrder[];
} {
  const working: ShopState = JSON.parse(JSON.stringify(state)) as ShopState;
  working.transactions = [...newTransactions, ...working.transactions];

  const decrementedMap = new Map<string, { name: string; soldQty: number; remainingQty: number; unit: UnitType }>();
  const nowIso = new Date().toISOString();

  for (const tx of newTransactions) {
    const summaryLower = (tx.itemSummary || '').toLowerCase();
    for (const item of working.inventory) {
      const token = item.name.toLowerCase().split(/[\s(]/)[0];
      if (!token || token.length < 3) continue;
      if (summaryLower.includes(token)) {
        const qtyMatch = summaryLower.match(new RegExp(`${token}[^0-9]{0,10}(\\d+(?:\\.\\d+)?)`, 'i')) ||
          summaryLower.match(/x\s*(\d+)/i);
        const soldQty = qtyMatch ? Math.max(1, Math.min(20, Math.round(Number(qtyMatch[1])))) : 1;
        item.quantity = Math.max(0, Number((item.quantity - soldQty).toFixed(1)));
        item.syncVersion += 1;
        item.updatedAt = nowIso;

        const prev = decrementedMap.get(item.id);
        decrementedMap.set(item.id, {
          name: item.name,
          soldQty: (prev?.soldQty || 0) + soldQty,
          remainingQty: item.quantity,
          unit: item.unit,
        });
      }
    }
  }

  const decrementedItems = Array.from(decrementedMap.values());
  if (decrementedItems.length > 0) {
    const preview = decrementedItems
      .slice(0, 4)
      .map((d) => `${d.name} -${d.soldQty} ${d.unit} (${d.remainingQty} left)`)
      .join(', ');
    appendAgentEvent(working, {
      agentName: 'UpiDepletionAgent',
      title: `Auto-decremented ${decrementedItems.length} SKU${decrementedItems.length > 1 ? 's' : ''} from ${newTransactions.length} UPI payment${newTransactions.length > 1 ? 's' : ''}`,
      detail: preview,
      status: 'executed',
      targetRole: 'shopkeeper',
    });
  }

  // Autonomous Reorder Execution Agent: auto-draft POs for items at or below reorderLevel with no active PO
  const analytics = computeShopAnalytics(
    working.transactions,
    working.expenses,
    working.inventory,
    working.deliveries,
    working.shop.language
  );
  const autoDraftedOrders: DeliveryOrder[] = [];
  const expectedDate = new Date(Date.now() + 2 * 86400000).toISOString().slice(0, 10);

  for (const item of working.inventory) {
    if (item.quantity <= item.reorderLevel) {
      const token = item.name.toLowerCase().split(/[\s(]/)[0];
      const hasOpenPo = working.deliveries.some(
        (d) =>
          d.status !== 'Delivered' &&
          (d.itemName.toLowerCase() === item.name.toLowerCase() ||
            (token.length >= 3 && d.itemName.toLowerCase().includes(token)))
      );
      if (!hasOpenPo) {
        const sup = findSupplierForOrderOrItem(working, item);
        if (sup) {
          const burnRate = analytics.itemDailyVelocity[item.id] || 1;
          const reorderQty = Math.max(10, Math.round(Math.max(item.reorderLevel * 2.5, burnRate * 10) - item.quantity));
          const po: DeliveryOrder = {
            id: `del_auto_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
            supplierId: sup.id,
            supplierName: sup.name,
            itemName: item.name,
            quantity: reorderQty,
            unit: item.unit,
            amount: Math.round((item.costPrice || 40) * reorderQty),
            expectedDate,
            status: 'Pending',
            autoDraftedByAgent: true,
            updatedBy: 'shopkeeper',
            updatedAt: nowIso,
          };
          working.deliveries.unshift(po);
          autoDraftedOrders.push(po);
          appendAgentEvent(working, {
            agentName: 'AutonomousReorderAgent',
            title: `Auto-drafted PO for ${item.name} (${reorderQty} ${item.unit})`,
            detail: `Burn rate ${burnRate}/day, ${item.quantity} ${item.unit} left. Routed live to ${sup.name}.`,
            status: 'queued',
            targetRole: 'both',
            orderId: po.id,
          });
        }
      }
    }
  }

  return { nextState: working, decrementedItems, autoDraftedOrders };
}

function applySupplierOrderUpdate(
  state: ShopState,
  supplier: Supplier,
  targetOrder: DeliveryOrder,
  params: {
    status?: DeliveryStatus;
    expectedDate?: string;
    reason?: string;
    proposedDate?: string;
    proposedQuantity?: number;
    proposedAmount?: number;
    proposalNote?: string;
  }
): { nextState: ShopState; updatedOrder: DeliveryOrder } {
  const working: ShopState = JSON.parse(JSON.stringify(state)) as ShopState;
  const nowIso = new Date().toISOString();
  const nextStatus = normalizeStatus(params.status || targetOrder.status);
  const nextDate = params.expectedDate ? String(params.expectedDate).slice(0, 10) : targetOrder.expectedDate;

  const updatedOrder: DeliveryOrder = {
    ...targetOrder,
    status: nextStatus,
    originalDate:
      nextDate !== targetOrder.expectedDate && !targetOrder.originalDate
        ? targetOrder.expectedDate
        : targetOrder.originalDate,
    expectedDate: nextDate,
    reason: params.reason !== undefined ? String(params.reason).slice(0, 200) : targetOrder.reason,
    proposedDate: params.proposedDate ? String(params.proposedDate).slice(0, 10) : targetOrder.proposedDate,
    proposedQuantity:
      params.proposedQuantity !== undefined && Number(params.proposedQuantity) > 0
        ? Number(params.proposedQuantity)
        : targetOrder.proposedQuantity,
    proposedAmount:
      params.proposedAmount !== undefined && Number(params.proposedAmount) >= 0
        ? Math.round(Number(params.proposedAmount))
        : targetOrder.proposedAmount,
    proposalNote:
      params.proposalNote !== undefined ? String(params.proposalNote).slice(0, 240) : targetOrder.proposalNote,
    updatedBy: 'supplier',
    updatedAt: nowIso,
  };

  const firstWord = updatedOrder.itemName.toLowerCase().split(/[\s(]/)[0];
  const invMatch =
    working.inventory.find((i) => i.name.toLowerCase() === updatedOrder.itemName.toLowerCase()) ||
    working.inventory.find((i) => firstWord.length >= 3 && i.name.toLowerCase().includes(firstWord));

  // Digital Invoice Auto-Push when Packed / OutForDelivery / Dispatched
  if (nextStatus === 'Packed' || nextStatus === 'OutForDelivery' || nextStatus === 'Dispatched') {
    const invoiceNo =
      updatedOrder.dispatchedInvoice?.invoiceNo ||
      `INV-${new Date().getFullYear()}-${String(Math.floor(1000 + Math.random() * 9000))}`;
    const batchNumber =
      updatedOrder.dispatchedInvoice?.batchNumber ||
      `B-${new Date().toISOString().slice(2, 7).replace('-', '')}-${String(Math.floor(10 + Math.random() * 89))}`;
    const expDate = new Date(Date.now() + 180 * 86400000).toISOString().slice(0, 10);

    const invoice: DispatchedInvoice = {
      invoiceNo,
      dispatchedAt: nowIso,
      autoPushedToInventory: true,
      batchNumber,
      expiryDate: invMatch?.expiryDate || expDate,
      totalAmount: updatedOrder.amount,
      lineItems: [
        {
          itemName: updatedOrder.itemName,
          quantity: updatedOrder.quantity,
          unit: updatedOrder.unit,
          unitCost: Math.round(updatedOrder.amount / Math.max(1, updatedOrder.quantity)),
          batchNumber,
          expiryDate: invMatch?.expiryDate || expDate,
        },
      ],
    };
    updatedOrder.dispatchedInvoice = invoice;
    updatedOrder.stockoutRiskDuringDelay = undefined;

    if (invMatch) {
      invMatch.incomingQty = updatedOrder.quantity;
      invMatch.incomingInvoiceRef = invoiceNo;
      invMatch.incomingOrderId = updatedOrder.id;
      invMatch.batchNumber = batchNumber;
      invMatch.updatedAt = nowIso;
    }

    appendAgentEvent(working, {
      agentName: 'SupplyChainSyncAgent',
      title: `${supplier.name} marked ${updatedOrder.itemName} as ${nextStatus}`,
      detail: `Invoice ${invoiceNo} (${updatedOrder.quantity} ${updatedOrder.unit}) auto-pushed to Shopkeeper inventory for 1-tap Stock In.`,
      status: 'executed',
      targetRole: 'both',
      orderId: updatedOrder.id,
    });
  } else if (nextStatus === 'Delayed') {
    const analytics = computeShopAnalytics(
      working.transactions,
      working.expenses,
      working.inventory,
      working.deliveries,
      working.shop.language
    );
    const risk = recalculateDelayRiskAndSubstitutes(
      updatedOrder,
      working.inventory,
      working.suppliers,
      analytics
    );
    updatedOrder.stockoutRiskDuringDelay = risk;

    appendAgentEvent(working, {
      agentName: 'SupplyChainSyncAgent',
      title: `Delay Risk Alert: ${updatedOrder.itemName} delayed until ${nextDate}`,
      detail: risk
        ? `${risk.daysOfStockLeft}d stock left · ${risk.substituteSuggestion}`
        : updatedOrder.reason || 'Supplier reported transport delay.',
      status: 'alert',
      targetRole: 'both',
      orderId: updatedOrder.id,
    });
  } else if (nextStatus === 'Delivered') {
    if (invMatch && invMatch.incomingOrderId === updatedOrder.id) {
      invMatch.quantity += invMatch.incomingQty || updatedOrder.quantity;
      invMatch.incomingQty = 0;
      invMatch.incomingInvoiceRef = undefined;
      invMatch.incomingOrderId = undefined;
      invMatch.syncVersion += 1;
      invMatch.updatedAt = nowIso;
    }
    updatedOrder.stockoutRiskDuringDelay = undefined;
    appendAgentEvent(working, {
      agentName: 'SupplyChainSyncAgent',
      title: `${supplier.name} marked ${updatedOrder.itemName} Delivered`,
      detail: `${updatedOrder.quantity} ${updatedOrder.unit} confirmed delivered.`,
      status: 'executed',
      targetRole: 'both',
      orderId: updatedOrder.id,
    });
  } else if (nextStatus === 'Confirmed') {
    updatedOrder.stockoutRiskDuringDelay = undefined;
    appendAgentEvent(working, {
      agentName: 'SupplyChainSyncAgent',
      title: `${supplier.name} confirmed PO for ${updatedOrder.itemName}`,
      detail: `${updatedOrder.quantity} ${updatedOrder.unit} scheduled for ${nextDate}.`,
      status: 'executed',
      targetRole: 'both',
      orderId: updatedOrder.id,
    });
  }

  working.deliveries = working.deliveries.map((d) => (d.id === updatedOrder.id ? updatedOrder : d));
  return { nextState: working, updatedOrder };
}

function findSupplierByInviteToken(token: string): {
  shopState: ShopState;
  supplier: Supplier;
} | null {
  for (const state of shopStore.values()) {
    const found = state.suppliers.find((s) => s.inviteToken === token || s.id === token);
    if (found) {
      return { shopState: state, supplier: found };
    }
  }
  return null;
}

app.get('/api/health', (_req, res) => {
  res.json({ ok: true, service: 'galla-guru' });
});

// Real-time SSE stream scoped to a shopId
app.get('/api/realtime/:shopId', (req, res) => {
  const shopId = String(req.params.shopId || '').slice(0, 128);
  if (!shopId) {
    res.status(400).json({ error: 'Invalid shopId' });
    return;
  }

  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache, no-transform');
  res.setHeader('Connection', 'keep-alive');
  res.flushHeaders?.();

  if (!sseClientsByShop.has(shopId)) {
    sseClientsByShop.set(shopId, new Set());
  }
  const set = sseClientsByShop.get(shopId)!;
  set.add(res);

  res.write(`event: connected\ndata: ${JSON.stringify({ shopId, ts: Date.now() })}\n\n`);

  const keepAlive = setInterval(() => {
    try {
      res.write(`: ping\n\n`);
    } catch {
      clearInterval(keepAlive);
    }
  }, 25000);

  req.on('close', () => {
    clearInterval(keepAlive);
    set.delete(res);
  });
});

// Sync ShopState from shopkeeper client to server hub
app.post('/api/sync/shop', (req, res) => {
  const { state } = req.body as { state?: ShopState };
  if (!state || !state.shop || !state.shop.id) {
    res.status(400).json({ error: 'Missing state.shop.id' });
    return;
  }
  const shopId = String(state.shop.id).slice(0, 128);
  const existing = shopStore.get(shopId);

  // Merge server-side supplier updates, agentEvents, & order messages if newer so concurrent updates aren't clobbered
  const mergedMessages = [...(state.orderMessages || [])];
  const mergedAgentEvents = [...(state.agentEvents || [])];
  if (existing) {
    const seenIds = new Set(mergedMessages.map((m) => m.id));
    for (const m of existing.orderMessages || []) {
      if (!seenIds.has(m.id)) {
        mergedMessages.push(m);
      }
    }
    mergedMessages.sort((a, b) => a.timestamp.localeCompare(b.timestamp));

    const seenEvtIds = new Set(mergedAgentEvents.map((e) => e.id));
    for (const e of existing.agentEvents || []) {
      if (!seenEvtIds.has(e.id)) {
        mergedAgentEvents.push(e);
      }
    }
    mergedAgentEvents.sort((a, b) => b.timestamp.localeCompare(a.timestamp));
  }

  const nextState: ShopState = {
    ...state,
    orderMessages: mergedMessages,
    agentEvents: mergedAgentEvents.slice(0, 40),
    neighborhoodIntel: state.neighborhoodIntel || existing?.neighborhoodIntel,
    growthMissions:
      state.growthMissions && state.growthMissions.length > 0
        ? state.growthMissions
        : existing?.growthMissions,
    khataAccounts:
      state.khataAccounts && state.khataAccounts.length > 0
        ? state.khataAccounts
        : existing?.khataAccounts,
    notes: Array.isArray(state.notes) ? state.notes : existing?.notes || [],
  };

  shopStore.set(shopId, nextState);
  broadcastToShop(shopId, 'state:sync', {
    shopId,
    updatedAt: new Date().toISOString(),
    source: 'client_sync',
  });
  res.json({ ok: true, shopId });
});

app.get('/api/sync/shop/:shopId', (req, res) => {
  const shopId = String(req.params.shopId || '').slice(0, 128);
  const state = shopStore.get(shopId);
  if (!state) {
    res.status(404).json({ error: 'Shop not found' });
    return;
  }
  res.json({ state });
});

// Resolve supplier invite link or demo portal token
app.get('/api/supplier/invite/:token', (req, res) => {
  const token = String(req.params.token || '').slice(0, 128);
  const match = findSupplierByInviteToken(token);
  if (!match) {
    // Fallback to demo_shop_1's primary supplier if token is demo
    if (token === 'demo') {
      const demo = shopStore.get('demo_shop_1') || initialDemo;
      const sup = demo.suppliers[0];
      res.json({
        shop: {
          id: demo.shop.id,
          shopName: demo.shop.shopName,
          address: demo.shop.address,
          shopType: demo.shop.shopType,
          ownerName: demo.shop.ownerName,
          ownerPhone: demo.shop.ownerPhone,
          language: demo.shop.language,
        },
        supplier: sup,
        orders: demo.deliveries.filter((d) => d.supplierId === sup.id),
        messages: (demo.orderMessages || []).filter((m) => m.supplierId === sup.id),
      });
      return;
    }
    res.status(404).json({ error: 'Invite link not found or expired.' });
    return;
  }

  const { shopState, supplier } = match;
  res.json({
    shop: {
      id: shopState.shop.id,
      shopName: shopState.shop.shopName,
      address: shopState.shop.address,
      shopType: shopState.shop.shopType,
      ownerName: shopState.shop.ownerName,
      ownerPhone: shopState.shop.ownerPhone,
      language: shopState.shop.language,
    },
    supplier,
    orders: shopState.deliveries.filter((d) => d.supplierId === supplier.id),
    messages: (shopState.orderMessages || []).filter((m) => m.supplierId === supplier.id),
  });
});

// Lightweight supplier onboarding / connect via invite token (name + phone, no heavy signup)
app.post('/api/supplier/connect', (req, res) => {
  const { token, name, phone } = req.body as {
    token?: string;
    name?: string;
    phone?: string;
  };
  if (!token || !name || !phone) {
    res.status(400).json({ error: 'Missing token, name, or phone.' });
    return;
  }

  const cleanPhone = String(phone).replace(/\D/g, '').slice(-10);
  if (!/^\d{10}$/.test(cleanPhone)) {
    res.status(400).json({ error: 'Please enter a valid 10-digit phone number.' });
    return;
  }

  const match = findSupplierByInviteToken(token);
  if (!match) {
    res.status(404).json({ error: 'Invite token not found.' });
    return;
  }

  const { shopState, supplier } = match;
  const nowIso = new Date().toISOString();
  const updatedSupplier: Supplier = {
    ...supplier,
    name: String(name).trim().slice(0, 120) || supplier.name,
    phone: cleanPhone,
    connectionStatus: 'Connected',
    connectedAt: nowIso,
  };

  const nextState: ShopState = {
    ...shopState,
    suppliers: shopState.suppliers.map((s) => (s.id === supplier.id ? updatedSupplier : s)),
  };
  shopStore.set(shopState.shop.id, nextState);
  broadcastToShop(shopState.shop.id, 'supplier:connected', {
    shopId: shopState.shop.id,
    supplier: updatedSupplier,
  });

  res.json({
    ok: true,
    supplier: updatedSupplier,
    shop: nextState.shop,
    orders: nextState.deliveries.filter((d) => d.supplierId === supplier.id),
    messages: (nextState.orderMessages || []).filter((m) => m.supplierId === supplier.id),
  });
});

// Supplier Portal snapshot: incoming POs + connected shops directory + predicted restock risks
app.get('/api/supplier/portal', (req, res) => {
  const requestedShopId = req.query.shopId ? String(req.query.shopId) : '';
  const requestedSupplierId = req.query.supplierId ? String(req.query.supplierId) : '';
  const requestedSupplierPhone = req.query.supplierPhone ? String(req.query.supplierPhone).replace(/\D/g, '').slice(-10) : '';
  const requestedToken = req.query.token ? String(req.query.token) : '';

  let state = requestedShopId ? shopStore.get(requestedShopId) : undefined;
  let matchedSup: Supplier | undefined;

  if (requestedToken && requestedToken !== 'demo') {
    const match = findSupplierByInviteToken(requestedToken);
    if (match) {
      if (!state) state = match.shopState;
      matchedSup = match.supplier;
    }
  }

  if (!state && requestedSupplierPhone) {
    for (const sState of shopStore.values()) {
      const supMatch = sState.suppliers.find(
        (sup) => sup.phone.replace(/\D/g, '').slice(-10) === requestedSupplierPhone
      );
      if (supMatch) {
        state = sState;
        matchedSup = matchedSup || supMatch;
        break;
      }
    }
  }

  if (!state) {
    state = shopStore.get('demo_shop_1') || initialDemo;
  }

  if (!matchedSup) {
    matchedSup =
      state.suppliers.find(
        (s) =>
          s.id === requestedSupplierId ||
          s.inviteToken === requestedSupplierId ||
          (requestedSupplierPhone && s.phone.replace(/\D/g, '').slice(-10) === requestedSupplierPhone)
      ) || state.suppliers[0];
  }

  const targetPhone = (requestedSupplierPhone || matchedSup?.phone || '').replace(/\D/g, '').slice(-10);
  const connectedShops: Array<{
    shopId: string;
    shopName: string;
    address: string;
    ownerPhone?: string;
    supplierId: string;
    pendingOrdersCount: number;
  }> = [];

  for (const sState of shopStore.values()) {
    const sup = sState.suppliers.find(
      (x) =>
        (targetPhone && x.phone.replace(/\D/g, '').slice(-10) === targetPhone) ||
        (matchedSup && (x.id === matchedSup.id || x.name.toLowerCase() === matchedSup.name.toLowerCase()))
    );
    if (sup) {
      connectedShops.push({
        shopId: sState.shop.id,
        shopName: sState.shop.shopName,
        address: sState.shop.address,
        ownerPhone: sState.shop.ownerPhone,
        supplierId: sup.id,
        pendingOrdersCount: sState.deliveries.filter(
          (d) => d.supplierId === sup.id && d.status !== 'Delivered'
        ).length,
      });
    }
  }

  const analytics = computeShopAnalytics(
    state.transactions,
    state.expenses,
    state.inventory,
    state.deliveries,
    state.shop.language
  );

  const restockRisks = matchedSup
    ? computeShopRestockRisksForSupplier(state, matchedSup, analytics)
    : [];

  res.json({
    shop: state.shop,
    supplier: matchedSup,
    allSuppliers: state.suppliers,
    connectedShops,
    orders: matchedSup ? state.deliveries.filter((d) => d.supplierId === matchedSup!.id) : state.deliveries,
    messages: matchedSup
      ? (state.orderMessages || []).filter((m) => m.supplierId === matchedSup!.id)
      : state.orderMessages || [],
    restockRisks,
    agentEvents: (state.agentEvents || []).filter(
      (e) => e.targetRole === 'supplier' || e.targetRole === 'both'
    ),
  });
});

// Update supplier warehouse location & delivery radius
app.post('/api/supplier/location', (req, res) => {
  const { shopId = 'demo_shop_1', supplierId, name, phone, warehouseAddress, lat, lng, radiusMeters } =
    req.body as {
      shopId?: string;
      supplierId?: string;
      name?: string;
      phone?: string;
      warehouseAddress?: string;
      lat?: number;
      lng?: number;
      radiusMeters?: number;
    };

  const state = shopStore.get(shopId) || shopStore.get('demo_shop_1');
  if (!state || !supplierId) {
    res.status(404).json({ error: 'Shop or supplier not found.' });
    return;
  }

  const target = state.suppliers.find((s) => s.id === supplierId || s.inviteToken === supplierId);
  if (!target) {
    res.status(404).json({ error: 'Supplier not found.' });
    return;
  }

  const updatedSupplier: Supplier = {
    ...target,
    name: name ? String(name).trim().slice(0, 120) : target.name,
    phone: phone ? String(phone).replace(/\D/g, '').slice(-10) : target.phone,
    warehouseAddress:
      warehouseAddress !== undefined ? String(warehouseAddress).slice(0, 200) : target.warehouseAddress,
    lat: typeof lat === 'number' && Number.isFinite(lat) ? lat : target.lat,
    lng: typeof lng === 'number' && Number.isFinite(lng) ? lng : target.lng,
    radiusMeters: typeof radiusMeters === 'number' && radiusMeters > 0 ? radiusMeters : target.radiusMeters,
    connectionStatus: 'Connected',
    connectedAt: target.connectedAt || new Date().toISOString(),
  };

  const nextState: ShopState = {
    ...state,
    suppliers: state.suppliers.map((s) => (s.id === target.id ? updatedSupplier : s)),
  };
  appendAgentEvent(nextState, {
    agentName: 'SupplyChainSyncAgent',
    title: `${updatedSupplier.name} updated warehouse zone (${Math.round((updatedSupplier.radiusMeters || 5000) / 1000)} km)`,
    detail: updatedSupplier.warehouseAddress || 'Warehouse coordinates synced to neighborhood delivery radar.',
    status: 'executed',
    targetRole: 'both',
  });
  shopStore.set(state.shop.id, nextState);
  broadcastToShop(state.shop.id, 'state:sync', { shopId: state.shop.id, updatedAt: new Date().toISOString() });

  res.json({ ok: true, supplier: updatedSupplier });
});

// Proactive Restock Dispatch by Supplier from Predicted Risk Feed
app.post('/api/supplier/proactive-restock-offer', (req, res) => {
  const { shopId = 'demo_shop_1', supplierId, itemId, quantity, mode = 'OutForDelivery' } = req.body as {
    shopId?: string;
    supplierId?: string;
    itemId?: string;
    quantity?: number;
    mode?: 'Confirmed' | 'OutForDelivery';
  };

  const state = shopStore.get(shopId);
  if (!state) {
    res.status(404).json({ error: 'Shop not found.' });
    return;
  }

  const supplier = state.suppliers.find((s) => s.id === supplierId || s.inviteToken === supplierId);
  const item = state.inventory.find((i) => i.id === itemId);
  if (!supplier || !item) {
    res.status(404).json({ error: 'Supplier or item not found.' });
    return;
  }

  const qty = Math.max(5, Math.round(Number(quantity) || item.reorderLevel * 2));
  const nowIso = new Date().toISOString();
  const expectedDate = new Date(Date.now() + 86400000).toISOString().slice(0, 10);

  const newOrder: DeliveryOrder = {
    id: `del_pro_${Date.now()}`,
    supplierId: supplier.id,
    supplierName: supplier.name,
    itemName: item.name,
    quantity: qty,
    unit: item.unit,
    amount: Math.round((item.costPrice || 40) * qty),
    expectedDate,
    status: 'Pending',
    autoDraftedByAgent: true,
    updatedBy: 'supplier',
    updatedAt: nowIso,
  };

  const working: ShopState = {
    ...state,
    deliveries: [newOrder, ...state.deliveries],
  };

  const { nextState, updatedOrder } = applySupplierOrderUpdate(working, supplier, newOrder, {
    status: mode,
    expectedDate,
  });

  shopStore.set(state.shop.id, nextState);
  broadcastToShop(state.shop.id, 'order:updated', { shopId: state.shop.id, order: updatedOrder });
  broadcastToShop(state.shop.id, 'state:sync', { shopId: state.shop.id, updatedAt: nowIso });

  res.json({ ok: true, order: updatedOrder, state: nextState });
});

// Supplier updates order status, date, delay reason, or counter-proposal
app.post('/api/supplier/order-update', (req, res) => {
  const {
    shopId,
    token,
    orderId,
    status,
    expectedDate,
    reason,
    proposedDate,
    proposedQuantity,
    proposedAmount,
    proposalNote,
  } = req.body as {
    shopId?: string;
    token?: string;
    orderId?: string;
    status?: DeliveryStatus;
    expectedDate?: string;
    reason?: string;
    proposedDate?: string;
    proposedQuantity?: number;
    proposedAmount?: number;
    proposalNote?: string;
  };

  if (!shopId || !token || !orderId) {
    res.status(400).json({ error: 'Missing shopId, token, or orderId.' });
    return;
  }

  const state = shopStore.get(shopId);
  if (!state) {
    res.status(404).json({ error: 'Shop not found.' });
    return;
  }

  const supplier = state.suppliers.find((s) => s.inviteToken === token || s.id === token);
  if (!supplier) {
    res.status(403).json({ error: 'Invalid supplier invite token.' });
    return;
  }

  const targetOrder = state.deliveries.find((d) => d.id === orderId && d.supplierId === supplier.id);
  if (!targetOrder) {
    res.status(404).json({ error: 'Order not found for this supplier.' });
    return;
  }

  const { nextState, updatedOrder } = applySupplierOrderUpdate(state, supplier, targetOrder, {
    status,
    expectedDate,
    reason,
    proposedDate,
    proposedQuantity,
    proposedAmount,
    proposalNote,
  });

  shopStore.set(shopId, nextState);
  broadcastToShop(shopId, 'order:updated', { shopId, order: updatedOrder });
  broadcastToShop(shopId, 'state:sync', { shopId, updatedAt: new Date().toISOString() });

  res.json({ ok: true, order: updatedOrder, state: nextState });
});

// Order-scoped real-time chat between shopkeeper and supplier
app.post('/api/orders/:orderId/chat', (req, res) => {
  const orderId = String(req.params.orderId || '').slice(0, 128);
  const { shopId, senderRole, senderName, text, token } = req.body as {
    shopId?: string;
    senderRole?: 'shopkeeper' | 'supplier';
    senderName?: string;
    text?: string;
    token?: string;
  };

  if (!shopId || !senderRole || !text || !text.trim()) {
    res.status(400).json({ error: 'Missing required message fields.' });
    return;
  }

  const state = shopStore.get(shopId);
  if (!state) {
    res.status(404).json({ error: 'Shop not found.' });
    return;
  }

  const order = state.deliveries.find((d) => d.id === orderId);
  if (!order) {
    res.status(404).json({ error: 'Order not found.' });
    return;
  }

  if (senderRole === 'supplier') {
    const sup = state.suppliers.find(
      (s) => s.id === order.supplierId && (s.inviteToken === token || s.id === token)
    );
    if (!sup) {
      res.status(403).json({ error: 'Invalid supplier token for this order chat.' });
      return;
    }
  }

  const msg: OrderChatMessage = {
    id: `chat_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    orderId,
    shopId,
    supplierId: order.supplierId,
    senderRole: senderRole === 'supplier' ? 'supplier' : 'shopkeeper',
    senderName: String(senderName || (senderRole === 'supplier' ? order.supplierName : state.shop.ownerName)).slice(0, 100),
    text: String(text).trim().slice(0, 1000),
    timestamp: new Date().toISOString(),
    readByShopkeeper: senderRole === 'shopkeeper',
    readBySupplier: senderRole === 'supplier',
  };

  const nextState: ShopState = {
    ...state,
    orderMessages: [...(state.orderMessages || []), msg],
  };
  shopStore.set(shopId, nextState);
  broadcastToShop(shopId, 'chat:message', { shopId, message: msg });

  res.json({ ok: true, message: msg });
});

// ---------------------------------------------------------------------------
// Gemini Powered Endpoints (Onboarding Voice/Photo, Paste-a-Message, UPI, Guru)
// ---------------------------------------------------------------------------

// A. Parse natural speech (EN/HI/MR/Hinglish) into structured inventory items
app.post('/api/stock/parse-speech', async (req, res) => {
  try {
    const ai = getAiClient();
    if (!ai) {
      res.status(503).json({
        error: 'Gemini API key is not configured on the server. Add GEMINI_API_KEY in Settings > Secrets.',
      });
      return;
    }

    const { transcript, shopType = 'kirana', language = 'en' } = req.body as {
      transcript?: string;
      shopType?: ShopType;
      language?: Language;
    };

    if (!transcript || !transcript.trim()) {
      res.status(400).json({ error: 'Missing speech transcript.' });
      return;
    }

    const response = await ai.models.generateContent({
      model: MODEL_ID,
      contents:
        `Shop type: ${shopType}. UI language: ${language}.\n` +
        `Shopkeeper spoken input (could be English, Hindi, Marathi, or mixed): "${transcript}"\n\n` +
        `Extract every product mentioned into structured inventory items. ` +
        `For clothing shops, capture size (e.g. M, L, XL, 32, Free) and sellingPrice when prices like "at 800" are mentioned. ` +
        `Auto-suggest a sensible reorderLevel (around 25-30% of quantity, minimum 2). ` +
        `unit must be one of: kg, pcs, packet, litre, box, strip.`,
      config: {
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              name: { type: Type.STRING },
              category: { type: Type.STRING },
              quantity: { type: Type.NUMBER },
              unit: { type: Type.STRING },
              size: { type: Type.STRING },
              costPrice: { type: Type.NUMBER },
              sellingPrice: { type: Type.NUMBER },
              reorderLevel: { type: Type.NUMBER },
            },
            required: ['name', 'category', 'quantity', 'unit', 'reorderLevel'],
          },
        },
      },
    });

    const parsed = JSON.parse((response.text ?? '[]').trim()) as Array<Record<string, unknown>>;
    const items: ParsedStockDraftItem[] = parsed
      .filter((r) => String(r.name || '').trim().length > 0)
      .map((r, idx) => {
        const qty = Math.max(0, Number(r.quantity) || 1);
        const sell = Math.max(0, Number(r.sellingPrice) || 0);
        const cost = Math.max(0, Number(r.costPrice) || (sell > 0 ? Math.round(sell * 0.8) : 0));
        return {
          id: `voice_${Date.now()}_${idx}`,
          name: String(r.name).slice(0, 120),
          category: String(r.category || 'General').slice(0, 60),
          quantity: qty,
          unit: normalizeUnit(r.unit),
          size: r.size ? String(r.size).slice(0, 32) : undefined,
          reorderLevel: Math.max(1, Math.round(Number(r.reorderLevel) || Math.max(2, qty * 0.25))),
          costPrice: cost,
          sellingPrice: sell,
          supplierName: '',
        };
      });

    res.json({ items });
  } catch (err) {
    console.error('Speech stock parse error:', err);
    res.status(500).json({
      error: err instanceof Error ? err.message : 'Could not parse spoken stock items.',
    });
  }
});

// B. Invoice & Shelf Vision Agent: Parse shelf photos OR wholesale bill photos/PDFs into structured inventory rows (with optional auto-apply)
async function handleParsePhotosOrInvoice(req: express.Request, res: express.Response) {
  try {
    const ai = getAiClient();
    if (!ai) {
      res.status(503).json({
        error: 'Gemini API key is not configured on the server. Add GEMINI_API_KEY in Settings > Secrets.',
      });
      return;
    }

    const { images, shopType = 'kirana', shopId, autoApply = false } = req.body as {
      images?: Array<{ base64: string; mimeType: string }>;
      shopType?: ShopType;
      shopId?: string;
      autoApply?: boolean;
    };

    if (!images || images.length === 0) {
      res.status(400).json({ error: 'Please upload at least one photo or PDF.' });
      return;
    }

    const allowedMime = ['image/png', 'image/jpeg', 'image/webp', 'application/pdf'];
    const parts: Array<{ inlineData: { mimeType: string; data: string } } | { text: string }> = [];

    for (const img of images.slice(0, 5)) {
      if (!allowedMime.includes(img.mimeType)) {
        res.status(400).json({ error: 'Unsupported format. Use PNG, JPG, WebP, or PDF.' });
        return;
      }
      const cleanBase64 = img.base64.includes(',') ? img.base64.split(',')[1] : img.base64;
      parts.push({
        inlineData: {
          mimeType: img.mimeType,
          data: cleanBase64,
        },
      });
    }

    parts.push({
      text:
        `Analyze these shelf, stock, or wholesale supplier bill photos/PDFs for an Indian ${shopType} shop. ` +
        `Identify every visible product or invoice line item, extract quantity, unit (kg, pcs, packet, litre, box, strip), ` +
        `category, batchNumber (if printed on bill/pack), expiryDate (YYYY-MM-DD if visible), supplierName (distributor/wholesaler name on bill header if visible), ` +
        `size (for clothing), costPrice/sellingPrice if visible, and a short confidenceNote if estimated from a shelf photo.`,
    });

    const response = await ai.models.generateContent({
      model: MODEL_ID,
      contents: { parts },
      config: {
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              name: { type: Type.STRING },
              category: { type: Type.STRING },
              quantity: { type: Type.NUMBER },
              unit: { type: Type.STRING },
              size: { type: Type.STRING },
              batchNumber: { type: Type.STRING },
              expiryDate: { type: Type.STRING },
              supplierName: { type: Type.STRING },
              costPrice: { type: Type.NUMBER },
              sellingPrice: { type: Type.NUMBER },
              reorderLevel: { type: Type.NUMBER },
              confidenceNote: { type: Type.STRING },
            },
            required: ['name', 'category', 'quantity', 'unit'],
          },
        },
      },
    });

    const parsed = JSON.parse((response.text ?? '[]').trim()) as Array<Record<string, unknown>>;
    const items: ParsedStockDraftItem[] = parsed
      .filter((r) => String(r.name || '').trim().length > 0)
      .map((r, idx) => {
        const qty = Math.max(1, Math.round(Number(r.quantity) || 5));
        const sell = Math.max(0, Number(r.sellingPrice) || 0);
        const cost = Math.max(0, Number(r.costPrice) || (sell > 0 ? Math.round(sell * 0.8) : 0));
        return {
          id: `vision_${Date.now()}_${idx}`,
          name: String(r.name).slice(0, 120),
          category: String(r.category || 'General').slice(0, 60),
          quantity: qty,
          unit: normalizeUnit(r.unit),
          size: r.size ? String(r.size).slice(0, 32) : undefined,
          batchNumber: r.batchNumber ? String(r.batchNumber).slice(0, 48) : undefined,
          expiryDate: r.expiryDate ? String(r.expiryDate).slice(0, 10) : undefined,
          reorderLevel: Math.max(2, Math.round(Number(r.reorderLevel) || Math.max(2, qty * 0.25))),
          costPrice: cost,
          sellingPrice: sell,
          supplierName: r.supplierName ? String(r.supplierName).slice(0, 100) : '',
          isEstimate: true,
          confidenceNote: r.confidenceNote ? String(r.confidenceNote).slice(0, 120) : 'Extracted by Invoice Vision Agent',
        };
      });

    if (autoApply && shopId && shopStore.has(shopId)) {
      const current = shopStore.get(shopId)!;
      const working: ShopState = JSON.parse(JSON.stringify(current)) as ShopState;
      const nowIso = new Date().toISOString();

      for (const draft of items) {
        const existing = findBestInventoryMatch(working.inventory, draft.name);
        if (existing) {
          existing.quantity += draft.quantity;
          if (draft.batchNumber) existing.batchNumber = draft.batchNumber;
          if (draft.expiryDate) existing.expiryDate = draft.expiryDate;
          if (draft.costPrice > 0) existing.costPrice = draft.costPrice;
          if (draft.sellingPrice > 0) existing.sellingPrice = draft.sellingPrice;
          if (draft.supplierName) existing.supplierName = draft.supplierName;
          existing.syncVersion += 1;
          existing.updatedAt = nowIso;
        } else {
          working.inventory.unshift({
            id: `inv_vis_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
            name: draft.name,
            category: draft.category,
            quantity: draft.quantity,
            unit: draft.unit,
            size: draft.size,
            batchNumber: draft.batchNumber,
            expiryDate: draft.expiryDate,
            reorderLevel: draft.reorderLevel,
            costPrice: draft.costPrice,
            sellingPrice: draft.sellingPrice || Math.round(draft.costPrice * 1.25),
            supplierName: draft.supplierName || working.suppliers[0]?.name || 'Wholesale Direct',
            syncVersion: 1,
            updatedAt: nowIso,
          });
        }
      }

      appendAgentEvent(working, {
        agentName: 'InvoiceVisionAgent',
        title: `Auto-ingested ${items.length} SKUs from wholesale invoice/photo`,
        detail: items.slice(0, 3).map((i) => `${i.name} (+${i.quantity} ${i.unit})`).join(', '),
        status: 'executed',
        targetRole: 'shopkeeper',
      });

      shopStore.set(shopId, working);
      broadcastToShop(shopId, 'state:sync', { shopId, updatedAt: nowIso });
      res.json({ items, applied: true, updatedState: working });
      return;
    }

    res.json({ items, applied: false });
  } catch (err) {
    console.error('Photo/PDF stock parse error:', err);
    res.status(500).json({
      error: err instanceof Error ? err.message : 'Unreadable document or extraction failed. Please try a clearer image/PDF.',
    });
  }
}

app.post('/api/stock/parse-photos', handleParsePhotosOrInvoice);
app.post('/api/agents/invoice-vision', handleParsePhotosOrInvoice);

// UPI & POS Depletion + Autonomous Reorder Execution Agent
app.post('/api/agents/upi-ingest', (req, res) => {
  const { shopId, transactions = [] } = req.body as {
    shopId?: string;
    transactions?: UpiTransaction[];
  };
  if (!shopId || !Array.isArray(transactions) || transactions.length === 0) {
    res.status(400).json({ error: 'Missing shopId or transactions.' });
    return;
  }
  const state = shopStore.get(shopId);
  if (!state) {
    res.status(404).json({ error: 'Shop not found.' });
    return;
  }

  const { nextState, decrementedItems, autoDraftedOrders } = runUpiDepletionAndAutoReorder(state, transactions);
  shopStore.set(shopId, nextState);
  broadcastToShop(shopId, 'state:sync', { shopId, updatedAt: new Date().toISOString() });

  res.json({ ok: true, state: nextState, decrementedItems, autoDraftedOrders });
});

// Hyperlocal Maps + Gemini Neighborhood Demand Scan
app.post('/api/agents/neighborhood-scan', async (req, res) => {
  const { shopId } = req.body as { shopId?: string };
  if (!shopId) {
    res.status(400).json({ error: 'Missing shopId.' });
    return;
  }
  const state = shopStore.get(shopId);
  if (!state) {
    res.status(404).json({ error: 'Shop not found.' });
    return;
  }

  const working: ShopState = JSON.parse(JSON.stringify(state)) as ShopState;
  const analytics = computeShopAnalytics(
    working.transactions,
    working.expenses,
    working.inventory,
    working.deliveries,
    working.shop.language
  );
  const radius = working.shop.radiusMeters || 500;
  const ai = getAiClient();

  let intel: NeighborhoodIntel | null = null;
  let missions: GrowthMission[] = [];

  if (ai) {
    try {
      // Pass 1: Google Maps Grounding around pinned coordinates (NO JSON mode / schema in this call)
      const mapsResponse = await ai.models.generateContent({
        model: MODEL_ID,
        contents:
          `Analyze the real local neighborhood within ${radius}m around latitude ${working.shop.lat}, longitude ${working.shop.lng} (${working.shop.address}).\n` +
          `Identify nearby residential complexes, schools/colleges, offices, gyms, clinics, metro/bus stops, and local footfall drivers relevant to a ${working.shop.shopType} store named "${working.shop.shopName}".`,
        config: {
          tools: [{ googleMaps: {} }],
          toolConfig: {
            retrievalConfig: {
              latLng: { latitude: working.shop.lat, longitude: working.shop.lng },
            },
          },
        },
      });

      const groundingChunks = (
        mapsResponse.candidates?.[0]?.groundingMetadata as
          | { groundingChunks?: Array<{ maps?: { uri?: string; title?: string } }> }
          | undefined
      )?.groundingChunks;

      const groundingLinks = (groundingChunks || [])
        .filter((c) => c.maps?.uri)
        .map((c) => ({
          title: c.maps?.title || 'View on Google Maps',
          uri: c.maps!.uri!,
        }))
        .slice(0, 6);

      const mapsContext = mapsResponse.text || working.shop.address;

      // Pass 2: Structured synthesis combining grounded POIs + live shop velocity + Khata accounts
      const slowItem =
        working.inventory
          .filter((i) => i.quantity > i.reorderLevel * 1.5)
          .sort((a, b) => (analytics.itemDailyVelocity[a.id] || 0) - (analytics.itemDailyVelocity[b.id] || 0))[0] ||
        working.inventory[0];

      const structured = await ai.models.generateContent({
        model: MODEL_ID,
        contents:
          `Grounded neighborhood intelligence near (${working.shop.lat}, ${working.shop.lng}, ${radius}m):\n${mapsContext}\n\n` +
          `Current inventory items: ${working.inventory.map((i) => `${i.name} (${i.quantity} ${i.unit})`).join(', ')}\n` +
          `Suppliers: ${working.suppliers.map((s) => s.name).join(', ')}\n` +
          `Peak UPI hours: ${analytics.peakHoursLabel} on ${analytics.peakDayLabel}. Slow-moving item candidate for combo: ${slowItem?.name || 'Snacks'}.\n` +
          `Overdue Khata accounts: ${JSON.stringify(working.khataAccounts || [])}\n\n` +
          `Return JSON with:\n` +
          `1. neighborhoodType (e.g. "High-density Residential & School Zone")\n` +
          `2. summary (2 calm practical sentences)\n` +
          `3. footfallPeakNote (1 sentence linking local POIs to peak hours ${analytics.peakHoursLabel})\n` +
          `4. localPois (3-5 nearby places extracted from grounded text)\n` +
          `5. skuGaps (2 high-demand missing/understocked local SKUs NOT already well stocked, with category, unit, suggestedQty, costPrice, sellingPrice, reason, preferredSupplier from list)\n` +
          `6. promoCard (headline, offerText, whatsappCopy in ${working.shop.language}, validHours matching ${analytics.peakHoursLabel}) for a 1-click Peak-Hour Combo mission.`,
        config: {
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              neighborhoodType: { type: Type.STRING },
              summary: { type: Type.STRING },
              footfallPeakNote: { type: Type.STRING },
              localPois: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    name: { type: Type.STRING },
                    category: { type: Type.STRING },
                  },
                  required: ['name', 'category'],
                },
              },
              skuGaps: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    itemName: { type: Type.STRING },
                    category: { type: Type.STRING },
                    unit: { type: Type.STRING },
                    suggestedQty: { type: Type.NUMBER },
                    costPrice: { type: Type.NUMBER },
                    sellingPrice: { type: Type.NUMBER },
                    reason: { type: Type.STRING },
                    preferredSupplier: { type: Type.STRING },
                  },
                  required: ['itemName', 'category', 'unit', 'suggestedQty', 'costPrice', 'sellingPrice', 'reason', 'preferredSupplier'],
                },
              },
              promoCard: {
                type: Type.OBJECT,
                properties: {
                  headline: { type: Type.STRING },
                  offerText: { type: Type.STRING },
                  whatsappCopy: { type: Type.STRING },
                  validHours: { type: Type.STRING },
                },
                required: ['headline', 'offerText', 'whatsappCopy', 'validHours'],
              },
            },
            required: ['neighborhoodType', 'summary', 'footfallPeakNote', 'localPois', 'skuGaps', 'promoCard'],
          },
        },
      });

      const parsed = JSON.parse((structured.text ?? '{}').trim()) as {
        neighborhoodType?: string;
        summary?: string;
        footfallPeakNote?: string;
        localPois?: Array<{ name: string; category: string }>;
        skuGaps?: Array<{
          itemName: string;
          category: string;
          unit: string;
          suggestedQty: number;
          costPrice: number;
          sellingPrice: number;
          reason: string;
          preferredSupplier: string;
        }>;
        promoCard?: { headline: string; offerText: string; whatsappCopy: string; validHours: string };
      };

      const normalizedGaps = (parsed.skuGaps || []).slice(0, 3).map((g) => ({
        itemName: String(g.itemName).slice(0, 100),
        category: String(g.category || 'Snacks').slice(0, 60),
        unit: normalizeUnit(g.unit),
        suggestedQty: Math.max(5, Math.round(Number(g.suggestedQty) || 24)),
        costPrice: Math.max(5, Math.round(Number(g.costPrice) || 20)),
        sellingPrice: Math.max(8, Math.round(Number(g.sellingPrice) || 30)),
        reason: String(g.reason).slice(0, 200),
        preferredSupplier: String(g.preferredSupplier || working.suppliers[0]?.name || 'Sharma Traders'),
      }));

      intel = {
        analyzedAt: new Date().toISOString(),
        radiusMeters: radius,
        neighborhoodType: String(parsed.neighborhoodType || 'Hyperlocal Neighborhood Zone'),
        summary: String(parsed.summary || 'High evening retail velocity identified within pinned shop radius.'),
        footfallPeakNote: String(parsed.footfallPeakNote || `Peak UPI footfall hits between ${analytics.peakHoursLabel}.`),
        localPois: (parsed.localPois || []).slice(0, 5).map((p, idx) => ({
          name: p.name,
          category: p.category,
          uri: groundingLinks[idx]?.uri,
        })),
        skuGaps: normalizedGaps,
        groundingLinks,
      };

      const firstGap = normalizedGaps[0];
      const khataTotal = (working.khataAccounts || []).reduce((sum, k) => sum + k.balanceDue, 0);

      missions = [
        ...(firstGap
          ? [
              {
                id: `mis_sku_${Date.now()}`,
                type: 'add_local_sku_po' as const,
                title: `Stock ${firstGap.itemName} for nearby footfall`,
                insight: firstGap.reason,
                actionLabel: `Add SKU & Queue PO (${firstGap.suggestedQty} ${firstGap.unit})`,
                executed: false,
                payload: { ...firstGap },
              },
            ]
          : []),
        {
          id: `mis_promo_${Date.now()}`,
          type: 'peak_hour_promo' as const,
          title: `Peak-Hour Combo (${analytics.peakHoursLabel})`,
          insight: `Promote ${slowItem?.name || 'combo pack'} during busiest UPI hours (${analytics.peakHoursLabel}).`,
          actionLabel: 'Generate Shelf Talker & WhatsApp Promo',
          executed: false,
          promoCard: parsed.promoCard,
        },
        ...(working.khataAccounts && working.khataAccounts.length > 0
          ? [
              {
                id: `mis_khata_${Date.now()}`,
                type: 'khatabook_recovery' as const,
                title: `Recover ₹${khataTotal.toLocaleString('en-IN')} Overdue Khata Credit`,
                insight: `${working.khataAccounts.length} neighborhood accounts overdue >5 days.`,
                actionLabel: 'Send WhatsApp + UPI Pay Reminders',
                executed: false,
              },
            ]
          : []),
      ];
    } catch (err) {
      console.error('Gemini Google Maps grounding scan error, falling back:', err);
    }
  }

  if (!intel) {
    // Deterministic coordinate-aware fallback if Gemini key isn't present or fails
    const khataTotal = (working.khataAccounts || []).reduce((sum, k) => sum + k.balanceDue, 0);
    const gapSku =
      working.shop.shopType === 'clothing'
        ? {
            itemName: 'Cotton Summer Kurtis (Free Size)',
            category: 'Women',
            unit: 'pcs' as UnitType,
            suggestedQty: 20,
            costPrice: 320,
            sellingPrice: 499,
            reason: `High neighborhood apartment demand within ${radius}m of ${working.shop.address}.`,
            preferredSupplier: working.suppliers[0]?.name || 'Wholesale Partner',
          }
        : {
            itemName: 'Protein & Milk Mini Packs (200ml)',
            category: 'Beverages',
            unit: 'pcs' as UnitType,
            suggestedQty: 36,
            costPrice: 18,
            sellingPrice: 25,
            reason: `Evening commuter & school demand within ${radius}m of (${working.shop.lat.toFixed(3)}, ${working.shop.lng.toFixed(3)}).`,
            preferredSupplier: working.suppliers[0]?.name || 'Sharma Traders',
          };

    intel = {
      analyzedAt: new Date().toISOString(),
      radiusMeters: radius,
      neighborhoodType: 'Mixed Residential & Commuter Catchments',
      summary: `Scanned ${radius}m around ${working.shop.address}. Evening UPI density peaks at ${analytics.peakHoursLabel} with strong demand for grab-and-go packs.`,
      footfallPeakNote: `Highest checkout velocity recorded during ${analytics.peakHoursLabel} on ${analytics.peakDayLabel}.`,
      localPois: [
        { name: `${working.shop.address.split(',')[0]} Residential Block`, category: 'Apartments' },
        { name: 'Nearby Coaching & School Lane', category: 'Education' },
        { name: 'Evening Market & Bus Stop', category: 'Transit' },
      ],
      skuGaps: [gapSku],
      groundingLinks: [
        {
          title: `Explore ${working.shop.address} on Google Maps`,
          uri: `https://www.google.com/maps/search/?api=1&query=${working.shop.lat},${working.shop.lng}`,
        },
      ],
    };

    missions = [
      {
        id: `mis_sku_${Date.now()}`,
        type: 'add_local_sku_po',
        title: `Stock ${gapSku.itemName}`,
        insight: gapSku.reason,
        actionLabel: `Add SKU & Queue PO (${gapSku.suggestedQty} ${gapSku.unit})`,
        executed: false,
        payload: { ...gapSku },
      },
      {
        id: `mis_promo_${Date.now()}`,
        type: 'peak_hour_promo',
        title: `Peak-Hour Combo (${analytics.peakHoursLabel})`,
        insight: `Boost average bill value during ${analytics.peakHoursLabel} rush.`,
        actionLabel: 'Generate Shelf Talker & WhatsApp Promo',
        executed: false,
        promoCard: {
          headline: `${working.shop.shopName} Evening Special`,
          offerText: 'Buy 2 Family Packs & Save ₹15 via Instant UPI!',
          whatsappCopy: `Namaste! ${working.shop.shopName} mein aaj shaam ${analytics.peakHoursLabel} special combo offer — 2 Family Packs par ₹15 bachayein. Turant UPI se order book karein!`,
          validHours: analytics.peakHoursLabel,
        },
      },
      ...(working.khataAccounts && working.khataAccounts.length > 0
        ? [
            {
              id: `mis_khata_${Date.now()}`,
              type: 'khatabook_recovery' as const,
              title: `Recover ₹${khataTotal.toLocaleString('en-IN')} Overdue Khata Credit`,
              insight: `${working.khataAccounts.length} neighborhood accounts overdue >5 days.`,
              actionLabel: 'Send WhatsApp + UPI Pay Reminders',
              executed: false,
            },
          ]
        : []),
    ];
  }

  working.neighborhoodIntel = intel;
  working.growthMissions = missions;
  appendAgentEvent(working, {
    agentName: 'GuruGrowthAgent',
    title: `Completed ${radius}m hyperlocal neighborhood scan`,
    detail: `${intel.neighborhoodType} · ${missions.length} 1-click growth missions ready.`,
    status: 'executed',
    targetRole: 'shopkeeper',
  });

  shopStore.set(shopId, working);
  broadcastToShop(shopId, 'state:sync', { shopId, updatedAt: new Date().toISOString() });
  res.json({ ok: true, neighborhoodIntel: intel, growthMissions: missions, state: working });
});

// 1-Click Autonomous Growth Mission Executor
app.post('/api/agents/execute-mission', (req, res) => {
  const { shopId, missionId } = req.body as { shopId?: string; missionId?: string };
  if (!shopId || !missionId) {
    res.status(400).json({ error: 'Missing shopId or missionId.' });
    return;
  }
  const state = shopStore.get(shopId);
  if (!state) {
    res.status(404).json({ error: 'Shop not found.' });
    return;
  }

  const working: ShopState = JSON.parse(JSON.stringify(state)) as ShopState;
  const mission = (working.growthMissions || []).find((m) => m.id === missionId);
  if (!mission) {
    res.status(404).json({ error: 'Mission not found.' });
    return;
  }

  const nowIso = new Date().toISOString();
  if (mission.type === 'add_local_sku_po') {
    const p = (mission.payload || {}) as Record<string, unknown>;
    const itemName = String(p.itemName || 'High-Demand Local SKU');
    const unit = normalizeUnit(p.unit || 'pcs');
    const qty = Math.max(5, Math.round(Number(p.suggestedQty) || 24));
    const costPrice = Math.max(5, Math.round(Number(p.costPrice) || 25));
    const sellingPrice = Math.max(10, Math.round(Number(p.sellingPrice) || Math.round(costPrice * 1.28)));
    const supName = String(p.preferredSupplier || working.suppliers[0]?.name || 'Sharma Traders');
    const sup =
      working.suppliers.find((s) => s.name.toLowerCase().includes(supName.toLowerCase().split(/\s+/)[0])) ||
      working.suppliers[0];

    if (!findBestInventoryMatch(working.inventory, itemName)) {
      working.inventory.unshift({
        id: `inv_mis_${Date.now()}`,
        name: itemName,
        category: String(p.category || 'Local Demand'),
        quantity: 0,
        unit,
        reorderLevel: Math.max(4, Math.round(qty * 0.3)),
        costPrice,
        sellingPrice,
        supplierName: sup?.name || supName,
        syncVersion: 1,
        updatedAt: nowIso,
      });
    }

    const expectedDate = new Date(Date.now() + 2 * 86400000).toISOString().slice(0, 10);
    const po: DeliveryOrder = {
      id: `del_mis_${Date.now()}`,
      supplierId: sup?.id || 'sup_direct',
      supplierName: sup?.name || supName,
      itemName,
      quantity: qty,
      unit,
      amount: Math.round(costPrice * qty),
      expectedDate,
      status: 'Pending',
      autoDraftedByAgent: true,
      updatedBy: 'shopkeeper',
      updatedAt: nowIso,
    };
    working.deliveries.unshift(po);
    mission.executed = true;
    mission.executedSummary = `Added ${itemName} to catalog & queued PO (${qty} ${unit}) to ${po.supplierName}.`;

    appendAgentEvent(working, {
      agentName: 'AutonomousReorderAgent',
      title: `Mission Executed: Queued PO for ${itemName}`,
      detail: `${qty} ${unit} routed to ${po.supplierName}.`,
      status: 'queued',
      targetRole: 'both',
      orderId: po.id,
    });
  } else if (mission.type === 'peak_hour_promo') {
    mission.executed = true;
    mission.executedSummary = `Generated Peak-Hour Shelf Talker & WhatsApp Promo (${mission.promoCard?.validHours || 'Peak Hours'}).`;
    appendAgentEvent(working, {
      agentName: 'GuruGrowthAgent',
      title: 'Peak-Hour Combo Shelf Talker Ready',
      detail: mission.promoCard?.offerText || 'Printable shelf card & WhatsApp message generated.',
      status: 'executed',
      targetRole: 'shopkeeper',
    });
  } else if (mission.type === 'khatabook_recovery') {
    const accounts = working.khataAccounts || [];
    let totalDue = 0;
    for (const acc of accounts) {
      totalDue += acc.balanceDue;
      acc.reminderSentAt = nowIso;
      if (!acc.upiPayLink) {
        acc.upiPayLink = `upi://pay?pa=gallaguru@upi&pn=${encodeURIComponent(working.shop.shopName)}&am=${acc.balanceDue}&cu=INR`;
      }
    }
    mission.executed = true;
    mission.executedSummary = `Prepared & queued ${accounts.length} WhatsApp + UPI payment links (₹${totalDue.toLocaleString('en-IN')}).`;
    appendAgentEvent(working, {
      agentName: 'KhatabookRiskAgent',
      title: `Sent ${accounts.length} Khata UPI payment reminders`,
      detail: `₹${totalDue.toLocaleString('en-IN')} overdue credit queued with instant UPI pay links.`,
      status: 'executed',
      targetRole: 'shopkeeper',
    });
  }

  shopStore.set(shopId, working);
  broadcastToShop(shopId, 'state:sync', { shopId, updatedAt: nowIso });
  res.json({ ok: true, mission, state: working });
});

// Individual Khata Reminder Action
app.post('/api/khata/send-reminder', (req, res) => {
  const { shopId, accountId } = req.body as { shopId?: string; accountId?: string };
  if (!shopId || !accountId) {
    res.status(400).json({ error: 'Missing shopId or accountId.' });
    return;
  }
  const state = shopStore.get(shopId);
  if (!state) {
    res.status(404).json({ error: 'Shop not found.' });
    return;
  }
  const working: ShopState = JSON.parse(JSON.stringify(state)) as ShopState;
  const acc = (working.khataAccounts || []).find((k) => k.id === accountId);
  if (!acc) {
    res.status(404).json({ error: 'Khata account not found.' });
    return;
  }
  const nowIso = new Date().toISOString();
  acc.reminderSentAt = nowIso;
  acc.upiPayLink = `upi://pay?pa=gallaguru@upi&pn=${encodeURIComponent(working.shop.shopName)}&am=${acc.balanceDue}&cu=INR`;

  appendAgentEvent(working, {
    agentName: 'KhatabookRiskAgent',
    title: `Sent UPI Khata reminder to ${acc.customerName}`,
    detail: `₹${acc.balanceDue.toLocaleString('en-IN')} overdue (${acc.daysOverdue} days) · UPI link attached.`,
    status: 'executed',
    targetRole: 'shopkeeper',
  });

  shopStore.set(shopId, working);
  broadcastToShop(shopId, 'state:sync', { shopId, updatedAt: nowIso });
  res.json({ ok: true, account: acc, state: working });
});

// Judge-Friendly Live Demo Simulator Endpoint
app.post('/api/demo/trigger', async (req, res) => {
  const { shopId = 'demo_shop_1', scenario } = req.body as {
    shopId?: string;
    scenario?: 'supplier_delay' | 'upi_rush' | 'wholesale_invoice' | 'neighborhood_scan';
  };

  if (!scenario) {
    res.status(400).json({ error: 'Missing demo scenario.' });
    return;
  }

  let state = shopStore.get(shopId);
  if (!state) {
    state = createSeededShopState({ id: shopId, shopType: 'kirana' }, 'en');
    shopStore.set(shopId, state);
  }

  const nowIso = new Date().toISOString();

  if (scenario === 'supplier_delay') {
    const working: ShopState = JSON.parse(JSON.stringify(state)) as ShopState;
    const targetOrder =
      working.deliveries.find((d) => d.status !== 'Delivered' && d.status !== 'Delayed') ||
      working.deliveries[0];

    if (!targetOrder) {
      res.status(400).json({ error: 'No active deliveries available to delay.' });
      return;
    }

    const supplier =
      working.suppliers.find((s) => s.id === targetOrder.supplierId) || working.suppliers[0];
    const delayedDate = new Date(
      new Date(`${targetOrder.expectedDate.slice(0, 10)}T00:00:00`).getTime() + 2 * 86400000
    )
      .toISOString()
      .slice(0, 10);

    const { nextState, updatedOrder } = applySupplierOrderUpdate(working, supplier, targetOrder, {
      status: 'Delayed',
      expectedDate: delayedDate,
      reason: 'Highway transport delay (24–48 hrs) — Live Sync Simulator',
    });

    shopStore.set(shopId, nextState);
    broadcastToShop(shopId, 'order:updated', { shopId, order: updatedOrder });
    broadcastToShop(shopId, 'state:sync', { shopId, updatedAt: nowIso });
    res.json({
      ok: true,
      scenario,
      summary: `${supplier.name} marked ${updatedOrder.itemName} Delayed -> Supply Chain Sync Agent recalculated stockout risk & backup supplier.`,
      state: nextState,
    });
    return;
  }

  if (scenario === 'upi_rush') {
    const rushItems = state.inventory.slice(0, 3);
    const rushTxs: UpiTransaction[] = rushItems.map((item, idx) => {
      const qty = idx === 0 ? 4 : 3;
      const rushHour = new Date();
      rushHour.setHours(19 + (idx % 2), 15 + idx * 12, 0, 0);
      return {
        id: `tx_rush_${Date.now()}_${idx}`,
        timestamp: rushHour.toISOString(),
        amount: Math.max(85, Math.round((item.sellingPrice || 55) * qty)),
        customerName: ['Rohan Verma', 'Sneha Kulkarni', 'Amit Joshi'][idx] || 'Evening Customer',
        customerId: `rush_cust_${idx}`,
        upiApp: (['PhonePe', 'GPay', 'Paytm'] as const)[idx % 3],
        itemSummary: `${item.name} x${qty}`,
        source: 'demo',
      };
    });

    const { nextState, decrementedItems, autoDraftedOrders } = runUpiDepletionAndAutoReorder(state, rushTxs);
    shopStore.set(shopId, nextState);
    broadcastToShop(shopId, 'state:sync', { shopId, updatedAt: nowIso });

    res.json({
      ok: true,
      scenario,
      summary: `Simulated ${rushTxs.length} evening UPI rush payments: decremented ${decrementedItems.length} SKUs and auto-queued ${autoDraftedOrders.length} PO(s) to Supplier Portal.`,
      state: nextState,
    });
    return;
  }

  if (scenario === 'wholesale_invoice') {
    const working: ShopState = JSON.parse(JSON.stringify(state)) as ShopState;
    const primarySup = working.suppliers[0];
    const batchDate = new Date(Date.now() + 210 * 86400000).toISOString().slice(0, 10);
    const invItems = [
      {
        name: working.inventory[0]?.name || 'Tata Salt (1 kg)',
        category: working.inventory[0]?.category || 'Grocery',
        qty: 25,
        unit: working.inventory[0]?.unit || ('packet' as UnitType),
        batch: 'B-2612-IN1',
        expiry: batchDate,
        cost: working.inventory[0]?.costPrice || 24,
        sell: working.inventory[0]?.sellingPrice || 28,
      },
      {
        name: working.inventory[2]?.name || 'Amul Gold Milk (1 L)',
        category: working.inventory[2]?.category || 'Dairy',
        qty: 18,
        unit: working.inventory[2]?.unit || ('packet' as UnitType),
        batch: 'B-2612-IN2',
        expiry: new Date(Date.now() + 14 * 86400000).toISOString().slice(0, 10),
        cost: working.inventory[2]?.costPrice || 60,
        sell: working.inventory[2]?.sellingPrice || 66,
      },
    ];

    for (const entry of invItems) {
      const existing = findBestInventoryMatch(working.inventory, entry.name);
      if (existing) {
        existing.quantity += entry.qty;
        existing.batchNumber = entry.batch;
        existing.expiryDate = entry.expiry;
        existing.syncVersion += 1;
        existing.updatedAt = nowIso;
      } else {
        working.inventory.unshift({
          id: `inv_demo_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
          name: entry.name,
          category: entry.category,
          quantity: entry.qty,
          unit: entry.unit,
          batchNumber: entry.batch,
          expiryDate: entry.expiry,
          reorderLevel: 8,
          costPrice: entry.cost,
          sellingPrice: entry.sell,
          supplierName: primarySup?.name || 'Wholesale Partner',
          syncVersion: 1,
          updatedAt: nowIso,
        });
      }
    }

    appendAgentEvent(working, {
      agentName: 'InvoiceVisionAgent',
      title: `Ingested wholesale GST bill #GST-${Math.floor(100 + Math.random() * 899)}`,
      detail: invItems.map((i) => `${i.name} (+${i.qty} ${i.unit}, Batch ${i.batch})`).join(' · '),
      status: 'executed',
      targetRole: 'shopkeeper',
    });

    shopStore.set(shopId, working);
    broadcastToShop(shopId, 'state:sync', { shopId, updatedAt: nowIso });
    res.json({
      ok: true,
      scenario,
      summary: `Invoice Vision Agent parsed wholesale bill and stocked ${invItems.length} SKUs with batch & expiry dates.`,
      state: working,
    });
    return;
  }

  if (scenario === 'neighborhood_scan') {
    // Delegate directly to neighborhood-scan logic via internal fetch or inline fallback
    const portUrl = `http://127.0.0.1:${PORT}/api/agents/neighborhood-scan`;
    try {
      const scanRes = await fetch(portUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ shopId }),
      });
      const data = (await scanRes.json()) as { neighborhoodIntel?: NeighborhoodIntel; growthMissions?: GrowthMission[]; state?: ShopState };
      res.json({
        ok: true,
        scenario,
        summary: `Hyperlocal Maps Scan (${state.shop.radiusMeters || 500}m) generated ${data.growthMissions?.length || 0} executable Growth Missions.`,
        state: data.state || shopStore.get(shopId),
      });
      return;
    } catch (err) {
      res.status(500).json({ error: err instanceof Error ? err.message : 'Neighborhood scan failed.' });
      return;
    }
  }

  res.status(400).json({ error: `Unsupported scenario: ${scenario}` });
});

// C. Paste-a-Message: Parse pasted WhatsApp / SMS message from an offline supplier
app.post('/api/suppliers/parse-message', async (req, res) => {
  try {
    const ai = getAiClient();
    if (!ai) {
      res.status(503).json({
        error: 'Gemini API key is not configured on the server.',
      });
      return;
    }

    const { text, suppliers = [], deliveries = [], language = 'en' } = req.body as {
      text?: string;
      suppliers?: Supplier[];
      deliveries?: DeliveryOrder[];
      language?: Language;
    };

    if (!text || !text.trim()) {
      res.status(400).json({ error: 'Please paste a supplier message first.' });
      return;
    }

    const todayStr = new Date().toISOString().slice(0, 10);
    const activeOrders = deliveries
      .filter((d) => d.status !== 'Delivered')
      .map((d) => ({
        orderId: d.id,
        supplierId: d.supplierId,
        supplierName: d.supplierName,
        itemName: d.itemName,
        quantity: d.quantity,
        unit: d.unit,
        expectedDate: d.expectedDate,
        status: d.status,
      }));

    const response = await ai.models.generateContent({
      model: MODEL_ID,
      contents:
        `Today's date is ${todayStr}. UI language: ${language}.\n` +
        `Known suppliers: ${JSON.stringify(suppliers.map((s) => ({ id: s.id, name: s.name, businessName: s.businessName, items: s.itemsSupplied })))}\n` +
        `Open orders: ${JSON.stringify(activeOrders)}\n` +
        `Pasted message from supplier (English, Hindi, Marathi, or Hinglish): "${text}"\n\n` +
        `Identify the matching supplier and order (if any), determine the new status (one of: Confirmed, Dispatched, Delivered, Delayed, CounterProposed), ` +
        `calculate the newExpectedDate in YYYY-MM-DD format (if it says "2 din late" and order expectedDate exists, add 2 days to order expectedDate; if "kal", add 1 day to today), ` +
        `extract any reason (e.g. truck breakdown, stock issue), proposedQuantity, proposedAmount, and write a short confirmation question in ${language === 'hi' ? 'Hindi' : language === 'mr' ? 'Marathi' : 'English'} such as "Update Gupta Wholesale wheat delivery to 10 Dec?".`,
      config: {
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            supplierId: { type: Type.STRING },
            supplierName: { type: Type.STRING },
            orderId: { type: Type.STRING },
            itemName: { type: Type.STRING },
            newStatus: { type: Type.STRING },
            newExpectedDate: { type: Type.STRING },
            reason: { type: Type.STRING },
            proposedQuantity: { type: Type.NUMBER },
            proposedAmount: { type: Type.NUMBER },
            summary: { type: Type.STRING },
            confidence: { type: Type.STRING },
          },
          required: ['supplierName', 'itemName', 'newStatus', 'newExpectedDate', 'summary'],
        },
      },
    });

    const raw = JSON.parse((response.text ?? '{}').trim()) as Record<string, unknown>;
    const proposal: PasteMessageProposal = {
      supplierId: raw.supplierId ? String(raw.supplierId) : undefined,
      supplierName: String(raw.supplierName || activeOrders[0]?.supplierName || suppliers[0]?.name || 'Supplier'),
      orderId: raw.orderId ? String(raw.orderId) : undefined,
      itemName: String(raw.itemName || activeOrders[0]?.itemName || 'Stock'),
      newStatus: normalizeStatus(raw.newStatus),
      newExpectedDate: String(raw.newExpectedDate || todayStr).slice(0, 10),
      reason: raw.reason ? String(raw.reason).slice(0, 200) : undefined,
      proposedQuantity: Number(raw.proposedQuantity) > 0 ? Number(raw.proposedQuantity) : undefined,
      proposedAmount: Number(raw.proposedAmount) > 0 ? Math.round(Number(raw.proposedAmount)) : undefined,
      summary: String(raw.summary || 'Apply extracted delivery update?'),
      confidence: raw.confidence === 'low' || raw.confidence === 'medium' ? raw.confidence : 'high',
    };

    res.json({ proposal });
  } catch (err) {
    console.error('Paste message parse error:', err);
    res.status(500).json({
      error: err instanceof Error ? err.message : 'Failed to parse supplier message.',
    });
  }
});

// D. Parse UPI screenshot or PDF into structured transaction rows
app.post('/api/upi/parse-document', async (req, res) => {
  try {
    const ai = getAiClient();
    if (!ai) {
      res.status(503).json({
        error: 'Gemini API key is not configured on the server. Please add GEMINI_API_KEY in Settings > Secrets.',
      });
      return;
    }

    const { fileBase64, mimeType } = req.body as {
      fileBase64?: string;
      mimeType?: string;
    };

    if (!fileBase64 || !mimeType) {
      res.status(400).json({ error: 'Missing fileBase64 or mimeType.' });
      return;
    }

    const allowedMime = ['image/png', 'image/jpeg', 'image/webp', 'application/pdf'];
    if (!allowedMime.includes(mimeType)) {
      res.status(400).json({ error: 'Unsupported file format. Please upload PNG, JPG, WebP, or PDF.' });
      return;
    }

    const cleanBase64 = fileBase64.includes(',') ? fileBase64.split(',')[1] : fileBase64;

    const response = await ai.models.generateContent({
      model: MODEL_ID,
      contents: {
        parts: [
          {
            inlineData: {
              mimeType,
              data: cleanBase64,
            },
          },
          {
            text:
              'Extract every incoming UPI / payment transaction shown in this statement, screenshot, or PDF. ' +
              'Return ISO-8601 timestamps (if date is missing use today; if time is missing use 12:00:00), ' +
              'numeric amount in INR, customerName, upiApp (one of PhonePe, GPay, Paytm, BHIM, Cash, Other), and itemSummary.',
          },
        ],
      },
      config: {
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              timestamp: { type: Type.STRING },
              amount: { type: Type.NUMBER },
              customerName: { type: Type.STRING },
              upiApp: { type: Type.STRING },
              itemSummary: { type: Type.STRING },
            },
            required: ['timestamp', 'amount', 'customerName', 'upiApp'],
          },
        },
      },
    });

    const rawText = (response.text ?? '[]').trim();
    const parsedRows = JSON.parse(rawText) as Array<{
      timestamp?: string;
      amount?: number;
      customerName?: string;
      upiApp?: string;
      itemSummary?: string;
    }>;

    const normalized = parsedRows
      .filter((r) => Number(r.amount) > 0)
      .map((r, idx) => {
        const appRaw = String(r.upiApp || 'Other');
        const upiApp =
          appRaw === 'PhonePe' ||
          appRaw === 'GPay' ||
          appRaw === 'Paytm' ||
          appRaw === 'BHIM' ||
          appRaw === 'Cash'
            ? appRaw
            : 'Other';
        const customerName = String(r.customerName || `Customer ${idx + 1}`).slice(0, 80);
        return {
          id: `ocr_${Date.now()}_${idx}`,
          timestamp: r.timestamp || new Date().toISOString(),
          amount: Math.round(Number(r.amount)),
          customerName,
          customerId: customerName.toLowerCase().replace(/[^a-z0-9]/g, '_') || `ocr_${idx}`,
          upiApp,
          itemSummary: String(r.itemSummary || 'UPI Payment').slice(0, 140),
          source: 'ocr' as const,
        };
      });

    res.json({ transactions: normalized });
  } catch (err) {
    console.error('UPI document parse error:', err);
    res.status(500).json({
      error: err instanceof Error ? err.message : 'Failed to extract UPI transactions from document.',
    });
  }
});

// E. Explain deterministic numbers with Gemini (LLM only explains, never invents math)
app.post('/api/upi/explain', async (req, res) => {
  try {
    const ai = getAiClient();
    if (!ai) {
      res.status(503).json({
        error: 'Gemini API key is not configured on the server.',
      });
      return;
    }

    const { analytics, shopName, language } = req.body as {
      analytics?: Record<string, unknown>;
      shopName?: string;
      language?: Language;
    };

    const langName =
      language === 'hi'
        ? 'Hindi (Devanagari)'
        : language === 'mr'
        ? 'Marathi (Devanagari)'
        : language === 'hinglish'
        ? 'Hinglish (natural conversational Hindi-English in Latin script)'
        : 'English';

    const response = await ai.models.generateContent({
      model: MODEL_ID,
      contents:
        `Shop: ${shopName || 'Shop'}\n` +
        `Verified Metrics JSON (use ONLY these numbers, do not recalculate or invent figures):\n` +
        `${JSON.stringify(analytics)}\n\n` +
        `Provide a calm, practical 3-bullet business insight and 1 concrete next step for the shopkeeper in ${langName}.`,
      config: {
        systemInstruction:
          'You are Galla Guru, a calm, practical Indian retail business advisor. Use only the provided verified numbers. Keep advice concise and clear.',
      },
    });

    res.json({ explanation: response.text ?? '' });
  } catch (err) {
    console.error('UPI explain error:', err);
    res.status(500).json({
      error: err instanceof Error ? err.message : 'Unable to generate insight right now.',
    });
  }
});

// F. Guru Assistant (voice + chat with 14 Gemini function calling tools)
const guruToolDeclarations: FunctionDeclaration[] = [
  {
    name: 'get_sales_summary',
    description: "Get today's earnings, this week vs last week comparison, monthly revenue, average bill, and repeat customers.",
    parameters: { type: Type.OBJECT, properties: {} },
  },
  {
    name: 'get_peak_hours',
    description: 'Get busiest shop hours and best-performing days of the week.',
    parameters: { type: Type.OBJECT, properties: {} },
  },
  {
    name: 'get_profit',
    description: 'Get total sales, total recorded expenses, and estimated net profit.',
    parameters: { type: Type.OBJECT, properties: {} },
  },
  {
    name: 'get_stock',
    description: 'Check current stock quantity for all items or a specific item name.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        itemName: { type: Type.STRING, description: 'Optional partial or full item name to search.' },
      },
    },
  },
  {
    name: 'update_stock',
    description: 'Decrease stock when items are sold or increase stock when items are added/restocked.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        itemName: { type: Type.STRING, description: 'Item name to update.' },
        deltaQuantity: {
          type: Type.NUMBER,
          description: 'Signed quantity change: negative when sold (e.g. -10), positive when added (e.g. 20).',
        },
        recordSale: {
          type: Type.BOOLEAN,
          description: 'Set true when deltaQuantity is negative due to a customer sale.',
        },
      },
      required: ['itemName', 'deltaQuantity'],
    },
  },
  {
    name: 'add_items_from_speech',
    description: 'Add one or more new inventory items spoken by the shopkeeper (e.g. "20 kg wheat, 30 soap").',
    parameters: {
      type: Type.OBJECT,
      properties: {
        items: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              name: { type: Type.STRING },
              category: { type: Type.STRING },
              quantity: { type: Type.NUMBER },
              unit: { type: Type.STRING },
              size: { type: Type.STRING },
              costPrice: { type: Type.NUMBER },
              sellingPrice: { type: Type.NUMBER },
              reorderLevel: { type: Type.NUMBER },
              supplierName: { type: Type.STRING },
            },
            required: ['name', 'quantity'],
          },
        },
      },
      required: ['items'],
    },
  },
  {
    name: 'add_supplier',
    description: 'Add a new supplier or wholesaler to the shop directory.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        name: { type: Type.STRING, description: 'Supplier or business name.' },
        businessName: { type: Type.STRING, description: 'Wholesale firm name if different.' },
        phone: { type: Type.STRING, description: '10-digit mobile number.' },
        itemsSupplied: { type: Type.ARRAY, items: { type: Type.STRING } },
        typicalDeliveryTime: { type: Type.STRING, description: 'e.g. "2 days" or "Next day".' },
      },
      required: ['name'],
    },
  },
  {
    name: 'add_supplier_order',
    description: 'Schedule a new supplier delivery order.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        supplierName: { type: Type.STRING, description: 'Name of the supplier.' },
        itemName: { type: Type.STRING, description: 'Item ordered.' },
        quantity: { type: Type.NUMBER, description: 'Ordered quantity.' },
        unit: { type: Type.STRING, description: 'Unit: kg, pcs, packet, litre, box, or strip.' },
        expectedDate: { type: Type.STRING, description: 'Expected delivery date in YYYY-MM-DD format.' },
        amount: { type: Type.NUMBER, description: 'Estimated order amount in INR (optional).' },
      },
      required: ['supplierName', 'itemName', 'quantity', 'expectedDate'],
    },
  },
  {
    name: 'create_order',
    description: 'Create a purchase order for a supplier with requested quantity and date.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        supplierName: { type: Type.STRING },
        itemName: { type: Type.STRING },
        quantity: { type: Type.NUMBER },
        unit: { type: Type.STRING },
        expectedDate: { type: Type.STRING, description: 'YYYY-MM-DD' },
        amount: { type: Type.NUMBER },
      },
      required: ['supplierName', 'itemName', 'quantity', 'expectedDate'],
    },
  },
  {
    name: 'update_delivery_status',
    description: 'Update an existing delivery order status (Confirmed, Dispatched, Delivered, Delayed), expectedDate, or delay reason. Marking Delivered adds quantities to inventory.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        supplierName: { type: Type.STRING },
        itemName: { type: Type.STRING },
        status: { type: Type.STRING, description: 'Pending, Confirmed, Dispatched, Delivered, Delayed' },
        expectedDate: { type: Type.STRING, description: 'New YYYY-MM-DD date if changed.' },
        reason: { type: Type.STRING, description: 'Reason if delayed.' },
      },
      required: ['status'],
    },
  },
  {
    name: 'parse_supplier_message',
    description: 'Parse a quoted/pasted supplier message and update or explain the affected delivery status and date.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        supplierName: { type: Type.STRING },
        itemName: { type: Type.STRING },
        newStatus: { type: Type.STRING },
        newExpectedDate: { type: Type.STRING, description: 'YYYY-MM-DD' },
        reason: { type: Type.STRING },
      },
      required: ['supplierName', 'newStatus', 'newExpectedDate'],
    },
  },
  {
    name: 'get_deliveries',
    description: 'List upcoming, delayed, overdue, or recent supplier deliveries with reasons and expected dates.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        supplierName: { type: Type.STRING, description: 'Optional supplier filter.' },
      },
    },
  },
  {
    name: 'get_low_stock',
    description: 'List items that are out of stock or running low below their reorder level.',
    parameters: { type: Type.OBJECT, properties: {} },
  },
  {
    name: 'draft_supplier_message',
    description: 'Draft a polite WhatsApp message and wa.me link for a supplier in the shop language.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        supplierName: { type: Type.STRING, description: 'Supplier name.' },
        itemName: { type: Type.STRING, description: 'Item to order or inquire about.' },
        quantity: { type: Type.NUMBER, description: 'Requested quantity.' },
        unit: { type: Type.STRING, description: 'Unit of measurement.' },
      },
      required: ['supplierName', 'itemName'],
    },
  },
  {
    name: 'add_local_sku_to_po',
    description: 'Add a high-demand neighborhood SKU to inventory and queue a purchase order to a supplier.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        itemName: { type: Type.STRING },
        category: { type: Type.STRING },
        quantity: { type: Type.NUMBER },
        unit: { type: Type.STRING },
        costPrice: { type: Type.NUMBER },
        sellingPrice: { type: Type.NUMBER },
        supplierName: { type: Type.STRING },
      },
      required: ['itemName', 'quantity'],
    },
  },
  {
    name: 'send_khata_reminders',
    description: 'Queue WhatsApp and UPI payment link reminders for overdue neighborhood Khata accounts.',
    parameters: { type: Type.OBJECT, properties: {} },
  },
];

function findBestInventoryMatch(inventory: InventoryItem[], query: string): InventoryItem | undefined {
  const q = query.toLowerCase().trim();
  return (
    inventory.find((i) => i.name.toLowerCase() === q) ||
    inventory.find((i) => i.name.toLowerCase().includes(q)) ||
    inventory.find((i) => q.split(/\s+/).some((w) => w.length >= 3 && i.name.toLowerCase().includes(w)))
  );
}

app.post('/api/guru/chat', async (req, res) => {
  try {
    const ai = getAiClient();
    if (!ai) {
      res.status(503).json({
        error: 'Gemini API key is not configured on the server. Add GEMINI_API_KEY in Settings > Secrets.',
      });
      return;
    }

    const { message, history = [], shopState, language = 'en' } = req.body as {
      message?: string;
      history?: Array<{ role: 'user' | 'model'; text: string }>;
      shopState?: ShopState;
      language?: Language;
    };

    if (!message || !shopState) {
      res.status(400).json({ error: 'Missing message or shopState.' });
      return;
    }

    const previousState: ShopState = JSON.parse(JSON.stringify(shopState)) as ShopState;
    const workingState: ShopState = JSON.parse(JSON.stringify(shopState)) as ShopState;
    const actions: GuruActionRecord[] = [];
    let stateMutated = false;

    const createOrderHelper = (args: Record<string, unknown>) => {
      const supplierName = String(args.supplierName || 'Supplier');
      const itemName = String(args.itemName || 'Stock');
      const quantity = Math.max(1, Number(args.quantity) || 10);
      const unit = normalizeUnit(args.unit || 'kg');
      const expectedDate = String(args.expectedDate || new Date().toISOString().slice(0, 10)).slice(0, 10);

      let supplier = workingState.suppliers.find((s) =>
        s.name.toLowerCase().includes(supplierName.toLowerCase().split(/\s+/)[0])
      );
      if (!supplier) {
        supplier = {
          id: `sup_${Date.now()}`,
          name: supplierName,
          phone: '',
          itemsSupplied: [itemName],
          inviteToken: `gg_sup_${Date.now()}`,
          connectionStatus: 'Offline',
        };
        workingState.suppliers.push(supplier);
      }

      const invMatch = findBestInventoryMatch(workingState.inventory, itemName);
      const amount =
        Number(args.amount) > 0
          ? Math.round(Number(args.amount))
          : invMatch
          ? Math.round(invMatch.costPrice * quantity)
          : 0;

      const newOrder: DeliveryOrder = {
        id: `del_${Date.now()}`,
        supplierId: supplier.id,
        supplierName: supplier.name,
        itemName: invMatch ? invMatch.name : itemName,
        quantity,
        unit,
        amount,
        expectedDate,
        status: 'Pending',
        updatedBy: 'shopkeeper',
        updatedAt: new Date().toISOString(),
      };
      workingState.deliveries.unshift(newOrder);
      stateMutated = true;

      actions.push({
        id: `act_${Date.now()}_${actions.length}`,
        toolName: 'create_order',
        summary: `${newOrder.itemName} (${quantity} ${unit}) · ${supplier.name} · ${formatDisplayDate(expectedDate, language)}`,
        canUndo: true,
      });

      return { ok: true, order: newOrder };
    };

    const executeTool = (name: string, args: Record<string, unknown>) => {
      const analytics = computeShopAnalytics(
        workingState.transactions,
        workingState.expenses,
        workingState.inventory,
        workingState.deliveries,
        language
      );

      switch (name) {
        case 'get_sales_summary':
          return {
            todayEarnings: analytics.todayEarnings,
            yesterdayEarnings: analytics.yesterdayEarnings,
            thisWeekEarnings: analytics.thisWeekEarnings,
            lastWeekEarnings: analytics.lastWeekEarnings,
            weekChangePct: analytics.weekChangePct,
            thisMonthRevenue: analytics.thisMonthRevenue,
            averageBill: analytics.averageBill,
            uniqueCustomers: analytics.uniqueCustomers,
            repeatCustomers: analytics.repeatCustomers,
          };

        case 'get_peak_hours':
          return {
            peakHoursLabel: analytics.peakHoursLabel,
            peakDayLabel: analytics.peakDayLabel,
            bestDays: analytics.bestDays.slice(0, 3),
          };

        case 'get_profit':
          return {
            totalSales: analytics.totalSales,
            totalExpenses: analytics.totalExpenses,
            estimatedProfit: analytics.estimatedProfit,
          };

        case 'get_stock': {
          const itemName = String(args.itemName || '').trim();
          if (itemName) {
            const match = findBestInventoryMatch(workingState.inventory, itemName);
            return match ? { found: true, item: match } : { found: false, searched: itemName };
          }
          return { items: workingState.inventory };
        }

        case 'update_stock': {
          const itemName = String(args.itemName || '');
          const delta = Number(args.deltaQuantity) || 0;
          const recordSale = Boolean(args.recordSale ?? delta < 0);
          const match = findBestInventoryMatch(workingState.inventory, itemName);
          if (!match) {
            return { ok: false, error: `Item "${itemName}" not found in inventory.` };
          }
          const oldQty = match.quantity;
          const newQty = Math.max(0, oldQty + delta);
          match.quantity = newQty;
          match.updatedAt = new Date().toISOString();
          match.syncVersion += 1;
          stateMutated = true;

          if (delta < 0 && recordSale) {
            const soldQty = Math.abs(delta);
            const saleAmount = Math.round(soldQty * match.sellingPrice);
            workingState.transactions.unshift({
              id: `tx_guru_${Date.now()}`,
              timestamp: new Date().toISOString(),
              amount: saleAmount,
              customerName: 'Walk-in Customer',
              customerId: `walkin_guru_${Date.now()}`,
              upiApp: 'Other',
              itemSummary: `${match.name} x${soldQty}`,
              source: 'assistant',
            });
          }

          actions.push({
            id: `act_${Date.now()}_${actions.length}`,
            toolName: 'update_stock',
            summary: `${match.name}: ${oldQty} → ${newQty} ${match.unit}`,
            canUndo: true,
          });

          return { ok: true, item: match.name, oldQty, newQty, unit: match.unit };
        }

        case 'add_items_from_speech': {
          const rawItems = Array.isArray(args.items) ? (args.items as Array<Record<string, unknown>>) : [];
          const addedNames: string[] = [];
          const nowIso = new Date().toISOString();
          for (const entry of rawItems) {
            const itemName = String(entry.name || '').trim();
            if (!itemName) continue;
            const qty = Math.max(0, Number(entry.quantity) || 1);
            const unit = normalizeUnit(entry.unit || 'pcs');
            const existing = findBestInventoryMatch(workingState.inventory, itemName);
            if (existing) {
              existing.quantity += qty;
              existing.syncVersion += 1;
              existing.updatedAt = nowIso;
              addedNames.push(`${existing.name} (+${qty} ${existing.unit})`);
            } else {
              const sell = Math.max(0, Number(entry.sellingPrice) || 0);
              const cost = Math.max(0, Number(entry.costPrice) || (sell > 0 ? Math.round(sell * 0.8) : 0));
              workingState.inventory.unshift({
                id: `inv_sp_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
                name: itemName.slice(0, 120),
                category: String(entry.category || 'General').slice(0, 60),
                quantity: qty,
                unit,
                size: entry.size ? String(entry.size).slice(0, 32) : undefined,
                reorderLevel: Math.max(2, Math.round(Number(entry.reorderLevel) || Math.max(2, qty * 0.25))),
                costPrice: cost,
                sellingPrice: sell,
                supplierName: String(entry.supplierName || workingState.suppliers[0]?.name || 'Direct'),
                syncVersion: 1,
                updatedAt: nowIso,
              });
              addedNames.push(`${itemName} (${qty} ${unit})`);
            }
            stateMutated = true;
          }

          actions.push({
            id: `act_${Date.now()}_${actions.length}`,
            toolName: 'add_items_from_speech',
            summary: `Added/updated stock: ${addedNames.join(', ')}`,
            canUndo: true,
          });
          return { ok: true, added: addedNames };
        }

        case 'add_supplier': {
          const nameVal = String(args.name || '').trim();
          if (!nameVal) return { ok: false, error: 'Supplier name is required.' };
          const sup: Supplier = {
            id: `sup_${Date.now()}`,
            name: nameVal.slice(0, 120),
            businessName: args.businessName ? String(args.businessName).slice(0, 120) : nameVal.slice(0, 120),
            phone: String(args.phone || '').replace(/\D/g, '').slice(-10),
            itemsSupplied: Array.isArray(args.itemsSupplied)
              ? args.itemsSupplied.map((s) => String(s)).slice(0, 20)
              : [],
            typicalDeliveryTime: String(args.typicalDeliveryTime || '2 days').slice(0, 60),
            inviteToken: `gg_sup_${Date.now().toString(36)}`,
            connectionStatus: 'Invited',
          };
          workingState.suppliers.push(sup);
          stateMutated = true;
          actions.push({
            id: `act_${Date.now()}_${actions.length}`,
            toolName: 'add_supplier',
            summary: `Added supplier ${sup.name}${sup.phone ? ` (+91 ${sup.phone})` : ''}`,
            canUndo: true,
          });
          return { ok: true, supplier: sup };
        }

        case 'add_supplier_order':
        case 'create_order':
          return createOrderHelper(args);

        case 'update_delivery_status':
        case 'parse_supplier_message': {
          const supQ = String(args.supplierName || '').toLowerCase();
          const itemQ = String(args.itemName || '').toLowerCase();
          const target =
            workingState.deliveries.find(
              (d) =>
                d.status !== 'Delivered' &&
                (!supQ || d.supplierName.toLowerCase().includes(supQ.split(/\s+/)[0])) &&
                (!itemQ || d.itemName.toLowerCase().includes(itemQ.split(/\s+/)[0]))
            ) ||
            workingState.deliveries.find(
              (d) => !supQ || d.supplierName.toLowerCase().includes(supQ.split(/\s+/)[0])
            );

          if (!target) {
            return { ok: false, error: 'No matching delivery order found.' };
          }

          const newStatus = normalizeStatus(args.status || args.newStatus || target.status);
          const newDate = String(args.expectedDate || args.newExpectedDate || target.expectedDate).slice(0, 10);
          if (newDate !== target.expectedDate && !target.originalDate) {
            target.originalDate = target.expectedDate;
          }
          target.expectedDate = newDate;
          target.status = newStatus;
          if (args.reason) target.reason = String(args.reason).slice(0, 200);
          target.updatedBy = 'shopkeeper';
          target.updatedAt = new Date().toISOString();

          if (newStatus === 'Delivered') {
            const invItem = findBestInventoryMatch(workingState.inventory, target.itemName);
            if (invItem) {
              invItem.quantity += target.quantity;
              invItem.syncVersion += 1;
              invItem.updatedAt = new Date().toISOString();
            }
          }
          stateMutated = true;

          actions.push({
            id: `act_${Date.now()}_${actions.length}`,
            toolName: name,
            summary: `${target.supplierName} · ${target.itemName} → ${newStatus} (${formatDisplayDate(newDate, language)})${target.reason ? ` · ${target.reason}` : ''}`,
            canUndo: true,
          });
          return { ok: true, order: target };
        }

        case 'get_deliveries': {
          const supFilter = String(args.supplierName || '').toLowerCase().trim();
          const filtered = supFilter
            ? workingState.deliveries.filter(
                (d) =>
                  d.supplierName.toLowerCase().includes(supFilter) ||
                  d.itemName.toLowerCase().includes(supFilter)
              )
            : workingState.deliveries;
          return { deliveries: filtered.slice(0, 15) };
        }

        case 'get_low_stock':
          return {
            outOfStock: workingState.inventory.filter((i) => i.quantity <= 0),
            lowStock: workingState.inventory.filter((i) => i.quantity > 0 && i.quantity <= i.reorderLevel),
          };

        case 'draft_supplier_message': {
          const supplierName = String(args.supplierName || 'Supplier');
          const itemName = String(args.itemName || 'stock');
          const quantity = Number(args.quantity) || 10;
          const unit = String(args.unit || 'units');
          const supplier = workingState.suppliers.find((s) =>
            s.name.toLowerCase().includes(supplierName.toLowerCase().split(/\s+/)[0])
          );
          const draft = buildSupplierDraftMessage(
            supplier?.name || supplierName,
            itemName,
            quantity,
            unit,
            workingState.shop.shopName,
            language
          );
          const url = buildWhatsAppLink(supplier?.phone, draft);
          actions.push({
            id: `act_${Date.now()}_${actions.length}`,
            toolName: 'draft_supplier_message',
            summary: `${supplier?.name || supplierName}: ${draft}`,
            whatsappUrl: url,
            canUndo: false,
          });
          return { ok: true, draft, whatsappUrl: url };
        }

        case 'add_local_sku_to_po': {
          const itemName = String(args.itemName || 'Local SKU').slice(0, 100);
          const qty = Math.max(5, Math.round(Number(args.quantity) || 24));
          const unit = normalizeUnit(args.unit || 'pcs');
          const costPrice = Math.max(5, Math.round(Number(args.costPrice) || 25));
          const sellingPrice = Math.max(10, Math.round(Number(args.sellingPrice) || Math.round(costPrice * 1.25)));
          const nowIso = new Date().toISOString();

          if (!findBestInventoryMatch(workingState.inventory, itemName)) {
            workingState.inventory.unshift({
              id: `inv_guru_${Date.now()}`,
              name: itemName,
              category: String(args.category || 'Neighborhood Demand'),
              quantity: 0,
              unit,
              reorderLevel: Math.max(4, Math.round(qty * 0.3)),
              costPrice,
              sellingPrice,
              supplierName: String(args.supplierName || workingState.suppliers[0]?.name || 'Sharma Traders'),
              syncVersion: 1,
              updatedAt: nowIso,
            });
          }
          return createOrderHelper({
            supplierName: args.supplierName || workingState.suppliers[0]?.name || 'Sharma Traders',
            itemName,
            quantity: qty,
            unit,
            expectedDate: new Date(Date.now() + 2 * 86400000).toISOString().slice(0, 10),
            amount: costPrice * qty,
          });
        }

        case 'send_khata_reminders': {
          const accounts = workingState.khataAccounts || [];
          const nowIso = new Date().toISOString();
          let total = 0;
          for (const acc of accounts) {
            total += acc.balanceDue;
            acc.reminderSentAt = nowIso;
            acc.upiPayLink = `upi://pay?pa=gallaguru@upi&pn=${encodeURIComponent(workingState.shop.shopName)}&am=${acc.balanceDue}&cu=INR`;
          }
          stateMutated = true;
          actions.push({
            id: `act_${Date.now()}_${actions.length}`,
            toolName: 'send_khata_reminders',
            summary: `Queued ${accounts.length} Khata UPI payment links (₹${total.toLocaleString('en-IN')})`,
            canUndo: true,
          });
          return { ok: true, count: accounts.length, totalDue: total };
        }

        default:
          return { error: `Unknown tool: ${name}` };
      }
    };

    const todayStr = new Date().toISOString().slice(0, 10);
    const liveDeliverySummary = workingState.deliveries
      .slice(0, 10)
      .map(
        (d) =>
          `${d.supplierName}: ${d.itemName} (${d.quantity} ${d.unit}), status=${d.status}, expected=${d.expectedDate}${
            d.reason ? `, reason=${d.reason}` : ''
          }`
      )
      .join(' | ');

    const langDesc =
      language === 'hi'
        ? 'Hindi (Devanagari)'
        : language === 'mr'
        ? 'Marathi (Devanagari)'
        : language === 'hinglish'
        ? 'Hinglish (natural Romanized Hindi-English mix)'
        : 'English';

    const systemInstruction =
      `You are Galla Guru, an autonomous hyperlocal retail copilot for "${workingState.shop.shopName}" (${workingState.shop.shopType}) at "${workingState.shop.address}" (coordinates: ${workingState.shop.lat}, ${workingState.shop.lng}, radius ${workingState.shop.radiusMeters || 500}m).\n` +
      `Today's date is ${todayStr}. Preferred UI language is ${langDesc}.\n` +
      `Understand English, Hinglish (Romanized Hindi-English), Hindi (Devanagari), and Marathi (Devanagari or Romanized). ` +
      `Always reply in the same language/style the user spoke or wrote in (use Hinglish if UI is hinglish).\n` +
      `Always call the provided tools to inspect or update live shop metrics, stock, suppliers, Khata reminders, and deliveries. Never invent numbers.\n` +
      `Available inventory: ${workingState.inventory.map((i) => `${i.name} (${i.quantity} ${i.unit})`).join(', ')}.\n` +
      `Suppliers: ${workingState.suppliers.map((s) => s.name).join(', ')}.\n` +
      `Live deliveries: ${liveDeliverySummary}\n` +
      `Overdue Khata accounts: ${(workingState.khataAccounts || []).map((k) => `${k.customerName} ₹${k.balanceDue} (${k.daysOverdue}d)`).join(', ') || 'None'}\n` +
      `Neighborhood Intel: ${workingState.neighborhoodIntel?.summary || 'Run scan for latest Maps POIs'}`;

    const contents: Array<Record<string, unknown>> = [
      ...history.slice(-8).map((h) => ({
        role: h.role,
        parts: [{ text: h.text }],
      })),
      { role: 'user', parts: [{ text: message }] },
    ];

    let response = await ai.models.generateContent({
      model: MODEL_ID,
      contents: contents as never,
      config: {
        systemInstruction,
        tools: [{ functionDeclarations: guruToolDeclarations }],
      },
    });

    for (let round = 0; round < 4; round++) {
      const calls = response.functionCalls;
      if (!calls || calls.length === 0) break;

      const modelContent = response.candidates?.[0]?.content;
      if (modelContent) {
        contents.push(modelContent as unknown as Record<string, unknown>);
      }

      const functionResponses = calls.map((call) => {
        const result = executeTool(call.name || '', (call.args as Record<string, unknown>) || {});
        return {
          functionResponse: {
            id: call.id,
            name: call.name,
            response: { result },
          },
        };
      });

      contents.push({
        role: 'user',
        parts: functionResponses,
      });

      response = await ai.models.generateContent({
        model: MODEL_ID,
        contents: contents as never,
        config: {
          systemInstruction,
          tools: [{ functionDeclarations: guruToolDeclarations }],
        },
      });
    }

    if (stateMutated) {
      shopStore.set(workingState.shop.id, workingState);
      broadcastToShop(workingState.shop.id, 'state:sync', {
        shopId: workingState.shop.id,
        updatedAt: new Date().toISOString(),
      });
    }

    const reply = (response.text ?? '').trim() || 'Done.';

    res.json({
      reply,
      actions,
      updatedState: stateMutated ? workingState : undefined,
      previousState: stateMutated ? previousState : undefined,
    });
  } catch (err) {
    console.error('Guru chat error:', err);
    res.status(500).json({
      error: err instanceof Error ? err.message : 'Guru Assistant could not process your request.',
    });
  }
});

app.post('/api/guru/tips', async (req, res) => {
  try {
    const body = req.body as {
      state?: ShopState;
      analytics?: Record<string, unknown>;
      language?: Language;
    };
    const state = body.state;
    const lang: Language = body.language || state?.shop?.language || 'en';
    if (!state) {
      res.status(400).json({ error: 'Shop state is required.' });
      return;
    }

    const computed = computeShopAnalytics(
      state.transactions || [],
      state.expenses || [],
      state.inventory || [],
      state.deliveries || [],
      lang
    );

    const lowItem =
      state.inventory.find((i) => i.quantity <= 0) ||
      state.inventory.find((i) => i.quantity <= i.reorderLevel) ||
      state.inventory[0];

    const fallbackTips = [
      {
        category: 'restock',
        title: lowItem ? `Restock ${lowItem.name} before ${computed.peakDayLabel}` : 'Restock fast movers early',
        detail: lowItem
          ? `Currently ${lowItem.quantity} ${lowItem.unit} left. Reorder via ${lowItem.supplierName} ahead of peak demand.`
          : 'Keep fast-moving staples buffered before weekend rush.',
      },
      {
        category: 'promo',
        title: `Boost ${computed.peakHoursLabel} basket size`,
        detail: `Bundle slow movers with daily sellers during ${computed.peakHoursLabel} (${computed.peakDayLabel} peak).`,
      },
      {
        category: 'bestseller',
        title: `${computed.repeatCustomers} repeat buyers · ₹${computed.averageBill} avg bill`,
        detail: `₹${computed.salesProtectedThisMonth.toLocaleString('en-IN')} in sales protected this month via early PO & delay tracking.`,
      },
    ];

    const ai = getAiClient();
    if (!ai) {
      res.json({ tips: fallbackTips });
      return;
    }

    const langDesc =
      lang === 'hi'
        ? 'Hindi (Devanagari)'
        : lang === 'mr'
        ? 'Marathi (Devanagari)'
        : lang === 'hinglish'
        ? 'Hinglish'
        : 'English';

    const prompt =
      `You are Galla Guru, advisor for "${state.shop.shopName}" (${state.shop.shopType}).\n` +
      `Write exactly 3 concise, practical business tips in ${langDesc} grounded ONLY in these numbers:\n` +
      `- Today's UPI: ₹${computed.todayEarnings}, This month: ₹${computed.thisMonthRevenue}, Profit: ₹${computed.estimatedProfit}\n` +
      `- Sales protected this month: ₹${computed.salesProtectedThisMonth}\n` +
      `- Peak hours: ${computed.peakHoursLabel}, Peak day: ${computed.peakDayLabel}, Avg bill: ₹${computed.averageBill}, Repeat customers: ${computed.repeatCustomers}\n` +
      `- Low/out stock items: ${state.inventory.filter((i) => i.quantity <= i.reorderLevel).map((i) => `${i.name} (${i.quantity} ${i.unit}, supplier ${i.supplierName})`).join(', ') || 'None'}\n` +
      `- Pending/delayed deliveries: ${state.deliveries.filter((d) => d.status !== 'Delivered').slice(0, 5).map((d) => `${d.itemName} (${d.status}, ${d.expectedDate})`).join(', ') || 'None'}\n` +
      `Tips should cover: (1) restock before rush, (2) slow-day/peak-hour promo idea, (3) top sellers/repeat customers.`;

    const response = await ai.models.generateContent({
      model: MODEL_ID,
      contents: prompt,
      config: {
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              category: { type: Type.STRING, enum: ['restock', 'promo', 'bestseller'] },
              title: { type: Type.STRING },
              detail: { type: Type.STRING },
            },
            required: ['category', 'title', 'detail'],
          },
        },
      },
    });

    const rawText = (response.text || '').trim();
    const parsed = rawText ? JSON.parse(rawText) : null;
    if (Array.isArray(parsed) && parsed.length > 0) {
      res.json({ tips: parsed.slice(0, 3) });
      return;
    }
    res.json({ tips: fallbackTips });
  } catch (err) {
    console.warn('Guru tips fallback used:', err instanceof Error ? err.message : err);
    res.json({
      tips: [
        {
          category: 'restock',
          title: 'Check low-stock items before weekend rush',
          detail: 'Auto-drafted POs are ready in your Wholesaler Stock Request card.',
        },
        {
          category: 'promo',
          title: 'Evening bundle promo',
          detail: 'Pair slow-moving stock with high-velocity snacks/tea during 6–9 PM.',
        },
        {
          category: 'bestseller',
          title: 'Keep top UPI sellers stocked',
          detail: 'Confirm incoming digital bills in one tap as soon as goods arrive.',
        },
      ],
    });
  }
});

// Parse shopkeeper notebook text (English, Hindi, Marathi or mixed) into structured reminder JSON
app.post('/api/notes/parse', async (req, res) => {
  try {
    const {
      text,
      suppliers = [],
      inventoryItems = [],
      language = 'en',
    } = req.body as {
      text?: string;
      suppliers?: Array<{ id: string; name: string }>;
      inventoryItems?: string[];
      language?: Language;
    };

    const trimmed = String(text || '').trim();
    if (!trimmed) {
      res.status(400).json({ error: 'Please write or speak a note first.' });
      return;
    }

    const ai = getAiClient();
    if (!ai) {
      res.status(503).json({
        error: 'Gemini AI key is not configured on the server. Review and save your note manually.',
      });
      return;
    }

    const now = new Date();
    const todayIst = new Intl.DateTimeFormat('en-CA', {
      timeZone: 'Asia/Kolkata',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).format(now);
    const weekdayIst = new Intl.DateTimeFormat('en-US', {
      timeZone: 'Asia/Kolkata',
      weekday: 'long',
    }).format(now);

    const supplierList = suppliers.map((s) => `${s.name} (id:${s.id})`).join(', ') || 'None yet';
    const itemList = inventoryItems.slice(0, 40).join(', ') || 'General kirana items';

    const prompt =
      `Today's date in India (Asia/Kolkata) is ${todayIst} (${weekdayIst}).\n` +
      `Shopkeeper's preferred UI language: ${language}.\n` +
      `Known suppliers: ${supplierList}.\n` +
      `Known inventory items: ${itemList}.\n` +
      `Shopkeeper note (may be English, Hindi, Marathi, Hinglish, or mixed): "${trimmed}"\n\n` +
      `Extract structured note details:\n` +
      `- title: short clear 3-8 word summary.\n` +
      `- type: one of "delivery", "payment", "order", "general".\n` +
      `- supplierName: matched supplier name from Known suppliers if referenced (e.g. "Gupta ji" -> "Gupta Wholesale" if in list), or named supplier in text, else empty string.\n` +
      `- supplierId: matching id from Known suppliers if confident match, else empty string.\n` +
      `- itemName: item/product if mentioned, else empty string.\n` +
      `- date: YYYY-MM-DD resolved from relative words ("aaj" = ${todayIst}, "kal"/"udya" = +1 day, "parso"/"parva" = +2 days, "next Monday", "8 tarkhela" = next upcoming 8th day of month, "10 December" = next upcoming Dec 10 from ${todayIst}). Return empty string ONLY if no date or day is mentioned or implied.\n` +
      `- time: optional 24h HH:mm if time of day is mentioned (e.g. "subah"/"morning" -> "09:30", "sham"/"evening" -> "17:00", "4 pm" -> "16:00"), else empty string.\n` +
      `- reminderTime: default "09:00" unless an earlier morning time is specified.\n` +
      `- dayBeforeHeadsUp: true when type is "delivery" and date is present, otherwise false.`;

    const response = await ai.models.generateContent({
      model: MODEL_ID,
      contents: prompt,
      config: {
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            title: { type: Type.STRING },
            type: { type: Type.STRING, enum: ['delivery', 'payment', 'order', 'general'] },
            supplierName: { type: Type.STRING },
            supplierId: { type: Type.STRING },
            itemName: { type: Type.STRING },
            date: { type: Type.STRING },
            time: { type: Type.STRING },
            reminderTime: { type: Type.STRING },
            dayBeforeHeadsUp: { type: Type.BOOLEAN },
          },
          required: ['title', 'type', 'dayBeforeHeadsUp'],
        },
      },
    });

    const parsedText = (response.text || '').trim();
    const parsed = parsedText ? (JSON.parse(parsedText) as Record<string, unknown>) : null;
    if (!parsed || typeof parsed.title !== 'string') {
      res.status(502).json({ error: 'Could not extract structured details from the note.' });
      return;
    }

    const validDate =
      typeof parsed.date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(parsed.date.trim())
        ? parsed.date.trim()
        : undefined;
    const validTime =
      typeof parsed.time === 'string' && /^\d{2}:\d{2}$/.test(parsed.time.trim())
        ? parsed.time.trim()
        : undefined;
    const validReminderTime =
      typeof parsed.reminderTime === 'string' && /^\d{2}:\d{2}$/.test(parsed.reminderTime.trim())
        ? parsed.reminderTime.trim()
        : '09:00';
    const noteType =
      parsed.type === 'delivery' ||
      parsed.type === 'payment' ||
      parsed.type === 'order' ||
      parsed.type === 'general'
        ? parsed.type
        : 'general';

    res.json({
      note: {
        title: String(parsed.title).trim().slice(0, 140),
        type: noteType,
        supplierName:
          typeof parsed.supplierName === 'string' && parsed.supplierName.trim()
            ? parsed.supplierName.trim().slice(0, 120)
            : undefined,
        supplierId:
          typeof parsed.supplierId === 'string' && parsed.supplierId.trim()
            ? parsed.supplierId.trim().slice(0, 120)
            : undefined,
        itemName:
          typeof parsed.itemName === 'string' && parsed.itemName.trim()
            ? parsed.itemName.trim().slice(0, 120)
            : undefined,
        date: validDate,
        time: validTime,
        reminderTime: validReminderTime,
        dayBeforeHeadsUp: Boolean(parsed.dayBeforeHeadsUp) && noteType === 'delivery',
      },
    });
  } catch (err) {
    console.error('Note parse error:', err);
    res.status(500).json({
      error: err instanceof Error ? err.message : 'Failed to parse note with Gemini.',
    });
  }
});

async function startServer() {
  if (process.env.NODE_ENV !== 'production') {
    process.env.DISABLE_HMR = process.env.DISABLE_HMR || 'true';
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: false,
        ws: false,
        watch: process.env.DISABLE_HMR === 'true' ? null : {},
      },
      appType: 'spa',
    });

    if (process.env.DISABLE_HMR === 'true') {
      // Vite 8 injects /@vite/client with a fallback WebSocket to :24678 even when hmr/ws are false;
      // provide a no-WebSocket client shim that keeps CSS injection and Vite exports working cleanly.
      app.get('/@vite/client', (_req, res) => {
        res.setHeader('Content-Type', 'application/javascript; charset=utf-8');
        res.setHeader('Cache-Control', 'no-store');
        res.send(`const sheetsMap = new Map();
const linkSheetsMap = new Map();
if ("document" in globalThis) {
  document.querySelectorAll("style[data-vite-dev-id]").forEach((el) => {
    sheetsMap.set(el.getAttribute("data-vite-dev-id"), el);
  });
  document.querySelectorAll('link[rel="stylesheet"][data-vite-dev-id]').forEach((el) => {
    linkSheetsMap.set(el.getAttribute("data-vite-dev-id"), el);
  });
}
let lastInsertedStyle;
export function updateStyle(id, content) {
  if (linkSheetsMap.has(id)) return;
  let style = sheetsMap.get(id);
  if (!style) {
    style = document.createElement("style");
    style.setAttribute("type", "text/css");
    style.setAttribute("data-vite-dev-id", id);
    style.textContent = content;
    if (!lastInsertedStyle) {
      document.head.appendChild(style);
      setTimeout(() => { lastInsertedStyle = undefined; }, 0);
    } else {
      lastInsertedStyle.insertAdjacentElement("afterend", style);
    }
    lastInsertedStyle = style;
  } else if (style.textContent !== content) {
    style.textContent = content;
  }
  sheetsMap.set(id, style);
}
export function removeStyle(id) {
  if (linkSheetsMap.has(id)) {
    document.querySelectorAll(\`link[rel="stylesheet"][data-vite-dev-id="\${CSS.escape(id)}"]\`).forEach((el) => el.remove());
    linkSheetsMap.delete(id);
  }
  const style = sheetsMap.get(id);
  if (style) {
    document.head.removeChild(style);
    sheetsMap.delete(id);
  }
}
export function createHotContext() {
  return {
    data: {},
    accept() {},
    acceptExports() {},
    dispose() {},
    prune() {},
    decline() {},
    invalidate() {},
    on() {},
    off() {},
    send() {},
  };
}
export function injectQuery(url, queryToInject) {
  if (url[0] !== "." && url[0] !== "/") return url;
  const pathname = url.replace(/[?#].*$/, "");
  const { search, hash } = new URL(url, "http://vite.dev");
  return \`\${pathname}?\${queryToInject}\${search ? "&" + search.slice(1) : ""}\${hash || ""}\`;
}
export class ErrorOverlay {
  constructor() {}
}
`);
      });
    }

    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Galla Guru server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
