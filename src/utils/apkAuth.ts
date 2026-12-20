export interface ApkAuthParams {
  state: string;
}

const VALID_STATE_RE = /^[a-fA-F0-9]{16,128}$/;

/**
 * Parses and validates `?apk_auth=1&state=<hex>` query parameters when the
 * Android APK opens the shared web app inside a Chrome Custom Tab for Google login.
 */
export function parseApkAuthParams(search: string): ApkAuthParams | null {
  if (!search) return null;
  const params = new URLSearchParams(search);
  if (params.get('apk_auth') !== '1') return null;
  const state = (params.get('state') || '').trim();
  if (!VALID_STATE_RE.test(state)) return null;
  return { state };
}

/**
 * Builds the Android custom-scheme callback URL carrying the Google OAuth tokens
 * strictly in the URI fragment (#), never in query parameters or server logs.
 */
export function buildApkAuthCallbackUrl(input: {
  state: string;
  idToken?: string | null;
  accessToken?: string | null;
}): string {
  if (!VALID_STATE_RE.test(input.state)) {
    throw new Error('Invalid auth state');
  }
  const hashParams = new URLSearchParams();
  hashParams.set('state', input.state);
  if (input.idToken) hashParams.set('id_token', input.idToken);
  if (input.accessToken) hashParams.set('access_token', input.accessToken);
  return `sohojhisab://auth-callback#${hashParams.toString()}`;
}
