import { getQuestionsByAgeGroup } from '../data/questions.ts';
import type {
  AgeGroup,
  DominantSubtype,
  FacetScore,
  LifeFacet,
  ReactionTestMetrics,
  RiskLevel,
  SurveyEvaluation,
} from '../types/assessment.ts';

const FACET_LABELS: Record<LifeFacet, string> = {
  planning: '계획 및 과제 완수',
  focus: '주의 집중 유지',
  organization: '기억 및 정리·루틴',
  impulse: '충동 및 활동성 조절',
};

export function evaluateSurvey(
  ageGroup: AgeGroup,
  answers: Record<string, number>,
): SurveyEvaluation {
  const questions = getQuestionsByAgeGroup(ageGroup);
  const maxPerQuestion = ageGroup === 'adult' ? 4 : 3;

  let totalScore = 0;
  const maxTotalScore = questions.length * maxPerQuestion;

  let positiveSymptomCount = 0;
  let partAPositiveCount = 0;
  let partATotalCount = 0;

  let inattentionScore = 0;
  let inattentionMax = 0;
  let inattentionPositiveCount = 0;

  let hyperactivityScore = 0;
  let hyperactivityMax = 0;
  let hyperactivityPositiveCount = 0;

  const facetAcc: Record<LifeFacet, { score: number; max: number }> = {
    planning: { score: 0, max: 0 },
    focus: { score: 0, max: 0 },
    organization: { score: 0, max: 0 },
    impulse: { score: 0, max: 0 },
  };

  for (const q of questions) {
    const rawVal = answers[q.id] ?? 0;
    const val = Math.max(0, Math.min(maxPerQuestion, rawVal));
    const isPositive = val >= q.threshold;

    totalScore += val;
    if (isPositive) positiveSymptomCount += 1;

    if (q.isCorePartA) {
      partATotalCount += 1;
      if (isPositive) partAPositiveCount += 1;
    }

    if (q.domain === 'inattention') {
      inattentionScore += val;
      inattentionMax += maxPerQuestion;
      if (isPositive) inattentionPositiveCount += 1;
    } else {
      hyperactivityScore += val;
      hyperactivityMax += maxPerQuestion;
      if (isPositive) hyperactivityPositiveCount += 1;
    }

    facetAcc[q.facet].score += val;
    facetAcc[q.facet].max += maxPerQuestion;
  }

  const totalPercentage = Math.round((totalScore / maxTotalScore) * 100);
  const inattentionPct = Math.round((inattentionScore / inattentionMax) * 100);
  const hyperactivityPct = Math.round((hyperactivityScore / hyperactivityMax) * 100);

  const facetScores: FacetScore[] = (Object.keys(FACET_LABELS) as LifeFacet[]).map((facet) => {
    const { score, max } = facetAcc[facet];
    return {
      facet,
      label: FACET_LABELS[facet],
      score,
      maxScore: max,
      percentage: max > 0 ? Math.round((score / max) * 100) : 0,
    };
  });

  let riskLevel: RiskLevel = 'low';
  if (ageGroup === 'adult') {
    // WHO ASRS-v1.1 standard: Part A >= 4 shaded items OR total >= 9 shaded items OR raw total >= 36
    if (partAPositiveCount >= 4 || positiveSymptomCount >= 9 || totalScore >= 36) {
      riskLevel = 'high';
    } else if (partAPositiveCount >= 2 || positiveSymptomCount >= 5 || totalScore >= 22) {
      riskLevel = 'moderate';
    } else {
      riskLevel = 'low';
    }
  } else {
    // Youth DSM-5 / SNAP-IV observation standard: >= 6 of 9 in either domain => high screening signal
    if (
      inattentionPositiveCount >= 6 ||
      hyperactivityPositiveCount >= 6 ||
      totalScore >= 30
    ) {
      riskLevel = 'high';
    } else if (
      inattentionPositiveCount >= 4 ||
      hyperactivityPositiveCount >= 4 ||
      totalScore >= 18
    ) {
      riskLevel = 'moderate';
    } else {
      riskLevel = 'low';
    }
  }

  let dominantSubtype: DominantSubtype = 'balanced_low';
  if (riskLevel !== 'low') {
    const inattElevated =
      ageGroup === 'adult'
        ? inattentionPositiveCount >= 4 || inattentionPct >= 50
        : inattentionPositiveCount >= 4 || inattentionPct >= 50;
    const hyperElevated =
      ageGroup === 'adult'
        ? hyperactivityPositiveCount >= 4 || hyperactivityPct >= 50
        : hyperactivityPositiveCount >= 4 || hyperactivityPct >= 50;

    if (inattElevated && hyperElevated && Math.abs(inattentionPct - hyperactivityPct) <= 18) {
      dominantSubtype = 'combined';
    } else if (inattentionPct >= hyperactivityPct) {
      dominantSubtype = inattElevated && hyperElevated && hyperactivityPct >= 55
        ? 'combined'
        : 'inattentive';
    } else {
      dominantSubtype = inattElevated && hyperElevated && inattentionPct >= 55
        ? 'combined'
        : 'hyperactive_impulsive';
    }
  }

  const { headline, clinicalSummary } = buildSummaryCopy(
    ageGroup,
    riskLevel,
    partAPositiveCount,
    positiveSymptomCount,
    inattentionPositiveCount,
    hyperactivityPositiveCount,
  );

  return {
    ageGroup,
    totalScore,
    maxTotalScore,
    totalPercentage,
    positiveSymptomCount,
    partAPositiveCount,
    partATotalCount,
    inattentionScore,
    inattentionMax,
    inattentionPositiveCount,
    inattentionPct,
    hyperactivityScore,
    hyperactivityMax,
    hyperactivityPositiveCount,
    hyperactivityPct,
    facetScores,
    riskLevel,
    dominantSubtype,
    headline,
    clinicalSummary,
  };
}

