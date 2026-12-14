// The site's side of the list (see ../../../list/README.md): the one place that holds the
// address the signup form posts to, and the paths of the four pages the list sends a
// visitor back to. The list holds the same four paths as its own settings (PATH_SENT and
// the others); if one changes there, change it here.
//
// Whether the form is shown at all is `listOpen`, below the address; it is one value, set here only.
//
// The origin of the form's address also stands in the Content-Security-Policy's form-action
// in public/_headers; test/signup.test.mjs fails if the two differ.

/** Where the signup form posts. */
export const listFormAction = 'https://list.themaestro.dev/subscribe';

/**
 * Whether the signup is shown. While it is `false` the first page shows no form and says that
 * the list is not open yet, and the privacy page says the same; the list's four pages are still
 * built. Turn it on, and nothing else, once the list answers at the address above.
 */
export const listOpen = false;

/** The pages the list redirects to, by name: a path inside the site, in the default language. */
export const listPagePaths = {
  sent: '/list/sent',
  invalid: '/list/invalid',
  confirmed: '/list/confirmed',
  left: '/list/left',
} as const;

export type ListPageName = keyof typeof listPagePaths;

export const listPageNames = Object.keys(listPagePaths) as ListPageName[];

/** A path such as `/list/sent` as the parameter of a rest route: `list/sent`. */
export function routeParam(path: string): string {
  return path.replace(/^\/+|\/+$/g, '');
}
