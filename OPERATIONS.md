# Babelbee operations handbook

For whoever runs Babelbee day to day, including a future owner. No coding knowledge is needed
for the weekly routine; the "Fixes" section needs someone comfortable editing a small file.

## 1. How it works (one minute)

- A browser extension (Chrome and Edge, Manifest V3). **No server, no database, no monthly bills.**
- The AI runs in the seller's browser: Chrome's built-in AI, or the seller's own free Google AI key.
  Babelbee pays nothing per reply.
- Payments and licence keys: **Polar** (polar.sh), which also handles VAT worldwide.
- Landing page: the `site/` folder, published by GitHub Pages (`.github/workflows/pages.yml`).
- Code: this GitHub repository. Every pull request runs lint, tests (with coverage) and a build,
  and attaches the built extension as the `dist` artifact.

| Piece | Where |
|---|---|
| Side panel, settings page | `src/sidepanel/`, `src/options/` |
| Right-click menu, opening the panel | `src/background/index.ts` |
| Button on marketplace pages | `src/content/` |
| AI prompt and answer format | `src/lib/prompt.ts` |
| AI providers | `src/lib/ai/` |
| Free plan limits | `src/lib/usage.ts` |
| Polar licence settings | `src/lib/license.ts` |
| Built-in templates | `src/lib/templates.ts` |
| Extension permissions and sites | `src/manifest.json` |

## 2. Releasing a new version

1. Merge the change into `main` (CI must be green).
2. Bump the version: `npm version patch` (bug fix) or `npm version minor` (new feature).
   The manifest takes its version from `package.json` automatically. Add a line to `CHANGELOG.md`.
3. `npm ci && npm run package` → creates `release/babelbee-<version>.zip`.
4. Upload the zip:
   - **Microsoft Edge Add-ons:** partner.microsoft.com → Edge → your extension → *Update* → upload → submit.
   - **Chrome Web Store:** chrome.google.com/webstore/devconsole → your item → *Package* → *Upload new package* → *Submit for review*.
5. Reviews take from hours to a few days. Store texts and screenshots: `STORE_LISTING.md`, `brand/`.

## 3. Weekly routine (about 30 minutes)

- [ ] Read store reviews and support emails; answer every one.
- [ ] Polar dashboard: new sales, failed payments, refund requests.
- [ ] Try one real reply on Etsy, eBay and Vinted (see section 4) to catch site changes early.
- [ ] Check GitHub for failed CI runs or security alerts (Dependabot).
- [ ] Note the numbers in a sheet: installs, weekly active users (store dashboards), paying customers, MRR, churn.

## 4. Fixes

### The "🐝 Babelbee" button stopped appearing on a marketplace
The button appears when the seller clicks in a text box that looks like a reply box
(`isComposer` in `src/content/conversation.ts`). If a site changed its page:
1. Check the site's address is still listed under `content_scripts.matches` in `src/manifest.json`.
2. On the site, right-click the reply box → *Inspect*, and note what it is (a `textarea`, or a
   `div` with `contenteditable`).
3. Sellers can always use the right-click menu instead: select the message → *Reply with Babelbee*.

### The button sends the wrong text (or nothing) from the conversation
Babelbee reads the latest messages with generic rules (`recentMessages` in
`src/content/conversation.ts`). For a specific site, add an exact rule to `SITE_SELECTORS`:
1. On the site, right-click a buyer message → *Inspect*, and find a class or `data-` attribute that
   every message bubble has, e.g. `.msg-text`.
2. Add `'etsy.com': { messages: '.msg-text' },` to `SITE_SELECTORS`.
3. Add or update a test in `src/content/conversation.test.ts`, then release (section 2).
The seller can always select the message by hand before clicking the button; the selection wins.

### "Google AI rejected the key" for everyone
Google may have retired the model. Change `DEFAULT_GEMINI_MODEL` in `src/lib/defaults.ts` to a
current free model (see ai.google.dev/gemini-api/docs/models) and release. Sellers who chose a model
keep theirs in their settings.

### Licence keys are not accepted
Check `POLAR_ORGANIZATION_ID` in `src/lib/license.ts` matches the Polar dashboard
(*Settings → General*), and that the products still grant the *License Keys* benefit.

## 5. Changing prices or limits

- Free plan limits: `FREE_MONTHLY_REPLIES`, `FREE_CUSTOM_TEMPLATES` in `src/lib/usage.ts`.
- Prices: change them in Polar (products), then update the checkout links in
  `CHECKOUT_URLS` (`src/lib/license.ts`), the pricing section in `site/index.html` and `STORE_LISTING.md`.

## 6. Transferring the business to a buyer

Agree the list below with the buyer before the sale; transfer it after payment clears (use an
escrow service such as Escrow.com, or the marketplace's own, e.g. Acquire.com).

| Asset | How to transfer |
|---|---|
| GitHub repository | *Settings → General → Danger Zone → Transfer ownership* |
| Chrome Web Store item | Developer dashboard → *Account* → transfer to the buyer's group publisher (or *Transfer item* where offered) |
| Microsoft Edge Add-ons | Partner Center → contact Edge support to move the product to the buyer's account |
| Polar organization | Add the buyer as an organization member, then hand over ownership and payout details |
| Domain (if bought) | Unlock it at the registrar and send the transfer code |
| Project email, Tally form, social accounts | Change the password and recovery details to the buyer's |
| Customer list | Export from Polar and Tally; share in line with the privacy policy |

Afterwards, remove your own access and payout details everywhere.
