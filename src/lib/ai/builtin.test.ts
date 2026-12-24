import { afterEach, describe, expect, it, vi } from 'vitest';
import { defaultSettings } from '../defaults';
import { builtInAvailability, builtInSupports } from './builtin';
import { chooseProvider } from './index';

afterEach(() => vi.unstubAllGlobals());

describe('built-in AI languages', () => {
  it('knows which languages Chrome supports', () => {
    expect(builtInSupports('de-AT')).toBe(true);
    expect(builtInSupports('pt')).toBe(false);
  });

  it('is unavailable for a seller language Chrome does not support', async () => {
    const availability = vi.fn().mockResolvedValue('available');
    vi.stubGlobal('LanguageModel', { availability });
    await expect(builtInAvailability('pt')).resolves.toBe('unavailable');
    await expect(builtInAvailability('es')).resolves.toBe('available');
    expect(availability.mock.calls[0][0].expectedOutputs[0].languages).toEqual(['en', 'es']);
  });

  it('tells a Portuguese seller to add a key instead of giving poor replies', async () => {
    vi.stubGlobal('LanguageModel', { availability: vi.fn().mockResolvedValue('available') });
    await expect(chooseProvider(defaultSettings('pt-PT'))).rejects.toThrow(/Portuguese.*key/);
    const provider = await chooseProvider(defaultSettings('en-GB'));
    expect(provider.name).toBe('Built-in browser AI');
  });
});
