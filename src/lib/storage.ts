import { defaultSettings, EMPTY_PROFILE } from './defaults';
import { needsRevalidation, validateLicense, type LicenseState } from './license';
import { DEFAULT_TEMPLATES } from './templates';
import type { Settings, ShopProfile, Template } from './types';
import type { Usage } from './usage';

// Profile and templates sync across the seller's browsers; the API key, usage
// counter and licence stay on this device.

export async function getProfile(): Promise<ShopProfile> {
  const { profile } = await chrome.storage.sync.get('profile');
  return { ...EMPTY_PROFILE, ...(profile as Partial<ShopProfile> | undefined) };
}

export function saveProfile(profile: ShopProfile): Promise<void> {
  return chrome.storage.sync.set({ profile });
}

export async function getTemplates(): Promise<Template[]> {
  const { templates } = await chrome.storage.sync.get('templates');
  return Array.isArray(templates) ? (templates as Template[]) : DEFAULT_TEMPLATES;
}

export function saveTemplates(templates: Template[]): Promise<void> {
  return chrome.storage.sync.set({ templates });
}

export async function getSettings(): Promise<Settings> {
  const { settings } = await chrome.storage.local.get('settings');
  return { ...defaultSettings(navigator.language), ...(settings as Partial<Settings> | undefined) };
}

export function saveSettings(settings: Settings): Promise<void> {
  return chrome.storage.local.set({ settings });
}

export async function getUsage(): Promise<Usage | undefined> {
  const { usage } = await chrome.storage.local.get('usage');
  return usage as Usage | undefined;
}

export function saveUsage(usage: Usage): Promise<void> {
  return chrome.storage.local.set({ usage });
}

export async function getLicense(): Promise<LicenseState | undefined> {
  const { license } = await chrome.storage.local.get('license');
  return license as LicenseState | undefined;
}

export function saveLicense(license: LicenseState | undefined): Promise<void> {
  return license ? chrome.storage.local.set({ license }) : chrome.storage.local.remove('license');
}

/** The stored licence, checked with Polar again when the last check is old. */
export async function getFreshLicense(now = Date.now()): Promise<LicenseState | undefined> {
  const license = await getLicense();
  if (!license || !needsRevalidation(license, now)) return license;
  try {
    const fresh = await validateLicense(license, now);
    await saveLicense(fresh);
    return fresh;
  } catch {
    return license; // Offline or Polar down: keep it while within the grace period.
  }
}

/** Text the seller sent from a page with "Reply with Babelbee", waiting for the side panel. */
export interface PendingMessage {
  text: string;
  tabId?: number;
  page?: string;
  at: number;
}

export async function getPending(): Promise<PendingMessage | undefined> {
  const { pending } = await chrome.storage.session.get('pending');
  return pending as PendingMessage | undefined;
}

export function setPending(pending: PendingMessage): Promise<void> {
  return chrome.storage.session.set({ pending });
}
