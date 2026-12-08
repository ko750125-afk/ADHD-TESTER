import type { AssessmentDraft, SavedAssessmentRecord } from '../types/assessment.ts';

const STORAGE_KEY = 'focuscheck_adhd_records_v1';
const DRAFT_STORAGE_KEY = 'focuscheck_adhd_draft_v1';
const MAX_RECORDS = 30;

export function loadSavedRecords(): SavedAssessmentRecord[] {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed as SavedAssessmentRecord[];
  } catch {
    return [];
  }
}

export function saveAssessmentRecord(record: SavedAssessmentRecord): SavedAssessmentRecord[] {
  try {
    const existing = loadSavedRecords();
    const updated = [record, ...existing.filter((r) => r.id !== record.id)].slice(0, MAX_RECORDS);
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
    return updated;
  } catch {
    return [];
  }
}

export function deleteAssessmentRecord(id: string): SavedAssessmentRecord[] {
  try {
    const existing = loadSavedRecords();
    const updated = existing.filter((r) => r.id !== id);
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
    return updated;
  } catch {
    return [];
  }
}

export function clearAllAssessmentRecords(): void {
  try {
    window.localStorage.removeItem(STORAGE_KEY);
  } catch {
    // Ignore storage restriction errors
  }
}

export function loadAssessmentDraft(): AssessmentDraft | null {
  try {
    const raw = window.localStorage.getItem(DRAFT_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<AssessmentDraft>;
    if (
      !parsed ||
      (parsed.ageGroup !== 'adult' && parsed.ageGroup !== 'youth') ||
      (parsed.stage !== 'quiz' && parsed.stage !== 'reaction') ||
      typeof parsed.currentIndex !== 'number' ||
      typeof parsed.answers !== 'object' ||
      parsed.answers === null
    ) {
      return null;
    }
    if (Object.keys(parsed.answers).length === 0) {
      return null;
    }
    return {
      ageGroup: parsed.ageGroup,
      includeReactionTest: Boolean(parsed.includeReactionTest),
      stage: parsed.stage,
      currentIndex: Math.max(0, Math.min(17, Math.floor(parsed.currentIndex))),
      answers: parsed.answers as Record<string, number>,
      updatedAt: typeof parsed.updatedAt === 'string' ? parsed.updatedAt : new Date().toISOString(),
    };
  } catch {
    return null;
  }
}

export function saveAssessmentDraft(
  draft: Omit<AssessmentDraft, 'updatedAt'>,
): AssessmentDraft | null {
  try {
    if (Object.keys(draft.answers).length === 0) {
      window.localStorage.removeItem(DRAFT_STORAGE_KEY);
      return null;
    }
    const record: AssessmentDraft = {
      ...draft,
      updatedAt: new Date().toISOString(),
    };
    window.localStorage.setItem(DRAFT_STORAGE_KEY, JSON.stringify(record));
    return record;
  } catch {
    return null;
  }
}

export function clearAssessmentDraft(): void {
  try {
    window.localStorage.removeItem(DRAFT_STORAGE_KEY);
  } catch {
    // Ignore storage restriction errors
  }
}
