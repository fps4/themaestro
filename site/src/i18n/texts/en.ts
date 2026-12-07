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
    title: 'Follow the method',
    text: 'There is no signup yet. Until there is, the field notes are where new pages are told.',
  },
  footer: {
    licence: 'Pages are licensed CC BY-SA 4.0. The site’s code is MIT.',
    name: '© 2026 Farid Gurbanov. The name “The Maestro” is not licensed.',
  },
};

export default en;
