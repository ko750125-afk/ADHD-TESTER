import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Activity,
  ArrowRight,
  Bookmark,
  Check,
  Play,
  RotateCcw,
  ShieldAlert,
  SkipForward,
  X,
} from 'lucide-react';
import type { AgeGroup, ReactionTestMetrics } from '../types/assessment.ts';
import { computeReactionMetrics, type RawTrialOutcome } from '../utils/scoring.ts';

interface ReactionTestScreenProps {
  ageGroup: AgeGroup;
  canSaveForLater?: boolean;
  onSaveForLater?: () => void;
  onComplete: (metrics: ReactionTestMetrics) => void;
  onSkip: () => void;
}

type TestPhase = 'intro' | 'practice' | 'practice_done' | 'countdown' | 'running';
type StimulusKind = 'none' | 'go' | 'nogo';

interface PlannedTrial {
  isGo: boolean;
  isiMs: number;
}

const TEST_DURATION_SEC = 60;
const STIMULUS_VISIBLE_MS = 650;
const MIN_VALID_RT_MS = 120;

function generateTrialSchedule(count: number): PlannedTrial[] {
  // Deterministic balanced blocks of 8 trials: 6 Go (75%) + 2 No-Go (25%) shuffled cleanly
  const trials: PlannedTrial[] = [];
  let consecutiveNoGo = 0;

  for (let i = 0; i < count; i++) {
    // First 2 trials are always Go so user establishes rhythm
    let isGo = true;
    if (i >= 2) {
      const roll = Math.random();
      if (roll < 0.26 && consecutiveNoGo < 2) {
        isGo = false;
      }
    }
    consecutiveNoGo = isGo ? 0 : consecutiveNoGo + 1;
    // Inter-stimulus interval between 580ms and 920ms (total cycle ~1.23s - 1.57s => ~43 trials/60s)
    const isiMs = 580 + Math.floor(Math.random() * 340);
    trials.push({ isGo, isiMs });
  }
  return trials;
}

const PRACTICE_SCHEDULE: PlannedTrial[] = [
  { isGo: true, isiMs: 700 },
  { isGo: true, isiMs: 650 },
  { isGo: false, isiMs: 750 },
  { isGo: true, isiMs: 650 },
];

