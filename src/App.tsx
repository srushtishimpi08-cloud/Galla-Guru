import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import {
  Bell,
  BookOpen,
  Bot,
  IndianRupee,
  Info,
  LayoutDashboard,
  LogOut,
  Menu,
  Moon,
  Package,
  RotateCcw,
  Settings,
  Store,
  Sun,
  Trash2,
  Truck,
  User as UserIcon,
  X,
} from 'lucide-react';
import { AuthScreen, type AuthMode } from './components/AuthScreen.tsx';
import { DashboardView } from './components/DashboardView.tsx';
import { GuruAssistantView } from './components/GuruAssistantView.tsx';
import { InventoryView } from './components/InventoryView.tsx';
import { LandingPage } from './components/LandingPage.tsx';
import { LiveDemoSimulatorBar } from './components/LiveDemoSimulatorBar.tsx';
import { NotebookView } from './components/NotebookView.tsx';
import { OrderChatDrawer } from './components/OrderChatDrawer.tsx';
import { OfflineIndicator, PWAInstallButton } from './components/PWAControls.tsx';
import { SalesUpiView } from './components/SalesUpiView.tsx';
import { SettingsView } from './components/SettingsView.tsx';
import {
  ShopSetupWizard,
  type SetupCompletionPayload,
  type SupplierSetupPayload,
} from './components/ShopSetupWizard.tsx';
import { SupplierPortalView } from './components/SupplierPortalView.tsx';
import { SuppliersView } from './components/SuppliersView.tsx';
import { TwoFactorModal } from './components/TwoFactorModal.tsx';
import { StandardFooter } from './components/StandardFooter.tsx';
import {
  addOneDayIso,
  buildSupplierDraftMessage,
  buildWhatsAppLink,
  computeShopAnalytics,
  generateSmartAlerts,
  getEffectiveNoteDate,
  getIstTodayKey,
  isNoteAlertDueToday,
} from './lib/analytics.ts';
import { createCleanShopState, createSeededShopState } from './lib/demoSeed.ts';
import { ModakSvg } from './components/PuneriIllustrations.tsx';
import {
  auth,
  deleteShopNoteFromFirestore,
  loadShopFromFirestore,
  loadUserProfileFromFirestore,
  saveUserProfileToFirestore,
  signInWithGoogleAccount,
  signOutAccount,
  subscribeToShopRealtime,
  syncShopStateToFirestore,
  testConnection,
} from './lib/firebase.ts';
import { TRANSLATIONS } from './lib/i18n.ts';
import { dispatchInventoryPushAlerts, dispatchNoteReminders } from './lib/notifications.ts';
import {
  clearShopStateOffline,
  getStoredLanguage,
  getStoredTheme,
  loadShopStateOffline,
  saveShopStateOffline,
  setStoredLanguage,
  setStoredTheme,
} from './lib/offlineStore.ts';
import {
  getAllStoreThemeOptions,
  resolveStoreTheme,
  type StoreThemePreference,
} from './lib/themes.ts';
import type {
  DeliveryOrder,
  ExpenseEntry,
  GrowthMission,
  InventoryItem,
  KhataAccount,
  Language,
  OrderChatMessage,
  PasteMessageProposal,
  ShopNote,
  ShopState,
  ShopType,
  SmartAlert,
  Supplier,
  SupplierSession,
  UpiTransaction,
  UserRole,
} from './types/shop.ts';

type NavTab =
  | 'dashboard'
  | 'sales'
  | 'inventory'
  | 'suppliers'
  | 'notebook'
  | 'assistant'
  | 'settings';

function getInviteTokenFromUrl(): string | null {
  if (typeof window === 'undefined') return null;
  const params = new URLSearchParams(window.location.search);
  const invite = params.get('invite');
  if (invite && invite.trim()) return invite.trim();
  return null;
}

function stripCrossRoleUrlParams(): void {
  if (typeof window === 'undefined') return;
  const params = new URLSearchParams(window.location.search);
  let changed = false;
  if (params.has('invite')) {
    params.delete('invite');
    changed = true;
  }
  if (params.has('supplierDemo')) {
    params.delete('supplierDemo');
    changed = true;
  }
  if (window.location.hash) {
    changed = true;
  }
  if (changed) {
    const qs = params.toString();
    window.history.replaceState({}, '', `${window.location.pathname}${qs ? `?${qs}` : ''}`);
  }
}

type EntryScreen = 'landing' | 'auth' | 'setup';
const PHONE_ACCOUNTS_KEY = 'gg_phone_accounts_v1';
const SUPPLIER_ACCOUNTS_KEY = 'gg_supplier_accounts_v1';
const ACTIVE_SUPPLIER_SESSION_KEY = 'gg_active_supplier_session_v1';

function loadPhoneAccount(phone: string): ShopState | null {
  try {
    const raw = localStorage.getItem(PHONE_ACCOUNTS_KEY);
    if (!raw) return null;
    const map = JSON.parse(raw) as Record<string, ShopState>;
    return map[phone] || null;
  } catch {
    return null;
  }
}

function savePhoneAccount(state: ShopState): void {
  try {
    if (!state.shop.ownerPhone || state.isSampleData || state.shop.id === 'demo_shop_1') return;
    const raw = localStorage.getItem(PHONE_ACCOUNTS_KEY);
    const map = raw ? (JSON.parse(raw) as Record<string, ShopState>) : {};
    map[state.shop.ownerPhone] = state;
    localStorage.setItem(PHONE_ACCOUNTS_KEY, JSON.stringify(map));
  } catch {
    // Ignore storage quota errors
  }
}

function loadSupplierAccount(phone: string): SupplierSession | null {
  try {
    const raw = localStorage.getItem(SUPPLIER_ACCOUNTS_KEY);
    if (!raw) return null;
    const map = JSON.parse(raw) as Record<string, SupplierSession>;
    return map[phone] || null;
  } catch {
    return null;
  }
}

function saveSupplierAccount(session: SupplierSession): void {
  try {
    if (!session.phone || session.isDemo) return;
    const raw = localStorage.getItem(SUPPLIER_ACCOUNTS_KEY);
    const map = raw ? (JSON.parse(raw) as Record<string, SupplierSession>) : {};
    map[session.phone] = session;
    localStorage.setItem(SUPPLIER_ACCOUNTS_KEY, JSON.stringify(map));
  } catch {
    // Ignore storage error
  }
}

function loadActiveSupplierSession(): SupplierSession | null {
  try {
    const raw = localStorage.getItem(ACTIVE_SUPPLIER_SESSION_KEY);
    return raw ? (JSON.parse(raw) as SupplierSession) : null;
  } catch {
    return null;
  }
}

function saveActiveSupplierSession(session: SupplierSession | null): void {
  try {
    if (!session) {
      localStorage.removeItem(ACTIVE_SUPPLIER_SESSION_KEY);
    } else {
      localStorage.setItem(ACTIVE_SUPPLIER_SESSION_KEY, JSON.stringify(session));
    }
  } catch {
    // Ignore storage error
  }
}

