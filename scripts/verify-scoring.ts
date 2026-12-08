import { ADULT_QUESTIONS, YOUTH_QUESTIONS } from '../src/data/questions.ts';
import {
  combineIntegratedRisk,
  computeReactionMetrics,
  evaluateSurvey,
} from '../src/utils/scoring.ts';
import {
  clearAssessmentDraft,
  loadAssessmentDraft,
  saveAssessmentDraft,
} from '../src/utils/storage.ts';

function assertEqual<T>(actual: T, expected: T, message: string): void {
  if (actual !== expected) {
    throw new Error(`${message} (expected: ${String(expected)}, actual: ${String(actual)})`);
  }
}

// 1. Verify datasets contain 18 items each and valid thresholds
assertEqual(ADULT_QUESTIONS.length, 18, 'Adult ASRS must have 18 questions');
assertEqual(YOUTH_QUESTIONS.length, 18, 'Youth SNAP-IV must have 18 questions');
assertEqual(
  ADULT_QUESTIONS.filter((q) => q.isCorePartA).length,
  6,
  'Adult Part A must have 6 core questions',
);

// 2. Adult low-risk case
const adultZero = evaluateSurvey('adult', {});
assertEqual(adultZero.riskLevel, 'low', 'Zero answers should be low risk');
assertEqual(adultZero.totalScore, 0, 'Zero answers should have score 0');
assertEqual(adultZero.dominantSubtype, 'balanced_low', 'Zero answers subtype check');

// 3. Adult Part A threshold test (Questions 1,2,3 have threshold 2; Question 4 has threshold 3)
const adultPartAHigh = evaluateSurvey('adult', {
  'adult-1': 2,
  'adult-2': 2,
  'adult-3': 2,
  'adult-4': 3,
});
assertEqual(adultPartAHigh.partAPositiveCount, 4, 'Part A 4 shaded items');
assertEqual(adultPartAHigh.riskLevel, 'high', 'Part A >= 4 must trigger high risk');
assertEqual(adultPartAHigh.dominantSubtype, 'inattentive', 'Inattentive dominant check');

// 4. Youth hyperactivity dominant high-risk case (6 of 9 hyperactivity items >= 2)
const youthHyperHigh = evaluateSurvey('youth', {
  'youth-10': 2,
  'youth-11': 3,
  'youth-12': 2,
  'youth-14': 3,
  'youth-16': 2,
  'youth-18': 2,
});
assertEqual(youthHyperHigh.hyperactivityPositiveCount, 6, 'Youth 6 hyperactive items');
assertEqual(youthHyperHigh.riskLevel, 'high', 'Youth >= 6 domain items triggers high risk');
assertEqual(
  youthHyperHigh.dominantSubtype,
  'hyperactive_impulsive',
  'Youth hyperactive subtype check',
);

// 5. Go/No-Go reaction test calculation
const sampleTrials = [
  { isGo: true, responded: true, rtMs: 340, elapsedSec: 5 },
  { isGo: true, responded: true, rtMs: 360, elapsedSec: 12 },
  { isGo: false, responded: false, rtMs: null, elapsedSec: 18 },
  { isGo: true, responded: true, rtMs: 380, elapsedSec: 38 },
  { isGo: false, responded: true, rtMs: 290, elapsedSec: 45 },
];
const metrics = computeReactionMetrics(sampleTrials, 1, 60);
assertEqual(metrics.hits, 3, 'Go hits count');
assertEqual(metrics.commissionErrors, 1, 'No-Go commission error count');
assertEqual(metrics.meanRtMs, 360, 'Mean reaction time ms');
assertEqual(
  combineIntegratedRisk('moderate', { ...metrics, attentionStatus: 'elevated' }),
  'high',
  'Integrated risk escalation check',
);

// 6. Draft auto-save & resume round-trip verification (in-memory localStorage mock)
const memStore = new Map<string, string>();
Object.defineProperty(globalThis, 'window', {
  value: {
    localStorage: {
      getItem: (k: string) => memStore.get(k) ?? null,
      setItem: (k: string, v: string) => {
        memStore.set(k, v);
      },
      removeItem: (k: string) => {
        memStore.delete(k);
      },
    },
  },
  configurable: true,
});

// Empty answers should not leave a stale 0-answer draft
assertEqual(
  saveAssessmentDraft({
    ageGroup: 'adult',
    includeReactionTest: true,
    stage: 'quiz',
    currentIndex: 0,
    answers: {},
  }),
  null,
  'Empty draft should not be saved',
);

// Partial quiz progress should persist and restore cleanly
saveAssessmentDraft({
  ageGroup: 'youth',
  includeReactionTest: true,
  stage: 'quiz',
  currentIndex: 6,
  answers: { 'youth-1': 2, 'youth-2': 1, 'youth-3': 3 },
});
const restored = loadAssessmentDraft();
assertEqual(restored?.ageGroup, 'youth', 'Restored draft ageGroup');
assertEqual(restored?.currentIndex, 6, 'Restored draft question index');
assertEqual(Object.keys(restored?.answers ?? {}).length, 3, 'Restored draft answer count');

clearAssessmentDraft();
assertEqual(loadAssessmentDraft(), null, 'Draft must be cleared after completion or discard');

console.log('All scoring, Go/No-Go metrics, and draft persistence tests passed!');
