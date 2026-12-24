import type { Settings, ShopProfile } from './types';

// Google retires models regularly: check ai.google.dev/gemini-api/docs/deprecations before
// each release. Kept out of the stored settings so an update moves every seller at once.
export const GEMINI_MODEL = 'gemini-3.5-flash-lite';

export const EMPTY_PROFILE: ShopProfile = {
  shopName: '',
  signature: '',
  processingTime: '',
  shippingDomestic: '',
  shippingInternational: '',
  returnPolicy: '',
  customOrders: false,
  notes: '',
};

export function defaultSettings(browserLanguage = 'en'): Settings {
  return {
    provider: 'auto',
    geminiKey: '',
    sellerLanguage: browserLanguage.split('-')[0].toLowerCase() || 'en',
    defaultTone: 'friendly',
  };
}
