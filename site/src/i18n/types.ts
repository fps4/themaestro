// The shape of one language's texts. Every sentence a visitor reads, the labels of the
// picture, the page's title and its description included, is a field of this shape.
// A language is added as one file in ./texts/ named by its code, plus one line in
// languages.json. No layout, component or page is edited.

export interface Node {
  name: string;
  text: string;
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
    text: string;
  };
  footer: {
    licence: string;
    name: string;
  };
}
