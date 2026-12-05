import { initializeApp } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  signInWithPopup,
  signOut,
  type User,
} from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocFromServer,
  getDocs,
  initializeFirestore,
  limit,
  onSnapshot,
  persistentLocalCache,
  persistentMultipleTabManager,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
  type Unsubscribe,
} from 'firebase/firestore';
import firebaseConfig from '../../firebase-applet-config.json';
import type {
  DeliveryOrder,
  ExpenseCategory,
  NoteType,
  OrderChatMessage,
  ShopNote,
  ShopState,
  ShopType,
  Supplier,
  UnitType,
  UpiAppType,
  UserRole,
} from '../types/shop.ts';

const app = initializeApp(firebaseConfig);

export const db = initializeFirestore(
  app,
  {
    localCache: persistentLocalCache({
      tabManager: persistentMultipleTabManager(),
    }),
  },
  firebaseConfig.firestoreDatabaseId
);

export const auth = getAuth(app);
export const googleProvider = new GoogleAuthProvider();

export const OperationType = {
  CREATE: 'create',
  UPDATE: 'update',
  DELETE: 'delete',
  LIST: 'list',
  GET: 'get',
  WRITE: 'write',
} as const;

export type OperationTypeValue = (typeof OperationType)[keyof typeof OperationType];

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationTypeValue;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationTypeValue,
  path: string | null
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error:', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

export async function testConnection(): Promise<boolean> {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
    return true;
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.warn('Firestore client is offline — operating on local cache.');
    }
    return false;
  }
}

export async function signInWithGoogleAccount(): Promise<User> {
  const result = await signInWithPopup(auth, googleProvider);
  return result.user;
}

export async function signOutAccount(): Promise<void> {
  await signOut(auth);
}

const VALID_SHOP_TYPES = new Set<ShopType>(['kirana', 'clothing', 'medical', 'electronics', 'other']);
const VALID_UNITS = new Set<UnitType>(['kg', 'pcs', 'packet', 'litre', 'box', 'strip']);
const VALID_UPI_APPS = new Set<UpiAppType>(['PhonePe', 'GPay', 'Paytm', 'BHIM', 'Other', 'Cash']);
const VALID_EXPENSE_CATEGORIES = new Set<ExpenseCategory>([
  'Supplier',
  'Rent',
  'Electricity',
  'Staff',
  'Transport',
  'Other',
]);
const VALID_SOURCES = new Set(['demo', 'csv', 'ocr', 'manual', 'assistant']);
const VALID_NOTE_TYPES = new Set<NoteType>(['delivery', 'payment', 'order', 'general']);

export interface FirestoreUserProfile {
  uid: string;
  role: UserRole;
  name: string;
  phone?: string;
  shopId?: string;
  supplierId?: string;
  warehouseAddress?: string;
  lat?: number;
  lng?: number;
  radiusMeters?: number;
  itemsSupplied?: string[];
}

export async function loadUserProfileFromFirestore(uid: string): Promise<FirestoreUserProfile | null> {
  if (!uid) return null;
  const path = `users/${uid}`;
  try {
    const snap = await getDoc(doc(db, 'users', uid));
    if (!snap.exists()) return null;
    const data = snap.data();
    const role: UserRole = data.role === 'supplier' ? 'supplier' : 'shopkeeper';
    return {
      uid: String(data.uid || uid),
      role,
      name: String(data.name || ''),
      phone: data.phone ? String(data.phone) : undefined,
      shopId: data.shopId ? String(data.shopId) : undefined,
      supplierId: data.supplierId ? String(data.supplierId) : undefined,
      warehouseAddress: data.warehouseAddress ? String(data.warehouseAddress) : undefined,
      lat: typeof data.lat === 'number' ? data.lat : undefined,
      lng: typeof data.lng === 'number' ? data.lng : undefined,
      radiusMeters: typeof data.radiusMeters === 'number' ? data.radiusMeters : undefined,
      itemsSupplied: Array.isArray(data.itemsSupplied) ? data.itemsSupplied.map(String) : undefined,
    };
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, path);
  }
}

