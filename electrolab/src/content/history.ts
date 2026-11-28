export interface HistoryEvent {
  year: string;
  title: string;
  person: string;
  text: string;
  key?: boolean;
}

export const HISTORY: HistoryEvent[] = [
  {
    year: 'c. 600 BCE',
    title: 'Rubbed amber',
    person: 'Ancient Greece',
    text: 'Ancient Greek writers described how rubbed amber attracts light objects such as straw — one of the earliest records of static electricity.',
  },
  {
    year: 'c. 1600',
    title: 'The versorium',
    person: 'William Gilbert',
    text: 'English physician William Gilbert built the versorium: a light metal needle balanced on a pivot. It turned toward nearby charged objects, making it the first instrument for detecting electric charge.',
    key: true,
  },
  {
    year: '1787',
    title: 'The gold-leaf electroscope',
    person: 'Abraham Bennet',
    text: 'English clergyman and scientist Abraham Bennet described the gold-leaf electroscope. Its two ultra-thin gold leaves made it far more sensitive than earlier detectors.',
    key: true,
  },
  {
    year: '1896',
    title: 'Radiation discharges it',
    person: 'Henri Becquerel',
    text: 'Becquerel observed that radiation from uranium makes a charged electroscope lose its charge, because the radiation ionises the surrounding air.',
  },
  {
    year: '1912',
    title: 'Balloon flights',
    person: 'Victor Hess',
    text: 'Victor Hess carried electroscope-type instruments on balloon flights. They discharged faster at high altitude, which led to the discovery of cosmic rays.',
  },
];
