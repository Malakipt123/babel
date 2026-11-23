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

chrome.contextMenus.onClicked.addListener((info, tab) => {
  if (info.menuItemId !== MENU_ID || !tab?.id) return;
  // Open first, without awaiting anything: Chrome only allows it during the click.
  void chrome.sidePanel.open({ tabId: tab.id });
  void chrome.storage.session.set({
    pending: { text: normalizeSelection(info.selectionText ?? ''), tabId: tab.id, at: Date.now() },
  });
});
