import { AIUnavailableError, type AIProvider, type Prompt } from './types';

const ENDPOINT = 'https://generativelanguage.googleapis.com/v1beta/models';

export function geminiProvider(apiKey: string, model: string, fetchFn = fetch): AIProvider {
  return {
    name: 'Google Gemini',
    supportsLanguage: () => true,
    async generate(prompt: Prompt) {
      if (!apiKey) throw new AIUnavailableError('Add your free Google AI key in Settings.');
      let res: Response;
      try {
        res = await fetchFn(`${ENDPOINT}/${encodeURIComponent(model)}:generateContent`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'x-goog-api-key': apiKey },
          body: JSON.stringify({
            systemInstruction: { parts: [{ text: prompt.system }] },
            contents: [{ role: 'user', parts: [{ text: prompt.user }] }],
            generationConfig: {
              temperature: 0.4,
              responseMimeType: 'application/json',
              responseSchema: prompt.schema,
            },
          }),
        });
      } catch {
        throw new Error('Could not reach Google AI. Check your internet connection.');
      }
      const data = (await res.json().catch(() => ({}))) as GeminiResponse;
      if (!res.ok) {
        const message = data.error?.message ?? '';
        if (
          res.status === 401 ||
          res.status === 403 ||
          (res.status === 400 && /api key/i.test(message))
        ) {
          throw new AIUnavailableError('Google AI rejected the key. Check it in Settings.');
        }
        if (res.status === 429) {
          throw new Error('Google AI free limit reached for now. Try again in a minute.');
        }
        if (res.status === 404) {
          throw new Error('Google has retired the AI model Babelbee uses. Please update Babelbee.');
        }
        throw new Error(message || `Google AI error (HTTP ${res.status}).`);
      }
      const text = data.candidates?.[0]?.content?.parts?.map((p) => p.text ?? '').join('');
      if (!text) throw new Error('Google AI returned an empty answer. Please try again.');
      return text;
    },
  };
}

interface GeminiResponse {
  candidates?: { content?: { parts?: { text?: string }[] } }[];
  error?: { message?: string };
}
