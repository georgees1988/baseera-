import { useCallback, useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  Camera,
  Image as ImageIcon,
  Lightbulb,
  RefreshCw,
  ScanEye,
  Upload,
} from 'lucide-react';
import { SAMPLE_EYE_CASES } from '../data/sampleEyes';
import type { InputMode, SampleEyeCase } from '../types/eyeAnalysis';
import { validateImageUpload } from '../utils/analysisHelpers';

interface AnalysisWorkspaceProps {
  selectedImageUrl: string | null;
  selectedImageLabel: string | null;
  isAnalyzing: boolean;
  errorMessage: string | null;
  onSelectImage: (dataUrl: string, label: string) => void;
  onResetImage: () => void;
  onRunAnalysis: () => void;
  onBackToLanding: () => void;
}

const IMAGE_RESIZE_THRESHOLD_BYTES = 700_000;
const MAX_IMAGE_DIMENSION = 1280;

function downscaleDataUrlIfLarge(rawDataUrl: string, byteSize: number): Promise<string> {
  if (byteSize <= IMAGE_RESIZE_THRESHOLD_BYTES) {
    return Promise.resolve(rawDataUrl);
  }
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      const scale = Math.min(1, MAX_IMAGE_DIMENSION / Math.max(img.width, img.height));
      const canvas = document.createElement('canvas');
      canvas.width = Math.max(1, Math.round(img.width * scale));
      canvas.height = Math.max(1, Math.round(img.height * scale));
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        resolve(rawDataUrl);
        return;
      }
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      resolve(canvas.toDataURL('image/jpeg', 0.88));
    };
    img.onerror = () => resolve(rawDataUrl);
    img.src = rawDataUrl;
  });
}

