export interface AdaptiveConceptRef {
  id: string;
  name: string;
}

export interface NextBestAction {
  concept: AdaptiveConceptRef;
  priority: number;
  reason: string;
}

export interface PriorityQueueItem extends NextBestAction {
  masteryScore: number;
  learningState: string;
}

export interface AdaptiveActivity {
  _id: string;
  owner: string;
  concept: string;
  priority: number;
  reason: string;
  createdAt: string;
}

export interface StartNextBestActionResult {
  activity: AdaptiveActivity;
  concept: AdaptiveConceptRef;
}

export interface ReplanCheckResult {
  needed: boolean;
  missedCount: number;
}

// Set when the unfinished sessions do not fit goal.minutesPerDay before the deadline (v2.1 6.3.4).
// Nothing is dropped or pushed past the deadline; the student decides.
export interface ReplanShortfall {
  missingMinutes: number;
  suggestedMinutesPerDay: number | null;
}

export interface ReplanResult {
  plan: Record<string, unknown>;
  reason: string;
  shortfall: ReplanShortfall | null;
}
