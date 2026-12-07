import type { Texts } from '../types';

// English. The words follow the repository's README; if one changes, change the other.
const en: Texts = {
  skipToContent: 'Skip to the content',
  meta: {
    siteName: 'The Maestro',
    title: 'The Maestro · Build and run products with agents, under governance.',
    description:
      'The Maestro is a method: an operating model for products that are built and run with agents. Agents draft. People decide at gates. Delivery is proven by evidence.',
  },
  header: {
    navLabel: 'Elsewhere',
  },
  links: {
    repository: { label: 'The method on GitHub', href: 'https://github.com/fps4/themaestro' },
    fieldNotes: { label: 'Field notes', href: 'https://faridgurbanov.com' },
    source: { label: 'Source of this site', href: 'https://github.com/fps4/themaestro/tree/main/site' },
    licences: { label: 'Licences', href: 'https://github.com/fps4/themaestro/blob/main/LICENSE' },
  },
  hero: {
    eyebrow: 'The Maestro · a method, written down in the open',
    headline: 'Build and run products with agents, under governance.',
    proof: [
      'Agents draft.',
      'People decide at gates.',
      'Delivery is proven by evidence.',
    ],
    forTitle: 'Who it is for',
    forText:
      'Architects and engineering leads whose teams let agents do real work on real products, and who need to know why something was built, who allowed it, and whether it worked once it was live.',
    status:
      'As of 2026-12-07 only the structure of the method is published. Its pages arrive one at a time, and each says how much it can be trusted.',
    readOn: 'Read on',
  },
  picture: {
    title: 'How the work fits together',
    intro:
      'One record runs from strategy to incident. It has two halves, building a product and running it, and governance runs through both.',
    buildLabel: 'Build',
    runLabel: 'Run',
    chainLabel: 'From strategy to acceptance',
    strategy: { name: 'Strategy', text: 'Why, as statements that rest on assumptions.' },
    goals: { name: 'Goals', text: 'What the product is for.' },
    useCases: { name: 'Use cases', text: 'An actor reaching a goal.' },
    stories: {
      name: 'Stories',
      text: 'One change, one pull request, with acceptance criteria.',
    },
    evidence: { name: 'Evidence', text: 'Merge, deploy, and the checks after the deploy.' },
    acceptance: { name: 'Acceptance', text: 'A person accepts, or sends back.' },
    decisions: {
      name: 'Decisions',
      text: 'What was chosen, and why.',
      relation: 'A decision is taken under a strategy. Stories follow a decision.',
    },
    incidents: {
      name: 'Incidents and their causes',
      text: 'The run half of the record.',
      relation:
        'Evidence leads to incidents. A cause leads to new stories. A broken assumption starts a new version of the strategy.',
    },
  },
  trust: {
    title: 'How much to trust each part',
    intro:
      'Nothing here is claimed as proven. Each named part carries one label, and where there was doubt the weaker label was taken. This is the same table as in the repository.',
    partHeading: 'Part',
    labelHeading: 'Label',
    rows: [
      {
        part: 'One record from strategy to story, with decisions that stories follow',
        label: 'in trial', kind: 'trial',
      },
      { part: 'Gates that only a person passes', label: 'in trial', kind: 'trial' },
      { part: 'Specialist agents, each with its own identity and limits', label: 'in trial', kind: 'trial' },
      { part: 'Delivery proven by merge and deploy', label: 'in trial', kind: 'trial' },
      { part: 'Standards held in a library and adopted by product', label: 'idea', kind: 'idea' },
      { part: 'The run half: signals, incidents, cause analyses', label: 'idea', kind: 'idea' },
    ],
    labelsTitle: 'What the labels mean',
    labels: [
      {
        name: 'in use',
        means:
          'It has run on a real product since a date the page states. Even then it is the author’s experience, not a measured result.',
      },
      { name: 'in trial', means: 'It is being run now and has not yet been judged.' },
      {
        name: 'idea',
        means: 'It is a position the author holds and has not yet run.',
      },
    ],
    notThisTitle: 'What this is not',
    notThis:
      'The method speaks of running a product with agents. A reader who arrives looking for anomaly detection over telemetry will not find it here.',
  },
  signup: {
    title: 'Hear when a part is added or changed',
    intro: 'Leave your email address and the author writes to you when a part of the method is added or changed. Nothing else.',
    emailLabel: 'Your email address',
    button: 'Keep me posted',
    line: 'Your address is used for that and for nothing else. The author keeps it, in Amazon Web Services in the EU. It is on the list only once you confirm it from the message you are sent, and every message has a link to leave.',
    privacyLink: 'How your address is kept',
  },
  privacy: {
    title: 'Privacy · The Maestro',
    description: 'What happens to an email address left on themaestro.dev: who keeps it, where, for how long, and how to leave.',
    heading: 'Privacy',
    intro: 'This page says what happens to the one thing the site asks for, an email address, and what the site itself does and does not do.',
    sections: [
      {
        heading: 'What the address is used for',
        paragraphs: [
          'Only to tell you when a part of the method is added or changed. Nothing else is sent to it, and no other service keeps a copy.',
        ],
      },
      {
        heading: 'Who keeps it, and where',
        paragraphs: [
          'The author, Farid Gurbanov, keeps it in Amazon SES, in a region in the EU. The form on the first page sends the address to list.themaestro.dev, the author’s own address for the list.',
        ],
      },
      {
        heading: 'How the address gets on the list',
        paragraphs: [
          'Not at once. You are sent one confirmation message, in English, and the address is on the list only when you open the link in it and press the button. The link works for seven days.',
        ],
      },
      {
        heading: 'What else is kept, and for how long',
        paragraphs: [
          'While a confirmation waits, the address is held for at most seven days. If you do not confirm, it is forgotten after that.',
          'To send no more than one confirmation message a day to the same address, a code made from the address is held for at most seven days. It cannot be turned back into the address.',
          'A count of the confirmation messages sent each day is kept for two days. It says nothing about who asked.',
          'The list’s log is kept for 30 days. It holds no address, and a reader is told apart in it only by a short code made from the address.',
          'If a message to an address bounces, or is reported as unwanted, Amazon SES then keeps the address on a do-not-send list, so that it is not written to again. That is a record of the address that stays.',
        ],
      },
      {
        heading: 'How to leave, and to have the address deleted',
        paragraphs: [
          'Every message has a link to leave. It opens a page with one button; pressing it deletes the address from the list and withdraws any confirmation still waiting for it. The list and its table then keep nothing of the address, not even a code made from it. The lines of the list’s log, which hold a short code and never the address, age out within 30 days. A mail program’s own button to unsubscribe does the same.',
          'After you leave, you get nothing more unless someone enters the address again. Then one new confirmation message is sent, as for any new address.',
        ],
      },
      {
        heading: 'On this site',
        paragraphs: [
          'No script runs on the site, no third party sets a cookie on it, and nothing on it is loaded from another host.',
        ],
      },
    ],
  },
  listPages: {
    sent: {
      title: 'A message is on its way · The Maestro',
      description: 'Open the message and follow its link to be put on the list.',
      heading: 'A message is on its way',
      paragraphs: [
        'If the address was understood, you are sent one message. Open it, follow the link and press the button. The address is on the list only after that.',
        'If it does not come within a few minutes, look in your junk folder. An address that is on the list already, or was sent a message in the last day, is not sent another.',
      ],
    },
    invalid: {
      title: 'The address was not understood · The Maestro',
      description: 'The address, or the link you followed, was not understood.',
      heading: 'That was not understood',
      paragraphs: [
        'The address you sent does not look like an email address, or the link you followed is not one this site knows, or it has run out. Nothing was kept.',
        'You can try again from the first page.',
      ],
    },
    confirmed: {
      title: 'You are on the list · The Maestro',
      description: 'The address is on the list.',
      heading: 'You are on the list',
      paragraphs: [
        'You will hear when a part of the method is added or changed, and nothing else. Every message has a link to leave.',
      ],
    },
    left: {
      title: 'You are off the list · The Maestro',
      description: 'The address is removed and gets nothing more.',
      heading: 'You are off the list',
      paragraphs: [
        'The address is removed, and the list and its table keep nothing of it. You get nothing more, unless the address is entered again; then you are sent one new confirmation message.',
      ],
    },
    backLabel: 'Back to the first page',
    privacyLabel: 'How your address is kept',
  },
  footer: {
    licence: 'Pages are licensed CC BY-SA 4.0. The site’s code is MIT.',
    name: '© 2026 Farid Gurbanov. The name “The Maestro” is not licensed.',
  },
};

export default en;
