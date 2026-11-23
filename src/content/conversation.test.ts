// @vitest-environment happy-dom
import { describe, expect, it } from 'vitest';
import { isComposer, recentMessages } from './conversation';

// Synthetic page modelled on common chat markup; real marketplace pages must be checked by hand.
const page = `
  <main>
    <div class="conversation">
      <div class="message-body">Hi! Is this still available?</div>
      <div class="message-body">Yes, it is :)</div>
      <div class="message-body">Hallo! Wann kommt meine Bestellung an?</div>
    </div>
    <form><textarea aria-label="Write a message"></textarea></form>
    <input aria-label="Search for anything" />
    <textarea aria-label="Search orders"></textarea>
  </main>`;

describe('conversation helpers', () => {
  it('reads the latest messages, oldest first', () => {
    document.body.innerHTML = page;
    expect(recentMessages(document, document.querySelector('form textarea'))).toBe(
      'Hi! Is this still available?\n\nYes, it is :)\n\nHallo! Wann kommt meine Bestellung an?',
    );
  });

  it('returns nothing when the page has no messages', () => {
    document.body.innerHTML = '<textarea></textarea>';
    expect(recentMessages(document)).toBe('');
  });

  it('recognises reply boxes but not search fields', () => {
    document.body.innerHTML = page;
    const [reply, search] = document.querySelectorAll('textarea');
    expect(isComposer(reply)).toBe(true);
    expect(isComposer(search)).toBe(false);
    expect(isComposer(document.querySelector('input'))).toBe(false);
  });
});
