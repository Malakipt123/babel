export type Tone = 'friendly' | 'professional' | 'apologetic' | 'short';

export const TONES: { id: Tone; label: string }[] = [
  { id: 'friendly', label: 'Friendly' },
  { id: 'professional', label: 'Professional' },
  { id: 'apologetic', label: 'Apologetic' },
  { id: 'short', label: 'Short' },
];

export interface ShopProfile {
  shopName: string;
  signature: string;
  processingTime: string;
  shippingDomestic: string;
  shippingInternational: string;
  returnPolicy: string;
  customOrders: boolean;
  notes: string;
}

export interface Template {
  id: string;
  name: string;
  instructions: string;
  builtIn: boolean;
}

export type ProviderChoice = 'auto' | 'builtin' | 'gemini';

export interface Settings {
  provider: ProviderChoice;
  geminiKey: string;
  geminiModel: string;
  /** BCP 47 code of the language the seller reads, e.g. "pt". */
  sellerLanguage: string;
  defaultTone: Tone;
}

export interface ReplyRequest {
  message: string;
  tone: Tone;
  profile: ShopProfile;
  sellerLanguage: string;
  template?: Template;
}

export interface ReplyResult {
  /** BCP 47 code of the buyer's language, e.g. "de". */
  buyerLanguage: string;
  /** The buyer's message translated into the seller's language. */
  translation: string;
  /** The reply, written in the buyer's language. */
  reply: string;
  /** The reply translated back into the seller's language. */
  backTranslation: string;
}
