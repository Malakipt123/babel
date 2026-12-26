import { normalizeSelection } from '../lib/text';

const MENU_ID = 'babelbee-reply';

chrome.runtime.onInstalled.addListener(({ reason }) => {
  chrome.contextMenus.create({
    id: MENU_ID,
    title: 'Reply with Babelbee',
    contexts: ['selection'],
  });
  // Clicking the toolbar icon opens the side panel.
  void chrome.sidePanel.setPanelBehavior({ openPanelOnActionClick: true });
  if (reason === chrome.runtime.OnInstalledReason.INSTALL) {
    void chrome.tabs.create({ url: chrome.runtime.getURL('options/index.html?welcome=1') });
  }
});

/** Opens the side panel on a tab and hands it the buyer's message. */
function openPanel(tabId: number, text: string, page?: string) {
  // Open first, without awaiting anything: Chrome only allows it during the user's click.
  const opening = chrome.sidePanel.open({ tabId });
  void chrome.storage.session.set({
    pending: { text: normalizeSelection(text), tabId, page, at: Date.now() },
  });
  opening.catch(() => {
    // Chrome refused (no user gesture): point the seller at the toolbar icon instead.
    void chrome.action.setBadgeText({ tabId, text: '1' });
    void chrome.action.setBadgeBackgroundColor({ tabId, color: '#F5B301' });
  });
}

chrome.contextMenus.onClicked.addListener((info, tab) => {
  if (info.menuItemId === MENU_ID && tab?.id)
    openPanel(tab.id, info.selectionText ?? '', info.pageUrl);
});

// The "🐝 Babelbee" button that the content script adds next to marketplace reply boxes.
chrome.runtime.onMessage.addListener((msg, sender) => {
  if (msg?.type === 'babelbee:open' && sender.tab?.id)
    openPanel(sender.tab.id, String(msg.text ?? ''), msg.page);
});
