/**
 * Puts text into the field the seller is typing in. Runs inside the web page via
 * chrome.scripting.executeScript, so it must not reference anything outside itself.
 * It only fills the field: it never submits or clicks anything.
 */
export function insertIntoFocusedField(text: string): 'inserted' | 'no-field' {
  let el = document.activeElement as HTMLElement | null;
  while (el && el.shadowRoot?.activeElement) el = el.shadowRoot.activeElement as HTMLElement;

  if (el instanceof HTMLTextAreaElement || (el instanceof HTMLInputElement && el.type === 'text')) {
    // Use the native setter so frameworks such as React notice the change.
    const proto = el instanceof HTMLTextAreaElement ? HTMLTextAreaElement : HTMLInputElement;
    Object.getOwnPropertyDescriptor(proto.prototype, 'value')?.set?.call(el, text);
    el.dispatchEvent(new Event('input', { bubbles: true }));
    el.dispatchEvent(new Event('change', { bubbles: true }));
    return 'inserted';
  }
  if (el?.isContentEditable) {
    el.focus();
    document.execCommand('selectAll', false);
    if (!document.execCommand('insertText', false, text)) el.textContent = text;
    el.dispatchEvent(new Event('input', { bubbles: true }));
    return 'inserted';
  }
  return 'no-field';
}
