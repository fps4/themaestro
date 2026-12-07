import config from './languages.json';
import type { Texts } from './types';

export interface Language {
  code: string;
  /** The language's own name for itself, as a visitor would look for it. */
  name: string;
}

/** The one list of languages. The default language is served at `/`, any other under `/<code>/`. */
export const languages: Language[] = config.languages;
export const defaultLanguage: string = config.default;

if (!languages.some((l) => l.code === defaultLanguage)) {
  throw new Error(`languages.json: the default language "${defaultLanguage}" is not in the list`);
}

// One texts file per language, found by its name, so adding a language adds a file and
// not a line of code.
const files = import.meta.glob<{ default: Texts }>('./texts/*.ts', { eager: true });

export function getTexts(code: string): Texts {
  const file = files[`./texts/${code}.ts`];
  if (!file) {
    throw new Error(`No texts for language "${code}": add src/i18n/texts/${code}.ts`);
  }
  return file.default;
}

/** The other languages: those that are built under a prefix. */
export const otherLanguages: Language[] = languages.filter((l) => l.code !== defaultLanguage);

/**
 * The address of a page in a language, for a path inside the site such as `/` or `/model/`.
 * Every link between pages of this site goes through here, so that no link has to be
 * rewritten when a language is added.
 */
export function pageHref(code: string, path: string = '/'): string {
  if (!path.startsWith('/')) throw new Error(`pageHref: "${path}" is not a path inside the site`);
  return code === defaultLanguage ? path : `/${code}${path}`;
}

/** The address a language's page is built at, with the site's origin. */
export function pageUrl(code: string, path: string, site: URL | string): URL {
  return new URL(pageHref(code, path), site);
}
