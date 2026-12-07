// The site's side of the list (see ../../../list/README.md): the one place that holds the
// address the signup form posts to, and the paths of the four pages the list sends a
// visitor back to. The list holds the same four paths as its own settings (PATH_SENT and
// the others); if one changes there, change it here.
//
// The origin of the form's address also stands in the Content-Security-Policy's form-action
// in public/_headers; test/signup.test.mjs fails if the two differ.

/** Where the signup form posts. */
export const listFormAction = 'https://list.themaestro.dev/subscribe';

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
