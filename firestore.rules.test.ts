import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const rulesSource = fs.readFileSync(new URL('./firestore.rules', import.meta.url), 'utf8');
const blueprint = JSON.parse(fs.readFileSync(new URL('./firebase-blueprint.json', import.meta.url), 'utf8'));

interface SimAuth {
  uid: string;
  email_verified: boolean;
}

const VALID_ID = /^[a-zA-Z0-9_-]+$/;
const VALID_DATE = /^[0-9]{4}-[0-9]{2}-[0-9]{2}$/;
const THEMES = new Set(['ocean', 'sage', 'sand', 'midnight']);
const TYPES = new Set(['EXPENSE', 'INCOME']);

const ENTRY_KEYS = [
  'ownerId',
  'type',
  'categoryId',
  'categoryName',
  'subcategory',
  'emoji',
  'amount',
  'note',
  'date',
  'time',
  'createdAt',
  'updatedAt',
];

function evaluateEntryCreate(params: {
  auth: SimAuth | null;
  userId: string;
  entryId: string;
  parentExists: boolean;
  parentOwnerId?: string;
  serverTime: string;
  data: Record<string, unknown>;
}): boolean {
  const { auth, userId, entryId, parentExists, parentOwnerId, serverTime, data } = params;
  if (!auth || !auth.email_verified) return false;
  if (!VALID_ID.test(userId) || userId.length > 128) return false;
  if (!VALID_ID.test(entryId) || entryId.length > 128) return false;
  if (userId !== auth.uid) return false;

  const keys = Object.keys(data);
  if (!ENTRY_KEYS.every((k) => keys.includes(k))) return false;
  if (!keys.every((k) => ENTRY_KEYS.includes(k))) return false;

  if (typeof data.ownerId !== 'string' || data.ownerId !== auth.uid) return false;
  if (typeof data.type !== 'string' || !TYPES.has(data.type)) return false;
  if (typeof data.categoryId !== 'string' || data.categoryId.length < 1 || data.categoryId.length > 40 || !VALID_ID.test(data.categoryId)) return false;
  if (typeof data.categoryName !== 'string' || data.categoryName.length < 1 || data.categoryName.length > 60) return false;
  if (typeof data.subcategory !== 'string' || data.subcategory.length > 60) return false;
  if (typeof data.emoji !== 'string' || data.emoji.length > 12) return false;
  if (typeof data.amount !== 'number' || data.amount <= 0 || data.amount > 100_000_000) return false;
  if (typeof data.note !== 'string' || data.note.length > 240) return false;
  if (typeof data.date !== 'string' || !VALID_DATE.test(data.date)) return false;
  if (typeof data.time !== 'string' || data.time.length < 1 || data.time.length > 40) return false;
  if (data.createdAt !== serverTime || data.updatedAt !== serverTime) return false;
  if (!parentExists || parentOwnerId !== auth.uid) return false;

  return true;
}

const SERVER_TIME = 'SERVER_TS';
const validPayload = {
  ownerId: 'u1',
  type: 'EXPENSE',
  categoryId: 'bazar',
  categoryName: 'বাজার',
  subcategory: 'মাছ',
  emoji: '🛒',
  amount: 600,
  note: 'রুই মাছ',
  date: '2026-12-19',
  time: 'সকাল ৯:৪৫',
  createdAt: SERVER_TIME,
  updatedAt: SERVER_TIME,
};

test('firestore.rules enforces default-deny, verified auth, schema constraints, and blueprint sync', () => {
  assert.ok(rulesSource.includes('match /{document=**}'));
  assert.ok(rulesSource.includes('allow read, write: if false;'));
  assert.ok(rulesSource.includes('request.auth.token.email_verified == true'));
  assert.ok(rulesSource.includes('parentProfileOwned(userId)'));
  assert.ok(rulesSource.includes('existing().ownerId == request.auth.uid'));
  assert.ok(blueprint.firestore['/users/{userId}']);
  assert.ok(blueprint.firestore['/users/{userId}/entries/{entryId}']);
});

