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
    navLabel: 'Site',
    picture: 'The picture',
    trust: 'How much to trust',
    open: 'What is open',
  },
  links: {
    repository: { label: 'GitHub', href: 'https://github.com/fps4/themaestro' },
    fieldNotes: { label: 'Field notes', href: 'https://faridgurbanov.com' },
    licences: { label: 'Licences', href: 'https://github.com/fps4/themaestro/blob/main/LICENSE' },
    privacy: 'Privacy',
  },
  hero: {
    eyebrow: 'An open method for agentic product development',
    headline: 'Build and run products with agents, under governance.',
    lead: 'The Maestro is an operating model for teams that let agents do real work on real products: one record from strategy to incident, where agents do the work, people hold the decisions, and evidence says what is true.',
    proof: [
      'Agents draft.',
      'People decide at gates.',
      'Delivery is proven by evidence.',
    ],
  },
  picture: {
    title: 'The picture',
    intro:
      'Building and running are one record. Every piece of work traces up to why it exists and down to the deploy that proves it, and what goes wrong in production comes back as work.',
    buildLabel: 'Build',
    build: [
      {
        label: 'Why',
        name: 'Strategy',
        text: 'Statements that may be wrong, each resting on named assumptions.',
        gate: 'Gate: adoption',
      },
      {
        label: 'For whom',
        name: 'Goal',
        text: 'What a person wants from the product, climbing stage by stage.',
        gate: 'Gate: stage review',
      },
      {
        label: 'What',
        name: 'Use case',
        text: 'An actor reaching the goal: main scenario, extensions, how we will know.',
        gate: 'Gate: review',
      },
      {
        label: 'One change',
        name: 'Story',
        text: 'One slice with checkable acceptance criteria, drafted by an agent.',
        gate: 'Gate: approval',
      },
      {
        label: 'One story',
        name: 'Pull request',
        text: 'Names the story it implements. Built and reviewed by specialists.',
        gate: 'Gate: merge',
      },
      {
        label: 'Evidence',
        name: 'Deploy',
        text: 'The merge and the deploy move the story. Nobody sets a status.',
        gate: 'Then: accepted by users',
      },
    ],
    runLabel: 'Run',
    run: [
      {
        label: 'What is seen',
        name: 'Signal',
        text: 'What the running product reports: an outage, an alarm, a failed check.',
        gate: 'Severity sets who must act',
      },
      {
        label: 'What broke',
        name: 'Incident',
        text: 'One item, one owner, one timeline. Agents work it under the same rules as a build.',
        gate: 'Gate: all-clear',
      },
      {
        label: 'Why',
        name: 'Cause analysis',
        text: 'Blameless: the timeline, the contributing factors, the actions owed.',
        gate: 'Gate: review',
      },
      {
        label: 'Back to build',
        name: 'Follow-up story',
        text: 'Each action becomes a story or a bug, and is counted until it is deployed.',
        gate: 'Gate: approval',
      },
    ],
    governance: {
      title: 'Governance runs through both',
      statements: [
        'Only a person passes a gate',
        'Agents and people act under separate identities',
        'A decision is versioned, never edited',
        'Standards are checked, not assumed',
      ],
    },
    decisions: {
      before: 'Beside both chains: a ',
      term: 'decision',
      after: ' records a choice that shapes what is built or how it is run, and work follows it.',
    },
  },
  open: {
    title: 'What is open',
    text: 'The method is open: its model, principles, practices, templates and example are written in the repository as they are published, under open licences. The software that runs it is not published here.',
    link: 'How to use and share it',
  },
  trust: {
    title: 'How much to trust each part',
    intro:
      'Nothing here is claimed as proven. Each named part carries one label, and where there was doubt the weaker label was taken. This is the same table as in the repository.',
    status:
      'As of 2026-12-07 only the structure of the method is published. Its pages arrive one at a time, and each says how much it can be trusted.',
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
        kind: 'use',
      },
      { name: 'in trial', means: 'It is being run now and has not yet been judged.', kind: 'trial' },
      {
        name: 'idea',
        means: 'It is a position the author holds and has not yet run.',
        kind: 'idea',
      },
    ],
    notThisTitle: 'What this is not',
    notThis:
      'The method speaks of running a product with agents. A reader who arrives looking for anomaly detection over telemetry will not find it here.',
  },
  signup: {
    title: 'Hear when a part is added or changed',
    emailLabel: 'Email address',
    placeholder: 'you@example.com',
    button: 'Keep me posted',
    line: 'One email when a part of the method is added or changed, nothing else. Your address is used only for this list. The author keeps it, in Amazon Web Services in the EU. It is on the list only once you confirm it from the message you are sent, and every message has a link to leave.',
    privacyLink: 'How your address is kept',
    closed: 'The list for news of the method is not open yet. Nothing is collected here.',
  },
  privacy: {
    title: 'Privacy · The Maestro',
    description: 'What happens to an email address left on themaestro.dev: who keeps it, where, for how long, and how to leave.',
    heading: 'Privacy',
    notOpen: 'The list for news of the method is not open yet, and no address is collected on this site. What follows says what will happen to an address once it is.',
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
    navLabel: 'More',
  },
};

export default en;
