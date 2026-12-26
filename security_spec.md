# PaperPal Firestore Security Spec (Phase 0 TDD)

## 1. Data Invariants
1. **Identity & PII Isolation**: `users/{userId}` contains email, phone, rollNumber, and hostelRoom. Only `request.auth.uid == userId` may `get` or write it. `list` on `/users` is denied.
2. **Saved Presets Ownership**: `users/{userId}/savedPreferences/{presetId}` is readable/writable only by `userId` and requires `ownerId == request.auth.uid`.
3. **Shop Directory Integrity**: `shops/{shopId}` holds non-PII campus print hub metadata. Public catalog reads are allowed; writes require a verified signed-in user matching `ownerId`.
4. **Reviews Relational Sync**: `shops/{shopId}/reviews/{reviewId}` requires `exists(/databases/$(database)/documents/shops/$(shopId))` and `ownerId == request.auth.uid`. Only the author may delete their review; reviews are immutable after creation.
5. **Order Confidentiality & Action-Based Updates**: `orders/{orderId}` contains student print metadata and 4-digit OTP. Only `resource.data.userId == request.auth.uid` or `resource.data.shopOwnerId == request.auth.uid` may read/list. Terminal states (`delivered`, `cancelled`) are locked against further edits.
6. **Temporal Integrity & Strict Keys**: Every `create` checks `createdAt == request.time`, `updatedAt == request.time`, `keys().hasAll(...)`, and `keys().hasOnly(...)`. Every `update` checks `isValid[Entity](incoming())`, `affectedKeys().hasOnly(...)`, and `updatedAt == request.time`.

## 2. The "Dirty Dozen" Adversarial Payloads
1. **Identity Spoofing on Profile Create**: `{ uid: "other-user", ... }` sent by `alice` -> DENIED.
2. **Shadow Field Injection on Profile**: Valid profile plus `{ isAdmin: true }` -> DENIED.
3. **Blanket User List Scrape**: `getDocs(collection(db, "users"))` by `alice` -> DENIED.
4. **Cross-User Preset Hijack**: `alice` reading `/users/bob/savedPreferences/p1` -> DENIED.
5. **Orphan Review Creation**: Creating `/shops/nonexistent-shop/reviews/r1` -> DENIED.
6. **Shop Hijack Update**: `alice` updating `bob`'s shop `queueLength` -> DENIED.
7. **Order Identity Spoofing**: `alice` creating an order with `userId: "bob"` -> DENIED.
8. **Order OTP Snooping**: `charlie` reading `alice`'s order -> DENIED.
9. **Blanket Order List Scrape**: `getDocs(collection(db, "orders"))` without `where('userId', '==', uid)` or `where('shopOwnerId', '==', uid)` -> DENIED.
10. **Terminal State Resurrection**: Shop owner changing a `cancelled` or `delivered` order back to `queued` -> DENIED.
11. **Value Poisoning on Order Review**: Passing `{ rating: "HACKED_STRING_1MB..." }` during review action -> DENIED.
12. **Client Timestamp Forgery**: Creating an order with `createdAt: Timestamp(2020-01-01)` instead of `serverTimestamp()` -> DENIED.
