// Everything the gym may want to change lives here. Prices are in US dollars.
export const GYM = { whatsapp: '9613653718' };

export const SERVICES = [
  { id: 'gym', kind: 'member', price: 30, img: 'gym', name: 'Gym membership', per: 'a month', text: 'Full access to train at your own pace all month.' },
  { id: 'physio', kind: 'session', price: 30, img: 'physio', face: 'hussein', name: 'Physiotherapy', coach: 'Hussein Mourad', per: 'a session', text: 'One session with a physiotherapist for injuries, pain and getting back to training.' },
  { id: 'hussein', kind: 'session', price: 15, img: 'personal', face: 'hussein', name: 'Personal training', coach: 'Hussein Mourad', per: 'a session', text: 'One-on-one training with a coach who understands movement and injury.' },
  { id: 'abbas', kind: 'session', price: 10, img: 'bench', face: 'abbas', name: 'Personal training', coach: 'Abbas Hojeij', per: 'a session', text: 'A coach beside you on every set, at our lowest session price.' },
];

export const AREAS = ['Neck', 'Shoulder', 'Back', 'Elbow', 'Wrist', 'Hip', 'Knee', 'Ankle'];
export const SLOTS = ['Morning', 'Afternoon', 'Evening'];