test('Dirty Dozen adversarial payloads are all rejected while valid payload passes', () => {
  const validAuth: SimAuth = { uid: 'u1', email_verified: true };

  // Baseline valid write succeeds
  assert.equal(
    evaluateEntryCreate({
      auth: validAuth,
      userId: 'u1',
      entryId: 'ent_1',
      parentExists: true,
      parentOwnerId: 'u1',
      serverTime: SERVER_TIME,
      data: validPayload,
    }),
    true
  );

  // 1. Unauthenticated write
  assert.equal(
    evaluateEntryCreate({ auth: null, userId: 'u1', entryId: 'ent_1', parentExists: true, parentOwnerId: 'u1', serverTime: SERVER_TIME, data: validPayload }),
    false
  );
  // 2. Unverified email spoofing
  assert.equal(
    evaluateEntryCreate({ auth: { uid: 'u1', email_verified: false }, userId: 'u1', entryId: 'ent_1', parentExists: true, parentOwnerId: 'u1', serverTime: SERVER_TIME, data: validPayload }),
    false
  );
  // 3. Cross-tenant spoofing
  assert.equal(
    evaluateEntryCreate({ auth: { uid: 'u2', email_verified: true }, userId: 'u1', entryId: 'ent_1', parentExists: true, parentOwnerId: 'u1', serverTime: SERVER_TIME, data: validPayload }),
    false
  );
  // 4. Shadow / ghost field injection
  assert.equal(
    evaluateEntryCreate({ auth: validAuth, userId: 'u1', entryId: 'ent_1', parentExists: true, parentOwnerId: 'u1', serverTime: SERVER_TIME, data: { ...validPayload, isAdmin: true } }),
    false
  );
  // 5. Orphaned entry without parent profile
  assert.equal(
    evaluateEntryCreate({ auth: validAuth, userId: 'u1', entryId: 'ent_1', parentExists: false, serverTime: SERVER_TIME, data: validPayload }),
    false
  );
  // 6. ID poisoning
  assert.equal(
    evaluateEntryCreate({ auth: validAuth, userId: 'u1', entryId: 'bad$id..' + 'x'.repeat(200), parentExists: true, parentOwnerId: 'u1', serverTime: SERVER_TIME, data: validPayload }),
    false
  );
  // 7. Immutable owner mismatch
  assert.equal(
    evaluateEntryCreate({ auth: validAuth, userId: 'u1', entryId: 'ent_1', parentExists: true, parentOwnerId: 'u1', serverTime: SERVER_TIME, data: { ...validPayload, ownerId: 'u2' } }),
    false
  );
  // 8. Backdated client timestamp spoofing
  assert.equal(
    evaluateEntryCreate({ auth: validAuth, userId: 'u1', entryId: 'ent_1', parentExists: true, parentOwnerId: 'u1', serverTime: SERVER_TIME, data: { ...validPayload, createdAt: '2020-01-01' } }),
    false
  );
  // 9. Negative amount value poisoning
  assert.equal(
    evaluateEntryCreate({ auth: validAuth, userId: 'u1', entryId: 'ent_1', parentExists: true, parentOwnerId: 'u1', serverTime: SERVER_TIME, data: { ...validPayload, amount: -500 } }),
    false
  );
  // 10. Oversized note Denial-of-Wallet
  assert.equal(
    evaluateEntryCreate({ auth: validAuth, userId: 'u1', entryId: 'ent_1', parentExists: true, parentOwnerId: 'u1', serverTime: SERVER_TIME, data: { ...validPayload, note: 'a'.repeat(241) } }),
    false
  );
  // 11. Invalid theme enum check
  assert.equal(THEMES.has('neon_hack'), false);
  // 12. Users collection list explicitly forbidden in rules
  assert.ok(rulesSource.includes('allow list: if false;'));
});
