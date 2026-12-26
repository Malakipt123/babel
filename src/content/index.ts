import { insertIntoFocusedField } from '../lib/insert';
import { normalizeSelection } from '../lib/text';
import { isComposer, recentMessages } from './conversation';

// Adds a small "Babelbee" button next to the reply box on marketplace message pages.
// It only reads the conversation when the seller clicks it, and only fills the
// reply box when the seller presses "Insert into page". It never sends anything.

let composer: HTMLElement | null = null;
let host: HTMLDivElement | null = null;

function button(): HTMLDivElement {
  if (host) return host;
  host = document.createElement('div');
  host.style.cssText = 'position:fixed;z-index:2147483646;display:none';
  const root = host.attachShadow({ mode: 'closed' });
  root.innerHTML = `
    <style>
      button { all: initial; font: 600 13px/1 system-ui, sans-serif; cursor: pointer;
        background: #f5b301; color: #3a2a00; border-radius: 999px; padding: 7px 12px;
        box-shadow: 0 2px 8px rgba(0,0,0,.2); }
      button:focus-visible { outline: 2px solid #1d1a14; }
    </style>
    <button type="button" title="Translate and reply with Babelbee">🐝 Babelbee</button>`;
  const b = root.querySelector('button')!;
  // Keep focus in the reply box so the seller can keep typing.
  b.addEventListener('mousedown', (e) => e.preventDefault());
  b.addEventListener('click', () => {
    const selected = normalizeSelection(window.getSelection()?.toString() ?? '');
    const text = selected || normalizeSelection(recentMessages(document, composer));
    void chrome.runtime.sendMessage({ type: 'babelbee:open', text, page: location.href });
  });
  document.documentElement.append(host);
  return host;
}

function place() {
  if (!composer || !composer.isConnected) {
    if (host) host.style.display = 'none';
    return;
  }
  const r = composer.getBoundingClientRect();
  const b = button();
  b.style.display = 'block';
  b.style.top = `${Math.max(8, r.top - 38)}px`;
  b.style.left = `${Math.max(8, r.right - 120)}px`;
}

document.addEventListener(
  'focusin',
  (e) => {
    const target = e.composedPath()[0] as Element;
    if (isComposer(target)) {
      composer = target;
      place();
    }
  },
  true,
);
window.addEventListener('scroll', place, { passive: true, capture: true });
window.addEventListener('resize', place, { passive: true });

chrome.runtime.onMessage.addListener((msg, _sender, sendResponse) => {
  if (msg?.type === 'babelbee:page') sendResponse(location.href);
  if (msg?.type !== 'babelbee:insert') return;
  const target = composer?.isConnected ? composer : null;
  sendResponse(insertIntoFocusedField(String(msg.text), target));
});
