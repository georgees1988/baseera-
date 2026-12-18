import type { SampleEyeCase } from '../types/eyeAnalysis';

export const HERO_EYE_IMAGE = '/src/assets/images/hero_eye_clinic_1797552914156.jpg';

export const SAMPLE_EYE_CASES: SampleEyeCase[] = [
  {
    id: 'sample-healthy',
    title: 'عين سليمة وواضحة',
    subtitle: 'بياض صلبة نقي وقزحية واضحة دون احمرار أو عتامة ظاهرة',
    categoryLabel: 'مرجع طبيعي',
    imageUrl: '/src/assets/images/sample_healthy_eye_1797552917312.jpg',
  },
  {
    id: 'sample-redness',
    title: 'احمرار وإجهاد بالملتحمة',
    subtitle: 'توسع ملحوظ في الأوعية الدموية السطحية ببياض العين',
    categoryLabel: 'مؤشر احمرار وإجهاد',
    imageUrl: '/src/assets/images/sample_red_eye_1797552914914.jpg',
  },
  {
    id: 'sample-yellowing',
    title: 'اصفرار في بياض العين',
    subtitle: 'تغير لوني يميل إلى الاصفرار في نسيج الصلبة المحيط بالقزحية',
    categoryLabel: 'مؤشر اصفرار الصلبة',
    imageUrl: '/src/assets/images/sample_yellow_sclera_1797552917472.jpg',
  },
  {
    id: 'sample-cataract',
    title: 'عتامة مركزية بالعدسة',
    subtitle: 'ضبابية واضحة داخل الحدقة تشبه علامات المياه البيضاء الأولية',
    categoryLabel: 'مؤشر عتامة العدسة',
    imageUrl: '/src/assets/images/sample_cataract_eye_1797552914504.jpg',
  },
];
