// The shape of one language's texts. Every sentence a visitor reads, the labels of the
// picture, the page's title and its description included, is a field of this shape.
// A language is added as one file in ./texts/ named by its code, plus one line in
// languages.json. No layout, component or page is edited.

export interface Node {
  name: string;
  text: string;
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
  };
  links: {
    repository: { label: string; href: string };
    fieldNotes: { label: string; href: string };
    source: { label: string; href: string };
    licences: { label: string; href: string };
  };
  hero: {
    eyebrow: string;
    headline: string;
    /** The line under the headline, one entry per sentence. */
    proof: string[];
    forTitle: string;
    forText: string;
    status: string;
    readOn: string;
  };
  picture: {
    title: string;
    intro: string;
    buildLabel: string;
    runLabel: string;
    chainLabel: string;
    strategy: Node;
    goals: Node;
    useCases: Node;
    stories: Node;
    evidence: Node;
    acceptance: Node;
    decisions: Node & { relation: string };
    incidents: Node & { relation: string };
  };
  trust: {
    title: string;
    intro: string;
    partHeading: string;
    labelHeading: string;
    /** `kind` picks the colour of the label, whatever the language it is written in. */
    rows: { part: string; label: string; kind: 'use' | 'trial' | 'idea' }[];
    labelsTitle: string;
    labels: { name: string; means: string }[];
    notThisTitle: string;
    notThis: string;
  };
  signup: {
    title: string;
    /** What the signup is for, above the form. */
    intro: string;
    /** The visible label of the address field. */
    emailLabel: string;
    button: string;
    /** The line under the form: what is done with the address, who keeps it, how to leave. */
    line: string;
    /** The link after that line to the privacy page. */
    privacyLink: string;
  };
  /** The page at /privacy, under the language's prefix. */
  privacy: {
    title: string;
    description: string;
    heading: string;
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
  };
}
