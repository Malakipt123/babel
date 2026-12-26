/** Where a conversation is open. `page` is unknown on sites Babelbee has no access to. */
export interface Place {
  tabId: number;
  page?: string;
}

/** False only when we know the seller has moved to another tab or another page. */
export function samePlace(a: Place, b: Place): boolean {
  if (a.tabId !== b.tabId) return false;
  if (!a.page || !b.page) return true;
  return a.page.split('#')[0] === b.page.split('#')[0];
}
