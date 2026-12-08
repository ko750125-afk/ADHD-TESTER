import { useCallback, useEffect, useState } from 'react';
import { Activity, Bookmark, History } from 'lucide-react';
import HistoryModal from './components/HistoryModal.tsx';
import IntroScreen from './components/IntroScreen.tsx';
import QuizScreen from './components/QuizScreen.tsx';
import ReactionTestScreen from './components/ReactionTestScreen.tsx';
import ResultScreen from './components/ResultScreen.tsx';
import type {
  AgeGroup,
  AssessmentDraft,
  ReactionTestMetrics,
  SavedAssessmentRecord,
} from './types/assessment.ts';
import { combineIntegratedRisk, evaluateSurvey } from './utils/scoring.ts';
import {
  clearAllAssessmentRecords,
  clearAssessmentDraft,
  deleteAssessmentRecord,
  loadAssessmentDraft,
  loadSavedRecords,
  saveAssessmentDraft,
  saveAssessmentRecord,
} from './utils/storage.ts';

type AppScreen = 'intro' | 'quiz' | 'reaction' | 'result';

export default function App() {
  const [screen, setScreen] = useState<AppScreen>('intro');
  const [ageGroup, setAgeGroup] = useState<AgeGroup>('adult');
  const [includeReactionTest, setIncludeReactionTest] = useState<boolean>(true);

  const [draftAnswers, setDraftAnswers] = useState<Record<string, number>>({});
  const [draftIndex, setDraftIndex] = useState<number>(0);
  const [savedDraft, setSavedDraft] = useState<AssessmentDraft | null>(null);

  const [activeRecord, setActiveRecord] = useState<SavedAssessmentRecord | null>(null);
  const [savedRecords, setSavedRecords] = useState<SavedAssessmentRecord[]>([]);
  const [isHistoryOpen, setIsHistoryOpen] = useState<boolean>(false);
  const [isAddingReactionToExisting, setIsAddingReactionToExisting] = useState<boolean>(false);

  useEffect(() => {
    setSavedRecords(loadSavedRecords());
    const existingDraft = loadAssessmentDraft();
    if (existingDraft) {
      setSavedDraft(existingDraft);
      setAgeGroup(existingDraft.ageGroup);
      setIncludeReactionTest(existingDraft.includeReactionTest);
    }
  }, []);

  const persistQuizProgress = useCallback(
    (answers: Record<string, number>, currentIndex: number) => {
      setDraftAnswers(answers);
      setDraftIndex(currentIndex);
      const saved = saveAssessmentDraft({
        ageGroup,
        includeReactionTest,
        stage: 'quiz',
        currentIndex,
        answers,
      });
      setSavedDraft(saved);
    },
    [ageGroup, includeReactionTest],
  );

  const finalizeAndSaveRecord = (
    targetAgeGroup: AgeGroup,
    answers: Record<string, number>,
    reaction: ReactionTestMetrics | null,
    existingId?: string,
  ) => {
    const survey = evaluateSurvey(targetAgeGroup, answers);
    const integratedRisk = combineIntegratedRisk(survey.riskLevel, reaction);

    const record: SavedAssessmentRecord = {
      id: existingId ?? `fc_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      createdAt: new Date().toISOString(),
      ageGroup: targetAgeGroup,
      answers,
      survey,
      reaction,
      integratedRisk,
    };

    const updatedList = saveAssessmentRecord(record);
    setSavedRecords(updatedList);
    setActiveRecord(record);

    if (!existingId) {
      clearAssessmentDraft();
      setSavedDraft(null);
      setDraftAnswers({});
      setDraftIndex(0);
    }

    setIsAddingReactionToExisting(false);
    setScreen('result');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleStartNewAssessment = () => {
    clearAssessmentDraft();
    setSavedDraft(null);
    setDraftAnswers({});
    setDraftIndex(0);
    setIsAddingReactionToExisting(false);
    setScreen('quiz');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleResumeDraft = () => {
    if (!savedDraft) return;
    setAgeGroup(savedDraft.ageGroup);
    setIncludeReactionTest(savedDraft.includeReactionTest);
    setDraftAnswers(savedDraft.answers);
    setDraftIndex(savedDraft.currentIndex);
    setIsAddingReactionToExisting(false);
    setScreen(savedDraft.stage === 'reaction' ? 'reaction' : 'quiz');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleDiscardDraft = () => {
    clearAssessmentDraft();
    setSavedDraft(null);
    setDraftAnswers({});
    setDraftIndex(0);
  };

  const handleQuizComplete = (answers: Record<string, number>) => {
    setDraftAnswers(answers);
    if (includeReactionTest) {
      const saved = saveAssessmentDraft({
        ageGroup,
        includeReactionTest,
        stage: 'reaction',
        currentIndex: 17,
        answers,
      });
      setSavedDraft(saved);
      setScreen('reaction');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } else {
      finalizeAndSaveRecord(ageGroup, answers, null);
    }
  };

  const handleSaveQuizAndExit = (answers: Record<string, number>, currentIndex: number) => {
    persistQuizProgress(answers, currentIndex);
    setScreen('intro');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleReactionComplete = (metrics: ReactionTestMetrics) => {
    if (isAddingReactionToExisting && activeRecord) {
      finalizeAndSaveRecord(
        activeRecord.ageGroup,
        activeRecord.answers,
        metrics,
        activeRecord.id,
      );
    } else {
      finalizeAndSaveRecord(ageGroup, draftAnswers, metrics);
    }
  };

  const handleReactionSkip = () => {
    if (isAddingReactionToExisting && activeRecord) {
      setIsAddingReactionToExisting(false);
      setScreen('result');
    } else {
      finalizeAndSaveRecord(ageGroup, draftAnswers, null);
    }
  };

  const handleNavigateHome = () => {
    // Keep any saved draft intact in localStorage so user can resume from IntroScreen
    setIsAddingReactionToExisting(false);
    setScreen('intro');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
      {/* Clean Diagnostic Top Bar */}
      <header className="no-print sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur-xs">
        <div className="mx-auto flex h-14 max-w-5xl items-center justify-between px-4">
          <button
            type="button"
            onClick={handleNavigateHome}
            className="inline-flex cursor-pointer items-center gap-2 text-left focus:outline-none"
          >
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-teal-700 text-white">
              <Activity className="h-4 w-4" />
            </div>
            <div>
              <span className="text-sm font-bold tracking-tight text-slate-900">FocusCheck</span>
              <span className="ml-2 hidden text-xs text-slate-500 sm:inline">
                ADHD Screening & CPT Suite
              </span>
            </div>
          </button>

          <div className="flex items-center gap-2">
            {savedDraft && screen !== 'quiz' && screen !== 'reaction' && (
              <button
                type="button"
                onClick={handleResumeDraft}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-teal-200 bg-teal-50 px-3 py-1.5 text-xs font-semibold text-teal-800 transition-colors hover:bg-teal-100"
              >
                <Bookmark className="h-3.5 w-3.5" />
                <span>이어하기</span>
                <span className="tabular-nums">
                  ({Object.keys(savedDraft.answers).length}/18)
                </span>
              </button>
            )}

            <button
              type="button"
              onClick={() => setIsHistoryOpen(true)}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50"
            >
              <History className="h-3.5 w-3.5 text-teal-700" />
              <span>검사 기록</span>
              <span className="tabular-nums rounded-full bg-slate-100 px-1.5 py-0.5 text-[11px] font-semibold text-slate-700">
                {savedRecords.length}
              </span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1">
        {screen === 'intro' && (
          <IntroScreen
            selectedAgeGroup={ageGroup}
            includeReactionTest={includeReactionTest}
            savedCount={savedRecords.length}
            savedDraft={savedDraft}
            onSelectAgeGroup={setAgeGroup}
            onToggleReactionTest={setIncludeReactionTest}
            onStartNew={handleStartNewAssessment}
            onResumeDraft={handleResumeDraft}
            onDiscardDraft={handleDiscardDraft}
            onOpenHistory={() => setIsHistoryOpen(true)}
          />
        )}

        {screen === 'quiz' && (
          <QuizScreen
            ageGroup={ageGroup}
            initialAnswers={draftAnswers}
            initialIndex={draftIndex}
            onProgressSave={persistQuizProgress}
            onComplete={handleQuizComplete}
            onSaveAndExit={handleSaveQuizAndExit}
          />
        )}

        {screen === 'reaction' && (
          <ReactionTestScreen
            ageGroup={isAddingReactionToExisting && activeRecord ? activeRecord.ageGroup : ageGroup}
            canSaveForLater={!isAddingReactionToExisting}
            onSaveForLater={handleNavigateHome}
            onComplete={handleReactionComplete}
            onSkip={handleReactionSkip}
          />
        )}

        {screen === 'result' && activeRecord && (
          <ResultScreen
            record={activeRecord}
            totalSavedCount={savedRecords.length}
            onRetakeAll={handleNavigateHome}
            onRunReactionNow={() => {
              setIsAddingReactionToExisting(true);
              setScreen('reaction');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            onOpenHistory={() => setIsHistoryOpen(true)}
          />
        )}
      </main>

      {/* History Modal */}
      {isHistoryOpen && (
        <HistoryModal
          records={savedRecords}
          activeRecordId={activeRecord?.id}
          onSelectRecord={(rec) => {
            setActiveRecord(rec);
            setAgeGroup(rec.ageGroup);
            setScreen('result');
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
          onDeleteRecord={(id) => {
            const next = deleteAssessmentRecord(id);
            setSavedRecords(next);
          }}
          onClearAll={() => {
            clearAllAssessmentRecords();
            setSavedRecords([]);
          }}
          onClose={() => setIsHistoryOpen(false)}
        />
      )}
    </div>
  );
}
