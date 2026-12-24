// @vitest-environment happy-dom
import { describe, expect, it } from 'vitest';
import { insertIntoFocusedField } from './insert';

describe('insertIntoFocusedField', () => {
  it('fills the focused textarea and fires input', () => {
    document.body.innerHTML = '<textarea id="t"></textarea>';
    const t = document.getElementById('t') as HTMLTextAreaElement;
    let fired = 0;
    t.addEventListener('input', () => fired++);
    t.focus();
    expect(insertIntoFocusedField('Hallo!')).toBe('inserted');
    expect(t.value).toBe('Hallo!');
    expect(fired).toBe(1);
  });

  it('fills a given target even when it is not focused', () => {
    document.body.innerHTML = '<textarea id="t"></textarea><button id="b"></button>';
    const t = document.getElementById('t') as HTMLTextAreaElement;
    (document.getElementById('b') as HTMLButtonElement).focus();
    expect(insertIntoFocusedField('Bonjour', t)).toBe('inserted');
    expect(t.value).toBe('Bonjour');
  });

  it('reports when no field is focused', () => {
    document.body.innerHTML = '<p>Message</p>';
    (document.activeElement as HTMLElement | null)?.blur();
    expect(insertIntoFocusedField('x')).toBe('no-field');
  });
});
