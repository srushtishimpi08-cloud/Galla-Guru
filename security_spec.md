# Galla Guru Firestore Security Specification

## 1. Data Invariants
1. Every `/shops/{shopId}` document must have an immutable `ownerUid` matching `request.auth.uid` on create and an email-verified Firebase user (`request.auth.token.email_verified == true`).
2. Every sub-collection document (`/inventory`, `/transactions`, `/expenses`, `/suppliers`, `/deliveries`, `/dismissedAlerts`) must belong to an existing parent `/shops/{shopId}` owned by `request.auth.uid` (Master Gate `get()` on create/update/delete/get), AND must carry `ownerUid == request.auth.uid` and `shopId == shopId` so `allow list` validates `resource.data.ownerUid == request.auth.uid` without `get()` lookups.
3. All document IDs (`shopId`, `itemId`, `txId`, `expenseId`, `supplierId`, `deliveryId`, `alertId`) must match `^[a-zA-Z0-9_\\-]+$` and have length `<= 128`.
4. All timestamps (`createdAt`, `updatedAt`) are strictly bound to `request.time`.
5. Terminal state locking: once a `DeliveryOrder` has `status == 'Delivered'`, clients cannot modify its `status`, `quantity`, or `itemName` (prevents double-crediting inventory).
6. No shadow/ghost fields: every `create` requires `keys().hasAll(...) && keys().hasOnly(...)` and every `update` requires `affectedKeys().hasOnly(...)` + `isValid[Entity](incoming())`.

## 2. The "Dirty Dozen" Payloads (All Must Return PERMISSION_DENIED)
1. Unauthenticated read or write on `/shops/shop_1` (`request.auth == null`).
2. Unverified email user writing `/shops/shop_1` (`email_verified: false`).
3. Identity spoofing: User A creating `/shops/shop_b` with `ownerUid: "user_b"`.
4. Shadow field injection: Creating `/shops/shop_1` with an extra `isVerifiedAdmin: true` field.
5. ID poisoning: Creating `/shops/` with a 1500-char ID or invalid characters `../admin`.
6. Cross-tenant list scraping: User A querying `collectionGroup` or `/shops` without `ownerUid == request.auth.uid`.
7. Cross-tenant sub-collection write: User A writing `/shops/shop_b/inventory/item1` even with `ownerUid: userA`.
8. Type poisoning on update: Updating `InventoryItem.quantity` to a string `"100"`.
9. Immutable field tampering: Updating `Shop.ownerUid` or `createdAt` after creation.
10. Timestamp forgery: Sending client `Date.now()` instead of `request.time` for `createdAt` or `updatedAt`.
11. Terminal state bypass: Updating a `Delivered` order back to `Pending` or changing its `quantity`.
12. Oversized array / string DoS: Sending `itemsSupplied` with 50 items or a 10KB string in `shopName`.
