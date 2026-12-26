import { AIUnavailableError, chooseProvider } from '../lib/ai';
import { builtInAvailability, builtInUnavailableReason } from '../lib/ai/builtin';
import { languageName, SELLER_LANGUAGES } from '../lib/languages';
import {
  activateLicense,
  CHECKOUT_URLS,
  deactivateLicense,
  isPro,
  licensingConfigured,
} from '../lib/license';
import {
  getFreshLicense,
  getLicense,
  getProfile,
  getSettings,
  getTemplates,
  getUsage,
  saveLicense,
  saveProfile,
  saveSettings,
  saveTemplates,
} from '../lib/storage';
import {
  addTemplate,
  customTemplateCount,
  removeTemplate,
  resetTemplates,
  updateTemplate,
} from '../lib/templates';
import {
  TONES,
  type ProviderChoice,
  type ShopProfile,
  type Template,
  type Tone,
} from '../lib/types';
import { FREE_CUSTOM_TEMPLATES, FREE_MONTHLY_REPLIES, remainingFreeReplies } from '../lib/usage';

const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
const input = (id: string) => $<HTMLInputElement>(id);

function say(id: string, text: string, kind: 'info' | 'error' = 'info') {
  const el = $(id);
  el.textContent = text;
  el.className = `status ${kind}`;
}

// --- Language and AI -------------------------------------------------------

async function loadSettings() {
  const s = await getSettings();
  const lang = $<HTMLSelectElement>('sellerLanguage');
  const codes = SELLER_LANGUAGES.includes(s.sellerLanguage)
    ? SELLER_LANGUAGES
    : [s.sellerLanguage, ...SELLER_LANGUAGES];
  lang.replaceChildren(...codes.map((c) => new Option(languageName(c), c)));
  lang.value = s.sellerLanguage;
  const tone = $<HTMLSelectElement>('defaultTone');
  tone.replaceChildren(...TONES.map((t) => new Option(t.label, t.id)));
  tone.value = s.defaultTone;
  $<HTMLSelectElement>('provider').value = s.provider;
  input('geminiKey').value = s.geminiKey;

  const availability = await builtInAvailability(s.sellerLanguage);
  $('builtin-status').textContent =
    availability === 'unavailable'
      ? `${builtInUnavailableReason(s.sellerLanguage)} Babelbee needs a free Google AI key.`
      : `The browser's built-in AI is ${availability === 'available' ? 'ready' : 'supported (it downloads on first use)'}. A Google AI key is optional and usually gives better translations.`;
}

async function saveSettingsForm(): Promise<void> {
  const s = await getSettings();
  await saveSettings({
    ...s,
    sellerLanguage: $<HTMLSelectElement>('sellerLanguage').value,
    defaultTone: $<HTMLSelectElement>('defaultTone').value as Tone,
    provider: $<HTMLSelectElement>('provider').value as ProviderChoice,
    geminiKey: input('geminiKey').value.trim(),
  });
}

$('settings-form').onsubmit = async (e) => {
  e.preventDefault();
  await saveSettingsForm();
  await loadSettings(); // The built-in AI depends on the language just chosen.
  say('settings-status', 'Saved.');
};

$('test-ai').onclick = async () => {
  await saveSettingsForm();
  say('settings-status', 'Testing…');
  try {
    const provider = await chooseProvider(await getSettings());
    const raw = await provider.generate({
      system: 'Answer with a JSON object {"ok": true}.',
      user: 'Test',
      schema: { type: 'object', properties: { ok: { type: 'boolean' } }, required: ['ok'] },
    });
    if (!raw.includes('true')) throw new Error('The AI answered, but not as expected.');
    say('settings-status', `${provider.name} works. You are ready to reply.`);
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    say(
      'settings-status',
      err instanceof AIUnavailableError ? msg : `Test failed: ${msg}`,
      'error',
    );
  }
};

// --- Shop profile -------------------------------------------------------------

const PROFILE_TEXT_FIELDS = [
  'shopName',
  'signature',
  'processingTime',
  'shippingDomestic',
  'shippingInternational',
  'returnPolicy',
  'notes',
] as const;

async function loadProfile() {
  const p = await getProfile();
  for (const f of PROFILE_TEXT_FIELDS) input(f).value = p[f];
  input('customOrders').checked = p.customOrders;
}

$('profile-form').onsubmit = async (e) => {
  e.preventDefault();
  const p = { customOrders: input('customOrders').checked } as ShopProfile;
  for (const f of PROFILE_TEXT_FIELDS) p[f] = input(f).value.trim();
  try {
    await saveProfile(p);
    say('profile-status', 'Profile saved.');
  } catch {
    say('profile-status', 'Not saved: the profile is too long. Shorten it and try again.', 'error');
  }
};

