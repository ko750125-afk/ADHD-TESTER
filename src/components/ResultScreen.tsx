import { useState } from 'react';
import {
  Activity,
  AlertTriangle,
  Check,
  CheckCircle2,
  Copy,
  History,
  Play,
  Printer,
  RotateCcw,
  ShieldAlert,
} from 'lucide-react';
import { getGuidance } from '../data/guidance.ts';
import type { RiskLevel, SavedAssessmentRecord } from '../types/assessment.ts';

interface ResultScreenProps {
  record: SavedAssessmentRecord;
  totalSavedCount: number;
  onRetakeAll: () => void;
  onRunReactionNow: () => void;
  onOpenHistory: () => void;
}

const RISK_STYLE: Record<
  RiskLevel,
  {
    badgeText: string;
    bgClass: string;
    borderClass: string;
    textClass: string;
    barClass: string;
  }
> = {
  low: {
    badgeText: '선별 위험도 낮음 · 안정 범위',
    bgClass: 'bg-emerald-50',
    borderClass: 'border-emerald-200',
    textClass: 'text-emerald-800',
    barClass: 'bg-emerald-600',
  },
  moderate: {
    badgeText: '선별 경계 수준 · 생활 관리 및 관찰 권장',
    bgClass: 'bg-amber-50',
    borderClass: 'border-amber-200',
    textClass: 'text-amber-900',
    barClass: 'bg-amber-600',
  },
  high: {
    badgeText: '선별 위험도 높음 · 전문의 상담 권장',
    bgClass: 'bg-rose-50',
    borderClass: 'border-rose-200',
    textClass: 'text-rose-900',
    barClass: 'bg-rose-600',
  },
};

