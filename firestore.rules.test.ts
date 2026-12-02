/**
 * Security Rule Verification Suite for Galla Guru ("Dirty Dozen" Payloads).
 * Intended to be run against the Firebase Emulator Suite (`@firebase/rules-unit-testing`).
 */
export const DIRTY_DOZEN_CASES = [
  { id: 1, name: 'Unauthenticated read on /shops/shop_1', expected: 'PERMISSION_DENIED' },
  { id: 2, name: 'Unverified email write on /shops/shop_1', expected: 'PERMISSION_DENIED' },
  { id: 3, name: 'Identity spoofing ownerUid != request.auth.uid', expected: 'PERMISSION_DENIED' },
  { id: 4, name: 'Shadow field injection on Shop create', expected: 'PERMISSION_DENIED' },
  { id: 5, name: 'ID poisoning (>128 chars or invalid regex)', expected: 'PERMISSION_DENIED' },
  { id: 6, name: 'Cross-tenant list query on /shops', expected: 'PERMISSION_DENIED' },
  { id: 7, name: 'Cross-tenant write to /shops/other/inventory/item_1', expected: 'PERMISSION_DENIED' },
  { id: 8, name: 'Type poisoning on InventoryItem.quantity update', expected: 'PERMISSION_DENIED' },
  { id: 9, name: 'Immutable ownerUid / createdAt modification', expected: 'PERMISSION_DENIED' },
  { id: 10, name: 'Timestamp forgery (createdAt != request.time)', expected: 'PERMISSION_DENIED' },
  { id: 11, name: 'Terminal state bypass on Delivered DeliveryOrder', expected: 'PERMISSION_DENIED' },
  { id: 12, name: 'Oversized itemsSupplied array (>20) or shopName (>120)', expected: 'PERMISSION_DENIED' },
] as const;
