// The shape of one language's texts. Every sentence a visitor reads, the labels of the
// picture, the page's title and its description included, is a field of this shape.
// A language is added as one file in ./texts/ named by its code, plus one line in
// languages.json. No layout, component or page is edited.

/** One card of the picture: its small label, its name, one sentence and its gate. */
export interface Card {
  /** The small label above the name, set in capitals by the stylesheet. */
  label: string;
  name: string;
  text: string;
  /** The line at the foot: the gate the thing passes, or what follows it. */
  gate: string;
}

export interface ListPageTexts {
  /** The page's title in the browser. */
  title: string;
  description: string;
  heading: string;
  paragraphs: string[];
}

export interface Texts {
  /** Read by screen readers and shown on focus; the first thing in the page. */
  skipToContent: string;
  meta: {
    siteName: string;
    title: string;
    description: string;
  };
  header: {
    navLabel: string;
    /** The links to sections of the first page; each is shown only where its section exists. */
    how: string;
    picture: string;
    stands: string;
    open: string;
  };
  links: {
    repository: { label: string; href: string };
    fieldNotes: { label: string; href: string };
    licences: { label: string; href: string };
    /** The label of the footer's link to the privacy page. */
    privacy: string;
  };
  hero: {
    /** The label line above the headline, set in capitals by the stylesheet. */
    eyebrow: string;
    headline: string;
    /** The paragraph that says what The Maestro is. */
    lead: string;
    /** The line under it, one entry per sentence. */
    proof: string[];
    /** The line that says the page describes where it is going, ending in a link to the section on where it stands. */
    state: string;
    stateLink: string;
  };
  /** The four roles, each a card, and who answers for what. */
  how: {
    title: string;
    intro: string;
    roles: Card[];
    answers: { title: string; statements: string[] };
    /** What of the promise holds today. */
    today: string;
  };
  picture: {
    title: string;
    intro: string;
    /** The label of the row of the build half, then its cards in order; the last one is drawn dark. */
    buildLabel: string;
    build: Card[];
    runLabel: string;
    run: Card[];
    governance: { title: string; statements: string[] };
    /** The sentence about decisions under the picture, in three parts so that the term can be set bold. */
    decisions: { before: string; term: string; after: string };
  };
  /** Who it is for and where it starts, as paragraphs. */
  who: { title: string; paragraphs: string[] };
  /** Ownership, entry and exit, each a card, and the note on shared parts. */
  yours: { title: string; intro: string; points: Card[]; note: string };
  open: {
    title: string;
    text: string;
    /** The link after it, to the licence. */
    link: string;
  };
  /** What runs today and what is not there yet, as two short lists, with a link to the labels in the repository. */
  stands: {
    title: string;
    /** The date-stamped line on who uses it. */
    intro: string;
    todayTitle: string;
    today: string[];
    notYetTitle: string;
    notYet: string[];
    /** The sentence before the link to the repository's table of labels, the link's text and its address. */
    more: string;
    moreLink: string;
    moreHref: string;
    notThisTitle: string;
    notThis: string;
  };
  signup: {
    /** The name of the signup for assistive technology; not drawn. */
    title: string;
    /** The visible label of the address field. */
    emailLabel: string;
    /** The example inside the empty field. */
    placeholder: string;
    button: string;
    /** The line under the form: what is done with the address, who keeps it, how to leave. */
    line: string;
    /** The link after that line to the privacy page. */
    privacyLink: string;
    /** Shown in place of the form while the list is not open (`listOpen` in src/lib/list.ts). */
    closed: string;
  };
  /** The page at /privacy, under the language's prefix. */
  privacy: {
    title: string;
    description: string;
    heading: string;
    /** The first line while the list is not open (`listOpen` in src/lib/list.ts); not shown once it is. */
    notOpen: string;
    intro: string;
    sections: { heading: string; paragraphs: string[] }[];
  };
  /** The four pages the list redirects to, by the name the list uses for each. */
  listPages: {
    sent: ListPageTexts;
    invalid: ListPageTexts;
    confirmed: ListPageTexts;
    left: ListPageTexts;
    /** The link on each of them back to the first page's signup. */
    backLabel: string;
    /** The link on each of them to the privacy page. */
    privacyLabel: string;
  };
  footer: {
    licence: string;
    name: string;
    /** The name of the footer's links, for assistive technology. */
    navLabel: string;
  };
}
