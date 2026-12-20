import test from 'node:test';
import assert from 'node:assert/strict';
import { buildApkAuthCallbackUrl, parseApkAuthParams } from './apkAuth';

test('parseApkAuthParams accepts valid apk_auth query with hex state', () => {
  const validState = '0123456789abcdef0123456789abcdef';
  const parsed = parseApkAuthParams(`?apk_auth=1&state=${validState}`);
  assert.deepEqual(parsed, { state: validState });
});

test('parseApkAuthParams rejects missing flag or malformed state', () => {
  assert.equal(parseApkAuthParams(''), null);
  assert.equal(parseApkAuthParams('?apk_auth=1'), null);
  assert.equal(parseApkAuthParams('?apk_auth=1&state=short'), null);
  assert.equal(parseApkAuthParams('?apk_auth=1&state=invalid-chars-not-hex!!'), null);
  assert.equal(parseApkAuthParams('?apk_auth=0&state=0123456789abcdef0123456789abcdef'), null);
});

test('buildApkAuthCallbackUrl places tokens strictly in hash fragment', () => {
  const state = 'abcdef0123456789abcdef0123456789';
  const url = buildApkAuthCallbackUrl({
    state,
    idToken: 'id.token.value',
    accessToken: 'ya29.access',
  });
  assert.ok(url.startsWith('sohojhisab://auth-callback#'));
  assert.equal(url.includes('?'), false);
  const fragment = new URLSearchParams(url.split('#')[1]);
  assert.equal(fragment.get('state'), state);
  assert.equal(fragment.get('id_token'), 'id.token.value');
  assert.equal(fragment.get('access_token'), 'ya29.access');
});
