import { useState } from 'react';
import { ArrowLeft, Eye, ShieldAlert } from 'lucide-react';
import { HERO_EYE_IMAGE } from '../data/sampleEyes';

interface LandingSectionProps {
  onStartScreening: () => void;
}

const INDICATOR_ITEMS = [
  {
    number: '01',
    title: 'احمرار الملتحمة وتهيّج السطح',
    description:
      'رصد توسع الأوعية الدموية الدقيقة في بياض العين، والذي قد يرتبط بالجفاف، الحساسية الموسمية، أو الإجهاد اليومي.',
  },
  {
    number: '02',
    title: 'اصفرار صلبة العين',
    description:
      'ملاحظة التغير اللوني المائل إلى الاصفرار في نسيج الصلبة، وتوجيه المستخدم لإجراء تقييم طبي شامل عند الحاجة.',
  },
  {
    number: '03',
    title: 'مؤشرات إجهاد العين',
    description:
      'تقييم علامات الإرهاق البصري الناتج عن استخدام الشاشات لفترات طويلة مع إرشادات عملية لراحة العين.',
  },
  {
    number: '04',
    title: 'عتامة مشابهة للمياه البيضاء',
    description:
      'فحص صفاء منطقة الحدقة والعدسة المرئية للكشف المبدئي عن أي ضبابية أو تغيّم يستدعي فحص طبيب العيون.',
  },
];

const WORKFLOW_STEPS = [
  {
    step: '01',
    title: 'رفع أو التقاط صورة واضحة',
    text: 'اختر صورة من جهازك، أو التقطها مباشرة بالكاميرا، أو جرّب إحدى الصور السريرية الجاهزة.',
  },
  {
    step: '02',
    title: 'تحليل بالرؤية الحاسوبية',
    text: 'يفحص النظام الإضاءة والوضوح، ثم يقيّم الصلبة والقزحية والعدسة ويرسم مواقع الملاحظات بدقة.',
  },
  {
    step: '03',
    title: 'نتائج مفهومة وتوصيات عملية',
    text: 'احصل على المؤشر المحتمل، نسبة الثقة، التحديد البصري على الصورة، وخطوات المتابعة المطمئنة.',
  },
];

