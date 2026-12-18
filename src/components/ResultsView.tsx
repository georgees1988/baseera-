import { useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Eye,
  Flame,
  Info,
  RefreshCw,
  ShieldAlert,
  SquareDashed,
  Stethoscope,
} from 'lucide-react';
import type { EyeAnalysisResult, EyeRegion, VisualOverlayMode } from '../types/eyeAnalysis';
import {
  getConfidenceBand,
  getQualityLabel,
  getRegionSeverityLabel,
  getUrgencyPresentation,
  normalizeBoundingBox,
} from '../utils/analysisHelpers';

interface ResultsViewProps {
  imageUrl: string;
  result: EyeAnalysisResult;
  onStartNewCheck: () => void;
}

function getHeatmapColor(severity: EyeRegion['severity']): {
  core: string;
  mid: string;
  ring: string;
} {
  switch (severity) {
    case 'notable':
      return {
        core: 'rgba(225, 29, 72, 0.62)',
        mid: 'rgba(249, 115, 22, 0.28)',
        ring: 'rgba(255, 255, 255, 0.85)',
      };
    case 'moderate':
      return {
        core: 'rgba(217, 119, 6, 0.56)',
        mid: 'rgba(245, 158, 11, 0.24)',
        ring: 'rgba(255, 255, 255, 0.8)',
      };
    case 'mild':
      return {
        core: 'rgba(245, 158, 11, 0.48)',
        mid: 'rgba(251, 191, 36, 0.2)',
        ring: 'rgba(255, 255, 255, 0.75)',
      };
    case 'normal':
      return {
        core: 'rgba(13, 148, 136, 0.44)',
        mid: 'rgba(20, 184, 166, 0.18)',
        ring: 'rgba(255, 255, 255, 0.75)',
      };
  }
}

function getBoxColorClass(severity: EyeRegion['severity'], isSelected: boolean): string {
  if (isSelected) {
    return 'border-teal-300 bg-teal-400/15 ring-2 ring-teal-300/70 z-20 opacity-100';
  }
  const dimmed = 'opacity-65 hover:opacity-100 z-10';
  switch (severity) {
    case 'notable':
      return `border-rose-400 bg-rose-500/10 ${dimmed}`;
    case 'moderate':
      return `border-amber-400 bg-amber-500/10 ${dimmed}`;
    case 'mild':
      return `border-amber-300 bg-amber-400/10 ${dimmed}`;
    case 'normal':
      return `border-emerald-400 bg-emerald-500/10 ${dimmed}`;
  }
}

