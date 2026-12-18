import type {
  AlternativeFinding,
  EyeAnalysisResult,
  EyeRegion,
  ImageQualityRating,
  RegionSeverity,
  UrgencyLevel,
} from '../types/eyeAnalysis';

const ALLOWED_IMAGE_TYPES = new Set([
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/webp',
]);

const MAX_IMAGE_BYTES = 10 * 1024 * 1024; // 10 MB

export interface NormalizedBox {
  top: number;
  left: number;
  width: number;
  height: number;
  centerX: number;
  centerY: number;
}

export function validateImageUpload(file: {
  type: string;
  size: number;
}): { valid: boolean; error?: string } {
  const normalizedType = file.type.toLowerCase().trim();
  if (!ALLOWED_IMAGE_TYPES.has(normalizedType)) {
    return {
      valid: false,
      error:
        'يرجى اختيار صورة بصيغة مدعومة (JPG أو PNG أو WebP) ليتمكن النظام من فحصها بدقة.',
    };
  }

  if (file.size <= 0) {
    return {
      valid: false,
      error: 'ملف الصورة المختار فارغ أو تالف. يرجى تجربة صورة أخرى واضحة.',
    };
  }

  if (file.size > MAX_IMAGE_BYTES) {
    return {
      valid: false,
      error: 'حجم الصورة يتجاوز الحد المسموح (10 ميجابايت). يرجى اختيار صورة أصغر حجماً.',
    };
  }

  return { valid: true };
}

export function stripDataUrlPrefix(
  dataUrl: string
): { mimeType: string; base64: string } | null {
  const match = /^data:(image\/[a-zA-Z0-9.+-]+);base64,([A-Za-z0-9+/=]+)$/.exec(
    dataUrl.trim()
  );
  if (!match) {
    return null;
  }
  return {
    mimeType: match[1].toLowerCase() === 'image/jpg' ? 'image/jpeg' : match[1].toLowerCase(),
    base64: match[2],
  };
}

export function normalizeBoundingBox(
  box: [number, number, number, number]
): NormalizedBox {
  const clamp1000 = (val: number) =>
    Number.isFinite(val) ? Math.min(1000, Math.max(0, val)) : 0;

  let ymin = clamp1000(box[0]);
  let xmin = clamp1000(box[1]);
  let ymax = clamp1000(box[2]);
  let xmax = clamp1000(box[3]);

  if (ymax < ymin) {
    [ymin, ymax] = [ymax, ymin];
  }
  if (xmax < xmin) {
    [xmin, xmax] = [xmax, xmin];
  }

  // Enforce a minimum visible box dimension (4% of viewport)
  const minSpan = 40;
  if (ymax - ymin < minSpan) {
    const mid = (ymin + ymax) / 2;
    ymin = Math.max(0, mid - minSpan / 2);
    ymax = Math.min(1000, ymin + minSpan);
  }
  if (xmax - xmin < minSpan) {
    const mid = (xmin + xmax) / 2;
    xmin = Math.max(0, mid - minSpan / 2);
    xmax = Math.min(1000, xmin + minSpan);
  }

  const top = Number(((ymin / 1000) * 100).toFixed(2));
  const left = Number(((xmin / 1000) * 100).toFixed(2));
  const height = Number((((ymax - ymin) / 1000) * 100).toFixed(2));
  const width = Number((((xmax - xmin) / 1000) * 100).toFixed(2));

  return {
    top,
    left,
    width,
    height,
    centerX: Number((left + width / 2).toFixed(2)),
    centerY: Number((top + height / 2).toFixed(2)),
  };
}

