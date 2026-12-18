import { api } from '@/utils/api';
import type { AdminEvent } from '@/utils/types/events';
import { keepPreviousData, useQuery } from '@tanstack/react-query';

import { createEventsRequest, type EventLogFilters } from './eventFilters';

const PAGE_SIZE = 100;

export type EventsPageData = {
  events: AdminEvent[];
  total: number;
};

/**
 * Загружает все события, подходящие под серверные фильтры. DataTable сортирует
 * строки на клиенте, поэтому нужны все страницы, а не только первая.
 */
async function loadEvents(
  filters: EventLogFilters,
  signal: AbortSignal
): Promise<EventsPageData> {
  const firstPage = await api.Admin.getEventsPage(
    createEventsRequest(filters, PAGE_SIZE, 0),
    signal
  );

  if (firstPage.count <= firstPage.events.length) {
    return { events: firstPage.events, total: firstPage.count };
  }

  const events = [...firstPage.events];
  let previousLength = events.length;

  while (events.length < firstPage.count) {
    const page = await api.Admin.getEventsPage(
      createEventsRequest(filters, PAGE_SIZE, events.length),
      signal
    );

    if (page.events.length === 0) {
      break;
    }

    events.push(...page.events);

    // Защита от бесконечного цикла, если сервер вернул те же строки.
    if (events.length === previousLength) {
      break;
    }

    previousLength = events.length;
  }

  return { events, total: firstPage.count };
}

export function useEventsPageData(filters: EventLogFilters) {
  const query = useQuery({
    queryKey: [
      'events',
      {
        createdFrom: filters.created.from,
        createdTo: filters.created.to,
        name: filters.name,
        status: filters.status,
      },
    ],
    queryFn: ({ signal }) => loadEvents(filters, signal),
    placeholderData: keepPreviousData,
  });

  return {
    events: query.data?.events ?? [],
    total: query.data?.total ?? 0,
    isPending: query.isPending,
    isFetching: query.isFetching,
    isError: query.isError,
    refetch: query.refetch,
  };
}
