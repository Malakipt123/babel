import { AIUnavailableError, chooseProvider, generateReply } from '../lib/ai';
import { insertIntoFocusedField } from '../lib/insert';
import { languageName } from '../lib/languages';
import { CHECKOUT_URLS, isPro } from '../lib/license';
import {
  getFreshLicense,
  getPending,
  getProfile,
  getSettings,
  getTemplates,
  getUsage,
  saveUsage,
  type PendingMessage,
} from '../lib/storage';
import { TONES, type ReplyResult, type Tone } from '../lib/types';
import { FREE_MONTHLY_REPLIES, recordReply, remainingFreeReplies } from '../lib/usage';

const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
const message = $<HTMLTextAreaElement>('message');
const templateSelect = $<HTMLSelectElement>('template');
const generateBtn = $<HTMLButtonElement>('generate');
const status = $('status');
const result = $('result');
const reply = $<HTMLTextAreaElement>('reply');

let tone: Tone = 'friendly';
/** Goes up with each new message or request, so a late answer never lands under another buyer. */
let requestId = 0;
let lastPendingAt = 0;

function setStatus(text: string, kind: 'info' | 'error' = 'info') {
  status.textContent = text;
  status.className = `status ${kind}`;
}

function setBusy(busy: boolean) {
  generateBtn.disabled = busy;
  $<HTMLButtonElement>('again').disabled = busy;
}

function renderTones() {
  const box = $('tones');
  box.replaceChildren(
    ...TONES.map(({ id, label }) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'pill';
      b.textContent = label;
      b.setAttribute('role', 'radio');
      b.setAttribute('aria-checked', String(id === tone));
      b.onclick = () => {
        tone = id;
        renderTones();
      };
      return b;
    }),
  );
}

async function renderTemplates() {
  const templates = await getTemplates();
  const none = new Option('Any message', '');
  templateSelect.replaceChildren(none, ...templates.map((t) => new Option(t.name, t.id)));
}

async function renderPlan() {
  const plan = $('plan');
  if (isPro(await getFreshLicense(), Date.now())) {
    plan.textContent = 'Babelbee Pro · unlimited replies';
    return;
  }
  const left = remainingFreeReplies(await getUsage(), new Date());
  plan.textContent = `Free plan · ${left} of ${FREE_MONTHLY_REPLIES} replies left this month`;
  if (CHECKOUT_URLS.monthly) {
    const a = document.createElement('a');
    a.href = CHECKOUT_URLS.monthly;
    a.target = '_blank';
    a.textContent = ' · Upgrade';
    plan.append(a);
  }
}

function applyPending(pending: PendingMessage | undefined) {
  if (!pending || pending.at <= lastPendingAt) return;
  lastPendingAt = pending.at;
  message.value = pending.text;
  requestId++;
  if (pending.tabId) void chrome.action.setBadgeText({ tabId: pending.tabId, text: '' });
  result.hidden = true;
  setStatus('');
  message.focus();
}

function showResult(r: ReplyResult, sellerLanguage: string) {
  const buyer = languageName(r.buyerLanguage);
  const seller = languageName(sellerLanguage);
  $('translation-label').textContent = `Buyer says (${buyer} → ${seller})`;
  $('translation').textContent = r.translation;
  $('reply-label').textContent = `Reply in ${buyer}`;
  reply.value = r.reply;
  $('back-label').textContent = `In ${seller}:`;
  $('back').textContent = r.backTranslation;
  result.hidden = false;
}

async function generate() {
  if (generateBtn.disabled) return;
  const text = message.value.trim();
  if (!text) {
    setStatus('Paste or select a buyer message first.', 'error');
    return;
  }
  setBusy(true);
  const id = ++requestId;
  const [settings, profile, templates, license, usage] = await Promise.all([
    getSettings(),
    getProfile(),
    getTemplates(),
    getFreshLicense(),
    getUsage(),
  ]);
  const pro = isPro(license, Date.now());
  if (!pro && remainingFreeReplies(usage, new Date()) === 0) {
    setStatus(
      `You have used your ${FREE_MONTHLY_REPLIES} free replies this month. Upgrade to Pro in Settings for unlimited replies.`,
      'error',
    );
    setBusy(false);
    return;
  }

  setStatus('Translating and writing a reply…');
  try {
    const provider = await chooseProvider(settings, (f) => {
      if (id === requestId)
        setStatus(`Downloading the browser's AI model… ${Math.round(f * 100)}%`);
    });
    const r = await generateReply(provider, {
      message: text,
      tone,
      profile,
      sellerLanguage: settings.sellerLanguage,
      template: templates.find((t) => t.id === templateSelect.value),
    });
    if (id !== requestId) return; // The seller has moved on to another message.
    showResult(r, settings.sellerLanguage);
    if (!pro) await saveUsage(recordReply(usage, new Date()));
    setStatus(
      provider.supportsLanguage(r.buyerLanguage)
        ? ''
        : `The browser's built-in AI is not made for ${languageName(r.buyerLanguage)}: check the reply carefully, or add a free Google AI key in Settings.`,
    );
  } catch (err) {
    if (id !== requestId) return;
    const msg = err instanceof Error ? err.message : String(err);
    setStatus(msg, 'error');
    if (err instanceof AIUnavailableError) {
      const a = document.createElement('a');
      a.href = '#';
      a.textContent = ' Open Settings';
      a.onclick = (e) => {
        e.preventDefault();
        void chrome.runtime.openOptionsPage();
      };
      status.append(a);
    }
  } finally {
    setBusy(false);
    void renderPlan();
  }
}

async function insert() {
  // Always the page the seller is looking at, never a conversation in a hidden tab.
  const tabId = (await chrome.tabs.query({ active: true, currentWindow: true }))[0]?.id;
  if (tabId === undefined) {
    setStatus('Open the page with the conversation, then try again.', 'error');
    return;
  }
  try {
    let outcome: 'inserted' | 'no-field';
    try {
      // On marketplace pages the content script knows which reply box the seller used.
      outcome = await chrome.tabs.sendMessage(tabId, {
        type: 'babelbee:insert',
        text: reply.value,
      });
    } catch {
      const [res] = await chrome.scripting.executeScript({
        target: { tabId },
        func: insertIntoFocusedField,
        args: [reply.value, null],
      });
      outcome = res?.result ?? 'no-field';
    }
    if (outcome === 'inserted') {
      setStatus('Reply inserted. Check it and press send on the page.');
    } else {
      setStatus(
        'Click in the reply box on the page, then press “Insert into page” again.',
        'error',
      );
    }
  } catch {
    setStatus('Babelbee cannot write on this page. Use Copy and paste the reply instead.', 'error');
  }
}

generateBtn.onclick = () => void generate();
$('again').onclick = () => void generate();
$('copy').onclick = async () => {
  await navigator.clipboard.writeText(reply.value);
  setStatus('Reply copied.');
};
$('insert').onclick = () => void insert();
$('open-settings').onclick = (e) => {
  e.preventDefault();
  void chrome.runtime.openOptionsPage();
};

chrome.storage.session.onChanged.addListener((changes) => {
  if (changes.pending) applyPending(changes.pending.newValue as PendingMessage);
});
chrome.storage.onChanged.addListener((_changes, area) => {
  if (area === 'sync') void renderTemplates();
  if (area === 'local') void renderPlan();
});

(async () => {
  tone = (await getSettings()).defaultTone;
  renderTones();
  await renderTemplates();
  await renderPlan();
  applyPending(await getPending());
})();
