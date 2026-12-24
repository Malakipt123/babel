import { baseLanguage, languageName } from '../languages';
import { AIUnavailableError, type AIProvider, type Prompt } from './types';

// Chrome's built-in Prompt API (Gemini Nano, runs on the device). It is only
// present on recent desktop Chrome with capable hardware, so every access is guarded.

/** Languages Chrome documents for the Prompt API (developer.chrome.com/docs/ai/prompt-api). */
export const BUILT_IN_LANGUAGES = ['en', 'es', 'ja', 'de', 'fr'];

export function builtInSupports(code: string): boolean {
  return BUILT_IN_LANGUAGES.includes(baseLanguage(code));
}

type Availability = 'unavailable' | 'downloadable' | 'downloading' | 'available';

interface LanguageModelSession {
  prompt(input: string, options?: { responseConstraint?: object }): Promise<string>;
  destroy(): void;
}

interface LanguageOptions {
  expectedInputs: { type: 'text'; languages: string[] }[];
  expectedOutputs: { type: 'text'; languages: string[] }[];
}

function languageOptions(sellerLanguage: string): LanguageOptions {
  const languages = [...new Set(['en', baseLanguage(sellerLanguage)])];
  return {
    expectedInputs: [{ type: 'text', languages }],
    expectedOutputs: [{ type: 'text', languages }],
  };
}

interface LanguageModelStatic {
  availability(options?: LanguageOptions): Promise<Availability>;
  create(
    options?: Partial<LanguageOptions> & {
      initialPrompts?: { role: 'system'; content: string }[];
      monitor?: (m: EventTarget) => void;
    },
  ): Promise<LanguageModelSession>;
}

function api(): LanguageModelStatic | undefined {
  return (globalThis as { LanguageModel?: LanguageModelStatic }).LanguageModel;
}

export async function builtInAvailability(sellerLanguage: string): Promise<Availability> {
  const lm = api();
  if (!lm || !builtInSupports(sellerLanguage)) return 'unavailable';
  try {
    return await lm.availability(languageOptions(sellerLanguage));
  } catch {
    return 'unavailable';
  }
}

/** Why the built-in AI cannot be used, in words the seller can act on. */
export function builtInUnavailableReason(sellerLanguage: string): string {
  return builtInSupports(sellerLanguage)
    ? "This browser's built-in AI is not available on this computer."
    : `The browser's built-in AI does not support ${languageName(sellerLanguage)} yet.`;
}

export function builtInProvider(
  sellerLanguage: string,
  onDownloadProgress?: (fraction: number) => void,
): AIProvider {
  return {
    name: 'Built-in browser AI',
    supportsLanguage: builtInSupports,
    async generate(prompt: Prompt) {
      const lm = api();
      if (!lm || (await builtInAvailability(sellerLanguage)) === 'unavailable') {
        throw new AIUnavailableError(
          `${builtInUnavailableReason(sellerLanguage)} Add a free Google AI key in Settings.`,
        );
      }
      const session = await lm.create({
        ...languageOptions(sellerLanguage),
        initialPrompts: [{ role: 'system', content: prompt.system }],
        monitor(m) {
          m.addEventListener('downloadprogress', (e) =>
            onDownloadProgress?.((e as ProgressEvent).loaded),
          );
        },
      });
      try {
        return await session.prompt(prompt.user, { responseConstraint: prompt.schema });
      } finally {
        session.destroy();
      }
    },
  };
}