export function ResultsView({
  imageUrl,
  result,
  onStartNewCheck,
}: ResultsViewProps) {
  const [overlayMode, setOverlayMode] = useState<VisualOverlayMode>('boxes');
  const [selectedRegionId, setSelectedRegionId] = useState<string | null>(
    result.regions[0]?.id ?? null
  );

  // Unclear or non-eye image friendly handling
  if (!result.isEyeImage || result.imageQuality === 'unusable') {
    return (
      <main className="mx-auto max-w-4xl px-4 pb-16 pt-10 sm:px-6">
        <section className="rounded-2xl border border-amber-200 bg-white p-6 sm:p-8">
          <div className="flex flex-col gap-5 sm:flex-row sm:items-start">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-amber-50 text-amber-700">
              <AlertTriangle className="h-6 w-6" aria-hidden="true" />
            </div>
            <div className="flex-1 space-y-3">
              <h1 className="font-display text-2xl font-bold text-slate-900">
                تعذر إتمام الفحص لعدم وضوح العين في الصورة
              </h1>
              <p className="text-base leading-relaxed text-slate-700">
                {result.qualityNote ||
                  'لم يتمكن النظام من تمييز معالم العين بوضوح كافٍ لإجراء فحص مبدئي موثوق.'}
              </p>
              <p className="text-sm leading-relaxed text-slate-600">{result.summary}</p>

              <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
                <h2 className="font-display text-sm font-semibold text-slate-900">
                  نصائح لالتقاط صورة مناسبة:
                </h2>
                <ul className="mt-2 list-inside list-disc space-y-1.5 text-sm text-slate-600">
                  <li>تأكد من توجيه الكاميرا مباشرة نحو العين مع إظهار بياض العين والقزحية.</li>
                  <li>استخدم إضاءة طبيعية معتدلة وتجنب الظلال القوية أو الفلاش المباشر.</li>
                  <li>حافظ على ثبات الكاميرا لكي لا تظهر الصورة مشوشة أو ضبابية.</li>
                </ul>
              </div>

              <div className="pt-2">
                <button
                  type="button"
                  onClick={onStartNewCheck}
                  className="inline-flex items-center gap-2 whitespace-nowrap rounded-xl bg-teal-700 px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-teal-800"
                >
                  <RefreshCw className="h-4 w-4" aria-hidden="true" />
                  <span>اختيار أو التقاط صورة أخرى</span>
                </button>
              </div>
            </div>
          </div>
        </section>
      </main>
    );
  }

  const confidence = getConfidenceBand(result.confidenceScore);
  const urgency = getUrgencyPresentation(result.urgencyLevel);

  return (
    <main className="mx-auto max-w-6xl px-4 pb-16 pt-8 sm:px-6 lg:pt-10">
      {/* Top Action & Status Bar */}
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-slate-900 sm:text-3xl">
            نتائج الفحص البصري المبدئي
          </h1>
          <div className="mt-1.5 flex flex-wrap items-center gap-2 text-xs text-slate-500">
            <span>تقييم أولي بالذكاء الاصطناعي</span>
            <span aria-hidden="true">·</span>
            <span>جودة الصورة: {getQualityLabel(result.imageQuality)}</span>
          </div>
        </div>

        <button
          type="button"
          onClick={onStartNewCheck}
          className="inline-flex shrink-0 items-center gap-2 whitespace-nowrap rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-100"
        >
          <RefreshCw className="h-4 w-4" aria-hidden="true" />
          <span>فحص صورة جديدة</span>
        </button>
      </div>

      {/* Urgency Banner (Text + Icon + Color) */}
      <section
        aria-label="حالة المتابعة الموصى بها"
        className={`mb-6 flex flex-col justify-between gap-2 rounded-xl border px-5 py-4 sm:flex-row sm:items-center ${urgency.surfaceClass}`}
      >
        <div className="flex items-start gap-3 sm:items-center">
          {result.urgencyLevel === 'normal' ? (
            <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 sm:mt-0" aria-hidden="true" />
          ) : (
            <Stethoscope className="mt-0.5 h-5 w-5 shrink-0 sm:mt-0" aria-hidden="true" />
          )}
          <div>
            <span className="text-xs font-medium opacity-80">مستوى التقييم والمتابعة: </span>
            <span className="font-display text-sm font-bold sm:text-base">{urgency.label}</span>
          </div>
        </div>
        <span className="font-mono pr-8 text-xs font-semibold tabular-nums sm:pr-0">
          نسبة الثقة: {confidence.clampedScore}%
        </span>
      </section>

      {/* Main Split Grid */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Visual Localization Stage */}
        <section
          aria-label="التحديد البصري لمكان الملاحظة"
          className="flex flex-col gap-5 lg:col-span-6"
        >
          <div className="rounded-2xl border border-slate-200 bg-white p-5">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
              <h2 className="font-display text-lg font-semibold text-slate-900">
                التحديد البصري على الصورة
              </h2>

              {/* Overlay Mode Segmented Buttons */}
              <div
                role="group"
                aria-label="نمط العرض البصري"
                className="inline-flex items-center gap-1 rounded-lg bg-slate-100 p-1"
              >
                <button
                  type="button"
                  aria-pressed={overlayMode === 'boxes'}
                  onClick={() => setOverlayMode('boxes')}
                  className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
                    overlayMode === 'boxes'
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <SquareDashed className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>مربعات التحديد</span>
                </button>
                <button
                  type="button"
                  aria-pressed={overlayMode === 'heatmap'}
                  onClick={() => setOverlayMode('heatmap')}
                  className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
                    overlayMode === 'heatmap'
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <Flame className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>خريطة التركيز</span>
                </button>
                <button
                  type="button"
                  aria-pressed={overlayMode === 'clean'}
                  onClick={() => setOverlayMode('clean')}
                  className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
                    overlayMode === 'clean'
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>الأصلية</span>
                </button>
              </div>
            </div>

            {/* Image with precise pixel-aligned overlay */}
            <div className="flex justify-center overflow-hidden rounded-xl border border-slate-200 bg-slate-950 p-2 sm:p-3">
              <div
                data-testid="eye-visual-stage"
                className="relative inline-block max-w-full"
              >
                <img
                  src={imageUrl}
                  alt="صورة العين مع التحديد البصري للملاحظات"
                  referrerPolicy="no-referrer"
                  className="block max-h-[420px] w-auto max-w-full rounded-lg"
                />

                {/* Bounding Boxes Overlay */}
                {overlayMode === 'boxes' && (
                  <div className="pointer-events-none absolute inset-0 overflow-hidden rounded-lg">
                    {result.regions.map((region) => {
                      const box = normalizeBoundingBox(region.box_2d);
                      const isSelected = selectedRegionId === region.id;
                      const labelInside = box.top < 11;
                      const anchorLeft = box.left < 28;
                      return (
                        <button
                          key={region.id}
                          type="button"
                          onClick={() => setSelectedRegionId(region.id)}
                          aria-label={`تحديد ${region.label}`}
                          style={{
                            top: `${box.top}%`,
                            left: `${box.left}%`,
                            width: `${box.width}%`,
                            height: `${box.height}%`,
                          }}
                          className={`pointer-events-auto absolute rounded-md border-2 transition-all ${getBoxColorClass(
                            region.severity,
                            isSelected
                          )}`}
                        >
                          <span
                            className={`absolute max-w-[180px] truncate whitespace-nowrap rounded px-2 py-0.5 text-[11px] font-medium text-white shadow-xs ${
                              anchorLeft ? 'left-1' : 'right-1'
                            } ${
                              labelInside ? 'top-1' : '-top-6'
                            } ${isSelected ? 'bg-teal-800' : 'bg-slate-950/90'}`}
                          >
                            {region.label}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                )}

                {/* Heatmap Overlay */}
                {overlayMode === 'heatmap' && (
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 overflow-hidden rounded-lg"
                  >
                    {result.regions.map((region) => {
                      const box = normalizeBoundingBox(region.box_2d);
                      const isSelected = selectedRegionId === region.id;
                      const radius = Math.max(box.width, box.height) * 1.1;
                      const palette = getHeatmapColor(region.severity);
                      return (
                        <div
                          key={region.id}
                          style={{
                            top: `${box.centerY}%`,
                            left: `${box.centerX}%`,
                            width: `${radius}%`,
                            height: `${radius}%`,
                            transform: 'translate(-50%, -50%)',
                            background: `radial-gradient(circle, ${palette.core} 0%, ${palette.mid} 45%, transparent 72%)`,
                          }}
                          className="absolute flex items-center justify-center rounded-full"
                        >
                          {isSelected && (
                            <span
                              style={{ borderColor: palette.ring }}
                              className="h-1/2 w-1/2 rounded-full border border-dashed"
                            />
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>

            {overlayMode === 'heatmap' && (
              <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-[11px] text-slate-600">
                <span className="font-medium text-slate-800">دليل خريطة التركيز:</span>
                <div className="flex flex-wrap items-center gap-3">
                  <span>أحمر: ملاحظة أبرز</span>
                  <span aria-hidden="true">·</span>
                  <span>برتقالي/أصفر: ملاحظة متوسطة</span>
                  <span aria-hidden="true">·</span>
                  <span>أخضر مزرق: مظهر طبيعي</span>
                </div>
              </div>
            )}

            {/* Region Annotations List */}
            {result.regions.length > 0 ? (
              <div className="mt-5 space-y-2.5">
                <h3 className="text-xs font-semibold text-slate-500">
                  المناطق المرصودة داخل الصورة (اضغط لتحديد المنطقة):
                </h3>
                {result.regions.map((region) => {
                  const isSelected = selectedRegionId === region.id;
                  return (
                    <button
                      key={region.id}
                      type="button"
                      aria-pressed={isSelected}
                      onClick={() => {
                        setSelectedRegionId(region.id);
                        if (overlayMode === 'clean') {
                          setOverlayMode('boxes');
                        }
                      }}
                      className={`w-full rounded-xl border p-3.5 text-right transition-colors ${
                        isSelected
                          ? 'border-teal-600 bg-teal-50/50'
                          : 'border-slate-200 bg-slate-50/60 hover:bg-slate-100/70'
                      }`}
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="font-display text-sm font-semibold text-slate-900">
                          {region.label}
                        </span>
                        <span className="text-xs font-medium text-slate-600">
                          {getRegionSeverityLabel(region.severity)}
                        </span>
                      </div>
                      <p className="mt-1 text-xs leading-relaxed text-slate-600">
                        {region.observation}
                      </p>
                    </button>
                  );
                })}
              </div>
            ) : (
              <p className="mt-4 text-xs leading-relaxed text-slate-500">
                لم يتم تحديد بؤر موضعية منفصلة؛ يشمل التقييم المبدئي كامل منطقة العين الظاهرة.
              </p>
            )}
          </div>
        </section>

        {/* Clinical Assessment & Recommendations Column */}
        <section
          aria-label="التقييم والمؤشرات والتوصيات"
          className="flex flex-col gap-5 lg:col-span-6"
        >
          {/* 1. Primary Finding & Summary */}
          <div className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
            <p className="text-xs font-medium text-teal-700">المؤشر أو التشخيص المبدئي المحتمل</p>
            <h2 className="font-display mt-1.5 text-2xl font-bold text-slate-900">
              {result.primaryFinding}
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-slate-700 sm:text-base">
              {result.summary}
            </p>

            {/* 2. Confidence Score */}
            <div className="mt-6 border-t border-slate-200 pt-5">
              <div className="flex items-baseline justify-between gap-2">
                <span className="text-sm font-semibold text-slate-900">
                  نسبة الثقة في التقييم المبدئي
                </span>
                <span className="font-mono text-2xl font-bold tabular-nums text-teal-800">
                  {confidence.clampedScore}%
                </span>
              </div>

              <div
                aria-hidden="true"
                className="mt-2.5 h-2.5 w-full overflow-hidden rounded-full bg-slate-100"
              >
                <div
                  style={{ width: `${confidence.clampedScore}%` }}
                  className={`h-full rounded-full transition-all ${
                    confidence.tone === 'high'
                      ? 'bg-teal-700'
                      : confidence.tone === 'medium'
                      ? 'bg-amber-600'
                      : 'bg-rose-600'
                  }`}
                />
              </div>

              <p className="mt-2 text-xs leading-relaxed text-slate-600">
                <span className="font-semibold text-slate-800">{confidence.label}: </span>
                {confidence.description}
              </p>
            </div>
          </div>

          {/* 3. Possible Alternatives */}
          {result.alternatives.length > 0 && (
            <div className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
              <h2 className="font-display text-lg font-semibold text-slate-900">
                بدائل وتفسيرات محتملة أخرى
              </h2>
              <div className="mt-4 divide-y divide-slate-100">
                {result.alternatives.map((alt, idx) => (
                  <div key={`${alt.title}-${idx}`} className="py-3 first:pt-0 last:pb-0">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-sm font-semibold text-slate-900">{alt.title}</span>
                      <span className="text-xs font-medium text-slate-500">{alt.likelihood}</span>
                    </div>
                    <p className="mt-1 text-xs leading-relaxed text-slate-600">{alt.reason}</p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* 4. Recommendations & Follow-Up */}
          <div className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
            <h2 className="font-display text-lg font-semibold text-slate-900">
              التوصيات الطبية وإرشادات المتابعة
            </h2>
            <ul className="mt-3.5 space-y-2.5 text-sm leading-relaxed text-slate-700">
              {result.recommendations.map((rec, idx) => (
                <li key={idx} className="flex items-start gap-2.5">
                  <span className="font-mono mt-0.5 text-xs font-semibold tabular-nums text-teal-700">
                    0{idx + 1}.
                  </span>
                  <span>{rec}</span>
                </li>
              ))}
            </ul>

            <div className="mt-5 border-t border-slate-200 pt-4">
              <h3 className="font-display text-sm font-semibold text-slate-900">
                متى يجب مراجعة طبيب العيون مباشرة؟
              </h3>
              <ul className="mt-2 list-inside list-disc space-y-1.5 text-xs leading-relaxed text-slate-600">
                {result.whenToSeeDoctor.map((sign, idx) => (
                  <li key={idx}>{sign}</li>
                ))}
              </ul>
            </div>
          </div>

          {/* 5. Lighting Impact & Medical Disclaimer */}
          <div className="rounded-2xl border border-slate-200 bg-slate-100/70 p-5">
            <div className="flex items-start gap-3">
              <Info className="mt-0.5 h-4 w-4 shrink-0 text-slate-600" aria-hidden="true" />
              <div className="space-y-2 text-xs leading-relaxed text-slate-600">
                <p>
                  <span className="font-semibold text-slate-800">أثر الإضاءة وجودة الصورة: </span>
                  {result.lightingImpactNote}
                </p>
                <p className="flex items-start gap-1.5 text-slate-700">
                  <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" aria-hidden="true" />
                  <span>
                    هذا التقرير استرشادي فقط ولا يمثل تشخيصاً طبياً؛ استشر طبيب العيون المختص
                    للحصول على فحص سريري دقيق.
                  </span>
                </p>
              </div>
            </div>
          </div>
        </section>
      </div>
    </main>
  );
}
