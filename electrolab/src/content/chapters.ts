import type { ExperimentId } from './experiments';

export type ChapterVisual = 'hero' | 'timeline' | 'components' | 'principle' | 'experiment' | 'applications' | 'limitations';
export type CameraShot = 'hero' | 'wide' | 'detail' | 'leaves' | 'lab' | 'side' | 'intro';

export interface Chapter {
  number: string;
  id: string;
  title: string;
  kicker: string;
  lead: string;
  points: string[];
  visual: ChapterVisual;
  experiments?: ExperimentId[];
  camera: CameraShot;
  vision: 'realistic' | 'charge';
  /** Suggested speaking time in seconds (≈ 8 minutes total). */
  seconds: number;
  notes: string[];
}

export const CHAPTERS: Chapter[] = [
  {
    number: '01',
    id: 'definition',
    title: 'Definition',
    kicker: 'What is an electroscope?',
    lead: 'An electroscope is an instrument that detects electric charge.',
    points: [
      'It shows whether an object is charged — the metal leaves move apart.',
      'When precharged with a known charge, it can help identify whether another charge is positive or negative.',
      'It shows qualitative effects. It does not measure an exact amount of charge.',
    ],
    visual: 'hero',
    camera: 'hero',
    vision: 'realistic',
    seconds: 40,
    notes: [
      'Open by asking: "How can we see something we cannot see?"',
      'Electric charge is invisible — the electroscope turns it into visible movement.',
      'Stress the word "detects": it tells us charge is present, not exactly how much.',
    ],
  },
  {
    number: '02',
    id: 'history',
    title: 'History',
    kicker: 'From a pivoting needle to gold leaf',
    lead: 'Over four centuries, detectors became lighter, more sensitive and more useful.',
    points: [
      'c. 1600 — William Gilbert’s versorium: a pivoting metal needle.',
      '1787 — Abraham Bennet’s gold-leaf electroscope.',
      'Early 1900s — used to detect ionising radiation.',
    ],
    visual: 'timeline',
    camera: 'side',
    vision: 'realistic',
    seconds: 45,
    notes: [
      'Gilbert also coined the word "electric", from the Greek word for amber (ēlektron).',
      'Bennet chose gold because it can be beaten into extremely thin, light leaves.',
      'Click a timeline point to expand it; keep this chapter brief.',
    ],
  },
  {
    number: '03',
    id: 'components',
    title: 'Components & Functions',
    kicker: 'Anatomy of the instrument',
    lead: 'Every part has one job: let charge move where we want it, and stop it everywhere else.',
    points: [
      'Conductors (knob, rod, leaves) let electrons move.',
      'Insulators (stopper, glass) keep the charge from escaping.',
      'Select a part in 3D, or explode the instrument to see how it fits together.',
    ],
    visual: 'components',
    camera: 'wide',
    vision: 'realistic',
    seconds: 60,
    notes: [
      'Use Explode, then click each part. Let the instrument reassemble on its own.',
      'Key idea: conductor path = knob → rod → leaves. The stopper is the insulating "gate".',
    ],
  },
  {
    number: '04',
    id: 'principle',
    title: 'Working Principle',
    kicker: 'Like charges repel',
    lead: 'When both leaves carry the same kind of charge, they push each other apart.',
    points: [
      'Like charges repel; unlike charges attract.',
      'In metals, only electrons move. A positive region is a region missing electrons.',
      'Leaves rise until electric repulsion is balanced by gravity. Wider divergence means more charge on the leaves — qualitatively.',
    ],
    visual: 'principle',
    camera: 'leaves',
    vision: 'charge',
    seconds: 55,
    notes: [
      'Switch between Realistic and Charge Vision here — the signature moment.',
      'Emphasise: protons never move through the metal. Positive = electron deficit.',
      'The symbols are illustrations, not individual particles or measured amounts.',
    ],
  },
  {
    number: '05',
    id: 'contact',
    title: 'Charging by Contact',
    kicker: 'Charge transfers on touch',
    lead: 'Touching the knob with a charged object transfers electrons.',
    points: [
      'Negative rod: electrons move onto the electroscope.',
      'Positive rod: electrons move off the electroscope.',
      'Result: the electroscope keeps the SAME sign as the rod.',
    ],
    visual: 'experiment',
    experiments: ['contact'],
    camera: 'lab',
    vision: 'charge',
    seconds: 55,
    notes: [
      'Run the negative version first, then toggle to positive.',
      'Point out that the leaves open slightly before contact — that is induction.',
    ],
  },
  {
    number: '06',
    id: 'induction',
    title: 'Charging by Induction',
    kicker: 'Charge without contact',
    lead: 'A nearby charge rearranges electrons. Earth lets us make that change permanent.',
    points: [
      'Without grounding: charge separates, net charge stays zero, the effect is temporary.',
      'With grounding: Earth supplies or removes electrons.',
      'Result: the OPPOSITE sign to the inducing rod — if Earth is disconnected first.',
    ],
    visual: 'experiment',
    experiments: ['induction', 'grounding'],
    camera: 'lab',
    vision: 'charge',
    seconds: 75,
    notes: [
      'Show induction without grounding first (temporary), then the grounded sequence.',
      'Use the "Wrong order" branch to show why the rod must stay until Earth is disconnected.',
    ],
  },
  {
    number: '07',
    id: 'sign',
    title: 'Determining the Sign of a Charge',
    kicker: 'A reference charge reveals the unknown',
    lead: 'A precharged electroscope can identify the sign of an unknown charge.',
    points: [
      'Same sign: divergence increases.',
      'Opposite sign: divergence initially decreases.',
      'A neutral electroscope alone cannot tell positive from negative.',
    ],
    visual: 'experiment',
    experiments: ['identify'],
    camera: 'lab',
    vision: 'charge',
    seconds: 55,
    notes: [
      'Approach only — never touch, or you change the reference charge.',
      'A very strong opposite charge can close and then re-open the leaves; we stay in a moderate range.',
      'Offer the Mystery Charge Challenge to a volunteer (key C).',
    ],
  },
  {
    number: '08',
    id: 'discharge',
    title: 'Discharging the Electroscope',
    kicker: 'Returning to neutral',
    lead: 'Connecting a charged electroscope to Earth removes its net charge.',
    points: [
      'Negative electroscope: excess electrons flow to Earth.',
      'Positive electroscope: electrons flow in from Earth.',
      'The leaves fall back to their resting position.',
    ],
    visual: 'experiment',
    experiments: ['discharge'],
    camera: 'lab',
    vision: 'charge',
    seconds: 40,
    notes: ['Touching the knob with a finger does the same job: the human body conducts charge to Earth.'],
  },
  {
    number: '09',
    id: 'applications',
    title: 'Applications',
    kicker: 'Where electroscopes are used',
    lead: 'A simple instrument with a remarkable range of uses.',
    points: [],
    visual: 'applications',
    camera: 'hero',
    vision: 'realistic',
    seconds: 40,
    notes: ['Highlight the historical radiation story: an electroscope helped discover cosmic rays in 1912.'],
  },
  {
    number: '10',
    id: 'limitations',
    title: 'Limitations',
    kicker: 'What it cannot do',
    lead: 'Knowing its limits is part of using any scientific instrument well.',
    points: [],
    visual: 'limitations',
    camera: 'detail',
    vision: 'realistic',
    seconds: 40,
    notes: ['Finish with the conclusion screen (press → on this chapter).'],
  },
];

export const APPLICATIONS = [
  { title: 'Detecting charge', text: 'Quickly shows whether an object is charged.' },
  { title: 'Identifying polarity', text: 'With a known reference charge, reveals whether a charge is positive or negative.' },
  { title: 'Qualitative comparisons', text: 'Under controlled conditions, compares which of two objects is more strongly charged.' },
  { title: 'Educational experiments', text: 'Makes contact, induction and grounding visible in the classroom.' },
  { title: 'Detecting ionising radiation', text: 'Historically: radiation ionises air, so a charged electroscope slowly discharges.' },
];

export const LIMITATIONS = [
  { title: 'Humidity', text: 'Moist air and surface moisture let charge leak away, so the leaves slowly close.' },
  { title: 'Charge leakage', text: 'No insulator is perfect. Charge escapes through the stopper, dust and the air over time.' },
  { title: 'External electric fields', text: 'Nearby charged objects — even clothing or hands — can affect the leaves.' },
  { title: 'Limited accuracy', text: 'Leaf divergence is qualitative. It cannot give a precise amount of charge.' },
  { title: 'Neutral cannot identify sign', text: 'A neutral electroscope opens for both positive and negative charges.' },
];