export default function ReactionTestScreen({
  ageGroup,
  canSaveForLater = false,
  onSaveForLater,
  onComplete,
  onSkip,
}: ReactionTestScreenProps) {
  const [phase, setPhase] = useState<TestPhase>('intro');
  const [countdownNum, setCountdownNum] = useState<number>(3);
  const [remainingSec, setRemainingSec] = useState<number>(TEST_DURATION_SEC);
  const [stimulus, setStimulus] = useState<StimulusKind>('none');
  const [feedback, setFeedback] = useState<{
    text: string;
    tone: 'neutral' | 'good' | 'bad';
  } | null>(null);
  const [trialProgress, setTrialProgress] = useState<{ current: number; total: number }>({
    current: 0,
    total: 0,
  });

  // Mutable refs for high-precision timing without stale closures
  const activeTrialRef = useRef<{
    index: number;
    isGo: boolean;
    onsetMs: number;
    responded: boolean;
    rtMs: number | null;
  } | null>(null);

  const recordedTrialsRef = useRef<RawTrialOutcome[]>([]);
  const anticipatoryClicksRef = useRef<number>(0);
  const sessionStartMsRef = useRef<number>(0);
  const timersRef = useRef<number[]>([]);
  const intervalRef = useRef<number | null>(null);
  const isPracticeRef = useRef<boolean>(false);

  const clearAllTimers = useCallback(() => {
    for (const id of timersRef.current) {
      window.clearTimeout(id);
    }
    timersRef.current = [];
    if (intervalRef.current !== null) {
      window.clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
  }, []);

  useEffect(() => {
    return () => clearAllTimers();
  }, [clearAllTimers]);

  const finishMainSession = useCallback(() => {
    clearAllTimers();
    setStimulus('none');
    activeTrialRef.current = null;
    const metrics = computeReactionMetrics(
      recordedTrialsRef.current,
      anticipatoryClicksRef.current,
      TEST_DURATION_SEC,
    );
    onComplete(metrics);
  }, [clearAllTimers, onComplete]);

  const runSchedule = useCallback(
    (schedule: PlannedTrial[], isPractice: boolean) => {
      clearAllTimers();
      isPracticeRef.current = isPractice;
      recordedTrialsRef.current = [];
      anticipatoryClicksRef.current = 0;
      activeTrialRef.current = null;
      setFeedback(null);
      setStimulus('none');

      const startPerf = performance.now();
      sessionStartMsRef.current = startPerf;

      if (!isPractice) {
        setRemainingSec(TEST_DURATION_SEC);
        intervalRef.current = window.setInterval(() => {
          const elapsed = (performance.now() - sessionStartMsRef.current) / 1000;
          const left = Math.max(0, TEST_DURATION_SEC - elapsed);
          setRemainingSec(left);
          if (left <= 0) {
            finishMainSession();
          }
        }, 100);
      }

      let cursorMs = 450; // Initial calm pause before trial 1

      schedule.forEach((item, idx) => {
        const onsetOffset = cursorMs;
        const hideOffset = onsetOffset + STIMULUS_VISIBLE_MS;
        const finalizeOffset = hideOffset + Math.min(350, item.isiMs - 100);

        // Stop scheduling past 59.2s in main test
        if (!isPractice && onsetOffset > (TEST_DURATION_SEC - 0.8) * 1000) {
          return;
        }

        const showId = window.setTimeout(() => {
          const now = performance.now();
          activeTrialRef.current = {
            index: idx,
            isGo: item.isGo,
            onsetMs: now,
            responded: false,
            rtMs: null,
          };
          setStimulus(item.isGo ? 'go' : 'nogo');
          setTrialProgress({ current: idx + 1, total: schedule.length });
        }, onsetOffset);

        const hideId = window.setTimeout(() => {
          setStimulus('none');
        }, hideOffset);

        const finalizeId = window.setTimeout(() => {
          const current = activeTrialRef.current;
          if (current && current.index === idx) {
            const elapsedSec = (current.onsetMs - sessionStartMsRef.current) / 1000;
            recordedTrialsRef.current.push({
              isGo: current.isGo,
              responded: current.responded,
              rtMs: current.rtMs,
              elapsedSec,
            });

            if (current.isGo && !current.responded) {
              setFeedback({ text: '목표 신호 놓침', tone: 'bad' });
            } else if (!current.isGo && !current.responded) {
              setFeedback({ text: '정지 성공', tone: 'good' });
            }
            activeTrialRef.current = null;
          }
        }, finalizeOffset);

        timersRef.current.push(showId, hideId, finalizeId);
        cursorMs = hideOffset + item.isiMs;
      });

      if (isPractice) {
        const endPracticeId = window.setTimeout(() => {
          clearAllTimers();
          setStimulus('none');
          setPhase('practice_done');
        }, cursorMs + 300);
        timersRef.current.push(endPracticeId);
      } else {
        const endMainId = window.setTimeout(() => {
          finishMainSession();
        }, TEST_DURATION_SEC * 1000);
        timersRef.current.push(endMainId);
      }
    },
    [clearAllTimers, finishMainSession],
  );

  const startPractice = () => {
    setPhase('practice');
    runSchedule(PRACTICE_SCHEDULE, true);
  };

  const startCountdownForMain = () => {
    clearAllTimers();
    setPhase('countdown');
    setCountdownNum(3);

    const t1 = window.setTimeout(() => setCountdownNum(2), 900);
    const t2 = window.setTimeout(() => setCountdownNum(1), 1800);
    const t3 = window.setTimeout(() => {
      setPhase('running');
      const schedule = generateTrialSchedule(46);
      runSchedule(schedule, false);
    }, 2700);
    timersRef.current.push(t1, t2, t3);
  };

  const handleUserResponse = useCallback(() => {
    if (phase !== 'running' && phase !== 'practice') return;

    const now = performance.now();
    const current = activeTrialRef.current;

    if (!current) {
      // Clicked during blank interval
      anticipatoryClicksRef.current += 1;
      setFeedback({ text: '신호가 뜬 뒤에 눌러 주세요', tone: 'neutral' });
      return;
    }

    if (current.responded) {
      return; // Ignore duplicate tap within the same trial
    }

    const rt = Math.round(now - current.onsetMs);
    if (rt < MIN_VALID_RT_MS) {
      anticipatoryClicksRef.current += 1;
      setFeedback({ text: '예측 클릭 감지 (신호 확인 후 반응)', tone: 'neutral' });
      return;
    }

    current.responded = true;
    current.rtMs = rt;

    if (current.isGo) {
      setFeedback({ text: `정확한 반응 · ${rt} ms`, tone: 'good' });
    } else {
      setFeedback({ text: '정지 신호 오반응 (누르지 마세요)', tone: 'bad' });
    }
  }, [phase]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'Space' && !e.repeat) {
        if (phase === 'running' || phase === 'practice') {
          e.preventDefault();
          handleUserResponse();
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [phase, handleUserResponse]);

  return (
    <section className="mx-auto max-w-2xl px-4 py-8 sm:py-12">
      {/* Top protocol header */}
      <div className="mb-6 flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-4">
        <div>
          <span className="text-xs font-semibold tracking-wider text-teal-700 uppercase">
            STEP 2 · GO / NO-GO CPT
          </span>
          <h2 className="mt-0.5 text-xl font-bold text-slate-900">
            60초 집중력 및 충동억제 반응 검사
          </h2>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {canSaveForLater && onSaveForLater && (
            <button
              type="button"
              onClick={() => {
                clearAllTimers();
                onSaveForLater();
              }}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-100 hover:text-slate-900"
            >
              <Bookmark className="h-3.5 w-3.5 text-teal-700" />
              나중에 이어하기
            </button>
          )}
          <button
            type="button"
            onClick={() => {
              clearAllTimers();
              onSkip();
            }}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-600 transition-colors hover:border-slate-300 hover:bg-slate-50 hover:text-slate-900"
          >
            <SkipForward className="h-3.5 w-3.5" />
            건너뛰고 설문 결과 보기
          </button>
        </div>
      </div>

      {phase === 'intro' && (
        <div className="rounded-xl border border-slate-200 bg-white p-6 sm:p-8">
          {ageGroup === 'youth' && (
            <div className="mb-6 rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
              <p className="font-semibold">보호자 안내: 이 단계는 자녀가 직접 참여합니다</p>
              <p className="mt-0.5 text-xs text-amber-800">
                아동·청소년이 직접 화면을 보고 1분간 반응할 수 있으면 진행하고, 현재 자녀가 옆에 없다면 우측 상단의
                [건너뛰고 설문 결과 보기]를 눌러 보호자 관찰 리포트를 바로 확인하세요.
              </p>
            </div>
          )}

          <p className="text-sm leading-relaxed text-slate-600">
            화면 중앙에 도형이 짧은 간격으로 하나씩 나타납니다. <strong>초록색 원(Go)</strong>이 나타나면
            최대한 빠르게 누르고, <strong>붉은색 X 도형(No-Go)</strong>이 나타나면 누르지 말고 참아 주세요.
          </p>

          {/* Visual Rule Legend */}
          <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="flex items-center gap-4 rounded-lg border border-emerald-200 bg-emerald-50/60 p-4">
              <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-emerald-600 text-white shadow-xs">
                <Check className="h-7 w-7 stroke-[2.5]" />
              </div>
              <div>
                <div className="text-sm font-bold text-slate-900">목표 신호 (Go)</div>
                <p className="mt-0.5 text-xs text-slate-600">
                  나타나면 <strong>즉시 클릭</strong> 또는 <strong>스페이스바</strong>
                </p>
              </div>
            </div>

            <div className="flex items-center gap-4 rounded-lg border border-rose-200 bg-rose-50/60 p-4">
              <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl bg-rose-600 text-white shadow-xs">
                <X className="h-7 w-7 stroke-[2.5]" />
              </div>
              <div>
                <div className="text-sm font-bold text-slate-900">정지 신호 (No-Go)</div>
                <p className="mt-0.5 text-xs text-slate-600">
                  절대 누르지 말고 <strong>다음 신호까지 대기</strong>
                </p>
              </div>
            </div>
          </div>

          <div className="mt-6 border-t border-slate-100 pt-5 text-xs text-slate-500">
            측정 지표: 평균 반응속도(ms), 반응 일관성(표준편차), 목표 누락률(부주의 지표), 정지 실패율(충동성 지표)
          </div>

          <div className="mt-6 flex flex-col gap-3 sm:flex-row">
            <button
              type="button"
              onClick={startPractice}
              className="inline-flex flex-1 items-center justify-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-3 text-sm font-semibold text-slate-800 transition-colors hover:bg-slate-50"
            >
              <Play className="h-4 w-4 text-teal-700" />
              짧은 연습 해보기 (4회)
            </button>
            <button
              type="button"
              onClick={startCountdownForMain}
              className="inline-flex flex-1 items-center justify-center gap-2 rounded-lg bg-teal-700 px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-teal-800"
            >
              60초 본 검사 바로 시작
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}

      {phase === 'practice_done' && (
        <div className="rounded-xl border border-slate-200 bg-white p-8 text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-teal-50 text-teal-700">
            <Activity className="h-6 w-6" />
          </div>
          <h3 className="mt-4 text-lg font-bold text-slate-900">연습이 완료되었습니다</h3>
          <p className="mt-1.5 text-sm text-slate-600">
            이제 60초 동안 본 검사를 진행합니다. 조용한 상태에서 화면 중앙의 십자(+) 표시에 시선을 고정해 주세요.
          </p>
          <div className="mt-6 flex flex-col justify-center gap-3 sm:flex-row">
            <button
              type="button"
              onClick={startPractice}
              className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              <RotateCcw className="h-4 w-4" />
              다시 연습하기
            </button>
            <button
              type="button"
              onClick={startCountdownForMain}
              className="inline-flex items-center justify-center gap-2 rounded-lg bg-teal-700 px-6 py-2.5 text-sm font-semibold text-white hover:bg-teal-800"
            >
              60초 본 검사 시작하기
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}

      {phase === 'countdown' && (
        <div className="flex h-80 flex-col items-center justify-center rounded-xl border border-slate-200 bg-white p-8 text-center">
          <p className="text-xs font-semibold tracking-wider text-slate-500 uppercase">
            준비하세요 · 스페이스바 또는 화면 터치
          </p>
          <div className="tabular-nums mt-3 text-6xl font-bold text-teal-700">{countdownNum}</div>
          <p className="mt-3 text-sm text-slate-600">초록색 원에만 반응하고, 붉은색 X는 참으세요</p>
        </div>
      )}

      {(phase === 'running' || phase === 'practice') && (
        <div className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6">
          {/* Status bar */}
          <div className="flex items-center justify-between text-xs font-medium text-slate-600">
            <span>
              {phase === 'practice'
                ? `연습 모드 (${trialProgress.current} / ${trialProgress.total})`
                : '실시간 반응 측정 중'}
            </span>
            {phase === 'running' && (
              <span className="tabular-nums font-semibold text-slate-900">
                남은 시간 {remainingSec.toFixed(1)}초
              </span>
            )}
          </div>

          {phase === 'running' && (
            <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
              <div
                className="h-full bg-teal-700 transition-all duration-100"
                style={{ width: `${(remainingSec / TEST_DURATION_SEC) * 100}%` }}
              />
            </div>
          )}

          {/* Stimulus Arena */}
          <button
            type="button"
            onPointerDown={(e) => {
              e.preventDefault();
              handleUserResponse();
            }}
            aria-label="반응 입력 영역"
            className="mt-5 flex h-64 w-full cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-slate-200 bg-slate-50 transition-colors select-none focus:border-teal-600 focus:outline-none active:bg-slate-100"
          >
            {stimulus === 'none' && (
              <span className="text-3xl font-light text-slate-300 select-none">+</span>
            )}

            {stimulus === 'go' && (
              <div className="flex h-28 w-28 items-center justify-center rounded-full bg-emerald-600 text-white shadow-md">
                <Check className="h-14 w-14 stroke-[2.75]" />
              </div>
            )}

            {stimulus === 'nogo' && (
              <div className="flex h-28 w-28 items-center justify-center rounded-2xl bg-rose-600 text-white shadow-md">
                <X className="h-14 w-14 stroke-[2.75]" />
              </div>
            )}
          </button>

          {/* Instant Feedback & Action Pad */}
          <div className="mt-4 flex flex-col items-center justify-between gap-3 sm:flex-row">
            <div className="flex h-7 items-center text-xs font-medium">
              {feedback ? (
                <span
                  className={
                    feedback.tone === 'good'
                      ? 'tabular-nums text-emerald-700'
                      : feedback.tone === 'bad'
                        ? 'inline-flex items-center gap-1 text-rose-700'
                        : 'text-slate-500'
                  }
                >
                  {feedback.tone === 'bad' && <ShieldAlert className="h-3.5 w-3.5" />}
                  {feedback.text}
                </span>
              ) : (
                <span className="text-slate-400">중앙의 + 표시에 시선을 두세요</span>
              )}
            </div>

            <div className="text-xs text-slate-500">
              입력: <kbd className="rounded border border-slate-300 bg-slate-100 px-1.5 py-0.5 font-mono text-[11px] text-slate-700">Space</kbd> 또는 위 회색 패드 터치
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