// --- Templates ------------------------------------------------------------------

let templates: Template[] = [];

function editTemplate(t?: Template) {
  input('template-id').value = t?.id ?? '';
  input('template-name').value = t?.name ?? '';
  $<HTMLTextAreaElement>('template-instructions').value = t?.instructions ?? '';
  $('template-save').textContent = t ? 'Save template' : 'Add template';
  $('template-cancel').hidden = !t;
  if (t) input('template-name').focus();
}

function renderTemplates() {
  $('template-list').replaceChildren(
    ...templates.map((t) => {
      const li = document.createElement('li');
      const text = document.createElement('div');
      const name = document.createElement('strong');
      name.textContent = t.name;
      const desc = document.createElement('span');
      desc.className = 'muted small';
      desc.textContent = t.instructions;
      text.append(name, desc);
      const edit = document.createElement('button');
      edit.type = 'button';
      edit.textContent = 'Edit';
      edit.onclick = () => editTemplate(t);
      const del = document.createElement('button');
      del.type = 'button';
      del.textContent = 'Delete';
      del.onclick = async () => {
        templates = removeTemplate(templates, t.id);
        await saveTemplates(templates);
        renderTemplates();
      };
      li.append(text, edit, del);
      return li;
    }),
  );
}

$('template-form').onsubmit = async (e) => {
  e.preventDefault();
  const id = input('template-id').value;
  const changes = {
    name: input('template-name').value,
    instructions: $<HTMLTextAreaElement>('template-instructions').value,
  };
  let next: Template[];
  if (id) {
    next = updateTemplate(templates, id, changes);
  } else {
    const pro = isPro(await getLicense(), Date.now());
    if (!pro && customTemplateCount(templates) >= FREE_CUSTOM_TEMPLATES) {
      say(
        'template-status',
        `The free plan includes ${FREE_CUSTOM_TEMPLATES} templates of your own. Upgrade to Pro for unlimited templates.`,
        'error',
      );
      return;
    }
    next = addTemplate(templates, changes.name, changes.instructions);
  }
  try {
    await saveTemplates(next);
  } catch {
    say(
      'template-status',
      'Not saved: your templates take too much space. Shorten or delete some and try again.',
      'error',
    );
    return;
  }
  templates = next;
  editTemplate();
  renderTemplates();
  say('template-status', 'Template saved.');
};
$('template-cancel').onclick = () => editTemplate();
$('template-reset').onclick = async () => {
  templates = resetTemplates(templates);
  await saveTemplates(templates);
  renderTemplates();
  say('template-status', 'Default templates restored.');
};

// --- Plan and licence -------------------------------------------------------------

async function renderPlan() {
  const license = await getFreshLicense();
  const pro = isPro(license, Date.now());
  const left = remainingFreeReplies(await getUsage(), new Date());
  $('plan-summary').textContent = pro
    ? 'You have Babelbee Pro: unlimited replies and templates.'
    : `Free plan: ${left} of ${FREE_MONTHLY_REPLIES} replies left this month, up to ${FREE_CUSTOM_TEMPLATES} templates of your own.`;
  $('license-deactivate').hidden = !license;
  input('license-key').value = license?.key ?? '';

  const links = [
    ['Pro monthly', CHECKOUT_URLS.monthly],
    ['Pro yearly', CHECKOUT_URLS.yearly],
    ['Lifetime', CHECKOUT_URLS.lifetime],
  ].filter(([, url]) => url);
  $('upgrade').replaceChildren(
    ...(pro
      ? []
      : links.map(([label, url]) => {
          const a = document.createElement('a');
          a.className = 'button';
          a.href = url;
          a.target = '_blank';
          a.rel = 'noopener';
          a.textContent = label;
          return a;
        })),
  );
  if (!licensingConfigured()) {
    $('license-form').hidden = true;
  }
}

$('license-form').onsubmit = async (e) => {
  e.preventDefault();
  say('license-status', 'Checking your key…');
  try {
    await saveLicense(await activateLicense(input('license-key').value, Date.now()));
    say('license-status', 'Pro is active. Thank you for supporting Babelbee!');
  } catch (err) {
    say('license-status', err instanceof Error ? err.message : String(err), 'error');
  }
  await renderPlan();
};

$('license-deactivate').onclick = async () => {
  const license = await getLicense();
  if (license) await deactivateLicense(license).catch(() => undefined);
  await saveLicense(undefined);
  say('license-status', 'Licence removed from this computer. You can activate it on another one.');
  await renderPlan();
};

// --- Start ---------------------------------------------------------------------------

$('welcome').hidden = new URLSearchParams(location.search).get('welcome') !== '1';

(async () => {
  await Promise.all([loadSettings(), loadProfile(), renderPlan()]);
  templates = await getTemplates();
  renderTemplates();
})();
