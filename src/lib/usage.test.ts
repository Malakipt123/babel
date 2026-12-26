import { describe, expect, it } from 'vitest';
import { FREE_MONTHLY_REPLIES, monthKey, recordReply, remainingFreeReplies } from './usage';

const nov = new Date(2026, 10, 30, 23, 0);
const dec = new Date(2026, 11, 1, 9, 0);

describe('usage', () => {
  it('formats the month key', () => {
    expect(monthKey(nov)).toBe('2026-11');
  });

  it('counts replies within a month', () => {
    let usage = recordReply(undefined, nov);
    usage = recordReply(usage, nov);
    expect(usage).toEqual({ month: '2026-11', count: 2 });
    expect(remainingFreeReplies(usage, nov)).toBe(FREE_MONTHLY_REPLIES - 2);
  });

  it('resets on a new month', () => {
    const used = { month: '2026-11', count: FREE_MONTHLY_REPLIES };
    expect(remainingFreeReplies(used, nov)).toBe(0);
    expect(remainingFreeReplies(used, dec)).toBe(FREE_MONTHLY_REPLIES);
    expect(recordReply(used, dec)).toEqual({ month: '2026-12', count: 1 });
  });
});
