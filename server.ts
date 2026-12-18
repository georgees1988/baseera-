import express from 'express';
import type { Request, Response } from 'express';
import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';
import { GoogleGenAI } from '@google/genai';
import { sanitizeAnalysisPayload } from './src/utils/analysisHelpers.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const envLocalPath = path.join(__dirname, '.env.local');
if (fs.existsSync(envLocalPath)) {
  dotenv.config({ path: envLocalPath });
}
dotenv.config({ path: path.join(__dirname, '.env') });

const PORT = Number(process.env.PORT || 3000);
const ALLOWED_MIME_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);
const RATE_LIMIT_WINDOW_MS = 5 * 60 * 1000;
const RATE_LIMIT_MAX_REQUESTS = 20;
const rateLimitStore = new Map<string, { count: number; resetAt: number }>();

function isRateLimited(clientKey: string): boolean {
  const now = Date.now();
  if (rateLimitStore.size > 500) {
    for (const [key, entry] of rateLimitStore.entries()) {
      if (entry.resetAt <= now) {
        rateLimitStore.delete(key);
      }
    }
  }
  const existing = rateLimitStore.get(clientKey);
  if (!existing || existing.resetAt <= now) {
    rateLimitStore.set(clientKey, { count: 1, resetAt: now + RATE_LIMIT_WINDOW_MS });
    return false;
  }
  if (existing.count >= RATE_LIMIT_MAX_REQUESTS) {
    return true;
  }
  existing.count += 1;
  return false;
}

const SYSTEM_INSTRUCTION = `أنت مساعد طبي ذكي متخصص في الفحص البصري المبدئي لصور العين البشرية باستخدام الرؤية الحاسوبية.
مهمتك:
1. التحقق أولاً مما إذا كانت الصورة تُظهر عيناً بشرية بشكل واضح وقابل للفحص المبدئي أم لا (isEyeImage). إذا لم تكن الصورة لعين بشرية، أو كانت مظلمة جداً أو مشوشة لدرجة تمنع رؤية الصلبة والحدقة بوضوح، اجعل isEyeImage = false أو imageQuality = "unusable" واشرح بلطف في qualityNote و summary سبب عدم إمكانية التحليل.
2. عند وضوح العين، افحص المؤشرات البصرية التالية بدقة وموضوعية:
   - احمرار الملتحمة أو توسع الأوعية الدموية (Redness)
   - اصفرار الصلبة (Scleral Yellowing / Icterus)
   - علامات إجهاد العين أو الجفاف السطحي (Eye Strain / Fatigue)
   - عتامة أو ضبابية مركزية بالعدسة مشابهة للمياه البيضاء (Cataract-like lens cloudiness)
   - أو سلامة المظهر العام للعين (Healthy / Clear appearance)
3. حدد إحداثيات دقيقة للمناطق ذات الصلة داخل الصورة باستخدام نظام الإحداثيات المعياري [ymin, xmin, ymax, xmax] على مقياس 0 إلى 1000.
4. التزم بلغة عربية طبية واضحة ومطمئنة وبسيطة يفهمها المريض غير المتخصص.
5. لا تصدر تشخيصاً طبياً قطعياً أبداً، واستخدم صياغة استرشادية مثل "مؤشر محتمل" أو "علامات قد تشير إلى" مع ذكر البدائل المحتملة وتأثير الإضاءة وجودة الصورة على التقييم.`;

