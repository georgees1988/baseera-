interface FooterProps {
  onStartScreening: () => void;
  onNavigateLanding: (sectionId?: string) => void;
}

export function Footer({ onStartScreening, onNavigateLanding }: FooterProps) {
  return (
    <footer className="border-t border-slate-200 bg-white">
      <div className="mx-auto flex max-w-6xl flex-col justify-between gap-6 px-4 py-8 sm:px-6 md:flex-row md:items-center">
        <div className="space-y-1.5">
          <p className="font-display text-base font-bold text-slate-900">بصيرة</p>
          <p className="max-w-xl text-xs leading-relaxed text-slate-500">
            أداة مساعدة للفحص البصري المبدئي لصور العين بالذكاء الاصطناعي. النتائج استرشادية
            فقط ولا تُغني بأي حال عن الفحص السريري لدى طبيب العيون المختص.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-5 text-xs font-medium text-slate-600">
          <button
            type="button"
            onClick={() => onNavigateLanding('how-it-works')}
            className="whitespace-nowrap hover:text-slate-900"
          >
            آلية الفحص
          </button>
          <button
            type="button"
            onClick={() => onNavigateLanding('indicators')}
            className="whitespace-nowrap hover:text-slate-900"
          >
            المؤشرات المرصودة
          </button>
          <button
            type="button"
            onClick={onStartScreening}
            className="whitespace-nowrap text-teal-700 hover:text-teal-800"
          >
            بدء فحص جديد
          </button>
        </div>
      </div>
    </footer>
  );
}
