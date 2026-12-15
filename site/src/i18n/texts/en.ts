import type { Texts } from '../types';

// English. The words follow the repository's README; if one changes, change the other.
const en: Texts = {
  skipToContent: 'Skip to the content',
  meta: {
    siteName: 'The Maestro',
    title: 'The Maestro · From idea to live. Compliant by design. Yours to keep.',
    description:
      'The Maestro is one place where a product owner decides what is built, an expert answers for how, and agents build and run it under the standards in force. People decide. Agents build. One record shows both.',
  },
  header: {
    navLabel: 'Site',
    how: 'How it works',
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
    eyebrow: 'For organisations that need software of their own and have few engineers',
    headline: 'From idea to live. Compliant by design. Yours to keep.',
    lead: 'Nobody has to understand an engine to drive a car. To have software of its own, an organisation still has to understand how software is made. The Maestro is one place where a product owner decides what is built, an expert answers for how, and agents build and run it under the standards in force. The organisation owns what comes out.',
    proof: [
      'People decide.',
      'Agents build.',
      'One record shows both.',
    ],
    state: 'This page says where The Maestro is going. What runs today and what is still an idea is in the table further down:',
    stateLink: 'how much to trust each part',
  },
  how: {
    title: 'How it works',
    intro: 'Four roles, and each answers for one thing. None of them has to do another’s work.',
    roles: [
      {
        label: 'Decides',
        name: 'The owner',
        text: 'Knows the work the product is for. Says what is wanted, and approves each requirement in plain language before anything is built.',
        gate: 'Answers for: what is built',
      },
      {
        label: 'Guides',
        name: 'The expert',
        text: 'An architect or engineer who knows the field. Reviews the design and the choices that are hard to undo. The organisation’s own, or one from outside.',
        gate: 'Answers for: how it is built',
      },
      {
        label: 'Build and run',
        name: 'Agents',
        text: 'Write the stories, the code, the reviews and the analyses, each under an identity of its own, and only inside what a person approved.',
        gate: 'Held to: the approved story and the rules',
      },
      {
        label: 'Holds',
        name: 'The platform',
        text: 'Keeps the controls a change must pass, and one record of who approved what, which rule it was held to and what went live.',
        gate: 'Answers for: the controls and the record',
      },
    ],
    answers: {
      title: 'Who answers for what',
      statements: [
        'The platform answers for the build: every change that goes live has passed the controls for the standards in force, and the record shows it',
        'The organisation answers for the use: which standards apply to its product, and what it asks for',
      ],
    },
    today: 'That is the promise it is built towards. Today the record shows who approved each change and which story it traces to. A control that checks a standard on every change is still an idea: the library lists rules and does not enforce them.',
  },
  picture: {
    title: 'The picture',
    intro:
      'One record holds it together, for building and for running. Every piece of work traces up to why it exists and down to the deploy that proves it, and what goes wrong in production comes back as work.',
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
  who: {
    title: 'Who it is for, and where it starts',
    paragraphs: [
      'Organisations that need software of their own and have little engineering capacity: a product owner who knows the work, with an expert beside them. It also fits a team of engineers that already builds with agents and has to account for every change.',
      'It starts in care. Care organisations are short of people, their software handles some of the most sensitive data there is, and the rules they are under keep growing. That is where speed and control pull hardest against each other.',
      'Nobody in care has been asked yet. Care is a choice of where to look first, not a market that has answered.',
    ],
  },
  yours: {
    title: 'Yours to keep',
    intro: 'What is built belongs to the organisation that asked for it, and it can leave with it.',
    points: [
      {
        label: 'Ownership',
        name: 'Yours',
        text: 'The repository, the code and the record of every decision are the organisation’s own, written in ordinary, widely used technology.',
        gate: 'By contract',
      },
      {
        label: 'Easy in',
        name: 'Start small',
        text: 'Begin with one product and one owner. The organisation’s own architect can be the expert, or one is found for it.',
        gate: 'No team to hire first',
      },
      {
        label: 'Easy out',
        name: 'Leave with everything',
        text: 'Stop, and the product, its repository and its record stay with the organisation. Any engineer can take it from there.',
        gate: 'Nothing held back',
      },
    ],
    note: 'Parts that experts publish for others to build on are an idea. What a licence for such a part says, and who answers when one fails, is still to be set.',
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
      'As of 2026-12-15 the author uses it every day on products of the author’s own, as the only owner and the only expert. There is no customer and no second organisation. Of the method, only the structure is published; its pages arrive one at a time, and each says how much it can be trusted.',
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
      { part: 'A change merged by rule when it traces to a story a person approved', label: 'in trial', kind: 'trial' },
      { part: 'Standards held in a library and adopted by product', label: 'idea', kind: 'idea' },
      { part: 'The run half: signals, incidents, cause analyses', label: 'idea', kind: 'idea' },
      { part: 'A seat for a product owner who has never worked with code', label: 'idea', kind: 'idea' },
      { part: 'Experts from outside the organisation', label: 'idea', kind: 'idea' },
      { part: 'Controls that check a standard on every change', label: 'idea', kind: 'idea' },
      { part: 'Parts that experts publish and others build on', label: 'idea', kind: 'idea' },
      { part: 'Leaving with the product, its repository and its record', label: 'idea', kind: 'idea' },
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
      'The method speaks of running a product with agents. A reader who arrives looking for anomaly detection over telemetry will not find it here. And what it says about a law or a standard is a reading, not legal advice: which rules apply to a product stays the organisation’s to decide.',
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
