import type { SavedAssessmentRecord } from '../types/assessment';

const STORAGE_KEY = 'focuscheck_adhd_records_v1';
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
