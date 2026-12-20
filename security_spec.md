# Sohoj Hisab — Firestore Security Specification (Phase 0 TDD)

## 1. Data Invariants
1. Every `UserProfile` document at `/users/{userId}` MUST belong exclusively to the verified user whose `request.auth.uid == userId` and `ownerId == request.auth.uid`.
2. No PII (`email`, `phone`, `address`) is stored in Firestore documents; authentication identity stays in Firebase Auth only.
3. Every `LedgerEntry` at `/users/{userId}/entries/{entryId}` MUST have an existing parent `/users/{userId}` document owned by `request.auth.uid` (Master Gate).
4. `ownerId` and `createdAt` are strictly immutable after document creation.
5. `createdAt` on create and `updatedAt` on create/update MUST equal `request.time`.
6. Every string field has an explicit `.size()` upper bound matching `firebase-blueprint.json`; `amount` MUST be a positive number `<= 100000000`; `customBazarItems` is strictly capped at 50 items.
7. All `list` queries MUST enforce `resource.data.ownerId == request.auth.uid` rule-side (zero client trust).

## 2. The "Dirty Dozen" Adversarial Payloads (All Must Fail with PERMISSION_DENIED)
1. **Unauthenticated Write**: Creating `/users/u1/entries/e1` with `auth == null`.
2. **Unverified Email Spoofing**: Writing `/users/u1` with `email_verified: false`.
3. **Cross-Tenant Identity Spoofing**: User `u2` attempting to create `/users/u1/entries/e1` with `ownerId: "u1"`.
4. **Shadow / Ghost Field Injection**: Creating an entry with an extra `"isAdmin": true` field.
5. **Orphaned Entry Write**: Creating `/users/u1/entries/e1` before `/users/u1` exists.
6. **ID Poisoning**: Creating `/users/u1/entries/bad$id..1500chars` failing `isValidId()`.
7. **Immutable Owner Tampering**: Updating an entry to change `ownerId` from `"u1"` to `"u2"`.
8. **Backdated Timestamp Spoofing**: Creating an entry with client-supplied `createdAt: "2020-01-01"` instead of `request.time`.
9. **Negative / Zero Amount Value Poisoning**: Updating `amount` to `-500` or `"999"` (string).
10. **Oversized Note Denial-of-Wallet**: Submitting a `note` string longer than 240 characters.
11. **Unbounded Array Exhaustion**: Updating `customBazarItems` with 51+ entries or a non-string first item.
12. **Cross-User List Scraping**: User `u2` running `list` on `/users/u1/entries` or `/users`.
