import { useState } from 'react';
import { Calendar, ChevronRight, Trash2, X } from 'lucide-react';
import type { RiskLevel, SavedAssessmentRecord } from '../types/assessment.ts';

interface HistoryModalProps {
  records: SavedAssessmentRecord[];
  activeRecordId?: string;
  onSelectRecord: (record: SavedAssessmentRecord) => void;
  onDeleteRecord: (id: string) => void;
  onClearAll: () => void;
  onClose: () => void;
}

const RISK_BADGE: Record<RiskLevel, { label: string; className: string }> = {
  low: { label: '안정 범위', className: 'bg-emerald-50 text-emerald-800 border-emerald-200' },
  moderate: { label: '경계·관찰', className: 'bg-amber-50 text-amber-900 border-amber-200' },
  high: { label: '상담 권장', className: 'bg-rose-50 text-rose-900 border-rose-200' },
};

export default function HistoryModal({
  records,
  activeRecordId,
  onSelectRecord,
  onDeleteRecord,
  onClearAll,
  onClose,
}: HistoryModalProps) {
  const [confirmClearAll, setConfirmClearAll] = useState(false);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="history-modal-title"
    >
      <div className="flex max-h-[85vh] w-full max-w-xl flex-col rounded-2xl border border-slate-200 bg-white shadow-xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
          <div>
            <h2 id="history-modal-title" className="text-base font-bold text-slate-900">
              저장된 검사 기록 ({records.length}건)
            </h2>
            <p className="mt-0.5 text-xs text-slate-500">
              모든 기록은 이 브라우저의 localStorage에만 안전하게 보관됩니다.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="닫기"
            className="cursor-pointer rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* List */}
        <div className="flex-1 overflow-y-auto px-6 py-4">
          {records.length === 0 ? (
            <div className="py-12 text-center text-sm text-slate-500">
              저장된 검사 기록이 없습니다.
            </div>
          ) : (
            <ul className="divide-y divide-slate-100">
              {records.map((rec) => {
                const badge = RISK_BADGE[rec.integratedRisk];
                const isCurrent = rec.id === activeRecordId;
                const dateStr = new Date(rec.createdAt).toLocaleString('ko-KR', {
                  year: 'numeric',
                  month: '2-digit',
                  day: '2-digit',
                  hour: '2-digit',
                  minute: '2-digit',
                });

                return (
                  <li key={rec.id} className="flex items-center justify-between gap-3 py-3.5">
                    <button
                      type="button"
                      onClick={() => {
                        onSelectRecord(rec);
                        onClose();
                      }}
                      className="group flex flex-1 cursor-pointer items-start justify-between text-left"
                    >
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-xs font-bold text-slate-900">
                            {rec.ageGroup === 'adult' ? '성인 자가진단' : '아동·청소년 관찰'}
                          </span>
                          <span
                            className={`rounded-full border px-2 py-0.5 text-[11px] font-semibold ${badge.className}`}
                          >
                            {badge.label}
                          </span>
                          {isCurrent && (
                            <span className="rounded bg-teal-50 px-1.5 py-0.5 text-[10px] font-semibold text-teal-800">
                              현재 열람 중
                            </span>
                          )}
                        </div>

                        <div className="tabular-nums mt-1 text-xs text-slate-600">
                          설문 {rec.survey.totalScore}/{rec.survey.maxTotalScore}점 (양성{' '}
                          {rec.survey.positiveSymptomCount}개)
                          {rec.reaction
                            ? ` · 반응정확도 ${rec.reaction.accuracyPct}% (${rec.reaction.meanRtMs}ms)`
                            : ' · 반응검사 미실시'}
                        </div>

                        <div className="tabular-nums mt-1 flex items-center gap-1 text-[11px] text-slate-400">
                          <Calendar className="h-3 w-3" />
                          {dateStr}
                        </div>
                      </div>

                      <ChevronRight className="mt-2 h-4 w-4 shrink-0 text-slate-300 transition-transform group-hover:translate-x-0.5 group-hover:text-teal-700" />
                    </button>

                    <button
                      type="button"
                      onClick={() => onDeleteRecord(rec.id)}
                      aria-label="이 기록 삭제"
                      className="cursor-pointer rounded-lg p-2 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        {/* Footer */}
        {records.length > 0 && (
          <div className="flex items-center justify-between border-t border-slate-200 bg-slate-50 px-6 py-3.5 rounded-b-2xl">
            {!confirmClearAll ? (
              <button
                type="button"
                onClick={() => setConfirmClearAll(true)}
                className="cursor-pointer text-xs font-medium text-rose-700 hover:underline"
              >
                모든 로컬 기록 삭제하기
              </button>
            ) : (
              <div className="flex items-center gap-2">
                <span className="text-xs font-semibold text-rose-800">정말 모두 삭제할까요?</span>
                <button
                  type="button"
                  onClick={() => {
                    onClearAll();
                    setConfirmClearAll(false);
                  }}
                  className="cursor-pointer rounded bg-rose-600 px-2.5 py-1 text-xs font-semibold text-white hover:bg-rose-700"
                >
                  전체 삭제 확인
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmClearAll(false)}
                  className="cursor-pointer rounded border border-slate-300 bg-white px-2.5 py-1 text-xs text-slate-600 hover:bg-slate-100"
                >
                  취소
                </button>
              </div>
            )}

            <button
              type="button"
              onClick={onClose}
              className="cursor-pointer rounded-lg border border-slate-300 bg-white px-3.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100"
            >
              닫기
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