export function LandingSection({ onStartScreening }: LandingSectionProps) {
  const [heroImgFailed, setHeroImgFailed] = useState(false);

  return (
    <main className="mx-auto max-w-6xl px-4 pb-16 pt-10 sm:px-6 lg:pt-14">
      {/* Hero Split */}
      <section className="grid grid-cols-1 items-stretch gap-8 lg:grid-cols-12 lg:gap-10">
        <div className="flex flex-col justify-center lg:col-span-6">
          <p className="mb-3 text-sm font-medium text-teal-800">
            فحص بصري استرشادي بالذكاء الاصطناعي
          </p>
          <h1
            className="font-display text-balance font-bold leading-tight tracking-tight text-slate-900"
            style={{ fontSize: 'clamp(2rem, 3.6vw, 3.1rem)' }}
          >
            اطمئن على صحة عينيك بفحص مبدئي واضح وسريع
          </h1>
          <p className="mt-4 max-w-xl text-base leading-relaxed text-slate-600 sm:text-lg">
            يحلّل تطبيق بصيرة صور العين عبر الرؤية الحاسوبية لاكتشاف مؤشرات أولية مثل
            الاحمرار، الاصفرار، إجهاد العين، أو علامات عتامة العدسة، ويعرض لك النتائج بلغة
            طبية بسيطة ومباشرة.
          </p>

          <div className="mt-7 flex flex-wrap items-center gap-4">
            <button
              type="button"
              onClick={onStartScreening}
              className="inline-flex shrink-0 items-center gap-2.5 whitespace-nowrap rounded-xl bg-teal-700 px-6 py-3.5 text-base font-semibold text-white transition-colors hover:bg-teal-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700"
            >
              <span>ابدأ الفحص المبدئي</span>
              <ArrowLeft className="h-5 w-5" aria-hidden="true" />
            </button>

            <a
              href="#indicators"
              className="shrink-0 whitespace-nowrap px-3 py-2 text-sm font-medium text-slate-700 underline-offset-8 transition-colors hover:text-slate-900 hover:underline"
            >
              تعرّف على المؤشرات المرصودة
            </a>
          </div>

          <div className="mt-7 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500">
            <span>تحليل فوري للصورة</span>
            <span aria-hidden="true">·</span>
            <span>تحديد بصري لمكان الملاحظة</span>
            <span aria-hidden="true">·</span>
            <span>توصيات متابعة واضحة</span>
          </div>
        </div>

        <div className="lg:col-span-6">
          <div className="relative h-72 overflow-hidden rounded-2xl border border-slate-200 bg-slate-100 sm:h-96 lg:h-full lg:min-h-[380px]">
            {!heroImgFailed ? (
              <img
                src={HERO_EYE_IMAGE}
                alt="صورة مقربة واضحة لعين بشرية في إضاءة طبية هادئة"
                referrerPolicy="no-referrer"
                onError={() => setHeroImgFailed(true)}
                className="h-full w-full object-cover"
              />
            ) : (
              <div className="flex h-full w-full flex-col items-center justify-center gap-3 bg-gradient-to-br from-slate-100 to-teal-50 p-6 text-slate-500">
                <Eye className="h-12 w-12 text-teal-700" aria-hidden="true" />
                <span className="text-sm font-medium">منظور الفحص البصري المبدئي</span>
              </div>
            )}
            <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-slate-950/80 via-slate-950/40 to-transparent p-5">
              <p className="text-sm font-medium text-white">
                وضوح الإضاءة والتركيز على مركز العين يمنحان أدق قراءة مبدئية ممكنة.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Medical Disclaimer Notice */}
      <section
        id="medical-notice"
        aria-label="تنويه طبي هام"
        className="mt-10 rounded-2xl border border-slate-200 bg-white p-5 sm:p-6"
      >
        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:gap-4">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-50 text-amber-700">
            <ShieldAlert className="h-5 w-5" aria-hidden="true" />
          </div>
          <div className="space-y-1">
            <h2 className="font-display text-base font-semibold text-slate-900">
              تنويه طبي استرشادي
            </h2>
            <p className="text-sm leading-relaxed text-slate-600">
              هذا التطبيق أداة مساعدة للفحص البصري المبدئي والتوعية الصحية فقط، ولا يُعد تشخيصاً
              طبياً نهائياً ولا يغني بأي حال عن زيارة طبيب العيون المختص أو إجراء الفحص
              السريري بالمصباح الشقي والأجهزة الطبية المعتمدة.
            </p>
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section id="how-it-works" className="mt-16">
        <div className="mb-8 flex flex-col justify-between gap-2 sm:flex-row sm:items-end">
          <div>
            <h2 className="font-display text-2xl font-bold text-slate-900 sm:text-3xl">
              كيف تتم عملية الفحص؟
            </h2>
            <p className="mt-2 text-sm text-slate-600 sm:text-base">
              ثلاث خطوات بسيطة ومباشرة من رفع الصورة حتى قراءة التوصيات.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
          {WORKFLOW_STEPS.map((item) => (
            <div
              key={item.step}
              className="rounded-2xl border border-slate-200 bg-white p-6"
            >
              <span className="font-mono text-sm font-semibold tabular-nums text-teal-700">
                {item.step}.
              </span>
              <h3 className="font-display mt-3 text-lg font-semibold text-slate-900">
                {item.title}
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">{item.text}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Observed Indicators */}
      <section id="indicators" className="mt-16">
        <div className="mb-8 max-w-2xl">
          <h2 className="font-display text-2xl font-bold text-slate-900 sm:text-3xl">
            أبرز المؤشرات التي يرصدها النظام
          </h2>
          <p className="mt-2 text-sm text-slate-600 sm:text-base">
            يركّز الفحص المبدئي على العلامات الظاهرية في الصلبة والملتحمة والحدقة مع مراعاة
            جودة التصوير.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
          {INDICATOR_ITEMS.map((item) => (
            <article
              key={item.number}
              className="rounded-2xl border border-slate-200 bg-white p-6"
            >
              <div className="flex items-baseline gap-3">
                <span className="font-mono text-sm font-semibold tabular-nums text-teal-700">
                  {item.number}.
                </span>
                <h3 className="font-display text-lg font-semibold text-slate-900">
                  {item.title}
                </h3>
              </div>
              <p className="mt-2.5 text-sm leading-relaxed text-slate-600">
                {item.description}
              </p>
            </article>
          ))}
        </div>
      </section>

      {/* Calm Bottom CTA */}
      <section className="mt-16 flex flex-col items-start justify-between gap-6 rounded-2xl border border-slate-200 bg-white p-6 sm:flex-row sm:items-center sm:p-8">
        <div className="max-w-xl space-y-1.5">
          <h2 className="font-display text-xl font-bold text-slate-900 sm:text-2xl">
            هل ترغب في تجربة الفحص الآن؟
          </h2>
          <p className="text-sm leading-relaxed text-slate-600">
            ارفع صورة واضحة للعين أو اختر من العينات التجريبية المتوفرة للاطلاع على التحليل
            البصري والتوصيات فوراً.
          </p>
        </div>
        <button
          type="button"
          onClick={onStartScreening}
          className="inline-flex shrink-0 items-center gap-2 whitespace-nowrap rounded-xl bg-teal-700 px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-teal-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700"
        >
          <span>الانتقال إلى مساحة الفحص</span>
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        </button>
      </section>
    </main>
  );
}
