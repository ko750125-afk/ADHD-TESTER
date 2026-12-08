import {
  Activity,
  ArrowRight,
  Bookmark,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  History,
  Lock,
  Play,
  ShieldCheck,
  Trash2,
  User,
  Users,
} from 'lucide-react';
import type { AgeGroup, AssessmentDraft } from '../types/assessment.ts';

interface IntroScreenProps {
  selectedAgeGroup: AgeGroup;
  includeReactionTest: boolean;
  savedCount: number;
  savedDraft: AssessmentDraft | null;
  onSelectAgeGroup: (ageGroup: AgeGroup) => void;
  onToggleReactionTest: (include: boolean) => void;
  onStartNew: () => void;
  onResumeDraft: () => void;
  onDiscardDraft: () => void;
  onOpenHistory: () => void;
}

export default function IntroScreen({
  selectedAgeGroup,
  includeReactionTest,
  savedCount,
  savedDraft,
  onSelectAgeGroup,
  onToggleReactionTest,
  onStartNew,
  onResumeDraft,
  onDiscardDraft,
  onOpenHistory,
}: IntroScreenProps) {
  const draftAnsweredCount = savedDraft ? Object.keys(savedDraft.answers).length : 0;
  const draftProgressPct = savedDraft
    ? savedDraft.stage === 'reaction'
      ? 100
      : Math.round((draftAnsweredCount / 18) * 100)
    : 0;

  const draftSavedTime = savedDraft
    ? new Date(savedDraft.updatedAt).toLocaleString('ko-KR', {
        month: '2-digit',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
      })
    : '';

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:py-14">
      {/* Resume Saved Draft Banner (Displayed prominently when an unfinished survey exists) */}
      {savedDraft && (
        <div className="mb-8 rounded-2xl border border-teal-300 bg-teal-50/70 p-5 sm:p-6">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
            <div className="flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-teal-700 px-2.5 py-0.5 text-xs font-semibold text-white">
                  <Bookmark className="h-3 w-3" />
                  진행 중인 설문 임시저장됨
                </span>
                <span className="text-xs font-semibold text-teal-950">
                  {savedDraft.ageGroup === 'adult'
                    ? '성인 본인 자가진단 (WHO ASRS-v1.1)'
                    : '아동·청소년 보호자 관찰 (DSM-5/SNAP-IV)'}
                </span>
                <span className="tabular-nums text-xs text-slate-500">
                  · 마지막 저장 {draftSavedTime}
                </span>
              </div>

              <p className="mt-2 text-sm font-medium text-slate-800">
                {savedDraft.stage === 'reaction'
                  ? '설문 18문항 응답을 모두 마쳤으며, 60초 집중력 반응 검사 단계부터 바로 이어서 진행할 수 있습니다.'
                  : `전체 18문항 중 ${draftAnsweredCount}문항 응답 완료 (${draftProgressPct}%) — Q${savedDraft.currentIndex + 1}번 문항부터 바로 이어서 진행합니다.`}
              </p>

              <div className="mt-2.5 h-1.5 max-w-md overflow-hidden rounded-full bg-teal-200/70">
                <div
                  className="h-full rounded-full bg-teal-700 transition-all"
                  style={{ width: `${draftProgressPct}%` }}
                />
              </div>
            </div>

            <div className="flex shrink-0 flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={onResumeDraft}
                className="inline-flex cursor-pointer items-center gap-2 rounded-xl bg-teal-700 px-5 py-3 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-teal-800"
              >
                <Play className="h-4 w-4 fill-current" />
                이어서 계속하기
              </button>
              <button
                type="button"
                onClick={onDiscardDraft}
                aria-label="임시저장된 설문 삭제"
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 py-3 text-xs font-medium text-slate-600 transition-colors hover:border-rose-300 hover:bg-rose-50 hover:text-rose-700"
              >
                <Trash2 className="h-3.5 w-3.5" />
                삭제
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Asymmetric 2-Column Clinical Assessment Entry */}
      <div className="grid grid-cols-1 items-start gap-10 lg:grid-cols-12">
        {/* Left Column: Editorial & Clinical Framing */}
        <div className="lg:col-span-7 lg:pr-4">
          <div className="inline-flex items-center gap-2 rounded-full border border-teal-200 bg-teal-50 px-3 py-1 text-xs font-semibold tracking-wide text-teal-800">
            <ClipboardCheck className="h-3.5 w-3.5" />
            WHO ASRS-v1.1 · DSM-5 관찰 척도 · Go/No-Go CPT
          </div>

          <h1
            className="mt-5 text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl sm:leading-[1.2]"
            style={{ textWrap: 'balance' }}
          >
            주의집중력과 실행 기능을 입체적으로 점검하는 ADHD 사전 선별 도구
          </h1>

          <p className="mt-4 text-base leading-relaxed text-slate-600">
            단순 총점 합산이 아닌 문항별 공식 선별 임계값과{' '}
            <strong>60초 Go/No-Go 실시간 반응 측정</strong>을 결합하여 부주의, 실행 지연, 충동 조절 경향을 정밀하게 분석합니다.
          </p>

          {/* Key Protocol Specs separated by hairlines */}
          <dl className="mt-8 divide-y divide-slate-200 border-y border-slate-200">
            <div className="flex items-start gap-3.5 py-4">
              <Clock className="mt-0.5 h-5 w-5 shrink-0 text-teal-700" />
              <div>
                <dt className="text-sm font-semibold text-slate-900">
                  최근 6개월간의 일관된 일상 패턴 기준 · 자동 이어하기 지원
                </dt>
                <dd className="mt-0.5 text-xs leading-relaxed text-slate-600">
                  검사 도중 화면을 닫거나 잠시 멈추더라도 응답 내역이 자동 임시저장되어 언제든 멈춘 문항부터 이어서 완료할 수 있습니다.
                </dd>
              </div>
            </div>

            <div className="flex items-start gap-3.5 py-4">
              <Activity className="mt-0.5 h-5 w-5 shrink-0 text-teal-700" />
              <div>
                <dt className="text-sm font-semibold text-slate-900">
                  주관적 설문 + 객관적 반응속도·충동억제 교차 확인
                </dt>
                <dd className="mt-0.5 text-xs leading-relaxed text-slate-600">
                  설문 직후 이어지는 60초 신호 반응 테스트를 통해 평균 반응속도(ms), 주의 일관성, 정지 신호 오반응률을 함께 측정합니다.
                </dd>
              </div>
            </div>

            <div className="flex items-start gap-3.5 py-4">
              <Lock className="mt-0.5 h-5 w-5 shrink-0 text-teal-700" />
              <div>
                <dt className="text-sm font-semibold text-slate-900">
                  외부 서버 전송 없는 100% 브라우저 로컬 저장
                </dt>
                <dd className="mt-0.5 text-xs leading-relaxed text-slate-600">
                  진행 중인 임시 설문과 완료된 검사 기록 모두 현재 기기의 브라우저(localStorage)에만 보관되며 언제든 삭제할 수 있습니다.
                </dd>
              </div>
            </div>
          </dl>

          {savedCount > 0 && (
            <div className="mt-6">
              <button
                type="button"
                onClick={onOpenHistory}
                className="inline-flex cursor-pointer items-center gap-2 text-sm font-semibold text-teal-700 underline-offset-4 hover:text-teal-800 hover:underline"
              >
                <History className="h-4 w-4" />
                이 기기에 저장된 완료 검사 기록 {savedCount}건 비교·열람하기 →
              </button>
            </div>
          )}
        </div>

        {/* Right Column: Interactive Configuration Panel */}
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs sm:p-7 lg:col-span-5">
          <h2 className="text-base font-bold text-slate-900">
            {savedDraft ? '새 검사 처음부터 시작하기' : '검사 대상 및 구성 선택'}
          </h2>
          <p className="mt-1 text-xs text-slate-500">
            연령대에 따라 표준 선별 척도와 판정 기준이 다르게 적용됩니다.
          </p>

          {/* Age Mode Interactive Selector */}
          <div className="mt-4 space-y-3" role="radiogroup" aria-label="검사 대상 연령대 선택">
            <button
              type="button"
              role="radio"
              aria-checked={selectedAgeGroup === 'adult'}
              onClick={() => onSelectAgeGroup('adult')}
              className={`flex w-full cursor-pointer items-start gap-3.5 rounded-xl border p-4 text-left transition-colors ${
                selectedAgeGroup === 'adult'
                  ? 'border-teal-700 bg-teal-50/50 ring-1 ring-teal-700'
                  : 'border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50/60'
              }`}
            >
              <div
                className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${
                  selectedAgeGroup === 'adult'
                    ? 'bg-teal-700 text-white'
                    : 'bg-slate-100 text-slate-600'
                }`}
              >
                <User className="h-4 w-4" />
              </div>
              <div className="flex-1">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-bold text-slate-900">성인 본인 자가진단</span>
                  <span className="rounded bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-700">
                    만 18세 이상
                  </span>
                </div>
                <p className="mt-1 text-xs leading-relaxed text-slate-600">
                  세계보건기구(WHO) 성인 ADHD 자가보고 척도(ASRS-v1.1) 18문항 · 5단계 빈도 응답
                </p>
              </div>
            </button>

            <button
              type="button"
              role="radio"
              aria-checked={selectedAgeGroup === 'youth'}
              onClick={() => onSelectAgeGroup('youth')}
              className={`flex w-full cursor-pointer items-start gap-3.5 rounded-xl border p-4 text-left transition-colors ${
                selectedAgeGroup === 'youth'
                  ? 'border-teal-700 bg-teal-50/50 ring-1 ring-teal-700'
                  : 'border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50/60'
              }`}
            >
              <div
                className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${
                  selectedAgeGroup === 'youth'
                    ? 'bg-teal-700 text-white'
                    : 'bg-slate-100 text-slate-600'
                }`}
              >
                <Users className="h-4 w-4" />
              </div>
              <div className="flex-1">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-bold text-slate-900">아동·청소년 보호자 관찰</span>
                  <span className="rounded bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-700">
                    만 6~17세
                  </span>
                </div>
                <p className="mt-1 text-xs leading-relaxed text-slate-600">
                  DSM-5 / SNAP-IV 핵심 행동 관찰 척도 18문항 · 부모 또는 교사가 관찰 빈도 응답
                </p>
              </div>
            </button>
          </div>

          {/* Go/No-Go Mini Test Toggle */}
          <div className="mt-5 border-t border-slate-100 pt-5">
            <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 transition-colors hover:border-slate-300">
              <input
                type="checkbox"
                checked={includeReactionTest}
                onChange={(e) => onToggleReactionTest(e.target.checked)}
                className="mt-0.5 h-4 w-4 rounded border-slate-300 accent-teal-700"
              />
              <div className="text-xs">
                <span className="font-semibold text-slate-900">
                  설문 후 60초 집중력·충동억제 반응 테스트 함께 진행 (권장)
                </span>
                <p className="mt-0.5 leading-relaxed text-slate-600">
                  {selectedAgeGroup === 'adult'
                    ? '시각 신호에 반응하여 평균 반응속도와 충동 억제 정확도를 함께 측정합니다.'
                    : '보호자 설문 완료 후 자녀가 1분간 직접 화면을 터치하며 주의 지속력을 측정합니다 (도중 건너뛰기 가능).'}
                </p>
              </div>
            </label>
          </div>

          {/* Start CTA (Secondary border style if a draft banner is already the primary action above) */}
          <button
            type="button"
            onClick={onStartNew}
            className={`mt-6 inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl px-5 py-3.5 text-sm font-semibold transition-colors ${
              savedDraft
                ? 'border border-slate-300 bg-white text-slate-800 hover:bg-slate-50'
                : 'bg-teal-700 text-white hover:bg-teal-800 active:bg-teal-900'
            }`}
          >
            {savedDraft
              ? `${selectedAgeGroup === 'adult' ? '성인' : '아동·청소년'} 새 검사 처음부터 시작`
              : selectedAgeGroup === 'adult'
                ? '성인 ADHD 선별 검사 시작하기'
                : '아동·청소년 관찰 검사 시작하기'}
            <ArrowRight className="h-4 w-4" />
          </button>

          {/* Clinical Disclaimer */}
          <div className="mt-4 flex items-start gap-2 text-[11px] leading-relaxed text-slate-500">
            <ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0 text-slate-400" />
            <span>
              본 도구는 의학적 진단을 대체하지 않는 사전 선별 참고 자료입니다. 정확한 진단은 정신건강의학과 전문의의
              면담 및 종합 임상 평가를 통해 이루어집니다.
            </span>
          </div>

          <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 border-t border-slate-100 pt-3 text-[11px] text-slate-400">
            <span className="inline-flex items-center gap-1">
              <CheckCircle2 className="h-3 w-3 text-teal-600" /> 자동 임시저장 지원
            </span>
            <span className="inline-flex items-center gap-1">
              <CheckCircle2 className="h-3 w-3 text-teal-600" /> 키보드 단축키 지원
            </span>
            <span className="inline-flex items-center gap-1">
              <CheckCircle2 className="h-3 w-3 text-teal-600" /> PDF/인쇄 리포트 제공
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
