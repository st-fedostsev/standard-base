import { getCardAuthorName } from '@/pages/CardPage/utils/cardUtils';
import type { DateRangeValue, FilterDef } from '@/utils/types/filters';
import {
  CARD_VISIBILITY_LABELS,
  type CardRow,
  type CardVisibility,
  type GetCardsRequest,
} from '@/utils/types/cards';

export type ModerationCardFilters = {
  created: DateRangeValue;
  search: string;
  authorIds: string[];
  visibility: CardVisibility[];
};

export const DEFAULT_MODERATION_CARD_FILTERS: ModerationCardFilters = {
  created: { from: '', to: '' },
  search: '',
  authorIds: [],
  visibility: [],
};

export function createModerationCardFilterDefs(cards: CardRow[]): FilterDef[] {
  const authors = new Map<string, string>();

  for (const card of cards) {
    authors.set(card.author.id, getCardAuthorName(card.author));
  }

  const authorOptions = [...authors]
    .map(([value, label]) => ({ value, label }))
    .sort((a, b) => a.label.localeCompare(b.label, 'ru'));

  return [
    {
      type: 'dateRange',
      key: 'created',
      fromLabel: 'С',
      toLabel: 'По',
    },
    {
      type: 'search',
      key: 'search',
      placeholder: 'Поиск по заголовку',
    },
    {
      type: 'multiselect',
      key: 'authorIds',
      label: 'Автор',
      options: authorOptions,
      searchable: true,
      width: 220,
    },
    {
      type: 'multiselect',
      key: 'visibility',
      label: 'Доступ',
      options: Object.entries(CARD_VISIBILITY_LABELS).map(([value, label]) => ({
        value,
        label,
      })),
      width: 200,
    },
  ];
}

/** Backend ждёт datetime с таймзоной, а фильтр хранит дату как YYYY-MM-DD. */
function toIsoDateTime(date: string, endOfDay = false): string | null {
  if (!date) {
    return null;
  }

  return `${date}T${endOfDay ? '23:59:59.999' : '00:00:00.000'}Z`;
}

export function createModerationCardsRequest(
  filters: ModerationCardFilters
): GetCardsRequest {
  return {
    created_from: toIsoDateTime(filters.created.from),
    created_to: toIsoDateTime(filters.created.to, true),
    title: filters.search.trim() || null,
    author_ids: null,
    statuses: ['review'],
    categories: null,
    limit: 100,
    offset: 0,
  };
}