const RESPONSE_SCHEMA = {
  type: 'object',
  properties: {
    isEyeImage: {
      type: 'boolean',
      description: 'هل الصورة تُظهر عيناً بشرية واضحة قابلة للفحص المبدئي؟',
    },
    imageQuality: {
      type: 'string',
      enum: ['good', 'fair', 'poor', 'unusable'],
      description: 'تقييم جودة الصورة والإضاءة',
    },
    qualityNote: {
      type: 'string',
      description: 'وصف موجز باللغة العربية لمدى وضوح الصورة وجودة الإضاءة',
    },
    primaryFinding: {
      type: 'string',
      description: 'عنوان المؤشر أو الملاحظة الرئيسية باللغة العربية',
    },
    summary: {
      type: 'string',
      description: 'شرح طبي مبسط ومطمئن باللغة العربية لما رصدته الرؤية الحاسوبية',
    },
    confidenceScore: {
      type: 'integer',
      description: 'نسبة الثقة التقديرية من 0 إلى 100 بناءً على وضوح المؤشرات وجودة الصورة',
    },
    urgencyLevel: {
      type: 'string',
      enum: ['normal', 'monitor', 'consult_soon', 'urgent'],
      description: 'مستوى المتابعة الموصى به',
    },
    alternatives: {
      type: 'array',
      description: 'احتمالات أو تفسيرات بديلة محتملة إن وجدت',
      items: {
        type: 'object',
        properties: {
          title: { type: 'string' },
          likelihood: {
            type: 'string',
            enum: ['محتمل', 'احتمال متوسط', 'احتمال منخفض'],
          },
          reason: { type: 'string' },
        },
        required: ['title', 'likelihood', 'reason'],
      },
    },
    regions: {
      type: 'array',
      description: 'المناطق المرصودة داخل الصورة مع إحداثيات box_2d [ymin, xmin, ymax, xmax] من 0 إلى 1000',
      items: {
        type: 'object',
        properties: {
          id: { type: 'string' },
          label: { type: 'string' },
          observation: { type: 'string' },
          severity: {
            type: 'string',
            enum: ['normal', 'mild', 'moderate', 'notable'],
          },
          box_2d: {
            type: 'array',
            items: { type: 'integer' },
          },
        },
        required: ['id', 'label', 'observation', 'severity', 'box_2d'],
      },
    },
    recommendations: {
      type: 'array',
      items: { type: 'string' },
      description: '3 إلى 5 توصيات عملية وبسيطة بالعناية بالعين والمتابعة',
    },
    whenToSeeDoctor: {
      type: 'array',
      items: { type: 'string' },
      description: 'علامات تستدعي مراجعة طبيب العيون مباشرة',
    },
    lightingImpactNote: {
      type: 'string',
      description: 'ملاحظة حول كيفية تأثير الإضاءة وزاوية التصوير في هذه الصورة على التقييم',
    },
  },
  required: [
    'isEyeImage',
    'imageQuality',
    'qualityNote',
    'primaryFinding',
    'summary',
    'confidenceScore',
    'urgencyLevel',
    'alternatives',
    'regions',
    'recommendations',
    'whenToSeeDoctor',
    'lightingImpactNote',
  ],
};

function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });
}

