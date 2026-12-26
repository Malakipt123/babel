import { describe, expect, it, vi } from 'vitest';
import {
  activateLicense,
  isPro,
  LicenseError,
  needsRevalidation,
  validateLicense,
  type LicenseState,
} from './license';

const DAY = 24 * 60 * 60 * 1000;
const state: LicenseState = { key: 'BB-123', activationId: 'act_1', validatedAt: 0 };

const reply = (status: number, body: object) =>
  vi
    .fn()
    .mockResolvedValue(new Response(JSON.stringify(body), { status })) as unknown as typeof fetch;

describe('licence timing', () => {
  it('is Pro within the 14-day offline grace period', () => {
    expect(isPro(undefined, 0)).toBe(false);
    expect(isPro(state, 13 * DAY)).toBe(true);
    expect(isPro(state, 15 * DAY)).toBe(false);
  });

  it('revalidates after 7 days', () => {
    expect(needsRevalidation(state, 6 * DAY)).toBe(false);
    expect(needsRevalidation(state, 7 * DAY)).toBe(true);
  });
});

describe('Polar calls', () => {
  it('activates a key', async () => {
    const fetchFn = reply(200, { id: 'act_9' });
    await expect(activateLicense(' BB-9 ', 5, fetchFn)).resolves.toEqual({
      key: 'BB-9',
      activationId: 'act_9',
      validatedAt: 5,
    });
    expect(String(vi.mocked(fetchFn).mock.calls[0][0])).toMatch(/license-keys\/activate$/);
  });

  it('reports a rejected key', async () => {
    await expect(activateLicense('bad', 0, reply(404, { detail: 'Not found' }))).rejects.toThrow(
      LicenseError,
    );
  });

  it('refreshes a granted key and drops a revoked one', async () => {
    await expect(validateLicense(state, 9, reply(200, { status: 'granted' }))).resolves.toEqual({
      ...state,
      validatedAt: 9,
    });
    await expect(validateLicense(state, 9, reply(200, { status: 'revoked' }))).resolves.toBe(
      undefined,
    );
  });

  it.each([429, 500, 503])('keeps the licence when Polar answers %i', async (status) => {
    const err = await validateLicense(state, 9, reply(status, {})).catch((e: unknown) => e);
    expect(err).toBeInstanceOf(Error);
    expect(err).not.toBeInstanceOf(LicenseError);
  });

  it('keeps the licence when offline (network error is rethrown)', async () => {
    const offline = vi.fn().mockRejectedValue(new TypeError('Failed to fetch'));
    await expect(validateLicense(state, 9, offline as unknown as typeof fetch)).rejects.toThrow(
      TypeError,
    );
  });
});
