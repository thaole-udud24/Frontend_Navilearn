export type MasteryItemStatus = 'open' | 'in_progress' | 'resolved';
export type MasteryLevel = 'novice' | 'developing' | 'proficient' | 'mastered';
export type LearningState = 'LEARNING' | 'PRACTICING' | 'UNDERSTOOD' | 'APPLIED' | 'DECAY_RISK';

export interface MasteryItem {
  _id: string;
  owner: string;
  title: string;
  content: string;
  status: MasteryItemStatus;
  createdAt: string;
  updatedAt: string;
}

export interface Mastery {
  _id: string;
  concept: { _id: string; name: string } | string;
  score: number;
  level: MasteryLevel;
  learningState: LearningState;
  attemptsCount: number;
  correctCount: number;
  goalScore?: number;
  lastAttemptAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface MasteryProgressConcept {
  concept: { _id: string; name: string };
  score: number;
  level: MasteryLevel;
  attemptsCount: number;
  change: number;
}

export interface MasteryProgressAnalysis {
  assessedCount: number;
  averageScore: number;
  strongCount: number;
  weakCount: number;
  strong: MasteryProgressConcept[];
  weak: MasteryProgressConcept[];
}

export interface MasteryItemFilters {
  page?: number;
  limit?: number;
  status?: MasteryItemStatus;
}

export interface MasteryFilters {
  page?: number;
  limit?: number;
  concept?: string;
  subjectId?: string;
  level?: MasteryLevel;
}

export interface MasteryTrendPoint {
  score: number;
  level: MasteryLevel;
  reason: string;
  at?: string;
}

export interface MasteryReportEntry {
  concept: { _id: string; name: string } | string | null;
  score: number;
  level: MasteryLevel;
  attemptsCount: number;
  goalScore?: number;
  history: MasteryTrendPoint[];
}
