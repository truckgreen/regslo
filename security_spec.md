# Security Spec — Nuestro Wrapped Firestore Rules

## 1. Data Invariants
1. **Default Deny**: Every unmatched path is denied (`match /{document=**} { allow read, write: if false; }`).
2. **Owner-Only Mutations**: Only an authenticated user with `request.auth.token.email_verified == true` and `ownerId == request.auth.uid` can create, update, or delete any Wrap, Moment, Song, or PrivateSettings document.
3. **Immutable Ownership & Timestamps**: `ownerId`, `id`, and `createdAt` can never change on update. `createdAt == request.time` on create; `updatedAt == request.time` on create and update.
4. **Master Gate**: Every subcollection operation (`moments`, `songs`, `private`) validates ownership or public readability against the parent `/wraps/{wrapId}` document.
5. **PIN Isolation**: `editorPin` lives strictly in `/wraps/{wrapId}/private/settings`, readable and writable only by the verified owner. It is never stored on `/wraps/{wrapId}`.
6. **Public Showcase Get / No Wrap Listing**: `/wraps/{wrapId}` allows single-document `get` when `isPublic == true` so a partner opening the Render link can view the countdown without signing in. `allow list` on `/wraps` is completely denied.
7. **Strict Keys & Bounds**: Every write validates required + allowed keys (`hasAll`/`hasOnly` on create, `affectedKeys().hasOnly(...)` on update), strict types, ID regex `^[a-zA-Z0-9_\-]+$`, bounded arrays (`reasons.size() <= 20`, `notifications.size() <= 25`), and bounded string lengths (photo data URLs `<= 750000`, text fields strictly capped).

## 2. The "Dirty Dozen" Attack Payloads
1. **Unauthenticated Write**: Anonymous client attempts `setDoc('/wraps/main', ...)` → `PERMISSION_DENIED`.
2. **Unverified Email Write**: Signed-in user with `email_verified: false` attempts `updateDoc('/wraps/main', ...)` → `PERMISSION_DENIED`.
3. **Owner Spoofing on Create**: User A attempts to create `/wraps/main` with `ownerId: 'user-b'` → `PERMISSION_DENIED`.
4. **Owner Hijack on Update**: User B attempts to change `ownerId` on User A's `/wraps/main` → `PERMISSION_DENIED`.
5. **Shadow / Ghost Field**: Owner sends `{ ...validWrap, isAdmin: true }` → `PERMISSION_DENIED`.
6. **Public Wrap Scraping**: Unauthenticated user calls `getDocs(collection(db, 'wraps'))` → `PERMISSION_DENIED`.
7. **Private PIN Leak**: Non-owner or unauthenticated user calls `getDoc('/wraps/main/private/settings')` → `PERMISSION_DENIED`.
8. **Poisoned Document ID**: Owner attempts to create `/wraps/main/moments/${'a'.repeat(200)}` or `bad id!` → `PERMISSION_DENIED`.
9. **Oversized Array Attack**: Owner updates `/wraps/main` with `reasons` containing 25 elements → `PERMISSION_DENIED`.
10. **Invalid Song Preset Enum**: Owner creates a song with `presetId: 'hacked-preset'` → `PERMISSION_DENIED`.
11. **Forged Timestamp**: Owner creates a moment with client timestamp `createdAt: new Date(2020, 0, 1)` instead of `serverTimestamp()` → `PERMISSION_DENIED`.
12. **Orphaned Subcollection Write**: Attacker tries to create `/wraps/nonexistent/moments/m1` without an existing parent wrap owned by them → `PERMISSION_DENIED`.
