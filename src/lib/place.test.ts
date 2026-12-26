import { describe, expect, it } from 'vitest';
import { samePlace } from './place';

const a = { tabId: 1, page: 'https://www.etsy.com/messages/1' };

describe('samePlace', () => {
  it('tells tabs and conversations apart', () => {
    expect(samePlace(a, { ...a })).toBe(true);
    expect(samePlace(a, { ...a, tabId: 2 })).toBe(false);
    expect(samePlace(a, { tabId: 1, page: 'https://www.etsy.com/messages/2' })).toBe(false);
  });

  it('ignores the hash and unknown pages', () => {
    expect(samePlace(a, { tabId: 1, page: `${a.page}#reply` })).toBe(true);
    expect(samePlace(a, { tabId: 1 })).toBe(true);
  });
});
