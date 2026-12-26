# Babelbee — Guia de arranque (custo 0)

**Copiloto multilingue de mensagens para vendedores internacionais de marketplaces.**
O vendedor recebe uma mensagem em qualquer língua → o Babelbee traduz-a para a língua do vendedor
e escreve a resposta perfeita na língua do comprador, com as políticas da loja. Funciona no Etsy, eBay,
Vinted, Depop, Amazon, email — em qualquer site.

Fase 1 do plano: construir rápido, chegar a 300–1000 $/mês de MRR, vender no Acquire/Microns.
Ver `RESEARCH.md` para a validação e o porquê deste posicionamento.

## Posicionamento (o que nos diferencia)

1. **Sem mensalidade de IA** — IA local do Chrome (en, es, fr, de, ja) ou chave grátis do Google AI. Os concorrentes exigem chave OpenAI.
2. **Multilingue de raiz** — para os milhões de vendedores fora dos EUA (a IA nativa do Etsy é só beta nos EUA).
3. **Todas as plataformas numa só extensão** — a IA nativa do Etsy/eBay só funciona dentro de cada um.
4. **Privado e seguro contra banimentos** — sem servidores nossos (com chave Google, as mensagens vão diretamente para a Google) e nunca envia nem automatiza ações.

## Arquitetura de custo zero

| Peça | Solução | Custo |
|---|---|---|
| IA | **Chrome Built-in AI (Gemini Nano, local)** + alternativa **BYOK** (o utilizador cola a sua chave gratuita do Google AI Studio) | 0 € |
| Backend | **Nenhum.** Tudo corre na extensão | 0 € |
| Licenças/pagamentos | **Polar.sh** (open source, license keys validadas diretamente da extensão, trata do IVA mundial). Escolhido em vez do Lemon Squeezy, que foi comprado pela Stripe e tem futuro incerto | 0 € fixo, só % por venda (~5% + 0,50 $) |
| Landing page | **Cloudflare Pages** (`babelbee.pages.dev`, funciona com repositório privado — o GitHub Pages grátis exige repositório público) + formulário Tally | 0 € |
| Email | Gmail novo dedicado (ex.: babelbee.hello@gmail.com) | 0 € |
| Loja | **Microsoft Edge Add-ons** (registo grátis) + zip para testers no Chrome ("Load unpacked") | 0 € |
| Código | GitHub + CTO.new | 0 € |
| CI | GitHub Actions (plano gratuito) | 0 € |

**Chrome Web Store (5 $ uma vez) fica para depois:** lançamos primeiro na Edge Add-ons (grátis, mesmo código) e damos o zip aos testers do Chrome.
Os 5 $ pagam-se com a **primeira pré-venda** (lifetime 49 $). Custo do nosso bolso: **0 €**.

## Decisões importantes

- **Nome "Babelbee"**: Babel (todas as línguas) + bee (vendedor ocupado). Não encontrei nenhuma app/extensão com este nome (pesquisa de 23/10/2026). Confirmar domínio e Chrome Web Store antes de lançar.
- **Nome sem "Etsy"**: usar marcas de terceiros no nome da extensão arrisca rejeição. "for Etsy sellers" só na descrição.
- **Nunca envia mensagens automaticamente** — só insere o texto; o vendedor carrega em "Enviar". Evita problemas com os termos do Etsy/eBay.
- **Menu de contexto como fluxo principal** (selecionar texto → clique direito → "Reply with Babelbee"). Funciona em qualquer site, por isso não parte quando o Etsy muda o HTML, e alarga o mercado (eBay, Amazon, Shopify inbox, email).
- **Sem servidor = sem custos e sem manutenção** → mais valor na venda.

## Como usar com o CTO.new

1. Repositório GitHub: `Malakipt123/babel` (público por agora; passar a privado antes das vendas).
2. Colocar lá este `README.md` e o `TICKETS.md`.
3. Ligar o repositório ao CTO.new.
4. Enviar **um ticket de cada vez, por ordem** (T0 → T9). Copiar o bloco inteiro do ticket.
5. Rever cada PR: testar a extensão em `chrome://extensions` → "Load unpacked" → pasta `dist/`.
6. Só fazer merge quando os critérios de aceitação estiverem todos cumpridos.