export async function saveUserProfileToFirestore(
  uid: string,
  profile: Omit<FirestoreUserProfile, 'uid'>
): Promise<void> {
  if (!uid) return;
  const path = `users/${uid}`;
  try {
    const ref = doc(db, 'users', uid);
    const snap = await getDoc(ref);
    const cleanedItems = (profile.itemsSupplied || [])
      .map((s) => String(s || '').trim().slice(0, 80))
      .filter(Boolean)
      .slice(0, 20);
    const optionalFields = {
      ...(profile.phone ? { phone: profile.phone.slice(0, 20) } : {}),
      ...(profile.shopId ? { shopId: sanitizeId(profile.shopId, 'shop') } : {}),
      ...(profile.supplierId ? { supplierId: sanitizeId(profile.supplierId, 'sup') } : {}),
      ...(profile.warehouseAddress ? { warehouseAddress: profile.warehouseAddress.slice(0, 300) } : {}),
      ...(typeof profile.lat === 'number' && Number.isFinite(profile.lat)
        ? { lat: Math.min(90, Math.max(-90, profile.lat)) }
        : {}),
      ...(typeof profile.lng === 'number' && Number.isFinite(profile.lng)
        ? { lng: Math.min(180, Math.max(-180, profile.lng)) }
        : {}),
      ...(typeof profile.radiusMeters === 'number' && Number.isFinite(profile.radiusMeters)
        ? { radiusMeters: Math.min(100000, Math.max(0, profile.radiusMeters)) }
        : {}),
      ...(cleanedItems.length > 0 ? { itemsSupplied: cleanedItems } : {}),
    };
    if (!snap.exists()) {
      await setDoc(ref, {
        uid,
        role: profile.role === 'supplier' ? 'supplier' : 'shopkeeper',
        name: nonEmpty(profile.name, profile.role === 'supplier' ? 'Supplier' : 'Shopkeeper', 120),
        ...optionalFields,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      await updateDoc(ref, {
        name: nonEmpty(profile.name, profile.role === 'supplier' ? 'Supplier' : 'Shopkeeper', 120),
        ...optionalFields,
        updatedAt: serverTimestamp(),
      });
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function deleteShopNoteFromFirestore(
  shopId: string,
  noteId: string
): Promise<void> {
  if (!shopId || !noteId || shopId === 'demo_shop_1') return;
  const safeShopId = sanitizeId(shopId, shopId);
  const safeNoteId = sanitizeId(noteId, noteId);
  const path = `shops/${safeShopId}/notes/${safeNoteId}`;
  try {
    await deleteDoc(doc(db, 'shops', safeShopId, 'notes', safeNoteId));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

function sanitizeId(raw: string | undefined, fallback: string): string {
  const cleaned = (raw || '').replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 128);
  return cleaned.length >= 1 ? cleaned : fallback;
}

function nonEmpty(raw: string | undefined, fallback: string, maxLen: number): string {
  const trimmed = (raw || '').trim();
  return (trimmed || fallback).slice(0, maxLen);
}

function normalizeDeliveryStatus(
  status: DeliveryOrder['status']
): 'Pending' | 'Confirmed' | 'Dispatched' | 'Delivered' | 'Delayed' | 'CounterProposed' {
  if (status === 'Packed') return 'Confirmed';
  if (status === 'OutForDelivery') return 'Dispatched';
  if (
    status === 'Pending' ||
    status === 'Confirmed' ||
    status === 'Dispatched' ||
    status === 'Delivered' ||
    status === 'Delayed' ||
    status === 'CounterProposed'
  ) {
    return status;
  }
  return 'Pending';
}

export async function syncShopStateToFirestore(state: ShopState, uid: string): Promise<void> {
  if (!uid || state.shop.id === 'demo_shop_1' || state.isSampleData) {
    return;
  }

  const rawShopId = sanitizeId(state.shop.id, `shop_${uid}`);
  const shopId = rawShopId.includes(uid) ? rawShopId : `shop_${uid}`;
  const shopPath = `shops/${shopId}`;

  try {
    const shopRef = doc(db, 'shops', shopId);
    const existingShopSnap = await getDoc(shopRef);

    const shopLang = state.shop.language === 'hinglish' ? 'hi' : state.shop.language;
    const validLang: 'en' | 'hi' | 'mr' =
      shopLang === 'en' || shopLang === 'hi' || shopLang === 'mr' ? shopLang : 'en';
    const validShopType: ShopType = VALID_SHOP_TYPES.has(state.shop.shopType)
      ? state.shop.shopType
      : 'kirana';
    const lat = Number.isFinite(state.shop.lat) ? Math.min(90, Math.max(-90, state.shop.lat)) : 18.5204;
    const lng = Number.isFinite(state.shop.lng) ? Math.min(180, Math.max(-180, state.shop.lng)) : 73.8567;
    const syncVersion = Math.max(1, Math.round(Number(state.shop.syncVersion) || 1));

    const mutableShopFields = {
      ownerName: nonEmpty(state.shop.ownerName, 'Shopkeeper', 100),
      ownerPhone: /^\d{10}$/.test(state.shop.ownerPhone) ? state.shop.ownerPhone : '9876543210',
      shopName: nonEmpty(state.shop.shopName, 'My Shop', 120),
      address: nonEmpty(state.shop.address, 'Local Market', 300),
      shopPhone: (state.shop.shopPhone || '').slice(0, 20),
      placeId: (state.shop.placeId || '').slice(0, 160),
      lat,
      lng,
      shopType: validShopType,
      language: validLang,
      mfaEnabled: Boolean(state.shop.mfaEnabled),
      syncVersion,
      updatedAt: serverTimestamp(),
    };

    if (!existingShopSnap.exists()) {
      await setDoc(shopRef, {
        ownerUid: uid,
        ...mutableShopFields,
        createdAt: serverTimestamp(),
      });
    } else {
      await updateDoc(shopRef, mutableShopFields);
    }

    const [invSnap, supSnap, delSnap, expSnap, txSnap, msgSnap, noteSnap] = await Promise.all([
      getDocs(query(collection(db, 'shops', shopId, 'inventory'), where('ownerUid', '==', uid), where('shopId', '==', shopId), limit(200))),
      getDocs(query(collection(db, 'shops', shopId, 'suppliers'), where('ownerUid', '==', uid), where('shopId', '==', shopId), limit(200))),
      getDocs(query(collection(db, 'shops', shopId, 'deliveries'), where('ownerUid', '==', uid), where('shopId', '==', shopId), limit(200))),
      getDocs(query(collection(db, 'shops', shopId, 'expenses'), where('ownerUid', '==', uid), where('shopId', '==', shopId), limit(200))),
      getDocs(query(collection(db, 'shops', shopId, 'transactions'), where('ownerUid', '==', uid), where('shopId', '==', shopId), limit(200))),
      getDocs(query(collection(db, 'shops', shopId, 'orderMessages'), where('ownerUid', '==', uid), where('shopId', '==', shopId), limit(200))),
      getDocs(query(collection(db, 'shops', shopId, 'notes'), where('ownerUid', '==', uid), where('shopId', '==', shopId), limit(200))),
    ]);

    const existingInvIds = new Set(invSnap.docs.map((d) => d.id));
    const existingSupIds = new Set(supSnap.docs.map((d) => d.id));
    const existingDelStatuses = new Map(
      delSnap.docs.map((d) => [d.id, String(d.data().status || '')])
    );
    const existingExpIds = new Set(expSnap.docs.map((d) => d.id));
    const existingTxIds = new Set(txSnap.docs.map((d) => d.id));
    const existingMsgIds = new Set(msgSnap.docs.map((d) => d.id));
    const existingNoteIds = new Set(noteSnap.docs.map((d) => d.id));

    const batch = writeBatch(db);
    let opCount = 0;

    for (const item of state.inventory.slice(0, 80)) {
      if (opCount >= 450) break;
      const id = sanitizeId(item.id, `inv_${opCount}`);
      const ref = doc(db, 'shops', shopId, 'inventory', id);
      const unit: UnitType = VALID_UNITS.has(item.unit) ? item.unit : 'pcs';
      const mutableFields = {
        name: nonEmpty(item.name, 'Item', 120),
        category: nonEmpty(item.category, 'General', 60),
        quantity: Math.max(0, Number(item.quantity) || 0),
        unit,
        ...(item.size ? { size: item.size.slice(0, 32) } : {}),
        reorderLevel: Math.max(0, Number(item.reorderLevel) || 0),
        costPrice: Math.max(0, Number(item.costPrice) || 0),
        sellingPrice: Math.max(0, Number(item.sellingPrice) || 0),
        supplierName: (item.supplierName || '').slice(0, 120),
        syncVersion: Math.max(1, Math.round(Number(item.syncVersion) || 1)),
        updatedAt: serverTimestamp(),
      };
      if (existingInvIds.has(id)) {
        batch.update(ref, mutableFields);
      } else {
        batch.set(ref, {
          ownerUid: uid,
          shopId,
          ...mutableFields,
          createdAt: serverTimestamp(),
        });
      }
      opCount++;
    }

    for (const sup of state.suppliers.slice(0, 40)) {
      if (opCount >= 450) break;
      const id = sanitizeId(sup.id, `sup_${opCount}`);
      const ref = doc(db, 'shops', shopId, 'suppliers', id);
      const validConnectionStatus =
        sup.connectionStatus === 'Invited' ||
        sup.connectionStatus === 'Connected' ||
        sup.connectionStatus === 'Offline'
          ? sup.connectionStatus
          : 'Invited';
      const cleanedItems = (sup.itemsSupplied || [])
        .map((s) => String(s || '').trim().slice(0, 80))
        .filter(Boolean)
        .slice(0, 20);
      const mutableFields = {
        name: nonEmpty(sup.name, 'Supplier', 120),
        ...(sup.businessName ? { businessName: sup.businessName.slice(0, 120) } : {}),
        phone: (sup.phone || '').slice(0, 20),
        itemsSupplied: cleanedItems,
        ...(sup.typicalDeliveryTime ? { typicalDeliveryTime: sup.typicalDeliveryTime.slice(0, 60) } : {}),
        ...(sup.inviteToken ? { inviteToken: sup.inviteToken.slice(0, 128) } : {}),
        connectionStatus: validConnectionStatus,
        updatedAt: serverTimestamp(),
      };
      if (existingSupIds.has(id)) {
        batch.update(ref, mutableFields);
      } else {
        batch.set(ref, {
          ownerUid: uid,
          shopId,
          ...mutableFields,
          createdAt: serverTimestamp(),
        });
      }
      opCount++;
    }

    for (const del of state.deliveries.slice(0, 50)) {
      if (opCount >= 450) break;
      const id = sanitizeId(del.id, `del_${opCount}`);
      const existingStatus = existingDelStatuses.get(id);
      if (existingStatus === 'Delivered') continue;

      const ref = doc(db, 'shops', shopId, 'deliveries', id);
      const firestoreStatus = normalizeDeliveryStatus(del.status);
      const unit: UnitType = VALID_UNITS.has(del.unit) ? del.unit : 'pcs';
      const quantity = Math.max(1, Number(del.quantity) || 1);
      const amount = Math.max(0, Number(del.amount) || 0);
      const expectedDate = nonEmpty(del.expectedDate, new Date().toISOString().slice(0, 10), 30);

      if (existingStatus !== undefined) {
        batch.update(ref, {
          expectedDate,
          ...(del.originalDate ? { originalDate: del.originalDate.slice(0, 30) } : {}),
          status: firestoreStatus,
          ...(del.reason ? { reason: del.reason.slice(0, 200) } : {}),
          ...(del.proposedDate ? { proposedDate: del.proposedDate.slice(0, 30) } : {}),
          ...(del.proposedQuantity !== undefined ? { proposedQuantity: Math.max(0, Number(del.proposedQuantity) || 0) } : {}),
          ...(del.proposedAmount !== undefined ? { proposedAmount: Math.max(0, Number(del.proposedAmount) || 0) } : {}),
          ...(del.proposalNote ? { proposalNote: del.proposalNote.slice(0, 240) } : {}),
          ...(del.receivedQuantity !== undefined ? { receivedQuantity: Math.max(0, Number(del.receivedQuantity) || 0) } : {}),
          quantity,
          amount,
          ...(del.updatedBy ? { updatedBy: del.updatedBy } : {}),
          updatedAt: serverTimestamp(),
        });
      } else {
        batch.set(ref, {
          ownerUid: uid,
          shopId,
          supplierId: sanitizeId(del.supplierId, 'sup_direct'),
          supplierName: nonEmpty(del.supplierName, 'Supplier', 120),
          itemName: nonEmpty(del.itemName, 'Restock Item', 120),
          quantity,
          unit,
          amount,
          expectedDate,
          ...(del.originalDate ? { originalDate: del.originalDate.slice(0, 30) } : {}),
          status: firestoreStatus,
          ...(del.reason ? { reason: del.reason.slice(0, 200) } : {}),
          ...(del.proposedDate ? { proposedDate: del.proposedDate.slice(0, 30) } : {}),
          ...(del.proposedQuantity !== undefined ? { proposedQuantity: Math.max(0, Number(del.proposedQuantity) || 0) } : {}),
          ...(del.proposedAmount !== undefined ? { proposedAmount: Math.max(0, Number(del.proposedAmount) || 0) } : {}),
          ...(del.proposalNote ? { proposalNote: del.proposalNote.slice(0, 240) } : {}),
          ...(del.receivedQuantity !== undefined ? { receivedQuantity: Math.max(0, Number(del.receivedQuantity) || 0) } : {}),
          ...(del.updatedBy ? { updatedBy: del.updatedBy } : {}),
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
      opCount++;
    }

    for (const msg of (state.orderMessages || []).slice(0, 80)) {
      if (opCount >= 450) break;
      const id = sanitizeId(msg.id, `msg_${opCount}`);
      if (existingMsgIds.has(id)) continue;
      batch.set(doc(db, 'shops', shopId, 'orderMessages', id), {
        ownerUid: uid,
        shopId,
        orderId: sanitizeId(msg.orderId, 'order_1'),
        supplierId: sanitizeId(msg.supplierId, 'sup_direct'),
        senderRole: msg.senderRole === 'supplier' ? 'supplier' : 'shopkeeper',
        senderName: nonEmpty(msg.senderName, 'User', 100),
        text: nonEmpty(msg.text, 'Update', 1000),
        timestamp: nonEmpty(msg.timestamp, new Date().toISOString(), 40),
        createdAt: serverTimestamp(),
      });
      opCount++;
    }

    for (const exp of state.expenses.slice(0, 60)) {
      if (opCount >= 450) break;
      const id = sanitizeId(exp.id, `exp_${opCount}`);
      const ref = doc(db, 'shops', shopId, 'expenses', id);
      const validCat: ExpenseCategory = VALID_EXPENSE_CATEGORIES.has(exp.category)
        ? exp.category
        : 'Other';
      const mutableFields = {
        date: nonEmpty(exp.date, new Date().toISOString().slice(0, 10), 30),
        category: validCat,
        amount: Math.max(0, Number(exp.amount) || 0),
        note: (exp.note || '').slice(0, 200),
        updatedAt: serverTimestamp(),
      };
      if (existingExpIds.has(id)) {
        batch.update(ref, mutableFields);
      } else {
        batch.set(ref, {
          ownerUid: uid,
          shopId,
          ...mutableFields,
          createdAt: serverTimestamp(),
        });
      }
      opCount++;
    }

    for (const tx of state.transactions.slice(0, 120)) {
      if (opCount >= 450) break;
      const id = sanitizeId(tx.id, `tx_${opCount}`);
      if (existingTxIds.has(id)) continue;
      const upiApp: UpiAppType = VALID_UPI_APPS.has(tx.upiApp) ? tx.upiApp : 'Other';
      const source = VALID_SOURCES.has(tx.source) ? tx.source : 'manual';
      batch.set(doc(db, 'shops', shopId, 'transactions', id), {
        ownerUid: uid,
        shopId,
        timestamp: nonEmpty(tx.timestamp, new Date().toISOString(), 40),
        amount: Math.max(0, Number(tx.amount) || 0),
        customerName: (tx.customerName || '').slice(0, 100),
        customerId: (tx.customerId || '').slice(0, 64),
        upiApp,
        itemSummary: (tx.itemSummary || '').slice(0, 200),
        source,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      opCount++;
    }

    for (const note of (state.notes || []).filter((n) => !n.isSample).slice(0, 80)) {
      if (opCount >= 450) break;
      const id = sanitizeId(note.id, `note_${opCount}`);
      const ref = doc(db, 'shops', shopId, 'notes', id);
      const validType: NoteType = VALID_NOTE_TYPES.has(note.type) ? note.type : 'general';
      const mutableFields = {
        rawText: nonEmpty(note.rawText, 'Note', 1000),
        title: nonEmpty(note.title, 'Shop Note', 160),
        type: validType,
        ...(note.supplierName ? { supplierName: note.supplierName.slice(0, 120) } : {}),
        ...(note.supplierId ? { supplierId: sanitizeId(note.supplierId, 'sup') } : {}),
        ...(note.itemName ? { itemName: note.itemName.slice(0, 120) } : {}),
        ...(note.date ? { date: note.date.slice(0, 30) } : {}),
        ...(note.time ? { time: note.time.slice(0, 20) } : {}),
        ...(note.reminderTime ? { reminderTime: note.reminderTime.slice(0, 20) } : {}),
        ...(note.dayBeforeHeadsUp !== undefined
          ? { dayBeforeHeadsUp: Boolean(note.dayBeforeHeadsUp) }
          : {}),
        ...(note.snoozedUntil ? { snoozedUntil: note.snoozedUntil.slice(0, 30) } : {}),
        done: Boolean(note.done),
        ...(note.linkedDeliveryId ? { linkedDeliveryId: sanitizeId(note.linkedDeliveryId, 'del') } : {}),
        updatedAt: serverTimestamp(),
      };
      if (existingNoteIds.has(id)) {
        batch.update(ref, mutableFields);
      } else {
        batch.set(ref, {
          ownerUid: uid,
          shopId,
          ...mutableFields,
          createdAt: serverTimestamp(),
        });
      }
      opCount++;
    }

    if (opCount > 0) {
      await batch.commit();
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, shopPath);
  }
}

export function subscribeToShopRealtime(
  shopId: string,
  uid: string,
  callbacks: {
    onDeliveries?: (deliveries: DeliveryOrder[]) => void;
    onSuppliers?: (suppliers: Supplier[]) => void;
    onOrderMessages?: (messages: OrderChatMessage[]) => void;
  }
): Unsubscribe {
  const safeShopId = sanitizeId(shopId, `shop_${uid}`);
  if (!uid || safeShopId === 'demo_shop_1') {
    return () => {};
  }

  const unsubDeliveries = onSnapshot(
    query(
      collection(db, 'shops', safeShopId, 'deliveries'),
      where('ownerUid', '==', uid),
      where('shopId', '==', safeShopId),
      limit(100)
    ),
    (snap) => {
      const list = snap.docs.map((d) => ({
        id: d.id,
        ...(d.data() as Omit<DeliveryOrder, 'id'>),
      }));
      callbacks.onDeliveries?.(list);
    },
    (err) => {
      handleFirestoreError(err, OperationType.LIST, `shops/${safeShopId}/deliveries`);
    }
  );

  const unsubMessages = onSnapshot(
    query(
      collection(db, 'shops', safeShopId, 'orderMessages'),
      where('ownerUid', '==', uid),
      where('shopId', '==', safeShopId),
      limit(100)
    ),
    (snap) => {
      const list = snap.docs.map((d) => ({
        id: d.id,
        ...(d.data() as Omit<OrderChatMessage, 'id'>),
      }));
      callbacks.onOrderMessages?.(list);
    },
    (err) => {
      handleFirestoreError(err, OperationType.LIST, `shops/${safeShopId}/orderMessages`);
    }
  );

  const unsubSuppliers = onSnapshot(
    query(
      collection(db, 'shops', safeShopId, 'suppliers'),
      where('ownerUid', '==', uid),
      where('shopId', '==', safeShopId),
      limit(100)
    ),
    (snap) => {
      const list = snap.docs.map((d) => ({
        id: d.id,
        ...(d.data() as Omit<Supplier, 'id'>),
      }));
      callbacks.onSuppliers?.(list);
    },
    (err) => {
      handleFirestoreError(err, OperationType.LIST, `shops/${safeShopId}/suppliers`);
    }
  );

  return () => {
    unsubDeliveries();
    unsubMessages();
    unsubSuppliers();
  };
}

export async function loadShopFromFirestore(uid: string): Promise<ShopState | null> {
  const path = 'shops';
  try {
    const q = query(collection(db, 'shops'), where('ownerUid', '==', uid), limit(5));
    const snap = await getDocs(q);
    if (snap.empty) return null;

    const shopDoc = snap.docs[0];
    const shopData = shopDoc.data();
    const shopId = shopDoc.id;

    const [invSnap, txSnap, expSnap, supSnap, delSnap, msgSnap, noteSnap] = await Promise.all([
      getDocs(query(collection(db, 'shops', shopId, 'inventory'), where('ownerUid', '==', uid), where('shopId', '==', shopId), limit(200))),
      getDocs(query(collection(db, 'shops', shopId, 'transactions'), where('ownerUid', '==', uid), where('shopId', '==', shopId), limit(200))),
      getDocs(query(collection(db, 'shops', shopId, 'expenses'), where('ownerUid', '==', uid), where('shopId', '==', shopId), limit(200))),
      getDocs(query(collection(db, 'shops', shopId, 'suppliers'), where('ownerUid', '==', uid), where('shopId', '==', shopId), limit(100))),
      getDocs(query(collection(db, 'shops', shopId, 'deliveries'), where('ownerUid', '==', uid), where('shopId', '==', shopId), limit(100))),
      getDocs(query(collection(db, 'shops', shopId, 'orderMessages'), where('ownerUid', '==', uid), where('shopId', '==', shopId), limit(100))),
      getDocs(query(collection(db, 'shops', shopId, 'notes'), where('ownerUid', '==', uid), where('shopId', '==', shopId), limit(100))),
    ]);

    return {
      shop: {
        id: shopId,
        ownerUid: uid,
        ownerName: String(shopData.ownerName || ''),
        ownerPhone: String(shopData.ownerPhone || ''),
        shopName: String(shopData.shopName || ''),
        address: String(shopData.address || ''),
        shopPhone: String(shopData.shopPhone || ''),
        placeId: String(shopData.placeId || ''),
        lat: Number(shopData.lat || 18.5204),
        lng: Number(shopData.lng || 73.8567),
        shopType: shopData.shopType || 'kirana',
        language: shopData.language || 'en',
        mfaEnabled: Boolean(shopData.mfaEnabled),
        syncVersion: Number(shopData.syncVersion || 1),
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      },
      inventory: invSnap.docs.map((d) => ({
        id: d.id,
        ...(d.data() as Omit<ShopState['inventory'][number], 'id'>),
        updatedAt: new Date().toISOString(),
      })),
      transactions: txSnap.docs.map((d) => ({
        id: d.id,
        ...(d.data() as Omit<ShopState['transactions'][number], 'id'>),
      })),
      expenses: expSnap.docs.map((d) => ({
        id: d.id,
        ...(d.data() as Omit<ShopState['expenses'][number], 'id'>),
      })),
      suppliers: supSnap.docs.map((d) => ({
        id: d.id,
        ...(d.data() as Omit<ShopState['suppliers'][number], 'id'>),
      })),
      deliveries: delSnap.docs.map((d) => ({
        id: d.id,
        ...(d.data() as Omit<ShopState['deliveries'][number], 'id'>),
      })),
      orderMessages: msgSnap.docs.map((d) => ({
        id: d.id,
        ...(d.data() as Omit<OrderChatMessage, 'id'>),
      })),
      notes: noteSnap.docs.map((d) => ({
        id: d.id,
        ...(d.data() as Omit<ShopNote, 'id'>),
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      })),
      dismissedAlertKeys: [],
    };
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}
