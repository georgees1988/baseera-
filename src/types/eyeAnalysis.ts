export type AppScreen = 'landing' | 'workspace' | 'results';

export type InputMode = 'upload' | 'camera' | 'samples';

export type VisualOverlayMode = 'boxes' | 'heatmap' | 'clean';

export type ImageQualityRating = 'good' | 'fair' | 'poor' | 'unusable';

export type UrgencyLevel = 'normal' | 'monitor' | 'consult_soon' | 'urgent';

export type RegionSeverity = 'normal' | 'mild' | 'moderate' | 'notable';

export interface EyeRegion {
  id: string;
  label: string;
  observation: string;
  severity: RegionSeverity;
  /** Normalized [ymin, xmin, ymax, xmax] on 0..1000 scale */
  box_2d: [number, number, number, number];
}

export interface AlternativeFinding {
  title: string;
  likelihood: 'محتمل' | 'احتمال متوسط' | 'احتمال منخفض';
  reason: string;
}

export interface EyeAnalysisResult {
  isEyeImage: boolean;
  imageQuality: ImageQualityRating;
  qualityNote: string;
  primaryFinding: string;
  summary: string;
  confidenceScore: number;
  urgencyLevel: UrgencyLevel;
  alternatives: AlternativeFinding[];
  regions: EyeRegion[];
  recommendations: string[];
  whenToSeeDoctor: string[];
  lightingImpactNote: string;
}

export interface SampleEyeCase {
  id: string;
  title: string;
  subtitle: string;
  categoryLabel: string;
  imageUrl: string;
}