function buildSummaryCopy(
  ageGroup: AgeGroup,
  riskLevel: RiskLevel,
  partAPositiveCount: number,
  positiveSymptomCount: number,
  inattPos: number,
  hyperPos: number,
): { headline: string; clinicalSummary: string } {
  if (ageGroup === 'adult') {
    if (riskLevel === 'high') {
      return {
        headline: '성인 ADHD 핵심 선별 기준 이상의 경향이 확인됩니다 (전문의 상담 권장)',
        clinicalSummary: `WHO ASRS-v1.1 핵심 선별 Part A 6문항 중 ${partAPositiveCount}개(기준 4개 이상), 전체 18문항 중 ${positiveSymptomCount}개 문항에서 기준치 이상의 빈도가 보고되었습니다. 일상 및 업무 피로도를 줄이기 위해 정신건강의학과 전문의의 정확한 평가를 받아 보시는 것을 권장합니다.`,
      };
    }
    if (riskLevel === 'moderate') {
      return {
        headline: '경계 수준의 주의집중·실행 기능 부담이 관찰됩니다 (생활 관리 및 경과 관찰)',
        clinicalSummary: `핵심 선별 Part A ${partAPositiveCount}개, 전체 18문항 중 ${positiveSymptomCount}개 문항에서 유의미한 불편이 보고되었습니다. 수면 부족이나 과도한 스트레스 영향을 함께 점검하며 아래 환경 구조화 가이드를 실천해 보세요.`,
      };
    }
    return {
      headline: '현재 성인 ADHD 선별 위험도가 낮은 안정 범위입니다',
      clinicalSummary: `핵심 선별 Part A ${partAPositiveCount}개, 전체 18문항 중 ${positiveSymptomCount}개로 임상적 선별 기준 미만입니다. 현재의 집중 루틴과 컨디션 관리 습관을 유지하시기 바랍니다.`,
    };
  }

  // Youth mode
  if (riskLevel === 'high') {
    return {
      headline: '아동·청소년 ADHD 관찰 기준 이상의 행동 빈도가 확인됩니다 (전문 평가 권장)',
      clinicalSummary: `보호자 관찰 18문항 중 부주의 영역 ${inattPos}/9개, 과잉행동·충동성 영역 ${hyperPos}/9개 문항에서 '꽤 그렇다' 이상의 빈도가 확인되었습니다(선별 기준 영역별 6개 이상). 가정과 학교에서의 적응을 돕기 위해 소아청소년 정신건강의학과 상담을 권장합니다.`,
    };
  }
  if (riskLevel === 'moderate') {
    return {
      headline: '일부 상황에서 주의 산만 또는 충동적 행동이 관찰됩니다 (세심한 관찰 권장)',
      clinicalSummary: `부주의 영역 ${inattPos}/9개, 과잉행동·충동성 영역 ${hyperPos}/9개 문항이 기준치 이상으로 체크되었습니다. 가정과 학교 두 환경에서 행동이 일관되게 지속되는지 살펴보며 양육 환경 가이드를 적용해 보세요.`,
    };
  }
  return {
    headline: '또래 발달 범위 내의 안정적인 주의·행동 수준으로 관찰됩니다',
    clinicalSummary: `부주의 영역 ${inattPos}/9개, 과잉행동·충동성 영역 ${hyperPos}/9개로 선별 기준 미만입니다. 예측 가능한 일과와 구체적인 칭찬으로 긍정적인 자기조절 습관을 이어가 주세요.`,
  };
}

export interface RawTrialOutcome {
  isGo: boolean;
  responded: boolean;
  rtMs: number | null;
  elapsedSec: number;
}