export default function App() {
  const [gmpQuotaExceeded, setGmpQuotaExceeded] = useState(false);

  const initialLang = getStoredLanguage();
  const [language, setLanguage] = useState<Language>(initialLang || 'en');
  const [pendingInviteToken, setPendingInviteToken] = useState<string | null>(getInviteTokenFromUrl);
  const [inviteShopName, setInviteShopName] = useState<string | undefined>(undefined);
  const [entryScreen, setEntryScreen] = useState<EntryScreen>(() =>
    getInviteTokenFromUrl() ? 'auth' : 'landing'
  );
  const [authMode, setAuthMode] = useState<AuthMode>(() =>
    getInviteTokenFromUrl() ? 'signup' : 'login'
  );
  const [pendingVerifiedUser, setPendingVerifiedUser] = useState<{
    ownerName?: string;
    ownerPhone?: string;
    skipStep1?: boolean;
    role?: UserRole;
  } | null>(null);

  const [theme, setTheme] = useState<'light' | 'dark'>(getStoredTheme);
  const [storeThemePref, setStoreThemePref] = useState<StoreThemePreference>('auto');
  const [activeRole, setActiveRole] = useState<UserRole | null>(null);
  const [supplierSession, setSupplierSession] = useState<SupplierSession | null>(null);
  const [shopState, setShopState] = useState<ShopState | null>(null);
  const [booting, setBooting] = useState(true);
  const [forceSetup, setForceSetup] = useState(false);

  const [activeTab, setActiveTab] = useState<NavTab>('dashboard');
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [bellOpen, setBellOpen] = useState(false);
  const [activeChatOrderId, setActiveChatOrderId] = useState<string | null>(null);

  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [syncStatus, setSyncStatus] = useState<string | null>(null);
  const [authBusy, setAuthBusy] = useState(false);

  const [mfaPending, setMfaPending] = useState(false);
  const [mfaCode] = useState(() => String(Math.floor(100000 + Math.random() * 900000)));
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const [undoSnapshot, setUndoSnapshot] = useState<{ state: ShopState; label: string } | null>(null);

  const shopStateRef = useRef<ShopState | null>(null);
  shopStateRef.current = shopState;
  const activeRoleRef = useRef<UserRole | null>(null);
  activeRoleRef.current = activeRole;

  // Google Maps quota listener
  useEffect(() => {
    const onQuota = () => setGmpQuotaExceeded(true);
    window.addEventListener('gmp-quota-exceeded', onQuota);
    return () => window.removeEventListener('gmp-quota-exceeded', onQuota);
  }, []);

  // Theme class sync on <html>
  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    setStoredTheme(theme);
  }, [theme]);

  const showToast = useCallback((msg: string) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(null), 3800);
  }, []);

  const pushStateToServerHub = useCallback(async (state: ShopState) => {
    try {
      await fetch('/api/sync/shop', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ state }),
      });
    } catch {
      // Offline mode fallback
    }
  }, []);

  // Boot offline store, supplier session, invite metadata, & Firestore connectivity check
  useEffect(() => {
    let mounted = true;
    (async () => {
      void testConnection();
      if (pendingInviteToken) {
        try {
          const res = await fetch(`/api/supplier/portal?token=${encodeURIComponent(pendingInviteToken)}`);
          if (res.ok && mounted) {
            const data = (await res.json()) as { shop?: { shopName?: string } };
            if (data.shop?.shopName) {
              setInviteShopName(data.shop.shopName);
            }
          }
        } catch {
          // Ignore network error during invite preview fetch
        }
      }

      const cachedSupplier = loadActiveSupplierSession();
      if (mounted && cachedSupplier) {
        setSupplierSession(cachedSupplier);
        setActiveRole('supplier');
        stripCrossRoleUrlParams();
        setBooting(false);
        return;
      }

      const cached = await loadShopStateOffline();
      if (mounted && cached) {
        const normalized: ShopState = {
          ...cached,
          orderMessages: cached.orderMessages || [],
          notes: cached.notes || [],
          dismissedAlertKeys: cached.dismissedAlertKeys || [],
          isSampleData:
            cached.isSampleData !== undefined
              ? cached.isSampleData
              : cached.shop.id === 'demo_shop_1' || cached.transactions.some((tx) => tx.source === 'demo'),
        };
        setShopState(normalized);
        setActiveRole('shopkeeper');
        stripCrossRoleUrlParams();
        void pushStateToServerHub(normalized);
        if (normalized.shop.language) {
          setLanguage(normalized.shop.language);
        }
        if (normalized.shop.mfaEnabled) {
          setMfaPending(true);
        }
      }
      if (mounted) setBooting(false);
    })();
    return () => {
      mounted = false;
    };
  }, [pushStateToServerHub, pendingInviteToken]);

  // Keep browser URL isolated from cross-role parameters while signed in
  useEffect(() => {
    if (activeRole === 'shopkeeper' || activeRole === 'supplier') {
      stripCrossRoleUrlParams();
    }
  }, [activeRole, activeTab]);

  // Firebase Auth listener (restores strictly according to stored user role)
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (user) => {
      setFirebaseUser(user);
      if (user && user.emailVerified) {
        try {
          const profile = await loadUserProfileFromFirestore(user.uid);
          if (profile?.role === 'supplier') {
            const supSession: SupplierSession = {
              supplierId: profile.supplierId || `sup_${user.uid}`,
              ownerUid: user.uid,
              name: profile.name || user.displayName || 'Supplier',
              phone: profile.phone || '',
              warehouseAddress: profile.warehouseAddress,
              lat: profile.lat ?? 28.5494,
              lng: profile.lng ?? 77.2732,
              radiusMeters: profile.radiusMeters ?? 5000,
              itemsSupplied: profile.itemsSupplied || ['Grocery'],
              inviteToken: 'demo',
              shopId: profile.shopId || 'demo_shop_1',
              isDemo: false,
            };
            setSupplierSession(supSession);
            saveActiveSupplierSession(supSession);
            setActiveRole('supplier');
            setShopState(null);
            setSyncStatus('Synced Supplier Account');
            return;
          }

          const remote = await loadShopFromFirestore(user.uid);
          if (remote) {
            const normalizedRemote: ShopState = {
              ...remote,
              notes: remote.notes || [],
              isSampleData: remote.transactions.some((tx) => tx.source === 'demo'),
            };
            setShopState(normalizedRemote);
            setActiveRole('shopkeeper');
            setSupplierSession(null);
            saveActiveSupplierSession(null);
            await saveShopStateOffline(normalizedRemote);
            void pushStateToServerHub(normalizedRemote);
            setSyncStatus('Synced with Firestore');
          }
        } catch {
          // Offline or unprovisioned fallback
        }
      }
    });
    return () => unsub();
  }, [pushStateToServerHub]);

  // Real-time Firestore snapshot listener when signed in as Shopkeeper with an owned, non-demo shop
  useEffect(() => {
    if (
      activeRole !== 'shopkeeper' ||
      !firebaseUser ||
      !firebaseUser.emailVerified ||
      !shopState?.shop.id ||
      shopState.shop.id === 'demo_shop_1' ||
      shopState.isSampleData ||
      (shopState.shop.ownerUid && shopState.shop.ownerUid !== firebaseUser.uid)
    ) {
      return;
    }
    const unsub = subscribeToShopRealtime(shopState.shop.id, firebaseUser.uid, {
      onDeliveries: (deliveries) => {
        const current = shopStateRef.current;
        if (!current || deliveries.length === 0) return;
        const merged = { ...current, deliveries };
        setShopState(merged);
        void saveShopStateOffline(merged);
      },
      onOrderMessages: (orderMessages) => {
        const current = shopStateRef.current;
        if (!current || orderMessages.length === 0) return;
        const existingIds = new Set(current.orderMessages.map((m) => m.id));
        const hasNew = orderMessages.some((m) => !existingIds.has(m.id));
        if (hasNew) {
          const merged = { ...current, orderMessages };
          setShopState(merged);
          void saveShopStateOffline(merged);
        }
      },
    });
    return () => unsub();
  }, [activeRole, firebaseUser, shopState?.shop.id, shopState?.isSampleData, shopState?.shop.ownerUid]);

  // Real-time SSE listener for instant Supplier Portal updates (Shopkeeper mode only)
  useEffect(() => {
    const activeShopId = shopState?.shop.id;
    if (activeRole !== 'shopkeeper' || !activeShopId) return;

    const es = new EventSource(`/api/realtime/${encodeURIComponent(activeShopId)}`);

    es.addEventListener('order:updated', (ev) => {
      try {
        const payload = JSON.parse((ev as MessageEvent).data) as { order?: DeliveryOrder };
        const current = shopStateRef.current;
        if (!payload.order || !current) return;
        const updatedOrder = payload.order;
        const next: ShopState = {
          ...current,
          deliveries: current.deliveries.map((d) =>
            d.id === updatedOrder.id ? updatedOrder : d
          ),
        };
        setShopState(next);
        void saveShopStateOffline(next);
        showToast(`${updatedOrder.supplierName}: ${updatedOrder.itemName} marked ${updatedOrder.status}`);
      } catch {
        // Ignore parse errors
      }
    });

    es.addEventListener('chat:message', (ev) => {
      try {
        const payload = JSON.parse((ev as MessageEvent).data) as { message?: OrderChatMessage };
        const current = shopStateRef.current;
        if (!payload.message || !current) return;
        const msg = payload.message;
        if (current.orderMessages.some((m) => m.id === msg.id)) return;
        const next: ShopState = {
          ...current,
          orderMessages: [...current.orderMessages, msg],
        };
        setShopState(next);
        void saveShopStateOffline(next);
        if (msg.senderRole === 'supplier') {
          showToast(`New message from ${msg.senderName}`);
        }
      } catch {
        // Ignore
      }
    });

    es.addEventListener('supplier:connected', (ev) => {
      try {
        const payload = JSON.parse((ev as MessageEvent).data) as { supplier?: Supplier };
        const current = shopStateRef.current;
        if (!payload.supplier || !current) return;
        const sup = payload.supplier;
        const next: ShopState = {
          ...current,
          suppliers: current.suppliers.map((s) => (s.id === sup.id ? sup : s)),
        };
        setShopState(next);
        void saveShopStateOffline(next);
        showToast(`${sup.name} connected on Galla Guru`);
      } catch {
        // Ignore
      }
    });

    es.addEventListener('state:sync', (ev) => {
      try {
        const payload = JSON.parse((ev as MessageEvent).data) as {
          shopId?: string;
          source?: string;
        };
        if (payload.source === 'client_sync') return;
        void fetch(`/api/sync/shop/${encodeURIComponent(activeShopId)}`)
          .then((r) => (r.ok ? r.json() : null))
          .then((data: { state?: ShopState } | null) => {
            if (data?.state) {
              setShopState(data.state);
              void saveShopStateOffline(data.state);
            }
          })
          .catch(() => {
            // Ignore transient fetch errors
          });
      } catch {
        // Ignore parse errors
      }
    });

    return () => {
      es.close();
    };
  }, [activeRole, shopState?.shop.id, showToast]);

  // Persist shop state offline + server hub + optional Firestore sync
  const commitState = useCallback(
    (
      next: ShopState,
      options?: { undoLabel?: string; syncServer?: boolean }
    ) => {
      const prev = shopStateRef.current;
      if (prev && options?.undoLabel) {
        setUndoSnapshot({ state: prev, label: options.undoLabel });
      }
      setShopState(next);
      savePhoneAccount(next);
      void saveShopStateOffline(next);
      if (options?.syncServer !== false) {
        void pushStateToServerHub(next);
      }
      if (
        firebaseUser &&
        firebaseUser.emailVerified &&
        next.shop.id !== 'demo_shop_1' &&
        !next.isSampleData &&
        (!next.shop.ownerUid || next.shop.ownerUid === firebaseUser.uid)
      ) {
        void syncShopStateToFirestore(next, firebaseUser.uid)
          .then(() => setSyncStatus(`Synced · ${new Date().toLocaleTimeString('en-IN')}`))
          .catch(() => setSyncStatus('Cached offline (pending sync)'));
      }
    },
    [firebaseUser, pushStateToServerHub]
  );

  const handleUndoLast = () => {
    if (!undoSnapshot) return;
    const restored = undoSnapshot.state;
    setUndoSnapshot(null);
    commitState(restored);
    showToast('Last change undone.');
  };

  const handleLanguageChange = (lang: Language) => {
    setLanguage(lang);
    setStoredLanguage(lang);
    if (shopState) {
      commitState({
        ...shopState,
        shop: { ...shopState.shop, language: lang, updatedAt: new Date().toISOString() },
      });
    }
  };

  const handleCompleteSetup = (payload: SetupCompletionPayload) => {
    const clean = createCleanShopState(
      {
        ...payload.profile,
        id: firebaseUser ? `shop_${firebaseUser.uid}` : `shop_${Date.now()}`,
        ownerUid: firebaseUser?.uid,
      },
      language,
      payload.inventory,
      payload.suppliers
    );
    commitState(clean);
    if (firebaseUser && firebaseUser.emailVerified) {
      void saveUserProfileToFirestore(firebaseUser.uid, {
        role: 'shopkeeper',
        name: clean.shop.ownerName,
        phone: clean.shop.ownerPhone,
        shopId: clean.shop.id,
      }).catch(() => {
        // Ignore non-fatal profile metadata sync errors
      });
    }
    setActiveRole('shopkeeper');
    setSupplierSession(null);
    saveActiveSupplierSession(null);
    stripCrossRoleUrlParams();
    setPendingVerifiedUser(null);
    setForceSetup(false);
    setEntryScreen('landing');
    setActiveTab('dashboard');
    showToast(`${clean.shop.shopName} is ready.`);
  };

  const handleLaunchShopkeeperDemo = (shopType: ShopType = 'kirana') => {
    const seeded = createSeededShopState({ id: 'demo_shop_1', shopType, language }, language);
    setSupplierSession(null);
    saveActiveSupplierSession(null);
    setActiveRole('shopkeeper');
    commitState(seeded);
    setPendingVerifiedUser(null);
    setPendingInviteToken(null);
    stripCrossRoleUrlParams();
    setForceSetup(false);
    setActiveTab('dashboard');
    showToast('Loaded sample kirana store. Add real items anytime or clear sample data.');
  };

  const handleLaunchSupplierDemo = () => {
    const seeded = createSeededShopState({ id: 'demo_shop_1', shopType: 'kirana', language }, language);
    void pushStateToServerHub(seeded);
    const primarySup = seeded.suppliers[0];
    const demoSession: SupplierSession = {
      supplierId: primarySup?.id || 'sup_demo_1',
      name: primarySup?.name || 'Sharma Traders',
      phone: primarySup?.phone || '9811223344',
      warehouseAddress: primarySup?.warehouseAddress || 'Okhla Phase II Wholesale Hub, New Delhi',
      lat: primarySup?.lat ?? 28.5494,
      lng: primarySup?.lng ?? 77.2732,
      radiusMeters: primarySup?.radiusMeters ?? 5000,
      itemsSupplied: primarySup?.itemsSupplied || ['Cooking Oil', 'Soap', 'Biscuits', 'Tea'],
      inviteToken: primarySup?.inviteToken || 'demo',
      shopId: seeded.shop.id,
      isDemo: true,
    };
    setShopState(null);
    void clearShopStateOffline();
    setSupplierSession(demoSession);
    saveActiveSupplierSession(demoSession);
    setActiveRole('supplier');
    setPendingVerifiedUser(null);
    setPendingInviteToken(null);
    stripCrossRoleUrlParams();
    setForceSetup(false);
    showToast(`Opened Supplier Demo as ${demoSession.name}.`);
  };

  const handleClearSampleData = () => {
    if (!shopState) return;
    const demoOrderIds = new Set([
      'del_delayed_1',
      'del_today_1',
      'del_overdue_1',
      'del_counter_1',
      'del_confirmed_1',
      'del_pending_1',
      'del_done_1',
    ]);
    const demoKhataIds = new Set(['kh_1', 'kh_2', 'kh_3']);
    const demoAgentIds = new Set(['age_1', 'age_2', 'age_3']);
    const demoMissionIds = new Set(['mis_1', 'mis_2', 'mis_3']);

    const remainingInventory = shopState.inventory
      .filter((item) => {
        if (shopState.shop.id === 'demo_shop_1') {
          return !/^inv_(kirana|clothing|medical|electronics|other)_\d+$/.test(item.id);
        }
        return true;
      })
      .map((item) => ({
        ...item,
        incomingQty: undefined,
        incomingInvoiceRef: undefined,
        incomingOrderId: undefined,
      }));

    const cleaned: ShopState = {
      ...shopState,
      inventory: remainingInventory,
      transactions: shopState.transactions.filter((tx) => tx.source !== 'demo'),
      expenses: shopState.expenses.filter(
        (exp) =>
          !/^exp_(rent|elec|staff|sup)_/.test(exp.id)
      ),
      deliveries: shopState.deliveries.filter((d) => !demoOrderIds.has(d.id)),
      khataAccounts: (shopState.khataAccounts || []).filter((k) => !demoKhataIds.has(k.id)),
      agentEvents: (shopState.agentEvents || []).filter((a) => !demoAgentIds.has(a.id)),
      growthMissions: (shopState.growthMissions || []).filter((m) => !demoMissionIds.has(m.id)),
      orderMessages: (shopState.orderMessages || []).filter((m) => !m.id.startsWith('chat_seed_')),
      notes: (shopState.notes || []).filter((n) => !n.isSample),
      neighborhoodIntel: shopState.shop.id === 'demo_shop_1' ? undefined : shopState.neighborhoodIntel,
      isSampleData: false,
    };
    commitState(cleaned, { undoLabel: 'Cleared sample data' });
    showToast('Sample data cleared. Your real records remain.');
  };

  const connectInviteIfNeeded = async (
    token: string,
    profile: { name: string; phone?: string; warehouseAddress?: string; lat?: number; lng?: number; radiusMeters?: number }
  ): Promise<{ supplierId?: string; shopId?: string }> => {
    try {
      const res = await fetch('/api/supplier/connect', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          inviteToken: token,
          supplierName: profile.name,
          businessName: profile.name,
          phone: profile.phone || '9811223344',
          warehouseAddress: profile.warehouseAddress,
          lat: profile.lat,
          lng: profile.lng,
          radiusMeters: profile.radiusMeters,
        }),
      });
      if (res.ok) {
        const data = (await res.json()) as {
          supplier?: { id?: string };
          shopId?: string;
        };
        return {
          supplierId: data.supplier?.id,
          shopId: data.shopId,
        };
      }
    } catch {
      // Fallback to invite token portal load
    }
    return {};
  };

  const handleCompleteSupplierSetup = async (payload: SupplierSetupPayload) => {
    let targetShopId = 'demo_shop_1';
    let targetSupplierId = firebaseUser ? `sup_${firebaseUser.uid}` : `sup_${Date.now()}`;
    const inviteTok = pendingInviteToken || 'demo';

    if (pendingInviteToken) {
      const linked = await connectInviteIfNeeded(pendingInviteToken, payload);
      if (linked.supplierId) targetSupplierId = linked.supplierId;
      if (linked.shopId) targetShopId = linked.shopId;
    }

    // Ensure server hub has at least a baseline shop if connecting outside existing shop
    if (!pendingInviteToken && !shopStateRef.current) {
      const seeded = createSeededShopState({ id: 'demo_shop_1', shopType: 'kirana', language }, language);
      void pushStateToServerHub(seeded);
    }

    try {
      await fetch('/api/supplier/location', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          shopId: targetShopId,
          supplierId: targetSupplierId,
          name: payload.name,
          phone: payload.phone,
          warehouseAddress: payload.warehouseAddress,
          lat: payload.lat,
          lng: payload.lng,
          radiusMeters: payload.radiusMeters,
        }),
      });
    } catch {
      // Offline fallback still saves local session
    }

    const session: SupplierSession = {
      supplierId: targetSupplierId,
      ownerUid: firebaseUser?.uid,
      name: payload.name,
      phone: payload.phone,
      warehouseAddress: payload.warehouseAddress,
      lat: payload.lat,
      lng: payload.lng,
      radiusMeters: payload.radiusMeters,
      itemsSupplied:
        payload.itemsSupplied.length > 0 ? payload.itemsSupplied : ['Grocery', 'Oil', 'Flour'],
      inviteToken: inviteTok,
      shopId: targetShopId,
      isDemo: false,
    };

    if (firebaseUser && firebaseUser.emailVerified) {
      void saveUserProfileToFirestore(firebaseUser.uid, {
        role: 'supplier',
        name: session.name,
        phone: session.phone,
        shopId: session.shopId,
        supplierId: session.supplierId,
        warehouseAddress: session.warehouseAddress,
        lat: session.lat,
        lng: session.lng,
        radiusMeters: session.radiusMeters,
        itemsSupplied: session.itemsSupplied,
      }).catch(() => {
        // Non-fatal metadata sync error
      });
    }

    saveSupplierAccount(session);
    saveActiveSupplierSession(session);
    setSupplierSession(session);
    setShopState(null);
    void clearShopStateOffline();
    setActiveRole('supplier');
    setPendingVerifiedUser(null);
    setPendingInviteToken(null);
    setForceSetup(false);
    stripCrossRoleUrlParams();
    showToast(`Signed in as ${payload.name} (${payload.radiusMeters}m zone)`);
  };

  const handleLogout = useCallback(async () => {
    try {
      localStorage.removeItem('gg_onboarding_draft_v1');
    } catch {
      // Ignore storage error
    }
    await clearShopStateOffline();
    saveActiveSupplierSession(null);
    if (firebaseUser) {
      try {
        await signOutAccount();
      } catch {
        // Ignore signOut error if offline
      }
    }
    setShopState(null);
    setSupplierSession(null);
    setActiveRole(null);
    setPendingInviteToken(null);
    stripCrossRoleUrlParams();
    setUndoSnapshot(null);
    setActiveChatOrderId(null);
    setMobileNavOpen(false);
    setBellOpen(false);
    setMfaPending(false);
    setSyncStatus(null);
    setPendingVerifiedUser(null);
    setForceSetup(false);
    setEntryScreen('landing');
    showToast('Logged out.');
  }, [firebaseUser, showToast]);

  const handleGoogleSignIn = async (requestedRole: UserRole = 'shopkeeper') => {
    setAuthBusy(true);
    try {
      const user = await signInWithGoogleAccount();
      const existingProfile = await loadUserProfileFromFirestore(user.uid);
      const effectiveRole: UserRole = existingProfile?.role || requestedRole;

      if (effectiveRole === 'supplier') {
        if (existingProfile?.role === 'supplier') {
          let targetShopId = existingProfile.shopId || 'demo_shop_1';
          let targetSupplierId = existingProfile.supplierId || `sup_${user.uid}`;
          if (pendingInviteToken) {
            const linked = await connectInviteIfNeeded(pendingInviteToken, {
              name: existingProfile.name || user.displayName || 'Supplier',
              phone: existingProfile.phone,
              warehouseAddress: existingProfile.warehouseAddress,
              lat: existingProfile.lat,
              lng: existingProfile.lng,
              radiusMeters: existingProfile.radiusMeters,
            });
            if (linked.supplierId) targetSupplierId = linked.supplierId;
            if (linked.shopId) targetShopId = linked.shopId;
          }
          const supSession: SupplierSession = {
            supplierId: targetSupplierId,
            ownerUid: user.uid,
            name: existingProfile.name || user.displayName || 'Supplier',
            phone: existingProfile.phone || '',
            warehouseAddress: existingProfile.warehouseAddress,
            lat: existingProfile.lat ?? 28.5494,
            lng: existingProfile.lng ?? 77.2732,
            radiusMeters: existingProfile.radiusMeters ?? 5000,
            itemsSupplied: existingProfile.itemsSupplied || ['Grocery'],
            inviteToken: pendingInviteToken || 'demo',
            shopId: targetShopId,
            isDemo: false,
          };
          setSupplierSession(supSession);
          saveActiveSupplierSession(supSession);
          setActiveRole('supplier');
          setShopState(null);
          setForceSetup(false);
          setPendingInviteToken(null);
          stripCrossRoleUrlParams();
          showToast(
            existingProfile.role !== requestedRole
              ? `Signed in to your registered Supplier account (${user.email})`
              : `Signed in as ${user.email}`
          );
          return;
        }

        // First-time supplier onboarding
        setPendingVerifiedUser({
          ownerName: user.displayName || '',
          skipStep1: false,
          role: 'supplier',
        });
        setShopState(null);
        setSupplierSession(null);
        setForceSetup(true);
        setEntryScreen('setup');
        showToast('Signed in with Google. Finish setting up your wholesaler warehouse.');
        return;
      }

      // Shopkeeper branch
      const remote = await loadShopFromFirestore(user.uid);
      if (remote) {
        const normalizedRemote: ShopState = {
          ...remote,
          notes: remote.notes || [],
          isSampleData: remote.transactions.some((tx) => tx.source === 'demo'),
        };
        if (!existingProfile) {
          void saveUserProfileToFirestore(user.uid, {
            role: 'shopkeeper',
            name: normalizedRemote.shop.ownerName || user.displayName || 'Shopkeeper',
            phone: normalizedRemote.shop.ownerPhone,
            shopId: normalizedRemote.shop.id,
          }).catch(() => {});
        }
        setShopState(normalizedRemote);
        setActiveRole('shopkeeper');
        setSupplierSession(null);
        saveActiveSupplierSession(null);
        await saveShopStateOffline(normalizedRemote);
        void pushStateToServerHub(normalizedRemote);
        setForceSetup(false);
        setEntryScreen('landing');
        stripCrossRoleUrlParams();
        showToast(
          existingProfile && existingProfile.role !== requestedRole
            ? `Signed in to your registered Shopkeeper account (${user.email})`
            : `Signed in as ${user.email}`
        );
      } else {
        setPendingVerifiedUser({
          ownerName: user.displayName || '',
          skipStep1: false,
          role: 'shopkeeper',
        });
        setShopState(null);
        setSupplierSession(null);
        setForceSetup(true);
        setEntryScreen('setup');
        showToast('Signed in with Google. Let us set up your shop.');
      }
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Google sign-in canceled');
    } finally {
      setAuthBusy(false);
    }
  };

  const handlePhoneAuthVerified = async (payload: {
    ownerName: string;
    ownerPhone: string;
    mode: AuthMode;
    role: UserRole;
  }) => {
    if (payload.role === 'supplier') {
      const existingSup = loadSupplierAccount(payload.ownerPhone);
      if (payload.mode === 'login' && existingSup) {
        let nextSession: SupplierSession = { ...existingSup };
        if (pendingInviteToken) {
          const linked = await connectInviteIfNeeded(pendingInviteToken, {
            name: existingSup.name,
            phone: existingSup.phone,
            warehouseAddress: existingSup.warehouseAddress,
            lat: existingSup.lat,
            lng: existingSup.lng,
            radiusMeters: existingSup.radiusMeters,
          });
          nextSession = {
            ...existingSup,
            supplierId: linked.supplierId || existingSup.supplierId,
            shopId: linked.shopId || existingSup.shopId,
            inviteToken: pendingInviteToken,
          };
          saveSupplierAccount(nextSession);
        }
        setSupplierSession(nextSession);
        saveActiveSupplierSession(nextSession);
        setActiveRole('supplier');
        setShopState(null);
        setForceSetup(false);
        setPendingInviteToken(null);
        stripCrossRoleUrlParams();
        showToast(`Welcome back, ${nextSession.name}!`);
        return;
      }

      setPendingVerifiedUser({
        ownerName: payload.ownerName,
        ownerPhone: payload.ownerPhone,
        skipStep1: false,
        role: 'supplier',
      });
      setForceSetup(true);
      setEntryScreen('setup');
      return;
    }

    // Shopkeeper phone login / signup
    const existing = loadPhoneAccount(payload.ownerPhone);
    if (payload.mode === 'login' && existing) {
      const restored: ShopState = {
        ...existing,
        notes: existing.notes || [],
        shop: { ...existing.shop, language },
        isSampleData: existing.transactions.some((tx) => tx.source === 'demo'),
      };
      setSupplierSession(null);
      saveActiveSupplierSession(null);
      setActiveRole('shopkeeper');
      commitState(restored);
      setForceSetup(false);
      setEntryScreen('landing');
      setActiveTab('dashboard');
      stripCrossRoleUrlParams();
      showToast(`Welcome back, ${restored.shop.ownerName}!`);
      return;
    }

    setPendingVerifiedUser({
      ownerName: payload.ownerName,
      ownerPhone: payload.ownerPhone,
      skipStep1: true,
      role: 'shopkeeper',
    });
    setForceSetup(true);
    setEntryScreen('setup');
  };

  const analytics = useMemo(() => {
    if (!shopState) return null;
    return computeShopAnalytics(
      shopState.transactions,
      shopState.expenses,
      shopState.inventory,
      shopState.deliveries,
      language
    );
  }, [shopState, language]);

  const alerts = useMemo(() => {
    if (!shopState || !analytics) return [];
    return generateSmartAlerts(
      shopState.shop,
      shopState.inventory,
      shopState.deliveries,
      shopState.suppliers,
      analytics,
      shopState.dismissedAlertKeys,
      language,
      shopState.orderMessages || []
    );
  }, [shopState, analytics, language]);

  const todayIstKey = getIstTodayKey();
  const dueNoteReminders = useMemo(() => {
    if (!shopState) return [];
    return (shopState.notes || [])
      .map((note) => ({ note, alertInfo: isNoteAlertDueToday(note, todayIstKey) }))
      .filter((entry) => !entry.note.done && entry.alertInfo.due);
  }, [shopState, todayIstKey]);
  const totalBellCount = dueNoteReminders.length + alerts.length;

  useEffect(() => {
    if (activeRole === 'shopkeeper' && alerts.length > 0) {
      dispatchInventoryPushAlerts(alerts);
    }
  }, [activeRole, alerts]);

  // Trigger browser reminder notifications on reminder day / day-before deliveries
  useEffect(() => {
    if (activeRole !== 'shopkeeper' || !shopState?.notes?.length) return;
    dispatchNoteReminders(shopState.notes);
    const interval = setInterval(() => {
      const latestNotes = shopStateRef.current?.notes;
      if (activeRoleRef.current === 'shopkeeper' && latestNotes?.length) {
        dispatchNoteReminders(latestNotes);
      }
    }, 30000);
    return () => clearInterval(interval);
  }, [activeRole, shopState?.notes]);

  const t = TRANSLATIONS[language];

  const handleMessageSupplier = (
    supplierName: string,
    itemName: string,
    qty: number,
    unit: string
  ) => {
    if (!shopState) return;
    const sup = shopState.suppliers.find(
      (s) => s.name.toLowerCase() === supplierName.toLowerCase()
    );
    const msg = buildSupplierDraftMessage(
      supplierName,
      itemName,
      qty,
      unit,
      shopState.shop.shopName,
      language
    );
    const url = buildWhatsAppLink(sup?.phone, msg);
    const link = document.createElement('a');
    link.href = url;
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    link.click();
  };

  const handleMarkDelivered = (order: DeliveryOrder, receivedQuantity?: number) => {
    if (!shopState || order.status === 'Delivered') return;
    const qtyToAdd =
      receivedQuantity !== undefined ? receivedQuantity : order.proposedQuantity || order.quantity;
    const nextDeliveries = shopState.deliveries.map((d) =>
      d.id === order.id
        ? {
            ...d,
            status: 'Delivered' as const,
            receivedQuantity: qtyToAdd,
            updatedBy: 'shopkeeper' as const,
            updatedAt: new Date().toISOString(),
          }
        : d
    );
    let foundItem = false;
    const nextInventory = shopState.inventory.map((item) => {
      if (item.name.toLowerCase() === order.itemName.toLowerCase()) {
        foundItem = true;
        return {
          ...item,
          quantity: item.quantity + qtyToAdd,
          syncVersion: item.syncVersion + 1,
          updatedAt: new Date().toISOString(),
        };
      }
      return item;
    });
    if (!foundItem && qtyToAdd > 0) {
      nextInventory.push({
        id: `inv_${Date.now()}`,
        name: order.itemName,
        category: 'Restocked',
        quantity: qtyToAdd,
        unit: order.unit,
        reorderLevel: Math.max(5, Math.round(qtyToAdd * 0.25)),
        costPrice: order.amount > 0 && qtyToAdd > 0 ? Math.round(order.amount / qtyToAdd) : 0,
        sellingPrice:
          order.amount > 0 && qtyToAdd > 0 ? Math.round((order.amount / qtyToAdd) * 1.2) : 0,
        supplierName: order.supplierName,
        syncVersion: 1,
        updatedAt: new Date().toISOString(),
      });
    }
    commitState(
      {
        ...shopState,
        deliveries: nextDeliveries,
        inventory: nextInventory,
      },
      { undoLabel: `Received ${order.itemName}` }
    );
    showToast(`Added ${qtyToAdd} ${order.unit} of ${order.itemName} to inventory.`);
  };

  const handleOpenOrderChat = (order: DeliveryOrder) => {
    setActiveChatOrderId(order.id);
    if (!shopState) return;
    const hasUnread = (shopState.orderMessages || []).some(
      (m) => m.orderId === order.id && m.senderRole === 'supplier' && !m.readByShopkeeper
    );
    if (hasUnread) {
      commitState({
        ...shopState,
        orderMessages: (shopState.orderMessages || []).map((m) =>
          m.orderId === order.id ? { ...m, readByShopkeeper: true } : m
        ),
      });
    }
  };

  const handleRespondCounterProposal = (order: DeliveryOrder, accept: boolean) => {
    if (!shopState) return;
    const nextDeliveries = shopState.deliveries.map((d) => {
      if (d.id !== order.id) return d;
      if (accept) {
        return {
          ...d,
          quantity: d.proposedQuantity || d.quantity,
          amount: d.proposedAmount !== undefined ? d.proposedAmount : d.amount,
          expectedDate: d.proposedDate || d.expectedDate,
          status: 'Confirmed' as const,
          proposalNote: undefined,
          updatedBy: 'shopkeeper' as const,
          updatedAt: new Date().toISOString(),
        };
      }
      return {
        ...d,
        status: 'Pending' as const,
        proposedDate: undefined,
        proposedQuantity: undefined,
        proposedAmount: undefined,
        proposalNote: undefined,
        updatedBy: 'shopkeeper' as const,
        updatedAt: new Date().toISOString(),
      };
    });
    commitState(
      { ...shopState, deliveries: nextDeliveries },
      { undoLabel: accept ? 'Accepted supplier proposal' : 'Rejected supplier proposal' }
    );
    showToast(accept ? `Accepted ${order.supplierName}'s proposal` : 'Kept original order terms');
  };

  const handleApplyParsedUpdate = (proposal: PasteMessageProposal) => {
    if (!shopState) return;
    const matchedOrder =
      shopState.deliveries.find((d) => d.id === proposal.orderId) ||
      shopState.deliveries.find(
        (d) =>
          d.status !== 'Delivered' &&
          d.supplierName.toLowerCase().includes(proposal.supplierName.toLowerCase()) &&
          d.itemName.toLowerCase().includes(proposal.itemName.toLowerCase().split(/[\s(]/)[0])
      );

    let nextDeliveries: DeliveryOrder[];
    if (matchedOrder) {
      nextDeliveries = shopState.deliveries.map((d) =>
        d.id === matchedOrder.id
          ? {
              ...d,
              originalDate:
                proposal.newExpectedDate !== d.expectedDate && !d.originalDate
                  ? d.expectedDate
                  : d.originalDate,
              expectedDate: proposal.newExpectedDate,
              status: proposal.newStatus,
              reason: proposal.reason || d.reason,
              proposedQuantity: proposal.proposedQuantity || d.proposedQuantity,
              proposedAmount: proposal.proposedAmount || d.proposedAmount,
              updatedAt: new Date().toISOString(),
            }
          : d
      );
    } else {
      const matchedSup = shopState.suppliers.find((s) =>
        s.name.toLowerCase().includes(proposal.supplierName.toLowerCase())
      );
      const newOrder: DeliveryOrder = {
        id: `del_${Date.now()}`,
        supplierId: matchedSup?.id || 'sup_custom',
        supplierName: matchedSup?.name || proposal.supplierName,
        itemName: proposal.itemName,
        quantity: proposal.proposedQuantity || 20,
        unit: 'kg',
        amount: proposal.proposedAmount || 1500,
        expectedDate: proposal.newExpectedDate,
        status: proposal.newStatus,
        reason: proposal.reason,
        updatedAt: new Date().toISOString(),
      };
      nextDeliveries = [newOrder, ...shopState.deliveries];
    }

    commitState(
      { ...shopState, deliveries: nextDeliveries },
      { undoLabel: `Updated ${proposal.itemName} delivery` }
    );
    showToast(`Applied delivery update for ${proposal.itemName}`);
  };

  const handleVerifyIncomingStock = (item: InventoryItem) => {
    if (!shopState || !(item.incomingQty && item.incomingQty > 0)) return;
    const qtyAdded = item.incomingQty;
    const nowIso = new Date().toISOString();
    const nextInventory = shopState.inventory.map((i) =>
      i.id === item.id
        ? {
            ...i,
            quantity: i.quantity + qtyAdded,
            incomingQty: undefined,
            incomingInvoiceRef: undefined,
            incomingOrderId: undefined,
            syncVersion: i.syncVersion + 1,
            updatedAt: nowIso,
          }
        : i
    );
    const nextDeliveries = item.incomingOrderId
      ? shopState.deliveries.map((d) =>
          d.id === item.incomingOrderId
            ? {
                ...d,
                status: 'Delivered' as const,
                receivedQuantity: qtyAdded,
                updatedBy: 'shopkeeper' as const,
                updatedAt: nowIso,
              }
            : d
        )
      : shopState.deliveries;

    const nextEvents = [
      {
        id: `evt_${Date.now()}`,
        agentName: 'InvoiceVisionAgent' as const,
        title: `Verified & Stocked In: ${item.name}`,
        detail: `+${qtyAdded} ${item.unit} added from ${item.incomingInvoiceRef || 'digital invoice'}.`,
        timestamp: nowIso,
        status: 'executed' as const,
        targetRole: 'shopkeeper' as const,
      },
      ...(shopState.agentEvents || []),
    ].slice(0, 20);

    commitState(
      {
        ...shopState,
        inventory: nextInventory,
        deliveries: nextDeliveries,
        agentEvents: nextEvents,
      },
      { undoLabel: `Stocked in ${item.name}` }
    );
    showToast(`Verified & added +${qtyAdded} ${item.unit} of ${item.name} to stock.`);
  };

  const handleOrderBackupPo = (order: DeliveryOrder) => {
    if (!shopState) return;
    const risk = order.stockoutRiskDuringDelay;
    const backupSup =
      shopState.suppliers.find((s) => s.id === risk?.alternateSupplierId) ||
      shopState.suppliers.find((s) => s.id !== order.supplierId) ||
      shopState.suppliers[0];
    if (!backupSup) return;

    const nowIso = new Date().toISOString();
    const tomorrow = new Date(Date.now() + 86400000).toISOString().slice(0, 10);
    const qty = Math.max(10, Math.round(order.quantity * 0.6));
    const unitPrice = order.quantity > 0 ? order.amount / order.quantity : 50;
    const backupOrder: DeliveryOrder = {
      id: `del_bkp_${Date.now()}`,
      supplierId: backupSup.id,
      supplierName: backupSup.name,
      itemName: order.itemName,
      quantity: qty,
      unit: order.unit,
      amount: Math.round(unitPrice * qty),
      expectedDate: tomorrow,
      status: 'Pending',
      autoDraftedByAgent: true,
      updatedBy: 'shopkeeper',
      updatedAt: nowIso,
    };

    const nextEvents = [
      {
        id: `evt_${Date.now()}`,
        agentName: 'AutonomousReorderAgent' as const,
        title: `Queued Backup PO to ${backupSup.name}`,
        detail: `${qty} ${order.unit} of ${order.itemName} ordered to cover ${order.supplierName} delay.`,
        timestamp: nowIso,
        status: 'queued' as const,
        targetRole: 'both' as const,
        orderId: backupOrder.id,
      },
      ...(shopState.agentEvents || []),
    ].slice(0, 20);

    commitState(
      {
        ...shopState,
        deliveries: [backupOrder, ...shopState.deliveries],
        agentEvents: nextEvents,
      },
      { undoLabel: `Backup PO for ${order.itemName}` }
    );
    showToast(`Queued Backup PO (${qty} ${order.unit} ${order.itemName}) to ${backupSup.name}.`);
  };

  const handleExecuteMission = async (mission: GrowthMission) => {
    if (!shopState || mission.executed) return;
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
        throw new Error(data.error || 'Could not execute mission.');
      }
      commitState(data.state, { syncServer: false, undoLabel: mission.title });
      showToast(data.mission?.executedSummary || `Executed ${mission.title}`);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Mission execution failed.');
    }
  };

  const handleSendKhataReminder = async (accountId: string) => {
    if (!shopState) return;
    const existingAcc = (shopState.khataAccounts || []).find((a) => a.id === accountId);
    let updatedAcc: KhataAccount | undefined = existingAcc;
    try {
      const res = await fetch('/api/khata/send-reminder', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ shopId: shopState.shop.id, accountId }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        account?: KhataAccount;
        state?: ShopState;
      };
      if (res.ok && data.state) {
        commitState(data.state, { syncServer: false });
        updatedAcc = data.account || existingAcc;
      }
    } catch {
      // Offline fallback still prepares WhatsApp reminder
    }

    if (updatedAcc) {
      const upiLink =
        updatedAcc.upiPayLink ||
        `upi://pay?pa=gallaguru@upi&pn=${encodeURIComponent(shopState.shop.shopName)}&am=${updatedAcc.balanceDue}&cu=INR`;
      const msg = `Namaste ${updatedAcc.customerName} ji, ${shopState.shop.shopName} par aapka ₹${updatedAcc.balanceDue} khata balance (${updatedAcc.daysOverdue} din) pending hai. Pay instantly via UPI: ${upiLink}`;
      const waUrl = buildWhatsAppLink(updatedAcc.customerPhone, msg);
      const link = document.createElement('a');
      link.href = waUrl;
      link.target = '_blank';
      link.rel = 'noopener noreferrer';
      link.click();
      showToast(`Prepared UPI payment reminder for ${updatedAcc.customerName}.`);
    }
  };

  const handleAlertAction = (alert: SmartAlert) => {
    if (!shopState) return;
    if (alert.actionType === 'verify_incoming' && alert.itemId) {
      const target = shopState.inventory.find((i) => i.id === alert.itemId);
      if (target) handleVerifyIncomingStock(target);
    } else if (alert.actionType === 'order_substitute' && alert.deliveryId) {
      const target = shopState.deliveries.find((d) => d.id === alert.deliveryId);
      if (target) handleOrderBackupPo(target);
    } else if (alert.actionType === 'mark_received' && alert.deliveryId) {
      const target = shopState.deliveries.find((d) => d.id === alert.deliveryId);
      if (target) handleMarkDelivered(target);
    } else if (alert.actionType === 'review_proposal') {
      setActiveTab('suppliers');
    } else if (alert.actionType === 'open_chat' && alert.deliveryId) {
      const target = shopState.deliveries.find((d) => d.id === alert.deliveryId);
      if (target) handleOpenOrderChat(target);
      else setActiveTab('suppliers');
    } else if (alert.actionType === 'reorder') {
      const qty = alert.suggestedQty || 20;
      const item = shopState.inventory.find((i) => i.id === alert.itemId);
      handleMessageSupplier(
        alert.supplierName || 'Supplier',
        alert.itemName || 'Stock',
        qty,
        item?.unit || 'units'
      );
    } else {
      handleMessageSupplier(
        alert.supplierName || 'Supplier',
        alert.itemName || 'Stock',
        20,
        'units'
      );
    }
  };

  const handleDismissAlert = (alertKey: string) => {
    if (!shopState) return;
    if (shopState.dismissedAlertKeys.includes(alertKey)) return;
    commitState({
      ...shopState,
      dismissedAlertKeys: [...shopState.dismissedAlertKeys, alertKey],
    });
  };

  const handleRecordSale = (item: InventoryItem, qtySold: number) => {
    if (!shopState || item.quantity < qtySold) return;
    const nextInv = shopState.inventory.map((i) =>
      i.id === item.id
        ? {
            ...i,
            quantity: Math.max(0, i.quantity - qtySold),
            syncVersion: i.syncVersion + 1,
            updatedAt: new Date().toISOString(),
          }
        : i
    );
    const newTx: UpiTransaction = {
      id: `tx_sale_${Date.now()}`,
      timestamp: new Date().toISOString(),
      amount: Math.round(item.sellingPrice * qtySold),
      customerName: 'Walk-in Customer',
      customerId: `walkin_${Date.now()}`,
      upiApp: 'PhonePe',
      itemSummary: `${item.name} x${qtySold}`,
      source: 'manual',
    };
    commitState(
      {
        ...shopState,
        inventory: nextInv,
        transactions: [newTx, ...shopState.transactions],
      },
      { undoLabel: `Sold ${qtySold} ${item.name}` }
    );
    showToast(`Sold ${qtySold} ${item.unit} of ${item.name}`);
  };

  const handleSendStockRequest = async (payload: {
    supplierId: string;
    requestText: string;
    itemId?: string;
  }) => {
    if (!shopState) return;
    const sup =
      shopState.suppliers.find((s) => s.id === payload.supplierId) ||
      shopState.suppliers[0];
    const matchedItem = payload.itemId
      ? shopState.inventory.find((i) => i.id === payload.itemId)
      : shopState.inventory.find((i) =>
          payload.requestText.toLowerCase().includes(i.name.toLowerCase().split(/[\s(]/)[0])
        );

    const qtyMatch = payload.requestText.match(/(\d+(?:\.\d+)?)/);
    const qty = qtyMatch ? Math.max(1, Math.round(Number(qtyMatch[1]))) : matchedItem ? Math.max(10, matchedItem.reorderLevel * 2) : 15;
    const itemName = matchedItem?.name || payload.requestText.slice(0, 60);
    const unit = matchedItem?.unit || 'pcs';
    const unitCost = matchedItem?.costPrice || 55;
    const nowIso = new Date().toISOString();

    const newOrder: DeliveryOrder = {
      id: `del_req_${Date.now()}`,
      supplierId: sup?.id || 'sup_direct',
      supplierName: sup?.name || 'Wholesaler',
      itemName,
      quantity: qty,
      unit,
      amount: Math.round(qty * unitCost),
      expectedDate: new Date(Date.now() + 86400000).toISOString().slice(0, 10),
      status: 'Pending',
      autoDraftedByAgent: true,
      proposalNote: payload.requestText,
      updatedBy: 'shopkeeper',
      updatedAt: nowIso,
    };

    const nextEvents = [
      {
        id: `evt_req_${Date.now()}`,
        agentName: 'AutonomousReorderAgent' as const,
        title: `Stock Request Sent to ${newOrder.supplierName}`,
        detail: `${payload.requestText} (₹${newOrder.amount.toLocaleString('en-IN')})`,
        timestamp: nowIso,
        status: 'queued' as const,
        targetRole: 'both' as const,
        orderId: newOrder.id,
      },
      ...(shopState.agentEvents || []),
    ].slice(0, 25);

    commitState(
      {
        ...shopState,
        deliveries: [newOrder, ...shopState.deliveries],
        agentEvents: nextEvents,
      },
      { undoLabel: `Stock request to ${newOrder.supplierName}` }
    );
    showToast(`Sent stock request to ${newOrder.supplierName}.`);
  };

  // Notebook Note Handlers + DeliveryOrder auto-sync
  const handleSaveNote = (
    draft: Omit<ShopNote, 'id' | 'createdAt' | 'updatedAt'> & { id?: string }
  ) => {
    if (!shopState) return;
    const nowIso = new Date().toISOString();
    const noteId = draft.id || `note_${Date.now()}`;
    let nextDeliveries = shopState.deliveries;
    let linkedDeliveryId = draft.linkedDeliveryId;

    if (draft.type === 'delivery' && draft.date) {
      const matchedSup =
        (draft.supplierId
          ? shopState.suppliers.find((s) => s.id === draft.supplierId)
          : undefined) ||
        (draft.supplierName
          ? shopState.suppliers.find((s) =>
              s.name.toLowerCase().includes(draft.supplierName!.toLowerCase().split(/\s+/)[0])
            )
          : undefined);
      const matchedDel =
        (linkedDeliveryId
          ? shopState.deliveries.find(
              (d) => d.id === linkedDeliveryId && d.status !== 'Delivered'
            )
          : undefined) ||
        shopState.deliveries.find(
          (d) =>
            d.status !== 'Delivered' &&
            ((matchedSup && d.supplierId === matchedSup.id) ||
              (draft.supplierName &&
                d.supplierName.toLowerCase().includes(draft.supplierName.toLowerCase().split(/\s+/)[0]))) &&
            (!draft.itemName ||
              d.itemName.toLowerCase().includes(draft.itemName.toLowerCase().split(/\s+/)[0]))
        );

      if (matchedDel) {
        linkedDeliveryId = matchedDel.id;
        nextDeliveries = shopState.deliveries.map((d) =>
          d.id === matchedDel.id
            ? {
                ...d,
                originalDate:
                  draft.date !== d.expectedDate && !d.originalDate ? d.expectedDate : d.originalDate,
                expectedDate: draft.date!,
                updatedBy: 'shopkeeper' as const,
                updatedAt: nowIso,
              }
            : d
        );
      } else if (matchedSup || draft.supplierName) {
        const newDelId = `del_note_${Date.now()}`;
        linkedDeliveryId = newDelId;
        const matchedInv = draft.itemName
          ? shopState.inventory.find((i) =>
              i.name.toLowerCase().includes(draft.itemName!.toLowerCase().split(/\s+/)[0])
            )
          : undefined;
        const createdDelivery: DeliveryOrder = {
          id: newDelId,
          supplierId: matchedSup?.id || 'sup_direct',
          supplierName: matchedSup?.name || draft.supplierName || 'Wholesaler',
          itemName: draft.itemName || draft.title,
          quantity: matchedInv ? Math.max(10, matchedInv.reorderLevel * 2) : 10,
          unit: matchedInv?.unit || 'pcs',
          amount: 0,
          expectedDate: draft.date,
          status: 'Pending',
          proposalNote: draft.rawText.slice(0, 200),
          updatedBy: 'shopkeeper',
          updatedAt: nowIso,
        };
        nextDeliveries = [createdDelivery, ...shopState.deliveries];
      }
    }

    const existingIndex = (shopState.notes || []).findIndex((n) => n.id === noteId);
    const savedNote: ShopNote = {
      id: noteId,
      rawText: draft.rawText,
      title: draft.title,
      type: draft.type,
      supplierName: draft.supplierName,
      supplierId: draft.supplierId,
      itemName: draft.itemName,
      date: draft.date,
      time: draft.time,
      reminderTime: draft.reminderTime,
      dayBeforeHeadsUp: draft.dayBeforeHeadsUp,
      snoozedUntil: draft.snoozedUntil,
      done: draft.done,
      linkedDeliveryId,
      isSample: false,
      createdAt:
        existingIndex >= 0 ? (shopState.notes || [])[existingIndex].createdAt : nowIso,
      updatedAt: nowIso,
    };

    const nextNotes =
      existingIndex >= 0
        ? (shopState.notes || []).map((n) => (n.id === noteId ? savedNote : n))
        : [savedNote, ...(shopState.notes || [])];

    commitState(
      {
        ...shopState,
        notes: nextNotes,
        deliveries: nextDeliveries,
      },
      { undoLabel: `Saved note: ${savedNote.title}` }
    );
    showToast(
      linkedDeliveryId && draft.type === 'delivery'
        ? `Saved "${savedNote.title}" & synced delivery schedule.`
        : `Saved "${savedNote.title}" to Notebook.`
    );
  };

  const handleToggleNoteDone = (noteId: string) => {
    if (!shopState) return;
    const nowIso = new Date().toISOString();
    const nextNotes = (shopState.notes || []).map((n) =>
      n.id === noteId ? { ...n, done: !n.done, updatedAt: nowIso } : n
    );
    commitState({ ...shopState, notes: nextNotes });
  };

  const handleMarkNoteDone = (noteId: string) => {
    if (!shopState) return;
    const target = (shopState.notes || []).find((n) => n.id === noteId);
    const nowIso = new Date().toISOString();
    const nextNotes = (shopState.notes || []).map((n) =>
      n.id === noteId ? { ...n, done: true, updatedAt: nowIso } : n
    );
    commitState(
      { ...shopState, notes: nextNotes },
      target ? { undoLabel: `Completed "${target.title}"` } : undefined
    );
    showToast(target ? `Marked "${target.title}" done.` : 'Notification marked done.');
  };

  const handleSnoozeNote = (noteId: string) => {
    if (!shopState) return;
    const target = (shopState.notes || []).find((n) => n.id === noteId);
    if (!target) return;
    const todayKey = getIstTodayKey();
    const baseDate = getEffectiveNoteDate(target) || todayKey;
    const effectiveBase = baseDate < todayKey ? todayKey : baseDate;
    const nextDate = addOneDayIso(effectiveBase);
    const nextNotes = (shopState.notes || []).map((n) =>
      n.id === noteId
        ? {
            ...n,
            snoozedUntil: nextDate,
            done: false,
            reminderTime: n.reminderTime || '09:00',
            updatedAt: new Date().toISOString(),
          }
        : n
    );
    commitState({ ...shopState, notes: nextNotes }, { undoLabel: `Snoozed ${target.title}` });
    showToast(`Snoozed "${target.title}" to ${nextDate}.`);
  };

  const handleDeleteNote = (noteId: string) => {
    if (!shopState) return;
    const target = (shopState.notes || []).find((n) => n.id === noteId);
    const nextNotes = (shopState.notes || []).filter((n) => n.id !== noteId);
    commitState(
      { ...shopState, notes: nextNotes },
      { undoLabel: target ? `Deleted note "${target.title}"` : 'Deleted note' }
    );
    if (firebaseUser && firebaseUser.emailVerified && shopState.shop.id !== 'demo_shop_1') {
      void deleteShopNoteFromFirestore(shopState.shop.id, noteId).catch(() => {
        // Offline delete already committed locally
      });
    }
    showToast('Note deleted.');
  };

  const handleMarkDeliveryNoteReceived = (note: ShopNote) => {
    if (!shopState) return;
    const nowIso = new Date().toISOString();
    const matchedDelivery =
      (note.linkedDeliveryId &&
        shopState.deliveries.find((d) => d.id === note.linkedDeliveryId && d.status !== 'Delivered')) ||
      shopState.deliveries.find(
        (d) =>
          d.status !== 'Delivered' &&
          ((note.supplierId && d.supplierId === note.supplierId) ||
            (note.supplierName &&
              d.supplierName.toLowerCase().includes(note.supplierName.toLowerCase().split(/\s+/)[0]))) &&
          (!note.itemName ||
            d.itemName.toLowerCase().includes(note.itemName.toLowerCase().split(/\s+/)[0]))
      );

    if (matchedDelivery) {
      const qtyToAdd = matchedDelivery.proposedQuantity || matchedDelivery.quantity;
      const nextDeliveries = shopState.deliveries.map((d) =>
        d.id === matchedDelivery.id
          ? {
              ...d,
              status: 'Delivered' as const,
              receivedQuantity: qtyToAdd,
              updatedBy: 'shopkeeper' as const,
              updatedAt: nowIso,
            }
          : d
      );
      let foundItem = false;
      const nextInventory = shopState.inventory.map((item) => {
        if (item.name.toLowerCase() === matchedDelivery.itemName.toLowerCase()) {
          foundItem = true;
          return {
            ...item,
            quantity: item.quantity + qtyToAdd,
            syncVersion: item.syncVersion + 1,
            updatedAt: nowIso,
          };
        }
        return item;
      });
      if (!foundItem && qtyToAdd > 0) {
        nextInventory.push({
          id: `inv_${Date.now()}`,
          name: matchedDelivery.itemName,
          category: 'Restocked',
          quantity: qtyToAdd,
          unit: matchedDelivery.unit,
          reorderLevel: Math.max(5, Math.round(qtyToAdd * 0.25)),
          costPrice:
            matchedDelivery.amount > 0 && qtyToAdd > 0
              ? Math.round(matchedDelivery.amount / qtyToAdd)
              : 0,
          sellingPrice:
            matchedDelivery.amount > 0 && qtyToAdd > 0
              ? Math.round((matchedDelivery.amount / qtyToAdd) * 1.2)
              : 0,
          supplierName: matchedDelivery.supplierName,
          syncVersion: 1,
          updatedAt: nowIso,
        });
      }
      const nextNotes = (shopState.notes || []).map((n) =>
        n.id === note.id ? { ...n, done: true, updatedAt: nowIso } : n
      );
      commitState(
        {
          ...shopState,
          deliveries: nextDeliveries,
          inventory: nextInventory,
          notes: nextNotes,
        },
        { undoLabel: `Received ${matchedDelivery.itemName}` }
      );
      showToast(`Marked "${note.title}" received & updated inventory.`);
      return;
    }

    const nextNotes = (shopState.notes || []).map((n) =>
      n.id === note.id ? { ...n, done: true, updatedAt: nowIso } : n
    );
    commitState({ ...shopState, notes: nextNotes }, { undoLabel: `Completed ${note.title}` });
    showToast(`Marked "${note.title}" done.`);
  };

  const quotaBanner = gmpQuotaExceeded ? (
    <div className="bg-amber-50 border-b border-amber-200 text-amber-900 px-4 py-2.5 text-xs md:text-sm text-center sticky top-0 z-50 shadow-sm">
      <span>
        Google Maps Platform quota reached. If you are the app owner, visit{' '}
        <a
          href="https://developers.google.com/maps/ai/ai-studio?utm_campaign=gmp_mcp_codeassist_v1_aistudio#quota_exceeded_errors"
          target="_blank"
          rel="noopener noreferrer"
          className="underline font-semibold text-amber-950 hover:text-amber-800"
        >
          maps developer site
        </a>{' '}
        for instructions to update your account.
      </span>
    </div>
  ) : null;

  if (booting) {
    return (
      <div className="min-h-screen bg-[#FFF8E7] dark:bg-slate-950 flex items-center justify-center p-6">
        <div className="w-full max-w-md space-y-4 text-center">
          <ModakSvg className="w-12 h-12 mx-auto text-[#6E141B] dark:text-amber-200" />
          <p className="text-sm font-medium text-[#6E141B] dark:text-slate-200">
            {t.puneriLoadingText}
          </p>
        </div>
      </div>
    );
  }

  // Strict Supplier Role View (never renders Shopkeeper sidebar, controls, or switcher)
  if (activeRole === 'supplier' && supplierSession && !forceSetup) {
    return (
      <>
        {quotaBanner}
        <SupplierPortalView
          inviteToken={supplierSession.inviteToken || 'demo'}
          shopId={supplierSession.shopId}
          preferredSupplierId={supplierSession.supplierId}
          supplierProfile={{
            name: supplierSession.name,
            phone: supplierSession.phone,
          }}
          isSample={supplierSession.isDemo}
          language={language}
          theme={theme}
          onChangeLanguage={handleLanguageChange}
          onToggleTheme={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
          onLogout={() => void handleLogout()}
        />
        {toastMsg && (
          <div className="fixed bottom-5 right-4 z-50 rounded-lg bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 px-4 py-2.5 text-xs font-medium shadow-lg">
            <span>{toastMsg}</span>
          </div>
        )}
      </>
    );
  }

  // Entry screens when no active Shopkeeper or Supplier session (or completing setup)
  if (activeRole !== 'shopkeeper' || !shopState || forceSetup) {
    if (entryScreen === 'setup' || forceSetup) {
      return (
        <>
          {quotaBanner}
          <ShopSetupWizard
            language={language}
            theme={theme}
            lockedRole={pendingVerifiedUser?.role}
            onChangeLanguage={handleLanguageChange}
            onToggleTheme={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
            onCompleteSetup={handleCompleteSetup}
            onCompleteSupplierSetup={handleCompleteSupplierSetup}
            onLaunchInstantDemo={handleLaunchShopkeeperDemo}
            onGoogleSignIn={() =>
              handleGoogleSignIn(pendingVerifiedUser?.role || 'shopkeeper')
            }
            onBackToAuth={() => {
              setForceSetup(false);
              setEntryScreen(shopState ? 'landing' : 'auth');
            }}
            initialVerifiedUser={pendingVerifiedUser || undefined}
            authBusy={authBusy}
          />
        </>
      );
    }

    if (entryScreen === 'auth' || pendingInviteToken) {
      return (
        <>
          {quotaBanner}
          <AuthScreen
            mode={authMode}
            language={language}
            theme={theme}
            authBusy={authBusy}
            initialRole={pendingInviteToken ? 'supplier' : 'shopkeeper'}
            lockRole={Boolean(pendingInviteToken)}
            inviteShopName={inviteShopName}
            onChangeMode={setAuthMode}
            onChangeLanguage={handleLanguageChange}
            onToggleTheme={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
            onBackHome={() => {
              setPendingInviteToken(null);
              stripCrossRoleUrlParams();
              setEntryScreen('landing');
            }}
            onGoogleContinue={(role) => handleGoogleSignIn(role)}
            onPhoneVerified={handlePhoneAuthVerified}
            onContinueAsGuest={(role) =>
              role === 'supplier' ? handleLaunchSupplierDemo() : handleLaunchShopkeeperDemo('kirana')
            }
          />
        </>
      );
    }

    return (
      <>
        {quotaBanner}
        <LandingPage
          language={language}
          theme={theme}
          onChangeLanguage={handleLanguageChange}
          onToggleTheme={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
          onGetStarted={() => {
            setAuthMode('signup');
            setEntryScreen('auth');
          }}
          onLogin={() => {
            setAuthMode('login');
            setEntryScreen('auth');
          }}
          onTryShopkeeperDemo={() => handleLaunchShopkeeperDemo('kirana')}
          onTrySupplierDemo={() => handleLaunchSupplierDemo()}
        />
      </>
    );
  }

  // 2FA challenge if enabled on account
  if (mfaPending) {
    return (
      <div className="min-h-screen bg-slate-50 dark:bg-slate-950 flex flex-col">
        {quotaBanner}
        <div className="flex-1" />
        <TwoFactorModal
          language={language}
          expectedCode={mfaCode}
          onVerified={() => setMfaPending(false)}
          onCancel={() => {
            setMfaPending(false);
            setForceSetup(true);
          }}
        />
        <StandardFooter language={language} />
      </div>
    );
  }

  const activeChatOrder = activeChatOrderId
    ? shopState.deliveries.find((d) => d.id === activeChatOrderId) || null
    : null;

  const navItems: Array<{ id: NavTab; label: string; icon: React.ReactNode }> = [
    { id: 'dashboard', label: t.navDashboard, icon: <LayoutDashboard className="w-4 h-4" /> },
    { id: 'sales', label: t.navSales, icon: <IndianRupee className="w-4 h-4" /> },
    { id: 'inventory', label: t.navInventory, icon: <Package className="w-4 h-4" /> },
    { id: 'suppliers', label: t.navSuppliers, icon: <Truck className="w-4 h-4" /> },
    { id: 'notebook', label: t.navNotebook, icon: <BookOpen className="w-4 h-4" /> },
    { id: 'assistant', label: t.navAssistant, icon: <Bot className="w-4 h-4" /> },
    { id: 'settings', label: t.navSettings, icon: <Settings className="w-4 h-4" /> },
  ];

  const storeTheme = resolveStoreTheme(shopState.shop.shopType, storeThemePref);
  const themeOptions = getAllStoreThemeOptions();
  const hasSampleData = Boolean(
    shopState.isSampleData ||
      shopState.transactions.some((tx) => tx.source === 'demo') ||
      (shopState.notes || []).some((n) => n.isSample)
  );

  return (
    <div
      data-store-theme={storeTheme.id}
      className={`min-h-screen ${storeTheme.canvasBg} text-slate-900 dark:text-slate-100 flex flex-col`}
    >
      {quotaBanner}
      <OfflineIndicator message={t.offlineBanner} />

      <div className="flex-1 flex min-h-0">
        {/* Desktop Sidebar */}
        <aside className={`hidden lg:flex lg:w-60 lg:flex-col border-r ${storeTheme.cardBorder} ${storeTheme.sidebarBg} shrink-0`}>
          <div className="gg-paithani-strip" />
          <div className={`px-5 py-4 border-b ${storeTheme.cardBorder} flex items-center gap-2.5`}>
            <span className={`w-8 h-8 rounded-lg ${storeTheme.logoBg} flex items-center justify-center shrink-0`}>
              <Store className="w-4 h-4" />
            </span>
            <div className="min-w-0">
              <span className="font-display font-bold text-lg text-slate-900 dark:text-slate-50 whitespace-nowrap block leading-tight">
                {t.appName}
              </span>
              <span className="text-[11px] text-slate-500 dark:text-slate-400 truncate block">
                {storeTheme.label}
              </span>
            </div>
          </div>

          <nav className="flex-1 p-3 space-y-1">
            {navItems.map((item) => {
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-lg text-sm font-medium transition-colors whitespace-nowrap cursor-pointer ${
                    active
                      ? storeTheme.activeNav
                      : 'text-slate-600 dark:text-slate-300 hover:bg-black/5 dark:hover:bg-white/5'
                  }`}
                >
                  {item.icon}
                  <span className="truncate">{item.label}</span>
                </button>
              );
            })}
          </nav>

          <div className={`p-4 border-t ${storeTheme.cardBorder} space-y-2.5`}>
            <PWAInstallButton label={t.installAppBtn} />
            <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
              {t.shopTypes[shopState.shop.shopType]}
            </p>
            <button
              type="button"
              onClick={() => void handleLogout()}
              className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>{t.logoutBtn}</span>
            </button>
          </div>
        </aside>

        {/* Mobile Drawer */}
        {mobileNavOpen && (
          <div className="fixed inset-0 z-40 lg:hidden flex">
            <div
              className="fixed inset-0 bg-black/40"
              onClick={() => setMobileNavOpen(false)}
            />
            <aside className={`relative z-50 w-64 ${storeTheme.sidebarBg} border-r ${storeTheme.cardBorder} flex flex-col h-full`}>
              <div className="gg-paithani-strip" />
              <div className={`px-4 py-3.5 border-b ${storeTheme.cardBorder} flex items-center justify-between`}>
                <span className="font-display font-bold text-base">{t.appName}</span>
                <button
                  type="button"
                  onClick={() => setMobileNavOpen(false)}
                  className="p-1.5 rounded-lg text-slate-500 cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              <nav className="flex-1 p-3 space-y-1">
                {navItems.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setActiveTab(item.id);
                      setMobileNavOpen(false);
                    }}
                    className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-lg text-sm font-medium cursor-pointer ${
                      activeTab === item.id
                        ? storeTheme.activeNav
                        : 'text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    {item.icon}
                    <span>{item.label}</span>
                  </button>
                ))}
              </nav>
              <div className={`p-4 border-t ${storeTheme.cardBorder}`}>
                <button
                  type="button"
                  onClick={() => void handleLogout()}
                  className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span>{t.logoutBtn}</span>
                </button>
              </div>
            </aside>
          </div>
        )}

        {/* Main Column */}
        <div className="flex-1 flex flex-col min-w-0">
          {/* Top Bar */}
          <header className={`sticky top-0 z-30 ${storeTheme.headerBg} backdrop-blur-sm border-b ${storeTheme.cardBorder}`}>
            <div className="gg-paithani-strip lg:hidden" />
            <div className="px-4 sm:px-6 py-2.5 flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5 min-w-0">
                <button
                  type="button"
                  onClick={() => setMobileNavOpen(true)}
                  aria-label="Open menu"
                  className="lg:hidden p-1.5 -ml-1.5 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                >
                  <Menu className="w-5 h-5" />
                </button>
                <div className="min-w-0">
                  <h1 className="text-sm sm:text-base font-display font-bold text-slate-900 dark:text-slate-50 truncate max-w-[170px] sm:max-w-md">
                    {shopState.shop.shopName}
                  </h1>
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                {undoSnapshot && (
                  <button
                    type="button"
                    onClick={handleUndoLast}
                    className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-amber-300 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/50 text-amber-800 dark:text-amber-300 text-xs font-medium cursor-pointer whitespace-nowrap"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>{t.undoBtn}</span>
                  </button>
                )}

                {/* Preview Store Theme Switcher (for Puneri Kirana / Sleek Paithani live demo) */}
                <select
                  value={storeThemePref}
                  onChange={(e) => setStoreThemePref(e.target.value as StoreThemePreference)}
                  aria-label={t.previewThemeLabel}
                  title={t.previewThemeLabel}
                  className="hidden xl:block px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-medium text-slate-700 dark:text-slate-200 cursor-pointer focus:outline-none"
                >
                  {themeOptions.map((opt) => (
                    <option key={opt.id} value={opt.id}>
                      {t.previewThemeLabel}: {opt.label}
                    </option>
                  ))}
                </select>

                {/* Language Switcher */}
                <div className="flex items-center gap-0.5 p-0.5 bg-slate-100 dark:bg-slate-800 rounded-lg">
                  {(['en', 'hinglish', 'hi', 'mr'] as Language[]).map((code) => (
                    <button
                      key={code}
                      type="button"
                      onClick={() => handleLanguageChange(code)}
                      className={`px-2 py-1 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                        language === code
                          ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-50 shadow-xs'
                          : 'text-slate-600 dark:text-slate-400'
                      }`}
                    >
                      {code === 'en' ? 'EN' : code === 'hinglish' ? 'Hinglish' : code === 'hi' ? 'हिं' : 'मर'}
                    </button>
                  ))}
                </div>

                {/* Theme Toggle */}
                <button
                  type="button"
                  onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
                  aria-label="Toggle theme"
                  className="p-2 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
                >
                  {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
                </button>

                {/* Notification Bell */}
                <div className="relative">
                  <button
                    type="button"
                    onClick={() => setBellOpen((v) => !v)}
                    aria-label="Notifications"
                    className="relative p-2 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
                  >
                    <Bell className="w-4 h-4" />
                    {totalBellCount > 0 && (
                      <span className="absolute -top-1 -right-1 min-w-[16px] h-4 px-1 rounded-full bg-[#C1272D] text-white text-[10px] font-mono font-bold flex items-center justify-center">
                        {totalBellCount}
                      </span>
                    )}
                  </button>

                  {bellOpen && (
                    <div className="absolute right-0 mt-2 w-80 max-w-[90vw] rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-lg p-3 z-50 space-y-2">
                      <div className="flex items-center justify-between text-xs font-semibold text-slate-900 dark:text-slate-100 px-1">
                        <span>{t.alertsTitle} ({totalBellCount})</span>
                        <button
                          type="button"
                          onClick={() => setBellOpen(false)}
                          className="text-slate-400 hover:text-slate-700 cursor-pointer"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      </div>
                      {totalBellCount === 0 ? (
                        <p className="text-xs text-slate-500 px-1 py-2">{t.alertsEmpty}</p>
                      ) : (
                        <div className="max-h-72 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800">
                          {dueNoteReminders.map(({ note, alertInfo }) => (
                            <div
                              key={note.id}
                              className="py-2 px-1 flex items-start justify-between gap-2 text-xs"
                            >
                              <button
                                type="button"
                                onClick={() => {
                                  setBellOpen(false);
                                  setActiveTab('notebook');
                                }}
                                className="min-w-0 flex-1 text-left hover:underline cursor-pointer"
                              >
                                <p className="font-medium text-slate-900 dark:text-slate-100 truncate">
                                  {alertInfo.isDayBeforeHeadsUp
                                    ? language === 'mr'
                                      ? 'उद्या: '
                                      : language === 'hi'
                                      ? 'कल: '
                                      : language === 'hinglish'
                                      ? 'Kal: '
                                      : 'Tomorrow: '
                                    : `${t.reminderStatusToday}: `}
                                  {note.title}
                                </p>
                                <p className="text-slate-500 dark:text-slate-400 truncate">
                                  {note.supplierName ? `${note.supplierName} · ` : ''}
                                  {note.rawText}
                                </p>
                              </button>
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleMarkNoteDone(note.id);
                                }}
                                className="px-2 py-1 rounded-md border border-emerald-200 dark:border-emerald-800 text-[11px] font-medium text-emerald-700 dark:text-emerald-300 hover:bg-emerald-50 dark:hover:bg-emerald-950/30 shrink-0 cursor-pointer"
                              >
                                {t.markNoteDoneBtn}
                              </button>
                            </div>
                          ))}
                          {alerts.slice(0, 6).map((a) => (
                            <div
                              key={a.key}
                              className="py-2 px-1 flex items-start justify-between gap-2 text-xs"
                            >
                              <button
                                type="button"
                                onClick={() => {
                                  setBellOpen(false);
                                  setActiveTab('dashboard');
                                }}
                                className="min-w-0 flex-1 text-left hover:underline cursor-pointer"
                              >
                                <p className="font-medium text-slate-900 dark:text-slate-100 truncate">{a.title}</p>
                                <p className="text-slate-500 dark:text-slate-400 truncate">{a.detail}</p>
                              </button>
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleDismissAlert(a.key);
                                }}
                                className="px-2 py-1 rounded-md border border-emerald-200 dark:border-emerald-800 text-[11px] font-medium text-emerald-700 dark:text-emerald-300 hover:bg-emerald-50 dark:hover:bg-emerald-950/30 shrink-0 cursor-pointer"
                              >
                                {t.markNoteDoneBtn}
                              </button>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  )}
                </div>

                {/* Profile Button */}
                <button
                  type="button"
                  onClick={() => setActiveTab('settings')}
                  className="hidden sm:inline-flex items-center gap-2 px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer whitespace-nowrap"
                >
                  <UserIcon className={`w-3.5 h-3.5 ${storeTheme.accentText}`} />
                  <span className="max-w-[110px] truncate">{shopState.shop.ownerName}</span>
                </button>

                {/* Log out Button */}
                <button
                  type="button"
                  onClick={() => void handleLogout()}
                  title={t.logoutBtn}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer whitespace-nowrap"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span className="hidden md:inline">{t.logoutBtn}</span>
                </button>
              </div>
            </div>
          </header>

          {/* Main Workspace (Shopkeeper Only) */}
          <main className="flex-1 p-4 sm:p-6 w-full mx-auto pb-6 max-w-7xl">
            {/* Honest Sample Data Indicator & Clear Sample Data Toggle */}
            {hasSampleData && (
              <div className="mb-4 rounded-xl border border-amber-300 dark:border-amber-800 bg-[#FFF4D6]/85 dark:bg-amber-950/35 px-4 py-2.5 flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2.5 min-w-0">
                  <Info className="w-4 h-4 text-[#C1272D] dark:text-amber-300 shrink-0" />
                  <p className="text-xs sm:text-sm text-[#6E141B] dark:text-amber-100">
                    <strong className="font-semibold">{t.sampleDataBadge}:</strong>{' '}
                    <span className="text-slate-700 dark:text-slate-300">
                      {t.sampleDataBannerDetail}
                    </span>
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleClearSampleData}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#C1272D]/40 bg-white dark:bg-slate-900 text-xs font-semibold text-[#C1272D] dark:text-amber-300 hover:bg-red-50 dark:hover:bg-slate-800 cursor-pointer whitespace-nowrap shrink-0"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>{t.clearSampleDataBtn}</span>
                </button>
              </div>
            )}

            {/* Mobile Theme Selector */}
            <div className="xl:hidden mb-4 flex items-center justify-between gap-2">
              <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                {t.previewThemeLabel}
              </span>
              <select
                value={storeThemePref}
                onChange={(e) => setStoreThemePref(e.target.value as StoreThemePreference)}
                className="px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-medium text-slate-700 dark:text-slate-200"
              >
                {themeOptions.map((opt) => (
                  <option key={opt.id} value={opt.id}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>

            {activeTab === 'dashboard' && analytics && (
              <DashboardView
                state={shopState}
                analytics={analytics}
                alerts={alerts}
                language={language}
                storeTheme={storeTheme}
                onAlertAction={handleAlertAction}
                onDismissAlert={handleDismissAlert}
                onMarkDeliveryReceived={(del) => handleMarkDelivered(del)}
                onSendStockRequest={handleSendStockRequest}
                onOpenOrderChat={handleOpenOrderChat}
                onNavigate={setActiveTab}
                onVerifyIncomingStock={handleVerifyIncomingStock}
                onOrderBackupPo={handleOrderBackupPo}
                onToggleNoteDone={handleToggleNoteDone}
                onMarkNoteDone={handleMarkNoteDone}
                onSnoozeNote={handleSnoozeNote}
                onMarkDeliveryNoteReceived={handleMarkDeliveryNoteReceived}
              />
            )}

                {activeTab === 'sales' && analytics && (
                  <SalesUpiView
                    state={shopState}
                    analytics={analytics}
                    language={language}
                    onAddTransactions={async (txs) => {
                      try {
                        const res = await fetch('/api/agents/upi-ingest', {
                          method: 'POST',
                          headers: { 'Content-Type': 'application/json' },
                          body: JSON.stringify({
                            shopId: shopState.shop.id,
                            transactions: txs,
                          }),
                        });
                        const data = (await res.json()) as {
                          ok?: boolean;
                          state?: ShopState;
                          decrementedItems?: string[];
                          autoDraftedOrders?: unknown[];
                        };
                        if (res.ok && data.state) {
                          commitState(data.state, {
                            syncServer: false,
                            undoLabel: `Ingested ${txs.length} UPI transactions`,
                          });
                          showToast(
                            `Added ${txs.length} tx · depleted ${data.decrementedItems?.length || 0} SKUs, auto-drafted ${data.autoDraftedOrders?.length || 0} PO(s).`
                          );
                          return;
                        }
                      } catch {
                        // Offline fallback below
                      }
                      commitState(
                        {
                          ...shopState,
                          transactions: [...txs, ...shopState.transactions],
                        },
                        { undoLabel: `Added ${txs.length} transactions` }
                      );
                      showToast(`Added ${txs.length} transactions.`);
                    }}
                    onAddExpense={(exp) => {
                      const entry: ExpenseEntry = { id: `exp_${Date.now()}`, ...exp };
                      commitState(
                        {
                          ...shopState,
                          expenses: [entry, ...shopState.expenses],
                        },
                        { undoLabel: 'Added expense' }
                      );
                      showToast('Expense recorded.');
                    }}
                    onDeleteExpense={(id) => {
                      commitState(
                        {
                          ...shopState,
                          expenses: shopState.expenses.filter((e) => e.id !== id),
                        },
                        { undoLabel: 'Deleted expense' }
                      );
                    }}
                    onLoadDemoData={() => {
                      const demo = createSeededShopState({ ...shopState.shop, id: 'demo_shop_1' }, language);
                      commitState(demo, { undoLabel: 'Loaded demo dataset' });
                      showToast('Loaded kirana demo data with 8 suppliers & 3 months of UPI.');
                    }}
                  />
                )}

                {activeTab === 'inventory' && (
                  <InventoryView
                    items={shopState.inventory}
                    suppliers={shopState.suppliers.map((s) => s.name)}
                    language={language}
                    shopId={shopState.shop.id}
                    shopType={shopState.shop.shopType}
                    onAddItem={(item) => {
                      const created: InventoryItem = {
                        id: `inv_${Date.now()}`,
                        ...item,
                        syncVersion: 1,
                        updatedAt: new Date().toISOString(),
                      };
                      commitState(
                        {
                          ...shopState,
                          inventory: [created, ...shopState.inventory],
                        },
                        { undoLabel: `Added ${item.name}` }
                      );
                      showToast(`Added ${item.name}`);
                    }}
                    onUpdateItem={(updated) => {
                      commitState(
                        {
                          ...shopState,
                          inventory: shopState.inventory.map((i) => (i.id === updated.id ? updated : i)),
                        },
                        { undoLabel: `Updated ${updated.name}` }
                      );
                    }}
                    onDeleteItem={(id) => {
                      commitState(
                        {
                          ...shopState,
                          inventory: shopState.inventory.filter((i) => i.id !== id),
                        },
                        { undoLabel: 'Deleted item' }
                      );
                    }}
                    onRecordSale={handleRecordSale}
                    onVerifyIncomingStock={handleVerifyIncomingStock}
                    onStateUpdatedFromInvoice={(nextState, summary) => {
                      commitState(nextState, { syncServer: false, undoLabel: 'Invoice Vision Stock-In' });
                      showToast(summary);
                    }}
                  />
                )}

                {activeTab === 'suppliers' && (
                  <SuppliersView
                    shopName={shopState.shop.shopName}
                    suppliers={shopState.suppliers}
                    deliveries={shopState.deliveries}
                    orderMessages={shopState.orderMessages || []}
                    language={language}
                    onMarkDelivered={handleMarkDelivered}
                    onAddOrder={(order) => {
                      const created: DeliveryOrder = {
                        id: `del_${Date.now()}`,
                        ...order,
                        updatedAt: new Date().toISOString(),
                      };
                      commitState(
                        {
                          ...shopState,
                          deliveries: [created, ...shopState.deliveries],
                        },
                        { undoLabel: `Created order for ${order.itemName}` }
                      );
                      showToast(`Scheduled delivery for ${order.itemName}`);
                    }}
                    onAddSupplier={(sup) => {
                      const created: Supplier = { id: `sup_${Date.now()}`, ...sup };
                      commitState(
                        {
                          ...shopState,
                          suppliers: [...shopState.suppliers, created],
                        },
                        { undoLabel: `Added supplier ${sup.name}` }
                      );
                      showToast(`Added supplier ${sup.name}`);
                    }}
                    onRespondCounterProposal={handleRespondCounterProposal}
                    onApplyParsedUpdate={handleApplyParsedUpdate}
                    onOpenOrderChat={handleOpenOrderChat}
                    onOrderBackupPo={handleOrderBackupPo}
                  />
                )}

                {activeTab === 'notebook' && (
                  <NotebookView
                    notes={shopState.notes || []}
                    suppliers={shopState.suppliers}
                    inventory={shopState.inventory}
                    language={language}
                    storeTheme={storeTheme}
                    onSaveNote={handleSaveNote}
                    onToggleNoteDone={handleToggleNoteDone}
                    onSnoozeNote={handleSnoozeNote}
                    onDeleteNote={handleDeleteNote}
                    onMarkDeliveryNoteReceived={handleMarkDeliveryNoteReceived}
                  />
                )}

                {activeTab === 'assistant' && (
                  <GuruAssistantView
                    shopState={shopState}
                    language={language}
                    onApplyState={(nextState) =>
                      commitState(nextState, { undoLabel: 'Guru Assistant action' })
                    }
                  />
                )}

                {activeTab === 'settings' && (
                  <SettingsView
                    shop={shopState.shop}
                    language={language}
                    theme={theme}
                    firebaseUser={firebaseUser}
                    syncStatus={syncStatus}
                    onChangeLanguage={handleLanguageChange}
                    onToggleTheme={setTheme}
                    onToggleMfa={(enabled) => {
                      commitState({
                        ...shopState,
                        shop: {
                          ...shopState.shop,
                          mfaEnabled: enabled,
                          updatedAt: new Date().toISOString(),
                        },
                      });
                      showToast(enabled ? '2FA verification enabled.' : '2FA verification disabled.');
                    }}
                    onGoogleSignIn={() => handleGoogleSignIn('shopkeeper')}
                    onGoogleSignOut={async () => {
                      await signOutAccount();
                      setSyncStatus(null);
                      showToast('Signed out');
                    }}
                    onSyncNow={async () => {
                      if (firebaseUser) {
                        await syncShopStateToFirestore(shopState, firebaseUser.uid);
                        setSyncStatus(`Synced · ${new Date().toLocaleTimeString('en-IN')}`);
                        showToast('Synced to Firestore');
                      }
                    }}
                    onResetDemoData={() => {
                      const seeded = createSeededShopState({ ...shopState.shop, id: 'demo_shop_1' }, language);
                      commitState(seeded, { undoLabel: 'Reset demo dataset' });
                      showToast('Loaded full demo dataset (8 suppliers & live deliveries).');
                    }}
                    onEditShopSetup={() => setForceSetup(true)}
                    onLogout={() => void handleLogout()}
                  />
                )}
          </main>
          <StandardFooter language={language} className="mb-14 lg:mb-0" />
        </div>
      </div>

      {/* Real-Time Order Chat Drawer */}
      {activeChatOrder && (
        <OrderChatDrawer
          order={activeChatOrder}
          shopId={shopState.shop.id}
          senderRole="shopkeeper"
          senderName={shopState.shop.ownerName}
          messages={shopState.orderMessages || []}
          language={language}
          onMessageAdded={(msg) => {
            if ((shopState.orderMessages || []).some((m) => m.id === msg.id)) return;
            commitState(
              {
                ...shopState,
                orderMessages: [...(shopState.orderMessages || []), msg],
              },
              { syncServer: false }
            );
          }}
          onClose={() => setActiveChatOrderId(null)}
        />
      )}

      {toastMsg && (
        <div className="fixed bottom-16 right-4 z-50 rounded-lg bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 px-4 py-2.5 text-xs font-medium shadow-lg flex items-center gap-3">
          <span>{toastMsg}</span>
          {undoSnapshot && (
            <button
              type="button"
              onClick={handleUndoLast}
              className="underline font-semibold cursor-pointer"
            >
              {t.undoBtn}
            </button>
          )}
        </div>
      )}

      <LiveDemoSimulatorBar
        shopId={shopState.shop.id}
        language={language}
        onStateUpdated={(nextState, summary) => {
          commitState(nextState, { syncServer: false });
          showToast(summary);
        }}
      />

      {/* Mobile Bottom Tab Bar (compact <=15% viewport height) */}
      <nav
        aria-label="Mobile navigation"
        className={`lg:hidden fixed bottom-0 inset-x-0 z-30 ${storeTheme.headerBg} backdrop-blur-sm border-t ${storeTheme.cardBorder} px-1 py-1.5 grid grid-cols-6 gap-0.5`}
      >
        {navItems.slice(0, 6).map((item) => {
          const active = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setActiveTab(item.id)}
              className={`flex flex-col items-center justify-center py-1 rounded-lg text-[10px] font-medium cursor-pointer ${
                active ? storeTheme.activeNav : 'text-slate-500 dark:text-slate-400'
              }`}
            >
              {item.icon}
              <span className="truncate max-w-[56px] mt-0.5">{item.label.split(' ')[0]}</span>
            </button>
          );
        })}
      </nav>
    </div>
  );
}
