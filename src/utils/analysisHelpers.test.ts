import test from 'node:test';
import assert from 'node:assert/strict';
import {
  getConfidenceBand,
  normalizeBoundingBox,
  sanitizeAnalysisPayload,
  stripDataUrlPrefix,
  validateImageUpload,
} from './analysisHelpers.ts';

test('validateImageUpload accepts valid image formats within size limit', () => {
  assert.deepEqual(validateImageUpload({ type: 'image/jpeg', size: 250_000 }), {
    valid: true,
  });
  assert.deepEqual(validateImageUpload({ type: 'image/png', size: 1_024 }), {
    valid: true,
  });
});

test('validateImageUpload rejects unsupported types and oversized files in Arabic', () => {
  const badType = validateImageUpload({ type: 'application/pdf', size: 2048 });
  assert.equal(badType.valid, false);
  assert.ok(badType.error && badType.error.includes('صيغة مدعومة'));

  const tooBig = validateImageUpload({ type: 'image/jpeg', size: 15 * 1024 * 1024 });
  assert.equal(tooBig.valid, false);
  assert.ok(tooBig.error && tooBig.error.includes('10 ميجابايت'));
});

test('normalizeBoundingBox converts [ymin, xmin, ymax, xmax] 0..1000 to CSS percentages', () => {
  const box = normalizeBoundingBox([200, 300, 600, 700]);
  assert.equal(box.top, 20);
  assert.equal(box.left, 30);
  assert.equal(box.height, 40);
  assert.equal(box.width, 40);
  assert.equal(box.centerX, 50);
  assert.equal(box.centerY, 40);
});

test('normalizeBoundingBox clamps out-of-range and inverted coordinates', () => {
  const box = normalizeBoundingBox([900, 800, 100, 1200]);
  assert.equal(box.top, 10);
  assert.equal(box.left, 80);
  assert.equal(box.height, 80);
  assert.equal(box.width, 20);
});

test('getConfidenceBand classifies high, medium, and low confidence properly', () => {
  assert.equal(getConfidenceBand(89).tone, 'high');
  assert.equal(getConfidenceBand(62).tone, 'medium');
  assert.equal(getConfidenceBand(34).tone, 'low');
  assert.equal(getConfidenceBand(140).clampedScore, 100);
});

test('stripDataUrlPrefix extracts mimeType and base64 payload', () => {
  const parsed = stripDataUrlPrefix('data:image/png;base64,iVBORw0KGgo=');
  assert.deepEqual(parsed, { mimeType: 'image/png', base64: 'iVBORw0KGgo=' });
  assert.equal(stripDataUrlPrefix('invalid-string'), null);
});

test('sanitizeAnalysisPayload normalizes missing or out-of-range fields safely', () => {
  const result = sanitizeAnalysisPayload({
    isEyeImage: true,
    imageQuality: 'good',
    primaryFinding: 'احمرار خفيف بالملتحمة',
    confidenceScore: 112,
    urgencyLevel: 'monitor',
    regions: [
      {
        label: 'الصلبة الجانبية',
        observation: 'توسع طفيف في الشعيرات الدموية',
        severity: 'mild',
        box_2d: [250, 150, 550, 450],
      },
    ],
  });

  assert.equal(result.confidenceScore, 100);
  assert.equal(result.regions.length, 1);
  assert.equal(result.regions[0].label, 'الصلبة الجانبية');
  assert.ok(result.recommendations.length >= 1);
});

test('sanitizeAnalysisPayload handles invalid/non-object input and preserves isEyeImage=false', () => {
  const emptyResult = sanitizeAnalysisPayload(null);
  assert.equal(emptyResult.isEyeImage, true);
  assert.equal(emptyResult.imageQuality, 'fair');
  assert.equal(emptyResult.urgencyLevel, 'monitor');
  assert.ok(emptyResult.recommendations.length >= 1);

  const nonEye = sanitizeAnalysisPayload({
    isEyeImage: false,
    imageQuality: 'unusable',
    qualityNote: 'الصورة لا تُظهر عيناً بشرية.',
  });
  assert.equal(nonEye.isEyeImage, false);
  assert.equal(nonEye.imageQuality, 'unusable');
  assert.equal(nonEye.qualityNote, 'الصورة لا تُظهر عيناً بشرية.');
});
