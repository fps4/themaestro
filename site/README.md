# Site

The source of the method's website, [themaestro.dev](https://themaestro.dev): a static site with the first page, a privacy page and the four pages the email list sends a visitor back to. Plain HTML and one stylesheet, no script on any page, no web font, nothing loaded from another host.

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
    texts/en.ts      every sentence a visitor reads, the picture's labels, the title and description
    index.ts         the list, the texts by language, and pageHref(), the one helper for links
  layouts/Base.astro the page's head and frame; declares its language from the list
  components/        the page, its picture and its signup form, the privacy page and the list's pages, drawn from the texts as HTML and CSS
  lib/list.ts        the one place that holds the form's address and the paths of the list's four pages
  pages/index.astro  the default language, at /
  pages/privacy.astro, pages/[...list].astro   the privacy page and the list's pages, in the default language
  pages/[lang]/      every other language, under /<code>/: the same pages
  styles/site.css
public/_headers      Content-Security-Policy and cache rules, read by Cloudflare
scripts/check-links.mjs
test/
```

No sentence a visitor reads is written in a layout, a component or a page. The picture is not an image: it is a list and boxes drawn from the texts, so its labels are texts too.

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
- **The hidden field** the list uses against robots is hidden by the class `hp` in the stylesheet, not by an inline style, which the policy refuses.
- **The privacy page says only what the list's README shows.** If the list changes what it keeps, or for how long, change the page's texts with it.
- **Until the list is deployed** the form posts to an address that does not answer yet.

## How a merge reaches the domain

Cloudflare builds and serves the site from `main`. The repository holds no credential for it. [`.github/workflows/site.yml`](../.github/workflows/site.yml) does two things on GitHub's own runners:

- **On a pull request that changes `site/`:** builds the site, checks its internal links and runs the tests.
- **On a merge to `main` that changes `site/`:** waits until themaestro.dev serves that commit, read from the page's `build-commit` meta tag, asking every 30 seconds for up to 20 minutes, and fails if it does not. That is what "deployed" means for the site. Until Cloudflare is connected it fails, which is expected.

For the check to read the commit, Cloudflare must build every push to `main` that touches `site/`; do not set a narrower build watch path.

### Cloudflare settings, set by hand once

| Setting | Value |
|---|---|
| Source | the GitHub repository `fps4/themaestro`, branch `main` |
| Root directory | `site` |
| Build command | `npm ci && npm run build` |
| Build output directory | `dist` (inside the root directory, so `site/dist`) |
| Node version | read from `site/.node-version` (22) |
| Custom domain | themaestro.dev; `www` and plain http are redirected to https://themaestro.dev in Cloudflare |

## What is still to come

The Dutch site, and the pages of the method itself as they are written.
