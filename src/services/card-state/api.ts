import { request } from '@/utils/request';
import { ENDPOINTS } from '@/services/endpoints';
import type { ApiSuccess } from '@/types/api.d';
import type { CardStateStats, DueCardsFilters, DueCardState, ReviewGrade } from './types';

export async function listDueCards(filters: DueCardsFilters = {}): Promise<DueCardState[]> {
  const { data } = await request.get<ApiSuccess<DueCardState[]>>(ENDPOINTS.cardStates.due, {
    params: filters,
  });
  return data.data;
}

export async function reviewCard(cardId: string, grade: ReviewGrade): Promise<DueCardState> {
  const { data } = await request.post<ApiSuccess<DueCardState>>(ENDPOINTS.cardStates.review(cardId), { grade });
  return data.data;
}

export async function getCardStateStats(deck?: string, subjectId?: string): Promise<CardStateStats> {
  const { data } = await request.get<ApiSuccess<CardStateStats>>(ENDPOINTS.cardStates.stats, {
    params: { deck, ...(subjectId ? { subjectId } : {}) },
  });
  return data.data;
}

// WP-16 (BR-N11.2) — "Thẻ khó": thẻ bị treo (leech), tách khỏi danh sách đến hạn bình thường.
export async function listSuspendedCards(subjectId?: string): Promise<DueCardState[]> {
  const { data } = await request.get<ApiSuccess<DueCardState[]>>(ENDPOINTS.cardStates.suspended, {
    params: subjectId ? { subjectId } : {},
  });
  return data.data;
}

export async function unsuspendCard(cardId: string): Promise<DueCardState> {
  const { data } = await request.post<ApiSuccess<DueCardState>>(ENDPOINTS.cardStates.unsuspend(cardId));
  return data.data;
}
