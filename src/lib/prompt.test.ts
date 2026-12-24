import { describe, expect, it } from 'vitest';
import { EMPTY_PROFILE } from './defaults';
import { buildReplyPrompt, describeProfile, parseReplyResult } from './prompt';
import { DEFAULT_TEMPLATES } from './templates';
import type { ReplyRequest } from './types';

const base: ReplyRequest = {
  message: 'Hallo! Wann kommt meine Bestellung an?',
  tone: 'friendly',
  sellerLanguage: 'pt',
  profile: { ...EMPTY_PROFILE, shopName: 'Little Clay', shippingInternational: '7–14 days' },
};

describe('describeProfile', () => {
  it('lists only filled-in facts', () => {
    expect(describeProfile(base.profile)).toBe(
      '- Shop name: Little Clay\n- Shipping (international): 7–14 days\n- Custom orders: not accepted',
    );
  });
});

describe('buildReplyPrompt', () => {
  it('names the seller language and forbids invented facts', () => {
    const { system, user } = buildReplyPrompt(base);
    expect(system).toContain('The seller reads Portuguese');
    expect(system).toContain('Never invent dates');
    expect(system).toContain('- Shipping (international): 7–14 days');
    expect(user).toContain(base.message);
  });

  it('adds the tone and the template situation', () => {
    const template = DEFAULT_TEMPLATES.find((t) => t.id === 'damaged-item')!;
    const { system } = buildReplyPrompt({ ...base, tone: 'apologetic', template });
    expect(system).toContain('sincerely apologetic');
    expect(system).toContain('Situation (Item arrived damaged)');
  });

  it('says when there is no profile', () => {
    const { system } = buildReplyPrompt({
      ...base,
      profile: { ...EMPTY_PROFILE, customOrders: true },
    });
    expect(system).toContain('- Custom orders: accepted');
  });
});

describe('parseReplyResult', () => {
  const json = {
    buyerLanguage: 'de',
    translation: 'Olá! Quando chega a minha encomenda?',
    reply: 'Hallo! Deine Bestellung ist unterwegs.',
    backTranslation: 'Olá! A sua encomenda está a caminho.',
  };

  it('parses plain JSON', () => {
    expect(parseReplyResult(JSON.stringify(json))).toEqual(json);
  });

  it('parses JSON wrapped in a code fence with extra text', () => {
    expect(parseReplyResult('```json\n' + JSON.stringify(json) + '\n```')).toEqual(json);
  });

  it('rejects incomplete answers', () => {
    expect(() => parseReplyResult(JSON.stringify({ ...json, reply: ' ' }))).toThrow(/incomplete/);
  });

  it('rejects text that is not JSON', () => {
    expect(() => parseReplyResult('Sure! Here is a reply.')).toThrow(/format/);
  });
});
