import type { Language, ShopState } from '../types/shop.ts';

const DB_NAME = 'galla_guru_offline_v1';
const STORE_NAME = 'shop_state';
const STATE_KEY = 'active_shop_state';
const LANG_KEY = 'gg_language';
const THEME_KEY = 'gg_theme';

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB unavailable'));
      return;
    }
    const req = indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME);
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

export async function saveShopStateOffline(state: ShopState): Promise<void> {
  try {
    localStorage.setItem(STATE_KEY, JSON.stringify(state));
  } catch {
    // Ignore localStorage quota exceeded
  }
  try {
    const db = await openDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).put(state, STATE_KEY);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch {
    // IndexedDB optional fallback
  }
}

export async function loadShopStateOffline(): Promise<ShopState | null> {
  try {
    const db = await openDb();
    const res = await new Promise<ShopState | undefined>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const req = tx.objectStore(STORE_NAME).get(STATE_KEY);
      req.onsuccess = () => resolve(req.result as ShopState | undefined);
      req.onerror = () => reject(req.error);
    });
    if (res && res.shop) return res;
  } catch {
    // Fallback to localStorage
  }

  try {
    const raw = localStorage.getItem(STATE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as ShopState;
      if (parsed && parsed.shop) return parsed;
    }
  } catch {
    // Ignore malformed JSON
  }
  return null;
}

export async function clearShopStateOffline(): Promise<void> {
  try {
    localStorage.removeItem(STATE_KEY);
    const db = await openDb();
    await new Promise<void>((resolve) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).delete(STATE_KEY);
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    });
  } catch {
    // Ignore
  }
}

export function getStoredLanguage(): Language | null {
  try {
    const val = localStorage.getItem(LANG_KEY);
    if (val === 'en' || val === 'hinglish' || val === 'hi' || val === 'mr') return val;
  } catch {
    // Ignore
  }
  return null;
}

export function setStoredLanguage(lang: Language): void {
  try {
    localStorage.setItem(LANG_KEY, lang);
  } catch {
    // Ignore
  }
}

export function getStoredTheme(): 'light' | 'dark' {
  try {
    const val = localStorage.getItem(THEME_KEY);
    if (val === 'light' || val === 'dark') return val;
  } catch {
    // Ignore
  }
  return 'dark';
}

export function setStoredTheme(theme: 'light' | 'dark'): void {
  try {
    localStorage.setItem(THEME_KEY, theme);
  } catch {
    // Ignore
  }
}