export function computeReactionMetrics(
  trials: RawTrialOutcome[],
  anticipatoryClicks: number,
  durationSec = 60,
): ReactionTestMetrics {
  const totalTrials = trials.length;
  const goList = trials.filter((t) => t.isGo);
  const noGoList = trials.filter((t) => !t.isGo);

  const goTrials = goList.length;
  const noGoTrials = noGoList.length;

  const hitTrials = goList.filter((t) => t.responded && t.rtMs !== null);
  const hits = hitTrials.length;
  const omissionErrors = goTrials - hits;

  const commissionErrors = noGoList.filter((t) => t.responded).length;
  const correctRejections = noGoTrials - commissionErrors;

  const omissionRatePct = goTrials > 0 ? Math.round((omissionErrors / goTrials) * 100) : 0;
  const commissionRatePct = noGoTrials > 0 ? Math.round((commissionErrors / noGoTrials) * 100) : 0;
  const accuracyPct =
    totalTrials > 0 ? Math.round(((hits + correctRejections) / totalTrials) * 100) : 0;

  const rts = hitTrials.map((t) => t.rtMs as number);
  const meanRtMs = rts.length > 0 ? Math.round(rts.reduce((a, b) => a + b, 0) / rts.length) : 0;

  let sdRtMs = 0;
  if (rts.length > 1) {
    const variance =
      rts.reduce((acc, val) => acc + Math.pow(val - meanRtMs, 2), 0) / rts.length;
    sdRtMs = Math.round(Math.sqrt(variance));
  }

  const midSec = durationSec / 2;
  const firstHalfRts = hitTrials
    .filter((t) => t.elapsedSec <= midSec)
    .map((t) => t.rtMs as number);
  const secondHalfRts = hitTrials
    .filter((t) => t.elapsedSec > midSec)
    .map((t) => t.rtMs as number);

  const firstHalfRtMs =
    firstHalfRts.length > 0
      ? Math.round(firstHalfRts.reduce((a, b) => a + b, 0) / firstHalfRts.length)
      : meanRtMs;
  const secondHalfRtMs =
    secondHalfRts.length > 0
      ? Math.round(secondHalfRts.reduce((a, b) => a + b, 0) / secondHalfRts.length)
      : meanRtMs;
  const fatigueDeltaMs = secondHalfRtMs - firstHalfRtMs;

  let attentionStatus: 'stable' | 'caution' | 'elevated' = 'stable';
  if (omissionRatePct >= 20 || commissionRatePct >= 35 || sdRtMs >= 165 || accuracyPct < 75) {
    attentionStatus = 'elevated';
  } else if (
    omissionRatePct >= 10 ||
    commissionRatePct >= 20 ||
    sdRtMs >= 115 ||
    fatigueDeltaMs >= 75
  ) {
    attentionStatus = 'caution';
  }

  let summaryNote =
    '60초 동안 목표 자극에 안정적인 반응 속도와 일관성을 유지했으며, 비목표 자극에 대한 충동 억제도 양호합니다.';
  if (attentionStatus === 'elevated') {
    if (commissionRatePct >= 35 && omissionRatePct >= 15) {
      summaryNote =
        '비목표 신호에서의 성급한 오반응(충동성 지표)과 목표 신호 누락(주의 이탈 지표)이 함께 높게 관찰되었습니다.';
    } else if (commissionRatePct >= 35) {
      summaryNote =
        '멈춰야 하는 신호(No-Go)에서 반응 억제가 다소 어렵게 나타나 충동적 반응 경향이 관찰되었습니다.';
    } else {
      summaryNote =
        '목표 신호(Go) 누락 또는 반응속도 편차(변동성)가 다소 크게 나타나 주의 지속 피로도가 관찰되었습니다.';
    }
  } else if (attentionStatus === 'caution') {
    summaryNote =
      '전반적인 수행은 양호하나 후반부 반응 속도 저하 또는 간헐적인 오반응·변동성이 관찰되었습니다.';
  }

  return {
    durationSec,
    totalTrials,
    goTrials,
    noGoTrials,
    hits,
    correctRejections,
    omissionErrors,
    commissionErrors,
    omissionRatePct,
    commissionRatePct,
    anticipatoryClicks,
    meanRtMs,
    sdRtMs,
    firstHalfRtMs,
    secondHalfRtMs,
    fatigueDeltaMs,
    accuracyPct,
    attentionStatus,
    summaryNote,
  };
}

export function combineIntegratedRisk(
  surveyRisk: RiskLevel,
  reaction: ReactionTestMetrics | null,
): RiskLevel {
  if (!reaction) return surveyRisk;
  if (surveyRisk === 'high') return 'high';
  if (surveyRisk === 'moderate' && reaction.attentionStatus === 'elevated') {
    return 'high';
  }
  if (surveyRisk === 'low' && reaction.attentionStatus === 'elevated') {
    return 'moderate';
  }
  return surveyRisk;
}