export function getConfidenceBand(score: number): {
  clampedScore: number;
  label: string;
  description: string;
  tone: 'high' | 'medium' | 'low';
} {
  const clampedScore = Number.isFinite(score)
    ? Math.round(Math.min(100, Math.max(0, score)))
    : 0;

  if (clampedScore >= 78) {
    return {
      clampedScore,
      label: 'درجة ثقة عالية',
      description: 'وضوح الصورة والإضاءة يسمحان بقراءة متسقة للمؤشرات البصرية الظاهرة.',
      tone: 'high',
    };
  }

  if (clampedScore >= 50) {
    return {
      clampedScore,
      label: 'درجة ثقة متوسطة',
      description: 'تظهر مؤشرات قابلة للتقييم، لكن زاوية التصوير أو الإضاءة تقلل الدقة الكاملة.',
      tone: 'medium',
    };
  }

  return {
    clampedScore,
    label: 'درجة ثقة منخفضة',
    description: 'ننصح بإعادة التصوير في إضاءة طبيعية متوازنة مع تقريب العدسة بوضوح.',
    tone: 'low',
  };
}

export function getUrgencyPresentation(urgency: UrgencyLevel): {
  label: string;
  surfaceClass: string;
  accentTextClass: string;
} {
  switch (urgency) {
    case 'normal':
      return {
        label: 'مؤشرات مطمئنة مبدئياً',
        surfaceClass: 'bg-emerald-50 border-emerald-200 text-emerald-900',
        accentTextClass: 'text-emerald-700',
      };
    case 'monitor':
      return {
        label: 'يستدعي المراقبة والعناية البسيطة',
        surfaceClass: 'bg-amber-50 border-amber-200 text-amber-900',
        accentTextClass: 'text-amber-700',
      };
    case 'consult_soon':
      return {
        label: 'يُنصح بمراجعة طبيب العيون قريباً',
        surfaceClass: 'bg-orange-50 border-orange-200 text-orange-950',
        accentTextClass: 'text-orange-700',
      };
    case 'urgent':
      return {
        label: 'يوصى باستشارة طبية في أقرب وقت',
        surfaceClass: 'bg-rose-50 border-rose-200 text-rose-950',
        accentTextClass: 'text-rose-700',
      };
  }
}

export function getQualityLabel(rating: ImageQualityRating): string {
  switch (rating) {
    case 'good':
      return 'جودة وإضاءة جيدة';
    case 'fair':
      return 'جودة مقبولة';
    case 'poor':
      return 'إضاءة أو وضوح ضعيف';
    case 'unusable':
      return 'غير صالحة للفحص المبدئي';
  }
}

export function getRegionSeverityLabel(severity: RegionSeverity): string {
  switch (severity) {
    case 'normal':
      return 'طبيعي';
    case 'mild':
      return 'ملاحظة طفيفة';
    case 'moderate':
      return 'ملاحظة متوسطة';
    case 'notable':
      return 'ملاحظة واضحة';
  }
}

