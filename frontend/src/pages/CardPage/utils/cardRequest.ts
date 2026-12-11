import { toIsoDateTime } from '@/utils/date';
import {
  CARD_STATUS_LABELS,
  type CardFilters,
  type CardStatus,
  type GetCardsRequest,
} from '@/utils/types/cards';

export const CARDS_PAGE_SIZE = 30;

export type CardFilterRequest = Omit<GetCardsRequest, 'limit' | 'offset'>;

function isCardStatus(value: string): value is CardStatus {
  return Object.prototype.hasOwnProperty.call(CARD_STATUS_LABELS, value);
}

/** Переводит фильтры списка карточек в тело запроса к API. */
export function createCardFilters(filters: CardFilters): CardFilterRequest {
  const statuses = filters.status.filter(isCardStatus);

  return {
    created_from: toIsoDateTime(filters.created.from),
    created_to: toIsoDateTime(filters.created.to, true),
    title: filters.search.trim() || null,
    author_ids: filters.authorIds.length > 0 ? filters.authorIds : null,
    statuses: statuses.length > 0 ? statuses : null,
    categories: filters.category.length > 0 ? filters.category : null,
    visibilities: filters.visibility.length > 0 ? filters.visibility : null,
  };
}

/** Тело запроса страницы списка карточек. */
export function createCardsRequest(
  filters: CardFilters,
  offset: number
): GetCardsRequest {
  return {
    ...createCardFilters(filters),
    limit: CARDS_PAGE_SIZE,
    offset,
  };
}