export default function ResultScreen({
  record,
  totalSavedCount,
  onRetakeAll,
  onRunReactionNow,
  onOpenHistory,
}: ResultScreenProps) {
  const [copied, setCopied] = useState(false);

  const { survey, reaction, integratedRisk, ageGroup, createdAt } = record;
  const riskTheme = RISK_STYLE[integratedRisk];
  const guidance = getGuidance(ageGroup, survey.dominantSubtype);

  const formattedDate = new Date(createdAt).toLocaleString('ko-KR', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  });

  const handleCopySummary = async () => {
    const lines = [
      `[FocusCheck ADHD 선별 검사 리포트]`,
      `- 검사 일시: ${formattedDate}`,
      `- 검사 구분: ${ageGroup === 'adult' ? '성인 본인 자가진단 (WHO ASRS-v1.1)' : '아동·청소년 보호자 관찰 (DSM-5/SNAP-IV)'}`,
      `- 종합 판정: ${riskTheme.badgeText}`,
      `- 설문 총점: ${survey.totalScore} / ${survey.maxTotalScore}점 (양성 기준 충족 ${survey.positiveSymptomCount}/18문항)`,
      `- 영역별 점수: 부주의 ${survey.inattentionScore}/${survey.inattentionMax}점 (${survey.inattentionPositiveCount}문항 양성) | 과잉행동·충동성 ${survey.hyperactivityScore}/${survey.hyperactivityMax}점 (${survey.hyperactivityPositiveCount}문항 양성)`,
    ];
    if (reaction) {
      lines.push(
        `- 60초 Go/No-Go 반응 검사: 정확도 ${reaction.accuracyPct}%, 평균 반응속도 ${reaction.meanRtMs}ms (±${reaction.sdRtMs}ms), 목표 누락률 ${reaction.omissionRatePct}%, 정지 실패율 ${reaction.commissionRatePct}%`,
      );
    }
    lines.push(`※ 본 결과는 사전 선별 참고 자료이며 의학적 확정 진단이 아닙니다.`);

    try {
      await navigator.clipboard.writeText(lines.join('\n'));
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2200);
    } catch {
      // Ignore clipboard failures on restricted contexts
    }
  };

  return (
    <div className="mx-auto max-w-4xl px-4 py-8 sm:py-12">
      {/* Top Action Bar */}
      <div className="no-print mb-6 flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-4">
        <div className="text-xs text-slate-500">
          검사 일시: <span className="tabular-nums font-medium text-slate-700">{formattedDate}</span> · 브라우저 로컬 저장됨
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {totalSavedCount > 1 && (
            <button
              type="button"
              onClick={onOpenHistory}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
            >
              <History className="h-3.5 w-3.5 text-teal-700" />
              이전 기록 비교 ({totalSavedCount})
            </button>
          )}
          <button
            type="button"
            onClick={handleCopySummary}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
          >
            {copied ? (
              <>
                <Check className="h-3.5 w-3.5 text-emerald-700" />
                복사 완료
              </>
            ) : (
              <>
                <Copy className="h-3.5 w-3.5" />
                요약 텍스트 복사
              </>
            )}
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
          >
            <Printer className="h-3.5 w-3.5" />
            인쇄 / PDF 저장
          </button>
          <button
            type="button"
            onClick={onRetakeAll}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-teal-700 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-teal-800"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            새 검사 하기
          </button>
        </div>
      </div>

      {/* Section 1: Integrated Diagnostic Headline */}
      <section className={`rounded-2xl border p-6 sm:p-8 ${riskTheme.borderClass} ${riskTheme.bgClass}`}>
        <div className="flex flex-wrap items-center gap-2">
          <span
            className={`inline-flex items-center gap-1.5 rounded-full border bg-white px-3 py-1 text-xs font-bold ${riskTheme.borderClass} ${riskTheme.textClass}`}
          >
            {integratedRisk === 'low' ? (
              <CheckCircle2 className="h-3.5 w-3.5" />
            ) : (
              <AlertTriangle className="h-3.5 w-3.5" />
            )}
            {riskTheme.badgeText}
          </span>
          <span className="rounded-full bg-white/80 px-3 py-1 text-xs font-semibold text-slate-700">
            {ageGroup === 'adult' ? '성인 자가진단 (ASRS-v1.1)' : '아동·청소년 보호자 관찰'} · {guidance.badgeLabel}
          </span>
        </div>

        <h1 className="mt-4 text-xl font-bold leading-snug text-slate-900 sm:text-2xl">
          {survey.headline}
        </h1>
        <p className="mt-2.5 text-sm leading-relaxed text-slate-700">{survey.clinicalSummary}</p>

        {/* Key Numeric Metrics Strip */}
        <div className="mt-6 grid grid-cols-2 gap-4 border-t border-slate-900/10 pt-5 sm:grid-cols-4">
          <div>
            <div className="text-xs text-slate-600">설문 총점</div>
            <div className="tabular-nums mt-1 text-2xl font-bold text-slate-900">
              {survey.totalScore}
              <span className="text-sm font-normal text-slate-500"> / {survey.maxTotalScore}</span>
            </div>
          </div>

          <div>
            <div className="text-xs text-slate-600">
              {ageGroup === 'adult' ? 'Part A 핵심 양성 (기준 4+)' : '전체 기준충족 문항'}
            </div>
            <div className="tabular-nums mt-1 text-2xl font-bold text-slate-900">
              {ageGroup === 'adult' ? survey.partAPositiveCount : survey.positiveSymptomCount}
              <span className="text-sm font-normal text-slate-500">
                {' '}
                / {ageGroup === 'adult' ? survey.partATotalCount : 18}개
              </span>
            </div>
          </div>

          <div>
            <div className="text-xs text-slate-600">부주의 영역 양성</div>
            <div className="tabular-nums mt-1 text-2xl font-bold text-slate-900">
              {survey.inattentionPositiveCount}
              <span className="text-sm font-normal text-slate-500"> / 9문항</span>
            </div>
          </div>

          <div>
            <div className="text-xs text-slate-600">과잉행동·충동성 양성</div>
            <div className="tabular-nums mt-1 text-2xl font-bold text-slate-900">
              {survey.hyperactivityPositiveCount}
              <span className="text-sm font-normal text-slate-500"> / 9문항</span>
            </div>
          </div>
        </div>
      </section>

      {/* Section 2: Domain Breakdown & 4 Life Facets */}
      <section className="mt-8 grid grid-cols-1 gap-8 rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 lg:grid-cols-12">
        {/* Left: 2 Core Domains */}
        <div className="lg:col-span-6">
          <h2 className="text-base font-bold text-slate-900">핵심 증상 2대 축 분석</h2>
          <p className="mt-1 text-xs text-slate-500">
            부주의(실행·집중 유지)와 과잉행동·충동성(억제·조절) 비중을 비교합니다.
          </p>

          <div className="mt-6 space-y-6">
            <div>
              <div className="flex items-baseline justify-between">
                <span className="text-sm font-semibold text-slate-900">부주의 (Inattention)</span>
                <span className="tabular-nums text-xs font-semibold text-slate-700">
                  {survey.inattentionScore}/{survey.inattentionMax}점 ({survey.inattentionPct}%)
                </span>
              </div>
              <div className="mt-2 h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
                <div
                  className="h-full rounded-full bg-teal-700"
                  style={{ width: `${survey.inattentionPct}%` }}
                />
              </div>
              <p className="mt-1.5 text-xs text-slate-500">
                세부 마무리, 계획 수립, 지속 집중, 약속·물건 기억 관련 9문항 중{' '}
                <strong className="text-slate-700">{survey.inattentionPositiveCount}개</strong> 기준 이상
              </p>
            </div>

            <div>
              <div className="flex items-baseline justify-between">
                <span className="text-sm font-semibold text-slate-900">
                  과잉행동 · 충동성 (Hyperactivity / Impulsivity)
                </span>
                <span className="tabular-nums text-xs font-semibold text-slate-700">
                  {survey.hyperactivityScore}/{survey.hyperactivityMax}점 ({survey.hyperactivityPct}%)
                </span>
              </div>
              <div className="mt-2 h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
                <div
                  className="h-full rounded-full bg-slate-700"
                  style={{ width: `${survey.hyperactivityPct}%` }}
                />
              </div>
              <p className="mt-1.5 text-xs text-slate-500">
                착석 유지, 내적 초조함, 순서 기다리기, 대화 끼어들기 관련 9문항 중{' '}
                <strong className="text-slate-700">{survey.hyperactivityPositiveCount}개</strong> 기준 이상
              </p>
            </div>
          </div>
        </div>

        {/* Right: 4 Everyday Life Facets */}
        <div className="border-t border-slate-100 pt-6 lg:col-span-6 lg:border-t-0 lg:border-l lg:pt-0 lg:pl-8">
          <h2 className="text-base font-bold text-slate-900">일상 실행 기능 4개 영역 부담도</h2>
          <p className="mt-1 text-xs text-slate-500">
            실제 생활에서 불편이 집중되는 세부 기능 영역입니다 (높을수록 부담 큼).
          </p>

          <div className="mt-6 space-y-4">
            {survey.facetScores.map((item) => (
              <div key={item.facet}>
                <div className="flex items-center justify-between text-xs">
                  <span className="font-medium text-slate-800">{item.label}</span>
                  <span className="tabular-nums font-semibold text-slate-700">{item.percentage}%</span>
                </div>
                <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-slate-100">
                  <div
                    className={`h-full rounded-full ${
                      item.percentage >= 65
                        ? 'bg-rose-600'
                        : item.percentage >= 40
                          ? 'bg-amber-500'
                          : 'bg-teal-600'
                    }`}
                    style={{ width: `${item.percentage}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Section 3: 60-Second Go/No-Go Objective Reaction Test Metrics */}
      <section className="mt-8 rounded-2xl border border-slate-200 bg-white p-6 sm:p-8">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Activity className="h-5 w-5 text-teal-700" />
            <h2 className="text-base font-bold text-slate-900">
              60초 Go/No-Go 집중력·충동억제 반응 측정 결과
            </h2>
          </div>

          {reaction && (
            <span
              className={`rounded-full px-3 py-1 text-xs font-semibold ${
                reaction.attentionStatus === 'stable'
                  ? 'bg-emerald-50 text-emerald-800'
                  : reaction.attentionStatus === 'caution'
                    ? 'bg-amber-50 text-amber-900'
                    : 'bg-rose-50 text-rose-900'
              }`}
            >
              {reaction.attentionStatus === 'stable'
                ? '반응 안정적'
                : reaction.attentionStatus === 'caution'
                  ? '경미한 변동성 관찰'
                  : '주의 이탈 또는 충동 오반응 높음'}
            </span>
          )}
        </div>

        {reaction ? (
          <>
            <p className="mt-2 text-sm text-slate-600">{reaction.summaryNote}</p>

            <div className="mt-6 grid grid-cols-2 gap-4 border-y border-slate-100 py-5 sm:grid-cols-4">
              <div>
                <div className="text-xs text-slate-500">전체 수행 정확도</div>
                <div className="tabular-nums mt-1 text-xl font-bold text-slate-900">
                  {reaction.accuracyPct}%
                </div>
                <div className="mt-0.5 text-[11px] text-slate-500">
                  총 {reaction.totalTrials}회 신호 제시
                </div>
              </div>

              <div>
                <div className="text-xs text-slate-500">평균 반응속도 (±편차)</div>
                <div className="tabular-nums mt-1 text-xl font-bold text-slate-900">
                  {reaction.meanRtMs} ms
                </div>
                <div className="tabular-nums mt-0.5 text-[11px] text-slate-500">
                  일관성 표준편차 ±{reaction.sdRtMs} ms
                </div>
              </div>

              <div>
                <div className="text-xs text-slate-500">목표 누락률 (부주의)</div>
                <div className="tabular-nums mt-1 text-xl font-bold text-slate-900">
                  {reaction.omissionRatePct}%
                </div>
                <div className="tabular-nums mt-0.5 text-[11px] text-slate-500">
                  Go {reaction.goTrials}회 중 {reaction.omissionErrors}회 놓침
                </div>
              </div>

              <div>
                <div className="text-xs text-slate-500">정지 실패율 (충동성)</div>
                <div className="tabular-nums mt-1 text-xl font-bold text-slate-900">
                  {reaction.commissionRatePct}%
                </div>
                <div className="tabular-nums mt-0.5 text-[11px] text-slate-500">
                  No-Go {reaction.noGoTrials}회 중 {reaction.commissionErrors}회 오반응
                </div>
              </div>
            </div>

            <div className="mt-4 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
              <span className="tabular-nums">
                전반 30초 평균: <strong className="text-slate-700">{reaction.firstHalfRtMs} ms</strong> → 후반 30초 평균:{' '}
                <strong className="text-slate-700">{reaction.secondHalfRtMs} ms</strong> (
                {reaction.fatigueDeltaMs > 0 ? `+${reaction.fatigueDeltaMs} ms 지연` : `${reaction.fatigueDeltaMs} ms`})
              </span>
              <span className="tabular-nums">
                신호 전 예측 클릭: {reaction.anticipatoryClicks}회
              </span>
            </div>
          </>
        ) : (
          <div className="no-print mt-4 flex flex-col items-start justify-between gap-4 rounded-xl bg-slate-50 p-4 sm:flex-row sm:items-center">
            <div className="text-xs leading-relaxed text-slate-600">
              이번 검사에서는 60초 Go/No-Go 집중력 반응 테스트를 건너뛰었습니다. 지금 1분만 투자해 반응 테스트를 수행하면
              현재 설문 리포트에 객관적 반응속도·충동억제 지표가 즉시 통합됩니다.
            </div>
            <button
              type="button"
              onClick={onRunReactionNow}
              className="inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-lg bg-teal-700 px-4 py-2.5 text-xs font-semibold text-white hover:bg-teal-800"
            >
              <Play className="h-3.5 w-3.5" />
              지금 60초 반응 검사 추가하기
            </button>
          </div>
        )}
      </section>

      {/* Section 4: Personalized Practical Coaching Guide */}
      <section className="mt-8 rounded-2xl border border-slate-200 bg-white p-6 sm:p-8">
        <div className="border-b border-slate-100 pb-4">
          <span className="text-xs font-semibold tracking-wider text-teal-700 uppercase">
            ACTIONABLE COACHING GUIDE
          </span>
          <h2 className="mt-1 text-lg font-bold text-slate-900">
            {guidance.badgeLabel}을 위한 맞춤 생활·환경 전략
          </h2>
          <p className="mt-1.5 text-sm leading-relaxed text-slate-600">{guidance.description}</p>
        </div>

        <div className="mt-5 divide-y divide-slate-100">
          {guidance.tips.map((tip, index) => (
            <div key={tip.title} className="py-4 first:pt-1 last:pb-0">
              <div className="flex items-start gap-3">
                <span className="tabular-nums mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-teal-50 text-xs font-bold text-teal-800">
                  {index + 1}
                </span>
                <div>
                  <h3 className="text-sm font-bold text-slate-900">{tip.title}</h3>
                  <p className="mt-1 text-sm leading-relaxed text-slate-700">{tip.action}</p>
                  <p className="mt-1 text-xs text-slate-500">근거: {tip.rationale}</p>
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Medical Disclaimer Footer */}
      <footer className="mt-8 flex items-start gap-3 rounded-xl border border-slate-200 bg-slate-100/70 p-4 text-xs leading-relaxed text-slate-600">
        <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-slate-500" />
        <div>
          <strong className="text-slate-800">의학적 면책 및 전문 상담 안내:</strong> 본 웹앱의 설문(WHO ASRS-v1.1 /
          DSM-5 기반 행동 관찰)과 60초 Go/No-Go 반응 측정 결과는 자기 이해 및 사전 선별(Screening)을 돕기 위한 참고용이며,
          의학적 진단을 대신할 수 없습니다. 수면 장애, 우울, 불안, 갑상선 기능 이상 등도 유사한 집중력 저하를 유발할 수 있으므로,
          일상생활에 지속적인 불편이 있다면 본 리포트를 인쇄하여 정신건강의학과 전문의와 상담하시기 바랍니다.
        </div>
      </footer>
    </div>
  );
}
