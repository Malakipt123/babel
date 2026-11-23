export const SELLER_LANGUAGES = [
  'en',
  'pt',
  'es',
  'fr',
  'de',
  'it',
  'nl',
  'pl',
  'sv',
  'da',
  'fi',
  'cs',
  'ro',
  'el',
  'tr',
  'uk',
  'ja',
];

/** English display name for a language code, e.g. "de" → "German". Falls back to the code. */
export function languageName(code: string): string {
  try {
    return new Intl.DisplayNames(['en'], { type: 'language' }).of(code) ?? code;
  } catch {
    return code;
  }
}

/** Lower-cased primary subtag: "pt-BR" → "pt". */
export function baseLanguage(code: string): string {
  return code.trim().split(/[-_]/)[0].toLowerCase();
}
