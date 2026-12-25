// Everything the gym may want to change lives here. Prices are in US dollars.
export const GYM = {
  phone: '+961 3 653 718',
  whatsapp: '9613653718',
  instagram: 'https://www.instagram.com/tarek_gym_',
};

// Changing a price? Also run `npm run render` so the number cast on the plate matches (see scene.js).
export const ITEMS = [
  { id: 'gym', price: 30, coach: null, ar: 'اشتراك النادي الشهري', en: 'Monthly gym membership', unit: { ar: 'شهر', en: 'month' } },
  { id: 'physio', price: 30, coach: 'hussein', ar: 'علاج فيزيائي مع حسين مراد', en: 'Physiotherapy with Hussein Mourad', unit: { ar: 'جلسة', en: 'session' } },
  { id: 'hussein', price: 15, coach: 'hussein', ar: 'تدريب شخصي مع حسين مراد', en: 'Personal training with Hussein Mourad', unit: { ar: 'جلسة', en: 'session' } },
  { id: 'abbas', price: 10, coach: 'abbas', ar: 'تدريب شخصي مع عباس حجيج', en: 'Personal training with Abbas Hojeij', unit: { ar: 'جلسة', en: 'session' } },
];

export const AREAS = [
  { id: 'neck', ar: 'الرقبة', en: 'Neck' }, { id: 'shoulder', ar: 'الكتف', en: 'Shoulder' },
  { id: 'back', ar: 'الظهر', en: 'Back' }, { id: 'elbow', ar: 'الكوع', en: 'Elbow' },
  { id: 'wrist', ar: 'الرسغ', en: 'Wrist' }, { id: 'hip', ar: 'الورك', en: 'Hip' },
  { id: 'knee', ar: 'الركبة', en: 'Knee' }, { id: 'ankle', ar: 'الكاحل', en: 'Ankle' },
];