## Validação em paralelo (enquanto o agente constrói)

- [ ] Ler reviews 1–3★ de extensões concorrentes na Chrome Web Store (pesquisar "etsy reply", "etsy message templates")
- [ ] Recolher frases reais de queixas em r/EtsySellers, r/Etsy, r/Flipping, grupos de Facebook de vendedores
- [ ] Publicar landing page (T8) com lista de espera
- [ ] **Critério para avançar com força:** 30+ inscrições ou 3 pré-vendas

## Preços sugeridos

- **Free:** 15 respostas/mês, 3 modelos
- **Pro:** 9 $/mês ou 79 $/ano — respostas ilimitadas, modelos ilimitados, várias lojas
- **Lifetime de lançamento:** 49 $ (só os primeiros 50 — dá caixa inicial e testemunhos)

## Estado da extensão (novembro 2026)

**Feito e testado** (33 testes unitários com cobertura ≥70% no CI, e testes num Chromium real com a IA simulada):
- Selecionar texto em qualquer site → clique direito → **Reply with Babelbee** → abre o painel lateral com a mensagem.
- Botão **🐝 Babelbee** junto à caixa de resposta no Etsy, eBay, Vinted e Depop: lê as últimas mensagens da conversa e abre o painel.
- Tradução da mensagem para a língua do vendedor + resposta na língua do comprador + tradução de volta, numa só chamada à IA.
- IA: Chrome built-in (Gemini Nano, no computador) ou chave Google AI grátis do vendedor; o modo automático escolhe.
- 4 tons, 7 modelos de resposta + modelos próprios, perfil da loja (a IA só usa esses factos).
- **Inserir na página** (escreve na caixa de resposta; nunca envia), Copiar, Tentar de novo.
- Plano grátis (15 respostas/mês, 3 modelos próprios) e licença Pro via Polar (ativar, revalidar a cada 7 dias, 14 dias offline).
- Página de boas-vindas na instalação, `PRIVACY.md`, `OPERATIONS.md` (manual para quem gere ou compra o negócio), `CHANGELOG.md`.

**Ainda por fazer (precisa de si ou de um teste real):**
- Preencher `POLAR_ORGANIZATION_ID` e `CHECKOUT_URLS` em `src/lib/license.ts` (até lá, a secção de licença fica escondida).
- Testar no seu PC com uma chave Google AI real, e no Etsy/eBay/Vinted reais: a leitura da conversa usa regras genéricas
  e pode precisar de afinação por site (ver `OPERATIONS.md`, secção 4).
- Link do Tally na landing (`site/index.html`).

## Development

Requires Node.js 22+.

| Command | What it does |
|---|---|
| `npm install` | Install dependencies |
| `npm run build` | Type-check and build the extension into `dist/` |
| `npm run dev` | Rebuild `dist/` on every change |
| `npm run lint` | ESLint + Prettier check |
| `npm run format` | Format the code with Prettier |
| `npm test` | Unit tests (Vitest) |
| `npm run test:coverage` | Unit tests with coverage (CI requires ≥70% on `src/lib`) |
| `npm run package` | Build and zip `dist/` into `release/babelbee-<version>.zip` for the stores |
| `npm version patch` | Bump the version (the manifest takes it from `package.json`) |

Load the extension: `chrome://extensions` (or `edge://extensions`) → enable **Developer mode** →
**Load unpacked** → choose the `dist/` folder. Clicking the toolbar icon opens the side panel.

Layout: `src/background/` (service worker, context menu), `src/sidepanel/`, `src/options/`,
`src/content/` (button on marketplace pages, built separately as `content.js`), `src/manifest.json`,
`src/lib/` (AI providers, prompt, licence, usage, templates; unit-tested). Releases: see `OPERATIONS.md`.
Icons come from `brand/` and are copied into `dist/icons/` by the build.

CI (`.github/workflows/ci.yml`) runs lint, tests and build on every pull request and uploads
`dist/` as an artifact. `.github/workflows/pages.yml` publishes `site/` to GitHub Pages.