async function createServer() {
  const app = express();
  app.use(express.json({ limit: '15mb' }));

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({ ok: true });
  });

  app.post('/api/analyze-eye', async (req: Request, res: Response) => {
    try {
      const clientKey = req.ip || req.socket.remoteAddress || 'unknown';
      if (isRateLimited(clientKey)) {
        res.status(429).json({
          error: 'تم إرسال عدد كبير من طلبات التحليل في وقت قصير. يرجى الانتظار قليلاً ثم المحاولة مرة أخرى.',
        });
        return;
      }

      const body = (req.body || {}) as {
        imageBase64?: unknown;
        mimeType?: unknown;
      };

      const imageBase64 = typeof body.imageBase64 === 'string' ? body.imageBase64.trim() : '';
      const rawMime = typeof body.mimeType === 'string' ? body.mimeType.trim().toLowerCase() : '';
      const mimeType = rawMime === 'image/jpg' ? 'image/jpeg' : rawMime;

      if (!imageBase64 || !ALLOWED_MIME_TYPES.has(mimeType)) {
        res.status(400).json({
          error: 'بيانات الصورة غير صالحة. يرجى رفع صورة واضحة بصيغة JPG أو PNG أو WebP.',
        });
        return;
      }

      const cleanedBase64 = imageBase64.replace(/\s+/g, '');
      const isValidBase64 = /^[A-Za-z0-9+/]+=*$/.test(cleanedBase64);
      const decodedBytes = isValidBase64 ? Buffer.from(cleanedBase64, 'base64').byteLength : 0;
      if (!isValidBase64 || decodedBytes < 100 || decodedBytes > 10 * 1024 * 1024) {
        res.status(400).json({
          error: 'حجم أو ترميز الصورة غير صالح. يرجى اختيار صورة واضحة بحجم لا يتجاوز 10 ميجابايت.',
        });
        return;
      }

      const ai = getGeminiClient();
      if (!ai) {
        res.status(503).json({
          error:
            'خدمة التحليل بالذكاء الاصطناعي غير مهيأة حالياً لعدم توفر مفتاح الخدمة في إعدادات البيئة.',
        });
        return;
      }

      const promptText = `حلّل هذه الصورة المرفوعة للعين تحليلاً بصرياً مبدئياً باللغة العربية وفق التنسيق المطلوب.
إذا لم تكن الصورة للعين أو كانت غير واضحة، اضبط isEyeImage على false أو imageQuality على "unusable" مع رسالة لطيفة تشرح للمستخدم كيفية التقاط صورة أوضح.
أما إذا كانت العين واضحة، فحدّد بدقة المناطق المهمة عبر box_2d [ymin, xmin, ymax, xmax] بمقياس 0..1000 (مثل الصلبة، الملتحمة، القزحية، أو العدسة المركزية).`;

      let lastError: unknown = null;
      for (let attempt = 0; attempt < 2; attempt++) {
        try {
          const interaction = await ai.interactions.create({
            model: 'gemini-3.5-flash-lite',
            system_instruction: SYSTEM_INSTRUCTION,
            input: [
              {
                type: 'image',
                mime_type: mimeType,
                data: cleanedBase64,
              },
              {
                type: 'text',
                text: promptText,
              },
            ],
            response_format: {
              type: 'text',
              mime_type: 'application/json',
              schema: RESPONSE_SCHEMA,
            },
            store: false,
          });

          const rawText = interaction.output_text?.trim();
          if (!rawText) {
            throw new Error('لم تُرجع خدمة التحليل نتيجة نصية.');
          }

          const jsonBody = rawText
            .replace(/^```(?:json)?\s*/i, '')
            .replace(/\s*```$/i, '')
            .trim();
          const parsed: unknown = JSON.parse(jsonBody);
          if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
            throw new Error('لم تُرجع خدمة التحليل بنية بيانات صالحة.');
          }
          res.json({ result: sanitizeAnalysisPayload(parsed) });
          return;
        } catch (err) {
          lastError = err;
          const msg = err instanceof Error ? err.message : String(err);
          const isClientOrQuotaError =
            msg.includes('429') ||
            msg.includes('RESOURCE_EXHAUSTED') ||
            msg.includes('403') ||
            msg.includes('400') ||
            msg.includes('API_KEY_INVALID') ||
            msg.includes('PERMISSION_DENIED');

          if (isClientOrQuotaError || attempt === 1) {
            break;
          }
          await new Promise((resolve) => setTimeout(resolve, 600));
        }
      }

      const errMsg = lastError instanceof Error ? lastError.message : String(lastError);
      console.error('Gemini eye analysis failed:', errMsg);

      if (errMsg.includes('API_KEY_INVALID') || errMsg.includes('PERMISSION_DENIED') || errMsg.includes('403')) {
        res.status(502).json({
          error: 'تعذر الاتصال بخدمة التحليل الذكي بسبب صلاحية مفتاح الخدمة. يرجى التحقق من إعدادات البيئة.',
        });
        return;
      }

      if (errMsg.includes('RESOURCE_EXHAUSTED') || errMsg.includes('429')) {
        res.status(429).json({
          error: 'تم تجاوز حد الطلبات المؤقت لخدمة التحليل. يرجى الانتظار قليلاً ثم المحاولة مرة أخرى.',
        });
        return;
      }

      res.status(502).json({
        error: 'حدث خطأ مؤقت أثناء تحليل الصورة بالذكاء الاصطناعي. يرجى المحاولة مرة أخرى.',
      });
    } catch (error) {
      console.error('Unexpected /api/analyze-eye error:', error);
      res.status(500).json({
        error: 'حدث خطأ غير متوقع في الخادم أثناء معالجة الصورة.',
      });
    }
  });

  app.all('/api/*', (_req: Request, res: Response) => {
    res.status(404).json({ error: 'مسار الخدمة المطلوب غير موجود.' });
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req: Request, res: Response) => {
      const indexPath = path.join(distDir, 'index.html');
      if (fs.existsSync(indexPath)) {
        res.sendFile(indexPath);
      } else {
        res.status(404).send('Build output not found.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server listening on http://0.0.0.0:${PORT}`);
  });
}

createServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
