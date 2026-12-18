import { toIsoDateTime } from '@/utils/date';
import type { DateRangeValue, FilterDef } from '@/utils/types/filters';
import {
  LOG_CATEGORY_LABELS,
  LOG_STATUS_LABELS,
  type AdminEventsRequest,
  type LogCategory,
  type LogName,
  type LogStatus,
} from '@/utils/types/events';

import { getFilterableEvents } from './eventRegistry';

export type EventLogFilters = {
  created: DateRangeValue;
  search: string;
  name: LogName | 'all';
  status: LogStatus | 'all';
  category: LogCategory | 'all';
};

export const DEFAULT_EVENT_LOG_FILTERS: EventLogFilters = {
  created: { from: '', to: '' },
  search: '',
  name: 'all',
  status: 'all',
  category: 'all',
};

export const EVENT_LOG_FILTER_DEFS: FilterDef[] = [
  {
    type: 'dateRange',
    key: 'created',
    fromLabel: 'С',
    toLabel: 'По',
  },
  {
    type: 'search',
    key: 'search',
    placeholder: 'Поиск по логину, email или ID события',
  },
  {
    type: 'select',
    key: 'name',
    label: 'Событие',
    allLabel: 'Все события',
    options: getFilterableEvents().map(({ name, descriptor }) => ({
      value: name,
      label: descriptor.title,
    })),
    width: 220,
  },
  {
    type: 'select',
    key: 'status',
    label: 'Статус',
    allLabel: 'Все статусы',
    options: Object.entries(LOG_STATUS_LABELS).map(([value, label]) => ({
      value,
      label,
    })),
    width: 200,
  },
  {
    type: 'select',
    key: 'category',
    label: 'Категория',
    allLabel: 'Все категории',
    options: Object.entries(LOG_CATEGORY_LABELS).map(([value, label]) => ({
      value,
      label,
    })),
    width: 200,
  },
];

export function createEventsRequest(
  filters: EventLogFilters,
  limit: number,
  offset: number
): AdminEventsRequest {
  return {
    created_from: toIsoDateTime(filters.created.from),
    created_to: toIsoDateTime(filters.created.to, true),
    name: filters.name === 'all' ? null : filters.name,
    status: filters.status === 'all' ? null : filters.status,
    category: filters.category === 'all' ? null : filters.category,
    query: filters.search.trim() || null,
    limit,
    offset,
  };
}
