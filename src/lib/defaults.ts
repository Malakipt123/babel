import type { Settings, ShopProfile } from './types';

export const DEFAULT_GEMINI_MODEL = 'gemini-2.5-flash';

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
    geminiModel: DEFAULT_GEMINI_MODEL,
    sellerLanguage: browserLanguage.split('-')[0].toLowerCase() || 'en',
    defaultTone: 'friendly',
  };
}
