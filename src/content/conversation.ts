// Finds the reply box and the latest messages on a marketplace conversation page.
// Marketplaces change their HTML often, so this relies on generic signals instead of
// exact class names; site-specific selectors can be added in SITE_SELECTORS once
// checked on the live pages (see OPERATIONS.md).

export const SITE_SELECTORS: Record<string, { messages?: string; composer?: string }> = {
  // 'etsy.com': { messages: '...', composer: '...' },
};

const GENERIC_MESSAGES = [
  '[data-testid*="message" i]',
  '[class*="message-body" i]',
  '[class*="message-text" i]',
  '[class*="message_body" i]',
  '[class*="messageBody" i]',
  '[class*="bubble" i]',
].join(',');

const MAX_MESSAGES = 6;
const MAX_LENGTH = 1500;

export function siteKey(hostname: string): string | undefined {
  return Object.keys(SITE_SELECTORS).find((k) => hostname === k || hostname.endsWith(`.${k}`));
}

/** A visible text box big enough to be a reply box, not a search field. */
export function isComposer(el: Element | null): el is HTMLElement {
  if (!(el instanceof HTMLElement)) return false;
  const editable =
    el instanceof HTMLTextAreaElement ||
    (el.isContentEditable && el.getAttribute('contenteditable') !== 'false');
  if (!editable) return false;
  const label = `${el.getAttribute('aria-label') ?? ''} ${el.getAttribute('placeholder') ?? ''}`;
  return !/search|suche|recherche|buscar|pesquis|cerca|szukaj/i.test(label);
}

function visibleText(el: Element): string {
  return ((el as HTMLElement).innerText ?? el.textContent ?? '').replace(/\s+\n/g, '\n').trim();
}

/** The last few messages of the conversation, oldest first, or '' when none are found. */
export function recentMessages(doc: Document, composer?: Element | null): string {
  const custom = SITE_SELECTORS[siteKey(doc.location?.hostname ?? '') ?? '']?.messages;
  const nodes = [...doc.querySelectorAll(custom ?? GENERIC_MESSAGES)].filter(
    (el) =>
      // Keep the innermost matches and skip the reply box itself.
      !el.querySelector(custom ?? GENERIC_MESSAGES) &&
      !(composer && (el.contains(composer) || composer.contains(el))) &&
      !el.closest('form, [contenteditable="true"], textarea'),
  );
  const texts = nodes
    .map(visibleText)
    .filter((t) => t.length >= 2 && t.length <= MAX_LENGTH)
    .filter((t, i, all) => all.indexOf(t) === i);
  return texts.slice(-MAX_MESSAGES).join('\n\n');
}
