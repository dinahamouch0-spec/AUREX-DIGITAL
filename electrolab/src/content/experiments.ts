import { CONTACT_CHARGE } from '../physics/engine';
import type { Polarity, SimAction } from '../physics/types';

export type ExperimentId = 'contact' | 'induction' | 'grounding' | 'identify' | 'discharge';

export interface GuidedStep {
  title: string;
  text: string;
  /** Actions applied on top of the previous step's state. */
  actions: SimAction[];
  /** Optional short label for the rod shown in the scene (e.g. "Rod A"). */
  rodLabel?: string;
  /** Mark this step as the result / conclusion moment. */
  result?: boolean;
}

export interface Experiment {
  id: ExperimentId;
  title: string;
  subtitle: string;
  /** What the polarity toggle means for this experiment. */
  variantLabel: string;
  steps: (p: Polarity) => GuidedStep[];
  /** Alternative branch (e.g. the wrong grounding order). */
  altSteps?: (p: Polarity) => GuidedStep[];
  altLabel?: string;
  conclusion: (p: Polarity) => string;
}

const other = (p: Polarity): Polarity => (p === 'positive' ? 'negative' : 'positive');
const word = (p: Polarity) => p;

export const EXPERIMENTS: Experiment[] = [
  {
    id: 'contact',
    title: 'Charging by Contact',
    subtitle: 'Touch the knob with a charged rod',
    variantLabel: 'Rod',
    steps: (p) => [
      {
        title: 'A neutral electroscope',
        text: 'The metal parts contain equal amounts of positive and negative charge. With nothing charged nearby, the leaves hang close together.',
        actions: [{ type: 'reset' }],
      },
      {
        title: `Bring the ${word(p)} rod close`,
        text:
          p === 'negative'
            ? 'Even before contact, the negative rod repels free electrons down toward the leaves. The leaves begin to open.'
            : 'Even before contact, the positive rod attracts free electrons up toward the knob. The leaves are left with an electron deficit and begin to open.',
        actions: [{ type: 'selectRod', polarity: p }, { type: 'setProximity', value: 0.7 }],
      },
      {
        title: 'Touch the knob',
        text:
          p === 'negative'
            ? 'At contact, excess electrons transfer from the negative rod onto the electroscope.'
            : 'At contact, electrons transfer from the electroscope onto the positive rod. The electroscope is left with fewer electrons than protons.',
        actions: [{ type: 'touch' }],
      },
      {
        title: 'Remove the rod',
        text: `The electroscope keeps a net ${word(p)} charge, spread over the knob, rod and leaves. Like charges on the two leaves repel, so they stay apart.`,
        actions: [{ type: 'removeRod' }],
        result: true,
      },
    ],
    conclusion: (p) =>
      `Charging by contact gives the electroscope a charge of the SAME sign as the charging object. Here: ${word(p)}.`,
  },
  {
    id: 'induction',
    title: 'Induction without Grounding',
    subtitle: 'Approach without touching',
    variantLabel: 'Rod',
    steps: (p) => [
      {
        title: 'A neutral electroscope',
        text: 'Equal positive and negative charge. The leaves hang together.',
        actions: [{ type: 'reset' }],
      },
      {
        title: `Approach with a ${word(p)} rod`,
        text:
          p === 'negative'
            ? 'The negative rod repels free electrons away from the knob toward the leaves. The knob becomes relatively positive; the leaves relatively negative.'
            : 'The positive rod attracts free electrons toward the knob. The knob becomes relatively negative; the leaves relatively positive.',
        actions: [{ type: 'selectRod', polarity: p }, { type: 'setProximity', value: 0.5 }],
      },
      {
        title: 'Move it closer',
        text: 'A stronger influence moves more electrons, so the leaves spread further. No charge has entered or left: the electroscope is still neutral overall.',
        actions: [{ type: 'setProximity', value: 1 }],
      },
      {
        title: 'Take the rod away',
        text: 'The electrons return to their original even distribution, and the leaves fall back together.',
        actions: [{ type: 'removeRod' }],
        result: true,
      },
    ],
    conclusion: () =>
      'Induction only SEPARATES charge inside the electroscope. Its net charge stays zero, and the effect disappears when the rod is removed.',
  },
  {
    id: 'grounding',
    title: 'Charging by Induction (Grounded)',
    subtitle: 'Use Earth to leave a permanent charge',
    variantLabel: 'Inducing rod',
    steps: (p) => [
      {
        title: '1 · Start neutral',
        text: 'A neutral electroscope with its leaves together.',
        actions: [{ type: 'reset' }],
      },
      {
        title: '2 · Approach without touching',
        text:
          p === 'negative'
            ? 'The negative rod pushes electrons toward the leaves. The leaves open.'
            : 'The positive rod pulls electrons toward the knob. The leaves open.',
        actions: [{ type: 'selectRod', polarity: p }, { type: 'setProximity', value: 1 }],
      },
      {
        title: '3 · Connect to Earth',
        text:
          p === 'negative'
            ? 'Earth gives the repelled electrons somewhere to go: they flow from the electroscope into the ground. The leaves collapse.'
            : 'Earth supplies electrons, which are attracted up into the electroscope. The leaves collapse.',
        actions: [{ type: 'connectGround' }],
      },
      {
        title: '4 · Disconnect Earth — rod stays',
        text: `With the rod still nearby, break the Earth connection. The electroscope is now isolated with a net ${word(other(p))} charge held on the knob.`,
        actions: [{ type: 'disconnectGround' }],
      },
      {
        title: '5 · Remove the rod',
        text: `The trapped ${word(other(p))} charge spreads out over the knob, rod and leaves. The leaves diverge again — this time permanently.`,
        actions: [{ type: 'removeRod' }],
        result: true,
      },
    ],
    altLabel: 'Wrong order',
    altSteps: (p) => [
      { title: '1 · Start neutral', text: 'A neutral electroscope.', actions: [{ type: 'reset' }] },
      {
        title: '2 · Approach and connect Earth',
        text: 'Rod near, Earth connected: electrons have moved between the electroscope and the ground.',
        actions: [{ type: 'selectRod', polarity: p }, { type: 'setProximity', value: 1 }, { type: 'connectGround' }],
      },
      {
        title: '3 · Remove the rod FIRST (mistake)',
        text:
          p === 'negative'
            ? 'Without the rod pushing them away, electrons flow back up from Earth. The electroscope returns to neutral.'
            : 'Without the rod attracting them, the extra electrons flow back down to Earth. The electroscope returns to neutral.',
        actions: [{ type: 'removeRod' }],
      },
      {
        title: '4 · Disconnect Earth',
        text: 'Too late — nothing is trapped. The leaves stay closed. The Earth connection must be broken while the rod is still nearby.',
        actions: [{ type: 'disconnectGround' }],
        result: true,
      },
    ],
    conclusion: (p) =>
      `Charging by induction gives the OPPOSITE sign to the inducing rod. A ${word(p)} rod leaves the electroscope ${word(other(p))}. Order matters: disconnect Earth before removing the rod.`,
  },
  {
    id: 'identify',
    title: 'Determining the Sign of a Charge',
    subtitle: 'Use a precharged electroscope as a reference',
    variantLabel: 'Known charge',
    steps: (p) => [
      {
        title: 'Start with a KNOWN charge',
        text: `The electroscope has been charged ${word(p)} by contact, so we know its sign. Its leaves are already apart.`,
        actions: [{ type: 'preset', netCharge: (p === 'positive' ? 1 : -1) * CONTACT_CHARGE }],
      },
      {
        title: 'Approach Rod A (do not touch)',
        text: `Divergence INCREASES. More ${word(p)} charge is pushed onto the leaves, so Rod A carries the SAME sign: ${word(p)}.`,
        actions: [{ type: 'selectRod', polarity: p }, { type: 'setProximity', value: 0.8 }],
        rodLabel: 'Rod A',
      },
      {
        title: 'Remove Rod A',
        text: 'The leaves return to their starting divergence. The stored charge was not changed.',
        actions: [{ type: 'removeRod' }],
      },
      {
        title: 'Approach Rod B (do not touch)',
        text: `Divergence DECREASES. Rod B draws charge away from the leaves, so it carries the OPPOSITE sign: ${word(other(p))}. Within this moderate range the leaves partly close — they do not necessarily close completely.`,
        actions: [{ type: 'selectRod', polarity: other(p) }, { type: 'setProximity', value: 0.8 }],
        rodLabel: 'Rod B',
        result: true,
      },
    ],
    conclusion: () =>
      'Same sign → leaves spread further. Opposite sign → leaves initially close a little. Only a precharged electroscope can identify a sign: a neutral one opens for either polarity.',
  },
  {
    id: 'discharge',
    title: 'Discharging the Electroscope',
    subtitle: 'Connect a charged electroscope to Earth',
    variantLabel: 'Stored charge',
    steps: (p) => [
      {
        title: `A ${word(p)}ly charged electroscope`,
        text:
          p === 'negative'
            ? 'It carries excess electrons. No charged object is nearby. The leaves are apart.'
            : 'It has an electron deficit. No charged object is nearby. The leaves are apart.',
        actions: [{ type: 'preset', netCharge: (p === 'positive' ? 1 : -1) * CONTACT_CHARGE }],
      },
      {
        title: 'Connect to Earth',
        text:
          p === 'negative'
            ? 'The excess electrons flow from the electroscope into the Earth.'
            : 'Electrons flow from the Earth into the electroscope and fill the deficit.',
        actions: [{ type: 'connectGround' }],
      },
      {
        title: 'Neutral again',
        text: 'The electroscope is neutral. The leaves have returned to their resting position. Disconnecting Earth changes nothing now.',
        actions: [{ type: 'disconnectGround' }],
        result: true,
      },
    ],
    conclusion: (p) =>
      p === 'negative'
        ? 'Earth is a huge reservoir of charge. A negative electroscope loses its excess electrons to Earth and becomes neutral.'
        : 'Earth is a huge reservoir of charge. A positive electroscope gains electrons from Earth and becomes neutral.',
  },
];

export const EXPERIMENT_BY_ID = Object.fromEntries(EXPERIMENTS.map((e) => [e.id, e])) as Record<ExperimentId, Experiment>;