export function sanitizeAnalysisPayload(raw: unknown): EyeAnalysisResult {
  const obj = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;

  const validQualities: ImageQualityRating[] = ['good', 'fair', 'poor', 'unusable'];
  const imageQuality = validQualities.includes(obj.imageQuality as ImageQualityRating)
    ? (obj.imageQuality as ImageQualityRating)
    : 'fair';

  const validUrgencies: UrgencyLevel[] = ['normal', 'monitor', 'consult_soon', 'urgent'];
  const urgencyLevel = validUrgencies.includes(obj.urgencyLevel as UrgencyLevel)
    ? (obj.urgencyLevel as UrgencyLevel)
    : 'monitor';

  const validSeverities: RegionSeverity[] = ['normal', 'mild', 'moderate', 'notable'];

  const rawRegions = Array.isArray(obj.regions) ? obj.regions : [];
  const regions: EyeRegion[] = rawRegions
    .filter((item): item is Record<string, unknown> => Boolean(item && typeof item === 'object'))
    .slice(0, 4)
    .map((item, idx) => {
      const rawBox = Array.isArray(item.box_2d) ? item.box_2d : [200, 200, 800, 800];
      const box_2d: [number, number, number, number] = [
        Number(rawBox[0] ?? 200),
        Number(rawBox[1] ?? 200),
        Number(rawBox[2] ?? 800),
        Number(rawBox[3] ?? 800),
      ];
      const severity = validSeverities.includes(item.severity as RegionSeverity)
        ? (item.severity as RegionSeverity)
        : 'mild';

      return {
        id: typeof item.id === 'string' && item.id.trim() ? item.id : `region-${idx + 1}`,
        label:
          typeof item.label === 'string' && item.label.trim()
            ? item.label.trim()
            : `منطقة الفحص ${idx + 1}`,
        observation:
          typeof item.observation === 'string' && item.observation.trim()
            ? item.observation.trim()
            : 'تم رصد هذه المنطقة ضمن التقييم البصري المبدئي.',
        severity,
        box_2d,
      };
    });

  const rawAlternatives = Array.isArray(obj.alternatives) ? obj.alternatives : [];
  const alternatives: AlternativeFinding[] = rawAlternatives
    .filter((item): item is Record<string, unknown> => Boolean(item && typeof item === 'object'))
    .slice(0, 4)
    .map((item) => {
      const likelihood =
        item.likelihood === 'محتمل' ||
        item.likelihood === 'احتمال متوسط' ||
        item.likelihood === 'احتمال منخفض'
          ? item.likelihood
          : 'احتمال متوسط';
      return {
        title:
          typeof item.title === 'string' && item.title.trim()
            ? item.title.trim()
            : 'مؤشر بديل محتمل',
        likelihood,
        reason:
          typeof item.reason === 'string' && item.reason.trim()
            ? item.reason.trim()
            : 'يعتمد التأكيد على الفحص السريري المباشر لدى الطبيب.',
      };
    });

  const toStringArray = (val: unknown, fallback: string[]): string[] => {
    if (!Array.isArray(val)) return fallback;
    const cleaned = val
      .filter((item): item is string => typeof item === 'string' && item.trim().length > 0)
      .map((item) => item.trim());
    return cleaned.length > 0 ? cleaned.slice(0, 6) : fallback;
  };

  const confidenceRaw = Number(obj.confidenceScore);
  const confidenceScore = Number.isFinite(confidenceRaw)
    ? Math.round(Math.min(100, Math.max(0, confidenceRaw)))
    : 70;

  return {
    isEyeImage: typeof obj.isEyeImage === 'boolean' ? obj.isEyeImage : true,
    imageQuality,
    qualityNote:
      typeof obj.qualityNote === 'string' && obj.qualityNote.trim()
        ? obj.qualityNote.trim()
        : 'جودة الصورة تسمح بإجراء فحص بصري مبدئي.',
    primaryFinding:
      typeof obj.primaryFinding === 'string' && obj.primaryFinding.trim()
        ? obj.primaryFinding.trim()
        : 'تقييم بصري مبدئي للعين',
    summary:
      typeof obj.summary === 'string' && obj.summary.trim()
        ? obj.summary.trim()
        : 'تم تحليل الصورة المرفوعة مبدئياً. يُنصح بمراجعة طبيب العيون عند استمرار أي أعراض.',
    confidenceScore,
    urgencyLevel,
    alternatives,
    regions,
    recommendations: toStringArray(obj.recommendations, [
      'أرح عينيك بعيداً عن الشاشات لبضع دقائق كل ساعة.',
      'تجنب فرك العين أو استخدام قطرات علاجية دون وصفة طبية.',
      'تابع حالة العين خلال 24 إلى 48 ساعة في إضاءة جيدة.',
    ]),
    whenToSeeDoctor: toStringArray(obj.whenToSeeDoctor, [
      'ظهور ألم مفاجئ في العين أو صداع مصاحب.',
      'انخفاض مفاجئ في حدة الإبصار أو تشوش مستمر في الرؤية.',
      'حساسية شديدة للضوء أو إفرازات غير معتادة.',
    ]),
    lightingImpactNote:
      typeof obj.lightingImpactNote === 'string' && obj.lightingImpactNote.trim()
        ? obj.lightingImpactNote.trim()
        : 'يعتمد هذا التقييم المبدئي على دقة الألوان والإضاءة في الصورة، ولا يُعد تشخيصاً طبياً نهائياً.',
  };
}
