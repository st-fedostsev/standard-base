import { api } from '@/utils/api';
import type { AdminEvent } from '@/utils/types/events';
import { useInfiniteQuery } from '@tanstack/react-query';

import { createEventsRequest, type EventLogFilters } from './eventFilters';

const PAGE_SIZE = 30;

type EventsPage = {
  rows: AdminEvent[];
  total: number;
};

export function useEventsPageData(filters: EventLogFilters) {
  const query = useInfiniteQuery({
    queryKey: [
      'events',
      {
        createdFrom: filters.created.from,
        createdTo: filters.created.to,
        search: filters.search.trim(),
        name: filters.name,
        status: filters.status,
        category: filters.category,
      },
    ],
    initialPageParam: 0,
    queryFn: async ({ pageParam, signal }): Promise<EventsPage> => {
      const page = await api.Admin.getEventsPage(
        createEventsRequest(filters, PAGE_SIZE, pageParam),
        signal
      );

      return { rows: page.events, total: page.count };
    },
    getNextPageParam: (lastPage, allPages) => {
      const loaded = allPages.reduce(
        (count, page) => count + page.rows.length,
        0
      );

      return loaded < lastPage.total ? loaded : undefined;
    },
  });

  const pages = query.data?.pages ?? [];
  const events = pages.flatMap((page) => page.rows);
  const total = pages[0]?.total ?? 0;

  return {
    events,
    total,
    hasNextPage: query.hasNextPage ?? false,
    isInitialLoading: query.isPending,
    isInitialError: query.isError && events.length === 0,
    isFetchingNextPage: query.isFetchingNextPage,
    isFetchNextPageError: query.isFetchNextPageError,
    fetchNextPage: () =>
      query.fetchNextPage({
        cancelRefetch: false,
      }),
    refetch: () => query.refetch(),
  };
}
