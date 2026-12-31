/**
 * What a brand-new workspace contains. This repository is public, so nothing
 * confidential belongs here: no clients, deals, amounts, savings or goals. Those
 * arrive through a private starter file (a normal backup), see private/README.md.
 */
import { emptyData, make, type Data } from '@/domain/schema';

const SITES: [string, string, string][] = [
  ['AUREX DIGITAL', 'https://aurex-diigital.netlify.app/', 'aurex-digital'],
  ['The Next Move by Heba', 'https://the-next-move-by-heba.netlify.app/', 'the-next-move'],
  ['Ya7kayti', 'https://ya7kayti.netlify.app/', 'ya7kayti'],
  ['COZY LIFE', 'https://nexorawebsites.github.io/COZY-LIFE/', 'cozy-life'],
  ['THE BEAUTY DROP', 'https://nexorawebsites.github.io/THE-BEAUTY-DROP/', 'the-beauty-drop'],
  ['Nexora', 'https://nexorawebsites.github.io/Nexora-/', 'nexora'],
  ['Berberine', 'https://nexorawebsites.github.io/berberine/', 'berberine'],
  ['Apple Cider Vinegar', 'https://nexorawebsites.github.io/APPLE-CIDER-VINEGAR/', 'apple-cider-vinegar'],
  ['Verdanza', 'https://nexorawebsites.github.io/verdanzaa/', 'verdanza'],
  ['Demoizelle', 'https://nexorawebsites.github.io/DEMOIZELLE/', 'demoizelle'],
];

const PROPOSAL: [string, string][] = [
  ['Project scope', 'AUREX DIGITAL will design and build [describe the website] for [client].'],
  ['Deliverables', '- [Page or feature]\n- [Page or feature]\n- [Page or feature]'],
  ['Timeline', 'Work starts once the deposit and required content are received. Estimated delivery: [number] working days.'],
  ['Payment schedule', '- Deposit: [amount], due before work starts\n- Final payment: [amount], due before launch'],
  ['Revisions', 'Includes [number] rounds of revisions. Further rounds are quoted separately.'],
  ['Hosting and domain', '[State who registers, owns and pays for the domain and hosting.]'],
  ['Maintenance', '[State whether maintenance is included, for how long, and what it covers.]'],
  ['Ownership and handover', '[State what is handed over and when, including access credentials and source files.]'],
  ['Exclusions', '- [Anything not included, such as copywriting, photography or paid advertising]'],
];
const AGREEMENT: [string, string][] = [
  ['Parties', 'This agreement is between AUREX DIGITAL and [client legal name].'],
  ...PROPOSAL,
  ['Client approval', 'By signing below, both parties confirm that they have read and agree to the terms above.'],
];
const sections = (xs: [string, string][]) => xs.map(([heading, body], i) => ({ id: `s${i + 1}`, heading, body }));

export function publicSeed(): Data {
  const d = emptyData();
  d.settings = [make('settings', { id: 'app', website: SITES[0][1] })];
  d.portfolio = SITES.map(([name, url, slug]) => make('portfolio', {
    id: `por_${slug}`, name, url, thumbnail: `portfolio/${slug}.jpg`, upworkProfile: 'Published' as const,
    ...(slug === 'aurex-digital' ? { kind: 'Own brand' as const } : {}),
  }));
  d.documents = [
    make('documents', { id: 'doc_tpl_proposal', kind: 'Proposal', title: 'Website proposal', isTemplate: true, sections: sections(PROPOSAL) }),
    make('documents', { id: 'doc_tpl_agreement', kind: 'Agreement', title: 'Website agreement', isTemplate: true, sections: sections(AGREEMENT) }),
  ];
  return d;
}
