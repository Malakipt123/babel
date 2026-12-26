export const FREE_MONTHLY_REPLIES = 15;
export const FREE_CUSTOM_TEMPLATES = 3;

export interface Usage {
  /** Calendar month the count belongs to, "YYYY-MM" in local time. */
  month: string;
  count: number;
}

export function monthKey(date: Date): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
}

/** Usage for the current month: a count from an earlier month no longer applies. */
export function currentUsage(usage: Usage | undefined, now: Date): Usage {
  const month = monthKey(now);
  return usage && usage.month === month ? usage : { month, count: 0 };
}

export function remainingFreeReplies(usage: Usage | undefined, now: Date): number {
  return Math.max(0, FREE_MONTHLY_REPLIES - currentUsage(usage, now).count);
}

export function recordReply(usage: Usage | undefined, now: Date): Usage {
  const current = currentUsage(usage, now);
  return { month: current.month, count: current.count + 1 };
}
