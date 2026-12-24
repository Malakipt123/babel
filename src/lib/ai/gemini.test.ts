import { describe, expect, it, vi } from 'vitest';
import { geminiProvider } from './gemini';
import { AIUnavailableError } from './types';

const prompt = { system: 'S', user: 'U', schema: { type: 'object' } };
const respond = (status: number, body: object) =>
  vi
    .fn()
    .mockResolvedValue(new Response(JSON.stringify(body), { status })) as unknown as typeof fetch;

describe('geminiProvider', () => {
  it('sends the key in a header and returns the text', async () => {
    const fetchFn = respond(200, { candidates: [{ content: { parts: [{ text: '{"a":1}' }] } }] });
    await expect(geminiProvider('k', 'm', fetchFn).generate(prompt)).resolves.toBe('{"a":1}');
    const [url, init] = vi.mocked(fetchFn).mock.calls[0];
    expect(String(url)).toContain('/models/m:generateContent');
    expect(String(url)).not.toContain('k');
    expect((init!.headers as Record<string, string>)['x-goog-api-key']).toBe('k');
    expect(JSON.parse(String(init!.body)).systemInstruction.parts[0].text).toBe('S');
  });

  it('asks for a key when none is set', async () => {
    await expect(geminiProvider('', 'm').generate(prompt)).rejects.toThrow(AIUnavailableError);
  });

  it('explains a rejected key', async () => {
    const fetchFn = respond(400, { error: { message: 'API key not valid' } });
    await expect(geminiProvider('k', 'm', fetchFn).generate(prompt)).rejects.toThrow(
      AIUnavailableError,
    );
  });

  it.each([
    [400, 'Invalid JSON payload', /Invalid JSON payload/],
    [404, 'model not found', /update Babelbee/],
  ])('does not blame the key for HTTP %i', async (status, message, expected) => {
    const err = await geminiProvider('k', 'm', respond(status, { error: { message } }))
      .generate(prompt)
      .catch((e: unknown) => e as Error);
    expect(err).not.toBeInstanceOf(AIUnavailableError);
    expect((err as Error).message).toMatch(expected);
  });
});
