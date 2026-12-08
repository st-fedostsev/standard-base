import {
  CARD_STATUS_OPTIONS,
  CARD_VISIBILITIES,
  DEFAULT_CARD_FILTERS,
  type CardFilters,
  type CardVisibility,
} from '@/utils/types/cards';
import {
  readDateRangeParam,
  readListParam,
  readStringParam,
  writeDateRangeParam,
  writeListParam,
  writeStringParam,
} from '@/utils/filtersUrl';

const CARD_STATUSES = new Set(
  CARD_STATUS_OPTIONS.map((option) => option.value)
);

const CARD_VISIBILITY_VALUES = new Set<string>(CARD_VISIBILITIES);

/** Собирает фильтры карточек из query-параметров. */
export function parseCardFilters(params: URLSearchParams): CardFilters {
  return {
    search: readStringParam(params, 'search'),
    status: readListParam(params, 'status').filter((value) =>
      CARD_STATUSES.has(value)
    ),
    category: readListParam(params, 'category'),
    authorIds: readListParam(params, 'authorIds'),
    visibility: readListParam(params, 'visibility').filter(
      (value): value is CardVisibility => CARD_VISIBILITY_VALUES.has(value)
    ),
    created: readDateRangeParam(
      params,
      'createdFrom',
      'createdTo',
      DEFAULT_CARD_FILTERS.created
    ),
  };
}

/** Записывает фильтры карточек в query-параметры, сохраняя остальные. */
export function applyCardFilters(
  params: URLSearchParams,
  filters: CardFilters
): URLSearchParams {
  const next = new URLSearchParams(params);

  writeStringParam(next, 'search', filters.search);
  writeListParam(next, 'status', filters.status);
  writeListParam(next, 'category', filters.category);
  writeListParam(next, 'authorIds', filters.authorIds);
  writeListParam(next, 'visibility', filters.visibility);
  writeDateRangeParam(next, 'createdFrom', 'createdTo', filters.created);

  return next;
}
