import { useEffect, useState } from 'react';
import { Activity, History } from 'lucide-react';
import HistoryModal from './components/HistoryModal.tsx';
import IntroScreen from './components/IntroScreen.tsx';
import QuizScreen from './components/QuizScreen.tsx';
import ReactionTestScreen from './components/ReactionTestScreen.tsx';
import ResultScreen from './components/ResultScreen.tsx';
import type {
  AgeGroup,
  ReactionTestMetrics,
  SavedAssessmentRecord,
} from './types/assessment.ts';
import { combineIntegratedRisk, evaluateSurvey } from './utils/scoring.ts';
import {
  clearAllAssessmentRecords,
  deleteAssessmentRecord,
  loadSavedRecords,
  saveAssessmentRecord,
} from './utils/storage.ts';

type AppScreen = 'intro' | 'quiz' | 'reaction' | 'result';

export default function App() {
  const [screen, setScreen] = useState<AppScreen>('intro');
  const [ageGroup, setAgeGroup] = useState<AgeGroup>('adult');
  const [includeReactionTest, setIncludeReactionTest] = useState<boolean>(true);

  const [draftAnswers, setDraftAnswers] = useState<Record<string, number>>({});
  const [activeRecord, setActiveRecord] = useState<SavedAssessmentRecord | null>(null);
  const [savedRecords, setSavedRecords] = useState<SavedAssessmentRecord[]>([]);
  const [isHistoryOpen, setIsHistoryOpen] = useState<boolean>(false);
  const [isAddingReactionToExisting, setIsAddingReactionToExisting] = useState<boolean>(false);

  useEffect(() => {
    setSavedRecords(loadSavedRecords());
  }, []);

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
    setIsAddingReactionToExisting(false);
    setScreen('result');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleStartAssessment = () => {
    setDraftAnswers({});
    setIsAddingReactionToExisting(false);
    setScreen('quiz');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleQuizComplete = (answers: Record<string, number>) => {
    setDraftAnswers(answers);
    if (includeReactionTest) {
      setScreen('reaction');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } else {
      finalizeAndSaveRecord(ageGroup, answers, null);
    }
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

  const handleResetToIntro = () => {
    setDraftAnswers({});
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
            onClick={handleResetToIntro}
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
            onSelectAgeGroup={setAgeGroup}
            onToggleReactionTest={setIncludeReactionTest}
            onStart={handleStartAssessment}
            onOpenHistory={() => setIsHistoryOpen(true)}
          />
        )}

        {screen === 'quiz' && (
          <QuizScreen
            ageGroup={ageGroup}
            initialAnswers={draftAnswers}
            onComplete={handleQuizComplete}
            onCancel={handleResetToIntro}
          />
        )}

        {screen === 'reaction' && (
          <ReactionTestScreen
            ageGroup={isAddingReactionToExisting && activeRecord ? activeRecord.ageGroup : ageGroup}
            onComplete={handleReactionComplete}
            onSkip={handleReactionSkip}
          />
        )}

        {screen === 'result' && activeRecord && (
          <ResultScreen
            record={activeRecord}
            totalSavedCount={savedRecords.length}
            onRetakeAll={handleResetToIntro}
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