export function AnalysisWorkspace({
  selectedImageUrl,
  selectedImageLabel,
  isAnalyzing,
  errorMessage,
  onSelectImage,
  onResetImage,
  onRunAnalysis,
  onBackToLanding,
}: AnalysisWorkspaceProps) {
  const [inputMode, setInputMode] = useState<InputMode>('upload');
  const [localError, setLocalError] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);

  // Camera state
  const [cameraActive, setCameraActive] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [loadingSampleId, setLoadingSampleId] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  const stopCamera = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setCameraActive(false);
  }, []);

  useEffect(() => {
    return () => {
      stopCamera();
    };
  }, [stopCamera]);

  const handleModeChange = (mode: InputMode) => {
    setLocalError(null);
    setCameraError(null);
    if (mode !== 'camera') {
      stopCamera();
    }
    setInputMode(mode);
  };

  const readFileAsDataUrl = (file: File) => {
    setLocalError(null);
    let resolvedType = file.type;
    if (!resolvedType) {
      const ext = file.name.split('.').pop()?.toLowerCase();
      if (ext === 'jpg' || ext === 'jpeg') resolvedType = 'image/jpeg';
      else if (ext === 'png') resolvedType = 'image/png';
      else if (ext === 'webp') resolvedType = 'image/webp';
    }
    const check = validateImageUpload({ type: resolvedType, size: file.size });
    if (!check.valid) {
      setLocalError(check.error ?? 'تعذر قراءة الملف المختار.');
      return;
    }

    const reader = new FileReader();
    reader.onload = async () => {
      if (typeof reader.result !== 'string') {
        setLocalError('تعذر تحميل بيانات الصورة. يرجى المحاولة مرة أخرى.');
        return;
      }
      const optimizedUrl = await downscaleDataUrlIfLarge(reader.result, file.size);
      stopCamera();
      onSelectImage(optimizedUrl, file.name);
    };
    reader.onerror = () => {
      setLocalError('حدث خطأ أثناء قراءة الصورة من جهازك.');
    };
    reader.readAsDataURL(file);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      readFileAsDataUrl(file);
    }
    e.target.value = '';
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) {
      readFileAsDataUrl(file);
    }
  };

  const startCamera = async () => {
    setCameraError(null);
    setLocalError(null);
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      setCameraError(
        'متصفحك الحالي لا يدعم تشغيل الكاميرا مباشرة. يمكنك رفع صورة من الجهاز أو اختيار صورة تجريبية.'
      );
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: 'environment',
          width: { ideal: 1280 },
          height: { ideal: 720 },
        },
        audio: false,
      });
      streamRef.current = stream;
      setCameraActive(true);
      requestAnimationFrame(() => {
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          videoRef.current.play().catch(() => {
            // Autoplay might wait briefly
          });
        }
      });
    } catch {
      setCameraError(
        'تعذر الوصول إلى الكاميرا. يرجى التأكد من منح الإذن في المتصفح أو استخدام خيار رفع الصورة.'
      );
    }
  };

  const captureFromCamera = () => {
    const video = videoRef.current;
    if (!video || video.videoWidth === 0 || video.videoHeight === 0) {
      setCameraError('لم تصبح الكاميرا جاهزة بعد. انتظر لحظة ثم أعد المحاولة.');
      return;
    }

    const canvas = document.createElement('canvas');
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      setCameraError('تعذر معالجة إطار الكاميرا.');
      return;
    }

    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
    const dataUrl = canvas.toDataURL('image/jpeg', 0.92);
    stopCamera();
    onSelectImage(dataUrl, 'صورة ملتقطة بالكاميرا');
  };

  const handleSampleClick = async (sample: SampleEyeCase) => {
    setLocalError(null);
    setLoadingSampleId(sample.id);
    try {
      const response = await fetch(sample.imageUrl);
      if (!response.ok) {
        throw new Error('تعذر تحميل الصورة التجريبية.');
      }
      const blob = await response.blob();
      const reader = new FileReader();
      reader.onload = async () => {
        if (typeof reader.result === 'string') {
          const optimizedUrl = await downscaleDataUrlIfLarge(reader.result, blob.size);
          stopCamera();
          onSelectImage(optimizedUrl, sample.title);
        }
        setLoadingSampleId(null);
      };
      reader.onerror = () => {
        setLocalError('تعذر تحضير الصورة التجريبية للتحليل.');
        setLoadingSampleId(null);
      };
      reader.readAsDataURL(blob);
    } catch {
      setLocalError('تعذر تحميل الصورة التجريبية. يرجى المحاولة مرة أخرى.');
      setLoadingSampleId(null);
    }
  };

  const combinedError = errorMessage || localError;

  return (
    <main className="mx-auto max-w-5xl px-4 pb-16 pt-8 sm:px-6 lg:pt-10">
      {/* Header row */}
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-slate-900 sm:text-3xl">
            مساحة فحص وتحليل صورة العين
          </h1>
          <p className="mt-1.5 text-sm text-slate-600">
            ارفع صورة مقربة وواضحة للعين أو استخدم الكاميرا أو الصور التجريبية لبدء التقييم
            المبدئي.
          </p>
        </div>
        <button
          type="button"
          onClick={onBackToLanding}
          disabled={isAnalyzing}
          className="shrink-0 whitespace-nowrap rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-100 disabled:opacity-50"
        >
          العودة للرئيسية
        </button>
      </div>

      {/* Quality & Lighting Guidance Strip */}
      <div className="mb-6 flex items-start gap-3 rounded-xl border border-slate-200 bg-white p-4">
        <Lightbulb className="mt-0.5 h-5 w-5 shrink-0 text-teal-700" aria-hidden="true" />
        <p className="text-sm leading-relaxed text-slate-600">
          <span className="font-semibold text-slate-900">ملاحظة جودة التصوير: </span>
          يعتمد التقييم المبدئي بشكل مباشر على جودة الإضاءة ووضوح الصورة؛ يُفضّل التصوير في
          إضاءة طبيعية متوازنة دون فلاش مباشر يسبّب انعكاساً على القرنية.
        </p>
      </div>

      {/* Error Alert */}
      {combinedError && (
        <div
          role="alert"
          className="mb-6 flex items-start gap-3 rounded-xl border border-rose-200 bg-rose-50 p-4 text-rose-900"
        >
          <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-rose-700" aria-hidden="true" />
          <div className="text-sm leading-relaxed">{combinedError}</div>
        </div>
      )}

      {/* Preview & Analyze Stage when an image is selected */}
      {selectedImageUrl ? (
        <section
          aria-label="معاينة الصورة قبل التحليل"
          className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-8"
        >
          <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-lg font-semibold text-slate-900">
                معاينة الصورة المختارة
              </h2>
              {selectedImageLabel && (
                <p className="mt-0.5 text-xs text-slate-500">{selectedImageLabel}</p>
              )}
            </div>

            <button
              type="button"
              onClick={() => {
                setLocalError(null);
                onResetImage();
              }}
              disabled={isAnalyzing}
              className="inline-flex shrink-0 items-center gap-2 whitespace-nowrap rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-100 disabled:opacity-50"
            >
              <RefreshCw className="h-4 w-4" aria-hidden="true" />
              <span>إعادة تعيين / اختيار صورة أخرى</span>
            </button>
          </div>

          <div className="flex justify-center overflow-hidden rounded-xl border border-slate-200 bg-slate-950 p-3 sm:p-4">
            <img
              src={selectedImageUrl}
              alt="معاينة صورة العين قبل التحليل"
              referrerPolicy="no-referrer"
              className="max-h-[420px] w-auto max-w-full rounded-lg object-contain"
            />
          </div>

          {isAnalyzing ? (
            <div
              role="status"
              aria-live="polite"
              className="mt-6 rounded-xl border border-teal-200 bg-teal-50/70 p-5"
            >
              <div className="flex items-center gap-3">
                <div className="h-5 w-5 animate-spin rounded-full border-2 border-teal-700 border-t-transparent" />
                <p className="font-display text-base font-semibold text-teal-950">
                  جاري تحليل صورة العين بالذكاء الاصطناعي...
                </p>
              </div>
              <p className="mt-2 text-sm text-teal-900/80">
                يتم الآن فحص وضوح الصورة والإضاءة، وتحديد المناطق التشريحية بالعين، وتقييم
                المؤشرات البصرية المحتملة. قد يستغرق ذلك بضع ثوانٍ.
              </p>
            </div>
          ) : (
            <div className="mt-6 flex flex-col items-stretch justify-between gap-4 border-t border-slate-200 pt-5 sm:flex-row sm:items-center">
              <p className="text-xs leading-relaxed text-slate-500">
                تذكير: هذا التحليل مبدئي واسترشادي فقط ولا يُغني عن استشارة طبيب العيون.
              </p>
              <button
                type="button"
                onClick={onRunAnalysis}
                className="inline-flex shrink-0 items-center justify-center gap-2.5 whitespace-nowrap rounded-xl bg-teal-700 px-6 py-3.5 text-base font-semibold text-white transition-colors hover:bg-teal-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700"
              >
                <ScanEye className="h-5 w-5" aria-hidden="true" />
                <span>بدء التحليل بالذكاء الاصطناعي</span>
              </button>
            </div>
          )}
        </section>
      ) : (
        /* Source Selector Card */
        <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-8">
          {/* Segmented Control Tabs */}
          <div
            role="tablist"
            aria-label="طرق إدخال صورة العين"
            className="mb-6 inline-flex w-full flex-wrap gap-1.5 rounded-xl bg-slate-100 p-1.5 sm:w-auto"
          >
            <button
              type="button"
              role="tab"
              aria-selected={inputMode === 'upload'}
              onClick={() => handleModeChange('upload')}
              className={`inline-flex flex-1 items-center justify-center gap-2 whitespace-nowrap rounded-lg px-4 py-2.5 text-sm font-medium transition-colors sm:flex-initial ${
                inputMode === 'upload'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Upload className="h-4 w-4" aria-hidden="true" />
              <span>رفع صورة من الجهاز</span>
            </button>

            <button
              type="button"
              role="tab"
              aria-selected={inputMode === 'camera'}
              onClick={() => handleModeChange('camera')}
              className={`inline-flex flex-1 items-center justify-center gap-2 whitespace-nowrap rounded-lg px-4 py-2.5 text-sm font-medium transition-colors sm:flex-initial ${
                inputMode === 'camera'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Camera className="h-4 w-4" aria-hidden="true" />
              <span>استخدام الكاميرا</span>
            </button>

            <button
              type="button"
              role="tab"
              aria-selected={inputMode === 'samples'}
              onClick={() => handleModeChange('samples')}
              className={`inline-flex flex-1 items-center justify-center gap-2 whitespace-nowrap rounded-lg px-4 py-2.5 text-sm font-medium transition-colors sm:flex-initial ${
                inputMode === 'samples'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <ImageIcon className="h-4 w-4" aria-hidden="true" />
              <span>صور تجريبية جاهزة</span>
            </button>
          </div>

          {/* Mode 1: Upload */}
          {inputMode === 'upload' && (
            <div>
              <div
                onDragOver={(e) => {
                  e.preventDefault();
                  setIsDragging(true);
                }}
                onDragLeave={() => setIsDragging(false)}
                onDrop={handleDrop}
                className={`flex flex-col items-center justify-center rounded-xl border-2 border-dashed px-6 py-12 text-center transition-colors ${
                  isDragging
                    ? 'border-teal-600 bg-teal-50/50'
                    : 'border-slate-300 bg-slate-50/70'
                }`}
              >
                <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl border border-slate-200 bg-white text-teal-700">
                  <Upload className="h-6 w-6" aria-hidden="true" />
                </div>
                <h2 className="font-display text-lg font-semibold text-slate-900">
                  اسحب صورة العين وأفلتها هنا
                </h2>
                <p className="mt-1.5 max-w-md text-sm text-slate-600">
                  أو اضغط لاختيار صورة واضحة من جهازك بصيغة JPG أو PNG أو WebP وبحجم أقصى 10
                  ميجابايت.
                </p>

                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={handleFileChange}
                  className="hidden"
                  tabIndex={-1}
                  aria-hidden="true"
                />

                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="mt-6 shrink-0 whitespace-nowrap rounded-xl bg-teal-700 px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-teal-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700"
                >
                  اختيار صورة من الجهاز
                </button>
              </div>

              <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 pt-5 text-sm text-slate-600">
                <span>لا تملك صورة حالياً؟ يمكنك اختبار النظام فوراً بصور مرجعية جاهزة.</span>
                <button
                  type="button"
                  onClick={() => handleModeChange('samples')}
                  className="shrink-0 whitespace-nowrap font-semibold text-teal-700 hover:text-teal-800 hover:underline"
                >
                  تجربة الصور المرجعية
                </button>
              </div>
            </div>
          )}

          {/* Mode 2: Camera */}
          {inputMode === 'camera' && (
            <div className="space-y-4">
              {cameraError && (
                <div
                  role="alert"
                  className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900"
                >
                  {cameraError}
                </div>
              )}

              {!cameraActive ? (
                <div className="flex flex-col items-center justify-center rounded-xl border border-slate-200 bg-slate-50 px-6 py-12 text-center">
                  <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl border border-slate-200 bg-white text-teal-700">
                    <Camera className="h-6 w-6" aria-hidden="true" />
                  </div>
                  <h2 className="font-display text-lg font-semibold text-slate-900">
                    التقاط صورة مباشرة بكاميرا الجهاز
                  </h2>
                  <p className="mt-1.5 max-w-md text-sm text-slate-600">
                    وجّه الكاميرا نحو العين في إضاءة غرف جيدة، وحافظ على ثبات اليد حتى تظهر
                    القزحية والصلبة بوضوح داخل الإطار.
                  </p>
                  <button
                    type="button"
                    onClick={startCamera}
                    className="mt-6 shrink-0 whitespace-nowrap rounded-xl bg-teal-700 px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-teal-800"
                  >
                    تشغيل الكاميرا
                  </button>
                </div>
              ) : (
                <div className="space-y-4">
                  <div className="relative flex justify-center overflow-hidden rounded-xl border border-slate-200 bg-slate-950">
                    <video
                      ref={videoRef}
                      playsInline
                      muted
                      className="max-h-[400px] w-full object-contain"
                    />
                    {/* Eye alignment guide */}
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-0 flex items-center justify-center"
                    >
                      <div className="h-44 w-64 rounded-full border-2 border-dashed border-teal-300/80" />
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center justify-center gap-3">
                    <button
                      type="button"
                      onClick={captureFromCamera}
                      className="shrink-0 whitespace-nowrap rounded-xl bg-teal-700 px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-teal-800"
                    >
                      التقاط الصورة للمعاينة
                    </button>
                    <button
                      type="button"
                      onClick={stopCamera}
                      className="shrink-0 whitespace-nowrap rounded-xl border border-slate-200 bg-white px-5 py-3 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-100"
                    >
                      إيقاف الكاميرا
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Mode 3: Sample Eye Gallery */}
          {inputMode === 'samples' && (
            <div>
              <div className="mb-5">
                <h2 className="font-display text-lg font-semibold text-slate-900">
                  اختر صورة تجريبية لبدء الفحص
                </h2>
                <p className="mt-1 text-sm text-slate-600">
                  تخضع جميع الصور التجريبية لنفس تحليل الرؤية الحاسوبية الفعلي بالذكاء
                  الاصطناعي.
                </p>
              </div>

              <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                {SAMPLE_EYE_CASES.map((sample) => {
                  const isLoadingThis = loadingSampleId === sample.id;
                  return (
                    <button
                      key={sample.id}
                      type="button"
                      disabled={Boolean(loadingSampleId)}
                      onClick={() => handleSampleClick(sample)}
                      className="group flex flex-col overflow-hidden rounded-xl border border-slate-200 bg-white text-right transition-colors hover:border-teal-600 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700 disabled:opacity-60"
                    >
                      <div className="aspect-[4/3] w-full overflow-hidden bg-slate-100">
                        <img
                          src={sample.imageUrl}
                          alt={sample.title}
                          referrerPolicy="no-referrer"
                          className="h-full w-full object-cover transition-transform duration-200 group-hover:scale-[1.02]"
                        />
                      </div>
                      <div className="flex flex-1 flex-col justify-between p-4">
                        <div>
                          <p className="text-xs font-medium text-teal-700">
                            {sample.categoryLabel}
                          </p>
                          <h3 className="font-display mt-1 text-base font-semibold text-slate-900">
                            {sample.title}
                          </h3>
                          <p className="mt-1 text-xs leading-relaxed text-slate-600">
                            {sample.subtitle}
                          </p>
                        </div>
                        <span className="mt-3 text-xs font-semibold text-teal-700 group-hover:underline">
                          {isLoadingThis ? 'جاري تجهيز الصورة...' : 'اختيار هذه الصورة للفحص'}
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </section>
      )}
    </main>
  );
}
