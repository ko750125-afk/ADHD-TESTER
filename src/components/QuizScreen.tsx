import { useCallback, useEffect, useState } from 'react';
import { ArrowLeft, ArrowRight, Bookmark, CheckCircle2, HelpCircle } from 'lucide-react';
import { getQuestionsByAgeGroup, getScaleByAgeGroup } from '../data/questions.ts';
import type { AgeGroup } from '../types/assessment.ts';

interface QuizScreenProps {
  ageGroup: AgeGroup;
  initialAnswers: Record<string, number>;
  initialIndex: number;
  onProgressSave: (answers: Record<string, number>, currentIndex: number) => void;
  onComplete: (answers: Record<string, number>) => void;
  onSaveAndExit: (answers: Record<string, number>, currentIndex: number) => void;
}

export default function QuizScreen({
  ageGroup,
  initialAnswers,
  initialIndex,
  onProgressSave,
  onComplete,
  onSaveAndExit,
}: QuizScreenProps) {
  const questions = getQuestionsByAgeGroup(ageGroup);
  const scaleOptions = getScaleByAgeGroup(ageGroup);
  const totalCount = questions.length;

  const [currentIndex, setCurrentIndex] = useState<number>(() =>
    Math.max(0, Math.min(totalCount - 1, initialIndex)),
  );
  const [answers, setAnswers] = useState<Record<string, number>>(initialAnswers);
  const [isTransitioning, setIsTransitioning] = useState<boolean>(false);

  const currentQuestion = questions[currentIndex];
  const selectedValue = answers[currentQuestion.id];
  const answeredCount = Object.keys(answers).length;
  const progressPct = Math.round(((currentIndex + 1) / totalCount) * 100);

  const goToIndex = useCallback(
    (nextIdx: number, currentAnswers: Record<string, number>) => {
      const clamped = Math.max(0, Math.min(totalCount - 1, nextIdx));
      setCurrentIndex(clamped);
      onProgressSave(currentAnswers, clamped);
    },
    [onProgressSave, totalCount],
  );

  const handleSelectOption = useCallback(
    (value: number) => {
      if (isTransitioning) return;

      const updated = {
        ...answers,
        [currentQuestion.id]: value,
      };
      setAnswers(updated);

      if (currentIndex < totalCount - 1) {
        const nextIndex = currentIndex + 1;
        // Persist immediately with nextIndex so closing tab right away resumes cleanly at next question
        onProgressSave(updated, nextIndex);
        setIsTransitioning(true);
        window.setTimeout(() => {
          setCurrentIndex(nextIndex);
          setIsTransitioning(false);
        }, 160);
      } else {
        onProgressSave(updated, currentIndex);
        onComplete(updated);
      }
    },
    [
      answers,
      currentIndex,
      currentQuestion.id,
      isTransitioning,
      onComplete,
      onProgressSave,
      totalCount,
    ],
  );

  // Keyboard shortcuts: 1~5 (or 1~4 for youth), Left/Right arrow navigation
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) {
        return;
      }
      const num = Number(e.key);
      if (!Number.isNaN(num) && num >= 1 && num <= scaleOptions.length) {
        e.preventDefault();
        handleSelectOption(scaleOptions[num - 1].value);
        return;
      }
      if (e.key === 'ArrowLeft' && currentIndex > 0) {
        e.preventDefault();
        goToIndex(currentIndex - 1, answers);
      } else if (
        e.key === 'ArrowRight' &&
        selectedValue !== undefined &&
        currentIndex < totalCount - 1
      ) {
        e.preventDefault();
        goToIndex(currentIndex + 1, answers);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    answers,
    currentIndex,
    goToIndex,
    handleSelectOption,
    scaleOptions,
    selectedValue,
    totalCount,
  ]);

  return (
    <section className="mx-auto max-w-2xl px-4 py-8 sm:py-12">
      {/* Top Progress & Context Header */}
      <div className="mb-6">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-medium text-slate-600">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-semibold text-teal-800">
              {ageGroup === 'adult' ? '성인 자가진단 (ASRS-v1.1)' : '아동·청소년 보호자 관찰'}
            </span>
            <span className="text-slate-300">·</span>
            <span>
              {currentQuestion.domain === 'inattention' ? '부주의 영역' : '과잉행동·충동성 영역'}
            </span>
            {ageGroup === 'adult' && currentQuestion.isCorePartA && (
              <span className="rounded bg-teal-50 px-1.5 py-0.5 text-[11px] font-semibold text-teal-800">
                Part A 핵심 선별
              </span>
            )}
          </div>

          <div className="flex items-center gap-3">
            {answeredCount > 0 && (
              <span className="inline-flex items-center gap-1 text-[11px] font-medium text-emerald-700">
                <CheckCircle2 className="h-3.5 w-3.5" />
                자동 저장됨 ({answeredCount}/{totalCount})
              </span>
            )}
            <span className="tabular-nums font-bold text-slate-900">
              {String(currentIndex + 1).padStart(2, '0')} / {totalCount}
            </span>
          </div>
        </div>

        {/* Clean Progress Track */}
        <div className="mt-2.5 h-1.5 w-full overflow-hidden rounded-full bg-slate-200">
          <div
            className="h-full bg-teal-700 transition-all duration-200 ease-out"
            style={{ width: `${progressPct}%` }}
          />
        </div>
      </div>

      {/* Single Question Focus Surface */}
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs sm:p-8">
        <p className="text-xs font-medium text-slate-500">
          {ageGroup === 'adult'
            ? '최근 6개월 동안의 일상·업무 경험을 떠올리며 선택해 주세요.'
            : '최근 6개월 이상 가정·학교에서 또래와 비교해 관찰된 빈도를 선택해 주세요.'}
        </p>

        <h2
          className="mt-3 text-xl font-bold leading-snug text-slate-900 sm:text-2xl"
          style={{ textWrap: 'balance' }}
        >
          Q{currentQuestion.number}. {currentQuestion.text}
        </h2>

        {/* Everyday Context Example */}
        <div className="mt-4 flex items-start gap-2.5 rounded-xl bg-slate-50 px-4 py-3 text-xs leading-relaxed text-slate-600">
          <HelpCircle className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" />
          <div>
            <span className="font-semibold text-slate-700">일상 예시: </span>
            {currentQuestion.example}
          </div>
        </div>

        {/* Large Low-Friction Scale Options */}
        <div
          className="mt-6 space-y-2.5"
          role="radiogroup"
          aria-label={`문항 ${currentQuestion.number} 응답 선택`}
        >
          {scaleOptions.map((opt, idx) => {
            const isSelected = selectedValue === opt.value;
            return (
              <button
                key={opt.value}
                type="button"
                role="radio"
                aria-checked={isSelected}
                onClick={() => handleSelectOption(opt.value)}
                className={`group flex w-full cursor-pointer items-center justify-between rounded-xl border px-4 py-3.5 text-left transition-all ${
                  isSelected
                    ? 'border-teal-700 bg-teal-50/70 ring-1 ring-teal-700'
                    : 'border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50'
                }`}
              >
                <div className="flex items-center gap-3.5">
                  <span
                    className={`tabular-nums flex h-7 w-7 shrink-0 items-center justify-center rounded-md border text-xs font-bold transition-colors ${
                      isSelected
                        ? 'border-teal-700 bg-teal-700 text-white'
                        : 'border-slate-300 bg-slate-50 text-slate-600 group-hover:border-slate-400'
                    }`}
                  >
                    {idx + 1}
                  </span>
                  <div>
                    <div
                      className={`text-sm font-semibold ${
                        isSelected ? 'text-teal-950' : 'text-slate-900'
                      }`}
                    >
                      {opt.label}
                    </div>
                    <div className="mt-0.5 text-xs text-slate-500">{opt.shortDesc}</div>
                  </div>
                </div>

                <div
                  className={`h-4 w-4 shrink-0 rounded-full border transition-colors ${
                    isSelected
                      ? 'border-4 border-teal-700 bg-white'
                      : 'border-slate-300 bg-white'
                  }`}
                />
              </button>
            );
          })}
        </div>

        {/* Bottom Navigation Controls */}
        <div className="mt-7 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-4">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => goToIndex(currentIndex - 1, answers)}
              disabled={currentIndex === 0}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              이전 문항
            </button>

            <button
              type="button"
              onClick={() => onSaveAndExit(answers, currentIndex)}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-100 hover:text-slate-900"
            >
              <Bookmark className="h-3.5 w-3.5 text-teal-700" />
              {answeredCount > 0 ? '임시저장 후 나중에 이어하기' : '처음으로'}
            </button>
          </div>

          <div className="flex items-center gap-3">
            <span className="hidden text-[11px] text-slate-400 sm:inline">
              단축키 숫자{' '}
              <kbd className="rounded border border-slate-200 bg-slate-50 px-1 font-mono">1</kbd>~
              <kbd className="rounded border border-slate-200 bg-slate-50 px-1 font-mono">
                {scaleOptions.length}
              </kbd>
            </span>

            {currentIndex < totalCount - 1 ? (
              <button
                type="button"
                disabled={selectedValue === undefined}
                onClick={() => goToIndex(currentIndex + 1, answers)}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-800 transition-colors hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
              >
                다음
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            ) : (
              <button
                type="button"
                disabled={answeredCount < totalCount}
                onClick={() => onComplete(answers)}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-teal-700 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-teal-800 disabled:cursor-not-allowed disabled:opacity-40"
              >
                설문 완료 및 다음 단계
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
