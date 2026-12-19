# Site

The source of the method's website, [themaestro.dev](https://themaestro.dev): a static site with the first page, a privacy page and the four pages the email list sends a visitor back to. Plain HTML and one stylesheet, no script on any page, three typefaces served from the site itself, nothing loaded from another host.

## Licence

- **The site's code** (this folder's configuration, components, layouts, styles, scripts and tests) is under the **MIT** licence, as the rest of the repository's plumbing ([LICENSE](../LICENSE)).
- **The site's pages**, meaning the texts in `src/i18n/texts/` and the words and picture a visitor reads, are **CC BY-SA 4.0**, as the root [LICENSE](../LICENSE) says for this folder's pages.

Copyright is held by the author: © 2026 Farid Gurbanov.

## Build and test

Needs Node 22.12 or later (`.node-version` says which one the build uses).

```sh
cd site
npm ci
npm run dev          # a local server with reloading
npm run check        # build, then the internal-link check, then the tests
```

`npm run build` writes the site to `dist/`. `npm run check:links` reads every page in `dist/` and fails on an internal link or `#fragment` that names nothing. `npm test` includes the proof of the section on languages below.

## How it is built

Astro with static output, because it gives plain HTML and CSS, builds the page once for each language from one layout, and puts nothing on the page that was not written. Nothing here needs the browser to run code.

```text
src/
  i18n/
    languages.json   the one list of languages, and the default
    types.ts         the shape of one language's texts
    texts/en.ts      every sentence a visitor reads, the picture's cards, the title and description
    index.ts         the list, the texts by language, and pageHref(), the one helper for links
  layouts/Base.astro the page's head, header (with the fermata mark) and footer; declares its language from the list
  components/        the page (the four roles, who it is for, what stays the organisation's), its picture (two rows of cards and the governance band) and its signup form, the privacy page and the list's pages, drawn from the texts as HTML and CSS
  lib/list.ts        the one place that holds the form's address and the paths of the list's four pages
  pages/index.astro  the default language, at /
  pages/privacy.astro, pages/[...list].astro   the privacy page and the list's pages, in the default language
  pages/[lang]/      every other language, under /<code>/: the same pages
  styles/site.css
public/_headers      Content-Security-Policy and cache rules, read by Cloudflare
public/favicon.svg   the fermata mark as the site's icon; public/favicon.ico is its fallback
public/fonts/        the three typefaces as woff2, with their licences
scripts/check-links.mjs
test/
```

No sentence a visitor reads is written in a layout, a component or a page. The picture is not an image: it is two lists of cards drawn from the texts, so its labels are texts too.

## The look

The pages follow the architect's design for the first page (the Claude Design artifact of 2026-12-06, its pages "Main" and "Icon"). It is light only: the design has no dark version.

- **The mark** is the fermata: an ink arc over a blue dot, on a 48 by 48 box, drawn inline in the header at 28 pixels beside the wordmark and hidden from assistive technology (the wordmark names the link). `public/favicon.svg` is the same mark with the heavier strokes the design gives for 32 pixels, and light on dark when the browser asks for a dark scheme. `public/favicon.ico` is the fallback for a browser that does not read an SVG icon: three PNG images (16, 32 and 48 pixels), the 16 one with the design's heaviest strokes. It was rendered from the same paths, once, by hand; if the mark changes, render it again.
- **Typefaces:** Space Grotesk (500, 600, 700) for headings, Inter (400, 500, 600) for text and JetBrains Mono (400, 500) for the small labels. The latin subset of each, as woff2, is in `public/fonts/`, taken from the `@fontsource` packages (version 5.3.1), and declared in `src/styles/site.css` with `font-display: swap`. All three are under the SIL Open Font License 1.1; the licence of each is beside its files (`OFL-*.txt`) and the root [LICENSE](../LICENSE) names the folder. To add a weight, copy its file from the package and declare it in the stylesheet; `test/design.test.mjs` lists the weights and will tell you what else to change.
- **Colours** are the custom properties at the top of `src/styles/site.css`: background `#FAFAF8`, ink `#14171A`, blue `#1D3FA8`, white bands with `#E2E4E8` rules, card borders `#C9CDD4`; green, amber and grey for the labels in use, in trial and idea.
- **No inline style.** Every style is a class in the stylesheet, because the policy allows only the site's own stylesheet.
- **Left out of the design until it exists:** the cards under "Published so far", "Templates to copy", "One example, end to end" and "Field notes" as a section, and the navigation links to them. A link is shown only where its target exists.
- **A narrow screen:** nothing scrolls sideways except the two rows of cards, each inside its own row (a region a keyboard can reach and scroll).

