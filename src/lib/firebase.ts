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
  doc,
  getDocFromServer,
  getDocs,
  initializeFirestore,
  onSnapshot,
  persistentLocalCache,
  persistentMultipleTabManager,
  query,
  serverTimestamp,
  setDoc,
  where,
  writeBatch,
  type Unsubscribe,
} from 'firebase/firestore';
import firebaseConfig from '../../firebase-applet-config.json';
import type {
  DeliveryOrder,
  OrderChatMessage,
  ShopState,
  Supplier,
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

export async function syncShopStateToFirestore(state: ShopState, uid: string): Promise<void> {
  const shopId = state.shop.id.replace(/[^a-zA-Z0-9_-]/g, '_') || `shop_${uid}`;
  const shopPath = `shops/${shopId}`;
  try {
    await setDoc(
      doc(db, 'shops', shopId),
      {
        ownerUid: uid,
        ownerName: state.shop.ownerName.slice(0, 100),
        ownerPhone: /^\d{10}$/.test(state.shop.ownerPhone) ? state.shop.ownerPhone : '9876543210',
        shopName: state.shop.shopName.slice(0, 120),
        address: state.shop.address.slice(0, 300),
        shopPhone: (state.shop.shopPhone || '').slice(0, 20),
        placeId: (state.shop.placeId || '').slice(0, 160),
        lat: state.shop.lat,
        lng: state.shop.lng,
        shopType: state.shop.shopType,
        language: state.shop.language === 'hinglish' ? 'hi' : state.shop.language,
        mfaEnabled: Boolean(state.shop.mfaEnabled),
        syncVersion: state.shop.syncVersion || 1,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      },
      { merge: true }
    );

    const batch = writeBatch(db);
    for (const item of state.inventory.slice(0, 80)) {
      const id = item.id.replace(/[^a-zA-Z0-9_-]/g, '_');
      batch.set(doc(db, 'shops', shopId, 'inventory', id), {
        ownerUid: uid,
        shopId,
        name: item.name.slice(0, 120),
        category: item.category.slice(0, 60),
        quantity: item.quantity,
        unit: item.unit,
        ...(item.size ? { size: item.size.slice(0, 32) } : {}),
        reorderLevel: item.reorderLevel,
        costPrice: item.costPrice,
        sellingPrice: item.sellingPrice,
        supplierName: item.supplierName.slice(0, 120),
        syncVersion: item.syncVersion || 1,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }

    for (const sup of state.suppliers.slice(0, 40)) {
      const id = sup.id.replace(/[^a-zA-Z0-9_-]/g, '_');
      batch.set(doc(db, 'shops', shopId, 'suppliers', id), {
        ownerUid: uid,
        shopId,
        name: sup.name.slice(0, 120),
        ...(sup.businessName ? { businessName: sup.businessName.slice(0, 120) } : {}),
        phone: sup.phone.slice(0, 20),
        itemsSupplied: sup.itemsSupplied.slice(0, 20),
        ...(sup.typicalDeliveryTime ? { typicalDeliveryTime: sup.typicalDeliveryTime.slice(0, 60) } : {}),
        ...(sup.inviteToken ? { inviteToken: sup.inviteToken.slice(0, 128) } : {}),
        ...(sup.connectionStatus ? { connectionStatus: sup.connectionStatus } : {}),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }

    for (const del of state.deliveries.slice(0, 50)) {
      const id = del.id.replace(/[^a-zA-Z0-9_-]/g, '_');
      const firestoreStatus =
        del.status === 'Packed'
          ? 'Confirmed'
          : del.status === 'OutForDelivery'
          ? 'Dispatched'
          : del.status;
      batch.set(doc(db, 'shops', shopId, 'deliveries', id), {
        ownerUid: uid,
        shopId,
        supplierId: del.supplierId.replace(/[^a-zA-Z0-9_-]/g, '_'),
        supplierName: del.supplierName.slice(0, 120),
        itemName: del.itemName.slice(0, 120),
        quantity: Math.max(1, del.quantity),
        unit: del.unit,
        amount: Math.max(0, del.amount),
        expectedDate: del.expectedDate.slice(0, 30),
        ...(del.originalDate ? { originalDate: del.originalDate.slice(0, 30) } : {}),
        status: firestoreStatus,
        ...(del.reason ? { reason: del.reason.slice(0, 200) } : {}),
        ...(del.proposedDate ? { proposedDate: del.proposedDate.slice(0, 30) } : {}),
        ...(del.proposedQuantity !== undefined ? { proposedQuantity: del.proposedQuantity } : {}),
        ...(del.proposedAmount !== undefined ? { proposedAmount: del.proposedAmount } : {}),
        ...(del.proposalNote ? { proposalNote: del.proposalNote.slice(0, 240) } : {}),
        ...(del.receivedQuantity !== undefined ? { receivedQuantity: del.receivedQuantity } : {}),
        ...(del.updatedBy ? { updatedBy: del.updatedBy } : {}),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }

    for (const msg of (state.orderMessages || []).slice(0, 80)) {
      const id = msg.id.replace(/[^a-zA-Z0-9_-]/g, '_');
      batch.set(doc(db, 'shops', shopId, 'orderMessages', id), {
        ownerUid: uid,
        shopId,
        orderId: msg.orderId.replace(/[^a-zA-Z0-9_-]/g, '_'),
        supplierId: msg.supplierId.replace(/[^a-zA-Z0-9_-]/g, '_'),
        senderRole: msg.senderRole,
        senderName: msg.senderName.slice(0, 100),
        text: msg.text.slice(0, 1000),
        timestamp: msg.timestamp.slice(0, 40),
        createdAt: serverTimestamp(),
      });
    }

    for (const exp of state.expenses.slice(0, 60)) {
      const id = exp.id.replace(/[^a-zA-Z0-9_-]/g, '_');
      batch.set(doc(db, 'shops', shopId, 'expenses', id), {
        ownerUid: uid,
        shopId,
        date: exp.date.slice(0, 30),
        category: exp.category,
        amount: Math.max(0, exp.amount),
        note: exp.note.slice(0, 200),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }

    for (const tx of state.transactions.slice(0, 120)) {
      const id = tx.id.replace(/[^a-zA-Z0-9_-]/g, '_');
      batch.set(doc(db, 'shops', shopId, 'transactions', id), {
        ownerUid: uid,
        shopId,
        timestamp: tx.timestamp.slice(0, 40),
        amount: Math.max(0, tx.amount),
        customerName: tx.customerName.slice(0, 100),
        customerId: tx.customerId.slice(0, 64),
        upiApp: tx.upiApp,
        itemSummary: tx.itemSummary.slice(0, 200),
        source: tx.source,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }

    await batch.commit();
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
  const safeShopId = shopId.replace(/[^a-zA-Z0-9_-]/g, '_');
  const unsubDeliveries = onSnapshot(
    query(collection(db, 'shops', safeShopId, 'deliveries'), where('ownerUid', '==', uid)),
    (snap) => {
      const list = snap.docs.map((d) => ({
        id: d.id,
        ...(d.data() as Omit<DeliveryOrder, 'id'>),
      }));
      callbacks.onDeliveries?.(list);
    },
    (err) => {
      handleFirestoreError(err, OperationType.GET, `shops/${safeShopId}/deliveries`);
    }
  );

  const unsubMessages = onSnapshot(
    query(collection(db, 'shops', safeShopId, 'orderMessages'), where('ownerUid', '==', uid)),
    (snap) => {
      const list = snap.docs.map((d) => ({
        id: d.id,
        ...(d.data() as Omit<OrderChatMessage, 'id'>),
      }));
      callbacks.onOrderMessages?.(list);
    },
    (err) => {
      handleFirestoreError(err, OperationType.GET, `shops/${safeShopId}/orderMessages`);
    }
  );

  const unsubSuppliers = onSnapshot(
    query(collection(db, 'shops', safeShopId, 'suppliers'), where('ownerUid', '==', uid)),
    (snap) => {
      const list = snap.docs.map((d) => ({
        id: d.id,
        ...(d.data() as Omit<Supplier, 'id'>),
      }));
      callbacks.onSuppliers?.(list);
    },
    (err) => {
      handleFirestoreError(err, OperationType.GET, `shops/${safeShopId}/suppliers`);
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
    const q = query(collection(db, 'shops'), where('ownerUid', '==', uid));
    const snap = await getDocs(q);
    if (snap.empty) return null;

    const shopDoc = snap.docs[0];
    const shopData = shopDoc.data();
    const shopId = shopDoc.id;

    const [invSnap, txSnap, expSnap, supSnap, delSnap, msgSnap] = await Promise.all([
      getDocs(query(collection(db, 'shops', shopId, 'inventory'), where('ownerUid', '==', uid))),
      getDocs(query(collection(db, 'shops', shopId, 'transactions'), where('ownerUid', '==', uid))),
      getDocs(query(collection(db, 'shops', shopId, 'expenses'), where('ownerUid', '==', uid))),
      getDocs(query(collection(db, 'shops', shopId, 'suppliers'), where('ownerUid', '==', uid))),
      getDocs(query(collection(db, 'shops', shopId, 'deliveries'), where('ownerUid', '==', uid))),
      getDocs(query(collection(db, 'shops', shopId, 'orderMessages'), where('ownerUid', '==', uid))),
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
      dismissedAlertKeys: [],
    };
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

