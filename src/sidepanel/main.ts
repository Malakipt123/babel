import { AIUnavailableError, chooseProvider, generateReply } from '../lib/ai';
import { insertIntoFocusedField } from '../lib/insert';
import { languageName } from '../lib/languages';
import { CHECKOUT_URLS, isPro } from '../lib/license';
import { samePlace, type Place } from '../lib/place';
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
/** Where the buyer message came from; unknown for pasted text until a reply is requested. */
let source: Place | undefined;
/** The conversation the reply on screen was written for. */
let replyPlace: Place | undefined;
/** Another place where the seller was warned and may still choose to insert. */
let warnedPlace: Place | undefined;
let lastPendingAt = 0;

function setStatus(text: string, kind: 'info' | 'error' = 'info') {
  status.textContent = text;
  status.className = `status ${kind}`;
}

function setBusy(busy: boolean) {
  generateBtn.disabled = busy;
  $<HTMLButtonElement>('again').disabled = busy;
}

/** The message changed: drop the reply on screen and any answer still on its way. */
function discardReply() {
  requestId++;
  result.hidden = true;
  setStatus('');
  setBusy(false);
}

/** The conversation the seller is looking at now. */
async function currentPlace(): Promise<Place | undefined> {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  if (tab?.id === undefined) return undefined;
  const page = await chrome.tabs
    .sendMessage(tab.id, { type: 'babelbee:page' })
    .catch(() => undefined);
  return { tabId: tab.id, page: page ?? tab.url };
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
  source = pending.tabId ? { tabId: pending.tabId, page: pending.page } : undefined;
  discardReply();
  if (pending.tabId) void chrome.action.setBadgeText({ tabId: pending.tabId, text: '' });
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
  setStatus('Translating and writing a reply…');
  try {
    const place = source ?? (await currentPlace());
    if (id === requestId) source = place; // "Try again" stays tied to the same conversation.
    const [settings, profile, templates, license, usage] = await Promise.all([
      getSettings(),
      getProfile(),
      getTemplates(),
      getFreshLicense(),
      getUsage(),
    ]);
    const pro = isPro(license, Date.now());
    if (!pro && remainingFreeReplies(usage, new Date()) === 0) {
      throw new Error(
        `You have used your ${FREE_MONTHLY_REPLIES} free replies this month. Upgrade to Pro in Settings for unlimited replies.`,
      );
    }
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
    replyPlace = place;
    warnedPlace = undefined;
    showResult(r, settings.sellerLanguage);
    if (!pro) await saveUsage(recordReply(await getUsage(), new Date()));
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
    if (id === requestId) setBusy(false);
    void renderPlan();
  }
}

async function insert() {
  // Always the page the seller is looking at, never a conversation in a hidden tab.
  const place = await currentPlace();
  if (!place) {
    setStatus('Open the page with the conversation, then try again.', 'error');
    return;
  }
  const alreadyWarned = warnedPlace && samePlace(warnedPlace, place);
  if (replyPlace && !samePlace(replyPlace, place) && !alreadyWarned) {
    warnedPlace = place;
    setStatus(
      'This reply was written for another conversation. Go back to it, or press “Insert into page” again to use it here anyway.',
      'error',
    );
    return;
  }
  const { tabId } = place;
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

message.addEventListener('input', (e) => {
  // Pasted text may be from another buyer; small edits keep the original conversation.
  if ((e as InputEvent).inputType === 'insertFromPaste' || !message.value) source = undefined;
  discardReply();
});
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