## Adding a language

Two changes, and no layout, component or page is edited:

1. Add `{ "code": "nl", "name": "Nederlands" }` to the list in `src/i18n/languages.json`.
2. Add `src/i18n/texts/nl.ts` with every text of `types.ts`.

The page is then built at `/nl/`, English stays at `/`, each page names the other versions in its head, and `<html lang>` follows the list. Every link between pages of the site goes through `pageHref()` in `src/i18n/index.ts`, so none has to be rewritten. `test/languages.test.mjs` does exactly this with a made-up language, `xx`, and fails if anything outside `src/i18n/` has to change.

Not yet built: the Dutch texts, the language link a visitor sees, and a check that no page arrives in one language only.

## The signup

The first page has a plain HTML form that posts an address to [the list](../list/README.md), a line under it that says what happens to the address, and a link to `/privacy`. There is no script: the browser checks that the field holds an address, and the list answers with a redirect to one of four pages of this site, at `/list/sent`, `/list/invalid`, `/list/confirmed` and `/list/left` (under `/<code>/` for another language). Those four are not indexed by search engines (`noindex`); the privacy page is.

- **The form's address and the four paths** are set in `src/lib/list.ts` and nowhere else. The list holds the same four paths as its own settings; if one changes there, change it here. The address also stands, as an origin, in the `form-action` of the Content-Security-Policy in `public/_headers`, and `test/signup.test.mjs` fails if the two differ.
- **`form-action` names `'self'` as well as the list.** The list answers the post with a redirect to this site, and a browser checks the policy again for the redirect: with the list's origin alone, Chrome blocks the redirect and the visitor is left on the first page.
- **The policy names `font-src 'self'`** for the typefaces, and nothing else beyond `'self'` and the list: `test/design.test.mjs` fails if a directive is added or loosened.
- **The hidden field** the list uses against robots is hidden by the class `hp` in the stylesheet, not by an inline style, which the policy refuses.
- **The privacy page says only what the list's README shows.** If the list changes what it keeps, or for how long, change the page's texts with it.
- **The form is shown only while `listOpen` in `src/lib/list.ts` is `true`.** It is `false` until the list answers at its address: the first page then shows no form and says the list is not open yet, the privacy page says the same, and the four pages stay built. Turning the signup on is the change of that one line, made once the list answers; `test/signup.test.mjs` builds the site in both states.

## How a merge reaches the domain

Cloudflare builds and serves the site from `main`. The repository holds no credential for it. [`.github/workflows/site.yml`](../.github/workflows/site.yml) does two things on GitHub's own runners:

- **On a pull request that changes `site/`:** builds the site, checks its internal links and runs the tests.
- **On a merge to `main` that changes `site/`:** waits until themaestro.dev serves that commit, read from the page's `build-commit` meta tag, asking every 30 seconds for up to 20 minutes, and fails if it does not. That is what "deployed" means for the site. Until Cloudflare is connected it fails, which is expected.

For the check to read the commit, Cloudflare must build every push to `main` that touches `site/`; do not set a narrower build watch path.

### Cloudflare settings, set by hand once

| Setting | Value |
|---|---|
| Source | the GitHub repository `themaestro-dev/themaestro`, branch `main` |
| Root directory | `site` |
| Build command | `npm ci && npm run build` |
| Build output directory | `dist` (inside the root directory, so `site/dist`) |
| Node version | read from `site/.node-version` (22) |
| Custom domain | themaestro.dev; `www` and plain http are redirected to https://themaestro.dev in Cloudflare |

## What is still to come

The Dutch site, and the pages of the method itself as they are written.
