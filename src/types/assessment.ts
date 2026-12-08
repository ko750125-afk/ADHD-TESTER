export type AgeGroup = 'adult' | 'youth';

export type SymptomDomain = 'inattention' | 'hyperactivity';

export type LifeFacet = 'planning' | 'focus' | 'organization' | 'impulse';

export type RiskLevel = 'low' | 'moderate' | 'high';

export type DominantSubtype =
  | 'balanced_low'
  | 'inattentive'
  | 'hyperactive_impulsive'
  | 'combined';

export interface ScaleOption {
  value: number;
  label: string;
  shortDesc: string;
}

export interface QuestionItem {
  id: string;
  number: number;
  ageGroup: AgeGroup;
  isCorePartA: boolean;
  domain: SymptomDomain;
  facet: LifeFacet;
  text: string;
  example: string;
  threshold: number;
}

export interface ReactionTestMetrics {
  durationSec: number;
  totalTrials: number;
  goTrials: number;
  noGoTrials: number;
  hits: number;
  correctRejections: number;
  omissionErrors: number;
  commissionErrors: number;
  omissionRatePct: number;
  commissionRatePct: number;
  anticipatoryClicks: number;
  meanRtMs: number;
  sdRtMs: number;
  firstHalfRtMs: number;
  secondHalfRtMs: number;
  fatigueDeltaMs: number;
  accuracyPct: number;
  attentionStatus: 'stable' | 'caution' | 'elevated';
  summaryNote: string;
}

export interface FacetScore {
  facet: LifeFacet;
  label: string;
  score: number;
  maxScore: number;
  percentage: number;
}

export interface SurveyEvaluation {
  ageGroup: AgeGroup;
  totalScore: number;
  maxTotalScore: number;
  totalPercentage: number;
  positiveSymptomCount: number;
  partAPositiveCount: number;
  partATotalCount: number;
  inattentionScore: number;
  inattentionMax: number;
  inattentionPositiveCount: number;
  inattentionPct: number;
  hyperactivityScore: number;
  hyperactivityMax: number;
  hyperactivityPositiveCount: number;
  hyperactivityPct: number;
  facetScores: FacetScore[];
  riskLevel: RiskLevel;
  dominantSubtype: DominantSubtype;
  headline: string;
  clinicalSummary: string;
}

export interface SavedAssessmentRecord {
  id: string;
  createdAt: string;
  ageGroup: AgeGroup;
  answers: Record<string, number>;
  survey: SurveyEvaluation;
  reaction: ReactionTestMetrics | null;
  integratedRisk: RiskLevel;
}

export interface AssessmentDraft {
  ageGroup: AgeGroup;
  includeReactionTest: boolean;
  stage: 'quiz' | 'reaction';
  currentIndex: number;
  answers: Record<string, number>;
  updatedAt: string;
}
