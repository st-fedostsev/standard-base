import { toIsoDateTime } from '@/utils/date';
import type { DateRangeValue, FilterDef } from '@/utils/types/filters';
import {
  LOG_CATEGORY_LABELS,
  LOG_NAME_LABELS,
  LOG_STATUS_LABELS,
  type AdminEvent,
  type AdminEventsRequest,
  type LogCategory,
  type LogName,
  type LogStatus,
} from '@/utils/types/events';

export type EventLogFilters = {
  created: DateRangeValue;
  name: LogName | 'all';
  status: LogStatus | 'all';
  category: LogCategory | 'all';
};

export const DEFAULT_EVENT_LOG_FILTERS: EventLogFilters = {
  created: { from: '', to: '' },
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
    type: 'select',
    key: 'name',
    label: 'Событие',
    allLabel: 'Все события',
    options: Object.entries(LOG_NAME_LABELS).map(([value, label]) => ({
      value,
      label,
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
    // Backend фильтрует по несуществующему LogEvent.category_id, поэтому
    // категорию применяем на клиенте после загрузки событий.
    category: null,
    limit,
    offset,
  };
}

export function filterEvents(
  events: AdminEvent[],
  filters: EventLogFilters
): AdminEvent[] {
  if (filters.category === 'all') {
    return events;
  }

  return events.filter((event) => event.category === filters.category);
}
