// Pro licences are sold through Polar (polar.sh) and checked with its public
// customer-portal licence-key API, so the extension holds no secret.
// Fill these in from the Polar dashboard before publishing (see SETUP_GRATIS.md, step 7).
export const POLAR_ORGANIZATION_ID = '';
export const CHECKOUT_URLS = {
  monthly: '',
  yearly: '',
  lifetime: '',
};
export const POLAR_API = 'https://api.polar.sh/v1/customer-portal/license-keys';

const DAY = 24 * 60 * 60 * 1000;
export const REVALIDATE_AFTER = 7 * DAY;
export const OFFLINE_GRACE = 14 * DAY;

export interface LicenseState {
  key: string;
  activationId: string;
  /** Last time Polar confirmed the key, in ms since the epoch. */
  validatedAt: number;
}

export function licensingConfigured(): boolean {
  return POLAR_ORGANIZATION_ID !== '';
}

export function isPro(state: LicenseState | undefined, now: number): boolean {
  return !!state && now - state.validatedAt <= OFFLINE_GRACE;
}

export function needsRevalidation(state: LicenseState | undefined, now: number): boolean {
  return !!state && now - state.validatedAt >= REVALIDATE_AFTER;
}

type Fetch = typeof fetch;

async function post(fetchFn: Fetch, path: string, body: object): Promise<Record<string, unknown>> {
  const res = await fetchFn(`${POLAR_API}/${path}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ organization_id: POLAR_ORGANIZATION_ID, ...body }),
  });
  const data = (await res.json().catch(() => ({}))) as Record<string, unknown>;
  // Polar being down or busy says nothing about the key: a paying seller must keep Pro.
  if (res.status >= 500 || res.status === 429 || res.status === 408) {
    throw new Error('The licence service is busy. Please try again in a few minutes.');
  }
  if (!res.ok) {
    const detail = typeof data.detail === 'string' ? data.detail : `HTTP ${res.status}`;
    throw new LicenseError(`This licence key was not accepted (${detail}).`);
  }
  return data;
}

export class LicenseError extends Error {}

export async function activateLicense(key: string, now: number, fetchFn: Fetch = fetch) {
  const data = await post(fetchFn, 'activate', { key: key.trim(), label: 'Babelbee browser' });
  if (typeof data.id !== 'string') throw new LicenseError('Polar did not return an activation.');
  return { key: key.trim(), activationId: data.id, validatedAt: now } satisfies LicenseState;
}

/** Returns the refreshed state, or undefined when Polar says the key is no longer valid. */
export async function validateLicense(state: LicenseState, now: number, fetchFn: Fetch = fetch) {
  try {
    const data = await post(fetchFn, 'validate', {
      key: state.key,
      activation_id: state.activationId,
    });
    return data.status === 'granted' ? { ...state, validatedAt: now } : undefined;
  } catch (err) {
    if (err instanceof LicenseError) return undefined;
    throw err; // Offline, network or server error: keep the current state within the grace period.
  }
}

export async function deactivateLicense(state: LicenseState, fetchFn: Fetch = fetch) {
  await fetchFn(`${POLAR_API}/deactivate`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      organization_id: POLAR_ORGANIZATION_ID,
      key: state.key,
      activation_id: state.activationId,
    }),
  });
}
