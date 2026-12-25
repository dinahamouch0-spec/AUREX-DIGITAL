// Everything the gym may want to change lives here. Prices are in US dollars.
export const GYM = { whatsapp: '9613653718', instagram: 'https://www.instagram.com/tarek_gym_' };

export const SERVICES = [
  { id: 'gym', kind: 'member', price: 30, img: 'gym', ar: 'اشتراك النادي', en: 'Gym membership', per: { ar: 'بالشهر', en: 'a month' },
    text: { ar: 'دخول النادي والتمرين على راحتك طول الشهر.', en: 'Full access to train at your own pace all month.' } },
  { id: 'physio', kind: 'session', price: 30, img: 'physio', face: 'hussein', ar: 'علاج فيزيائي', en: 'Physiotherapy', coach: { ar: 'حسين مراد', en: 'Hussein Mourad' }, per: { ar: 'للجلسة', en: 'a session' },
    text: { ar: 'جلسة مع معالج فيزيائي للإصابات والأوجاع والرجعة للتمرين.', en: 'One session with a physiotherapist for injuries, pain and getting back to training.' } },
  { id: 'hussein', kind: 'session', price: 15, img: 'personal', face: 'hussein', ar: 'تدريب شخصي', en: 'Personal training', coach: { ar: 'حسين مراد', en: 'Hussein Mourad' }, per: { ar: 'للجلسة', en: 'a session' },
    text: { ar: 'تمرين واحد لواحد مع مدرّب بيفهم بالحركة والإصابات.', en: 'One-on-one training with a coach who understands movement and injury.' } },
  { id: 'abbas', kind: 'session', price: 10, img: 'bench', face: 'abbas', ar: 'تدريب شخصي', en: 'Personal training', coach: { ar: 'عباس حجيج', en: 'Abbas Hojeij' }, per: { ar: 'للجلسة', en: 'a session' },
    text: { ar: 'مدرّب حدّك بكل تمرين، بأوفر سعر للجلسة.', en: 'A coach beside you on every set, at our lowest session price.' } },
];

// SAMPLE STOCK: replace with the gym's real products, photos and prices, then set SAMPLE_SHOP to false.
export const SAMPLE_SHOP = true;
export const CATS = { wear: { ar: 'ملابس', en: 'Wear' }, gear: { ar: 'معدّات', en: 'Equipment' }, box: { ar: 'ملاكمة', en: 'Boxing' }, drink: { ar: 'مطرات وشيكر', en: 'Bottles' } };
export const PRODUCTS = [
  { id: 'tee', cat: 'wear', price: 12, img: 'p-tee', ar: 'تيشيرت تمرين أسود', en: 'Black training tee', opts: ['S', 'M', 'L', 'XL', 'XXL'], text: { ar: 'قصّة مريحة للتمرين ولكل يوم.', en: 'A relaxed cut for training and every day.' } },
  { id: 'dumbbells', cat: 'gear', price: 25, img: 'p-dumbbells', ar: 'دمبلز سداسي، زوج', en: 'Hex dumbbells, pair', opts: ['5 kg', '7.5 kg', '10 kg'], text: { ar: 'شكل سداسي بيثبت عالأرض ومسكة معدن.', en: 'Hex heads that stay put and a metal grip.' }, optPrice: { '7.5 kg': 35, '10 kg': 45 } },
  { id: 'shaker', cat: 'drink', price: 6, img: 'p-shaker', ar: 'شيكر بروتين', en: 'Protein shaker', text: { ar: 'غطا محكم وسهل التنظيف.', en: 'Tight lid, easy to clean.' } },
  { id: 'gloves', cat: 'box', price: 30, img: 'p-gloves', ar: 'كفوف ملاكمة', en: 'Boxing gloves', opts: ['10 oz', '12 oz', '14 oz'], text: { ar: 'حشوة سميكة للكيس والتدريب.', en: 'Thick padding for bag work and sparring drills.' } },
  { id: 'bands', cat: 'gear', price: 12, img: 'p-bands', ar: 'حبل مقاومة بمسكات', en: 'Resistance band with handles', text: { ar: 'للتحمية والتمرين بالبيت.', en: 'For warm-ups and training at home.' } },
  { id: 'wraps', cat: 'box', price: 5, img: 'p-wraps', ar: 'لفافات يد، زوج', en: 'Hand wraps, pair', text: { ar: 'تثبيت للرسغ تحت الكفوف.', en: 'Wrist support under your gloves.' } },
  { id: 'bottle', cat: 'drink', price: 10, img: 'p-bottle', ar: 'مطرة ستيل', en: 'Steel bottle', text: { ar: 'بترافقك من النادي للشغل.', en: 'Goes with you from the gym to work.' } },
  { id: 'mat', cat: 'gear', price: 15, img: 'p-mat', ar: 'فرشة تمرين', en: 'Exercise mat', text: { ar: 'للتمدد وتمارين الأرض.', en: 'For stretching and floor work.' } },
];

export const AREAS = [['الرقبة', 'Neck'], ['الكتف', 'Shoulder'], ['الظهر', 'Back'], ['الكوع', 'Elbow'], ['الرسغ', 'Wrist'], ['الورك', 'Hip'], ['الركبة', 'Knee'], ['الكاحل', 'Ankle']];
export const SLOTS = [['الصبح', 'Morning'], ['بعد الظهر', 'Afternoon'], ['المسا', 'Evening']];
