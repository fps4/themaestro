import { defineConfig } from 'astro/config';

// Static output only: plain HTML and one stylesheet, no script on the page.
export default defineConfig({
  site: 'https://themaestro.dev',
  output: 'static',
  trailingSlash: 'always',
  build: {
    format: 'directory',
    // A stylesheet file of its own, so that the page needs no inline style and the
    // Content-Security-Policy in public/_headers can forbid it.
    inlineStylesheets: 'never',
  },
  devToolbar: { enabled: false },
});
