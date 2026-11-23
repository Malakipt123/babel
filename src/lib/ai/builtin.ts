import { AIUnavailableError, type AIProvider, type Prompt } from './types';

// Chrome's built-in Prompt API (Gemini Nano, runs on the device). It is only
// present on recent desktop Chrome with capable hardware, so every access is guarded.

type Availability = 'unavailable' | 'downloadable' | 'downloading' | 'available';

interface LanguageModelSession {
  prompt(input: string, options?: { responseConstraint?: object }): Promise<string>;
  destroy(): void;
}

interface LanguageModelStatic {
  availability(options?: object): Promise<Availability>;
  create(options?: {
    initialPrompts?: { role: 'system'; content: string }[];
    monitor?: (m: EventTarget) => void;
  }): Promise<LanguageModelSession>;
}

function api(): LanguageModelStatic | undefined {
  return (globalThis as { LanguageModel?: LanguageModelStatic }).LanguageModel;
}

export async function builtInAvailability(): Promise<Availability> {
  const lm = api();
  if (!lm) return 'unavailable';
  try {
    return await lm.availability();
  } catch {
    return 'unavailable';
  }
}

export function builtInProvider(onDownloadProgress?: (fraction: number) => void): AIProvider {
  return {
    name: 'Built-in browser AI',
    async generate(prompt: Prompt) {
      const lm = api();
      if (!lm || (await builtInAvailability()) === 'unavailable') {
        throw new AIUnavailableError(
          "This browser's built-in AI is not available on this computer. Add a free Google AI key in Settings.",
        );
      }
      const session = await lm.create({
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
