/** Everything a non-developer is likely to change lives in this file. */

export const site = {
  name: 'ARQENFOLD',
  title: 'ARQENFOLD: websites, online shops and digital experiences',
  description:
    'ARQENFOLD is an independent digital agency. We design and build websites, e-commerce and digital experiences, and hand them over ready to run.',
  /** Leave null to hide. Shown in the contact section and footer when set. */
  email: null as string | null,
  /** International format, digits only, e.g. '15551234567'. Leave null to hide. */
  whatsapp: null as string | null,
};

export const nav = [
  { href: '/#work', label: 'Work' },
  { href: '/#services', label: 'Services' },
  { href: '/#process', label: 'Process' },
  { href: '/#questions', label: 'Questions' },
];

export const services = [
  {
    id: 'website',
    name: 'Websites',
    line: 'For businesses whose site has to explain, persuade and get someone to make contact.',
    get: [
      'Structure and page copy worked out before any styling',
      'A visual direction made for you, with no theme underneath',
      'Pages you can edit without calling a developer',
      'Search basics done properly: titles, structure, speed',
    ],
    when: 'People find you, look around, and leave without getting in touch.',
  },
  {
    id: 'shop',
    name: 'E-commerce',
    line: 'For products that deserve better than a grid of identical cards.',
    get: [
      'Product pages that answer the question stopping the sale',
      'Options, bundles and personalisation that make sense on a phone',
      'Checkout through an established payment provider',
      'An order view your team will actually want to use',
    ],
    when: 'You sell well in person or in messages, and the shop is lagging behind.',
  },
  {
    id: 'experience',
    name: 'Digital experiences',
    line: 'For launches, exhibitions, tools and ideas that a normal page can’t carry.',
    get: [
      'A concept and a working prototype early, while it is cheap to change',
      'Interaction and motion designed together with the content',
      'Configurators, explorable stories and playful tools',
      'Versions for touch, keyboard and reduced motion',
    ],
    when: 'You want people to do something with the idea, and reading about it won’t do.',
  },
];

export const process = [
  {
    name: 'Read',
    text: 'We start with your business: who buys, what they ask first, and where the current site loses them.',
    out: 'You get a one-page brief in plain language.',
  },
  {
    name: 'Shape',
    text: 'Order comes before decoration. We settle the pages, the argument each one makes, and one clear visual direction.',
    out: 'You get a structure and a direction to approve.',
  },
  {
    name: 'Build',
    text: 'The design is finished in the browser, on real screens, with your real words in it.',
    out: 'You get a private link that improves as we go.',
  },
  {
    name: 'Hand over',
    text: 'We test it on phones and keyboards, fix what we find, launch it, and show you how to run it.',
    out: 'You get the site, the source code and a guide.',
  },
];

export const questions = [
  {
    q: 'What does a project cost?',
    a: 'It depends on how much there is to design and build, so we quote each project once we have read your brief. If you have a budget in mind, say so. It helps us suggest the version that fits it.',
  },
  {
    q: 'How long will it take?',
    a: 'We give you a schedule with the quote. The thing that most often moves it is content, so we sort out words and photographs at the start.',
  },
  {
    q: 'I already have a website. Can you improve it?',
    a: 'Often, yes. Send us the address and tell us what isn’t working. If fixing it makes more sense than replacing it, we’ll say so.',
  },
  {
    q: 'What do you need from me to begin?',
    a: 'A few sentences about your business and what you want the site to do. A logo, photographs and existing text are useful, but you don’t need to have them ready.',
  },
  {
    q: 'Will I be able to update it myself?',
    a: 'Yes. Tell us what changes often, such as prices, products or opening hours, and we’ll build those parts so you can edit them.',
  },
];
