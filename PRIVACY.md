# Babelbee privacy policy

Last updated: December 2026. The same text is published in `site/privacy.html`.

Babelbee is a browser extension that runs inside your browser. It has no servers of its own,
does not track you and never sells data.

## What is stored, and where

| Data | Where |
|---|---|
| Shop profile and reply templates | Your browser's extension storage (synced between your own browsers if browser sync is on) |
| Settings, optional Google AI key, monthly reply counter, Pro licence | Your browser's extension storage on this computer only |
| The buyer message you select | Kept in memory with its page address, for the side panel, until the browser closes |

## What is sent, and where

- **Built-in browser AI:** messages are processed on your computer.
- **Your own Google AI key (optional):** the buyer message, your shop profile and the chosen template
  are sent directly from your browser to Google's Gemini API, under Google's terms.
  On Google's free plan, Google may use these messages and replies to improve its products, and people may review them; other rules apply in the EEA, Switzerland and the UK.
  Google asks you not to send sensitive, confidential or personal information on its free plan, so
  remove names, addresses and other personal details first. See <https://ai.google.dev/gemini-api/terms>.
- **Pro licence check:** your licence key is sent to our payment provider, Polar, to verify it.

- **Marketplace pages (Etsy, eBay, Vinted, Depop):** when you click the 🐝 Babelbee button, it reads the
  latest messages of the open conversation and shows them in the side panel. It reads nothing until you click.

Nothing else leaves your browser. Babelbee never sends messages, clicks or submits anything on the
websites you use: it only writes text into the reply box when you press "Insert into page".

## Permissions

- `contextMenus`: the "Reply with Babelbee" item when you right-click selected text.
- `sidePanel`: the Babelbee panel.
- `storage`: your settings, profile and templates.
- `activeTab` + `scripting`: write the reply into the page you are on, only when you press
  "Insert into page".
- Etsy, eBay, Vinted and Depop pages: show the 🐝 Babelbee button next to the reply box.
- Access to `generativelanguage.googleapis.com` (Google AI) and `api.polar.sh` (licence checks).

## Contact

Open an issue at <https://github.com/Malakipt123/babel/issues>. Issues are public: do not include
personal details.
