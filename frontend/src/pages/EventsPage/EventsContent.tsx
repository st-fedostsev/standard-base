import { useMemo, useState } from 'react';

import { PageLayout } from '@/App/PageLayout';
import { DataTable } from '@/components/DataTable';
import {
  createEmptySelection,
  type TableSelection,
} from '@/components/DataTable/selection';
import { EmptyState } from '@/components/EmptyState';
import { FilterBar } from '@/components/FilterBar';
import { InfiniteScrollable } from '@/components/InfiniteScrollable/InfiniteScrollable';
import { useToast } from '@/components/Toast';
import { useDebouncedValue } from '@/utils/hooks/useDebouncedValue';
import { isFiltered } from '@/utils/types/filters';
import type { AdminEvent } from '@/utils/types/events';
import FileDownloadOutlined from '@mui/icons-material/FileDownloadOutlined';
import HistoryOutlined from '@mui/icons-material/HistoryOutlined';
import SearchOffOutlined from '@mui/icons-material/SearchOffOutlined';
import { Button, Stack, Typography } from '@mui/material';

import { EventDetailsDrawer } from './components/EventDetailsDrawer';
import { EVENT_COLUMNS } from './utils/eventColumns';
import {
  DEFAULT_EVENT_LOG_FILTERS,
  EVENT_LOG_FILTER_DEFS,
  type EventLogFilters,
} from './utils/eventFilters';
import { downloadEventsCsv, fetchAllEventsForExport } from './utils/eventsCsv';
import { useEventsPageData } from './utils/useEventsPageData';

export function EventsContent() {
  const { showToast } = useToast();
  const [filters, setFilters] = useState<EventLogFilters>(
    DEFAULT_EVENT_LOG_FILTERS
  );
  const [selection, setSelection] =
    useState<TableSelection>(createEmptySelection);
  const [selectedEvent, setSelectedEvent] = useState<AdminEvent | null>(null);
  const [isExporting, setIsExporting] = useState(false);

  const debouncedSearch = useDebouncedValue(filters.search, 300);

  const queryFilters = useMemo<EventLogFilters>(
    () => ({
      ...filters,
      search: debouncedSearch,
    }),
    [filters, debouncedSearch]
  );

  const {
    events,
    total,
    hasNextPage,
    isInitialLoading,
    isInitialError,
    isFetchingNextPage,
    isFetchNextPageError,
    fetchNextPage,
    refetch,
  } = useEventsPageData(queryFilters);

  const hasFilters = isFiltered(queryFilters, DEFAULT_EVENT_LOG_FILTERS);

  const countLabel = hasFilters
    ? `Найдено: ${total}`
    : `Всего событий: ${total}`;

  const isPageEmpty =
    !isInitialLoading && !isInitialError && !hasNextPage && events.length === 0;

  const emptyState = hasFilters ? (
    <EmptyState
      icon={SearchOffOutlined}
      title='Ничего не найдено'
      description='Измените фильтры или сбросьте их.'
      action={
        <Button
          variant='text'
          onClick={() => setFilters(DEFAULT_EVENT_LOG_FILTERS)}
        >
          Сбросить фильтры
        </Button>
      }
    />
  ) : (
    <EmptyState
      icon={HistoryOutlined}
      title='Событий пока нет'
      description='Здесь появятся события системы.'
    />
  );

  const handleExport = async () => {
    if (isExporting) return;

    setIsExporting(true);

    try {
      const exportEvents = await fetchAllEventsForExport(queryFilters);
      downloadEventsCsv(exportEvents);
      showToast({ message: 'События выгружены в CSV', use: 'success' });
    } catch {
      showToast({ message: 'Не удалось выгрузить события', use: 'error' });
    } finally {
      setIsExporting(false);
    }
  };

  const retryNextPage = () => fetchNextPage().then(() => undefined);

  return (
    <>
      <PageLayout
        title='Журнал событий'
        isLoading={isInitialLoading}
        isError={isInitialError}
        errorTitle='Не удалось загрузить журнал событий'
        errorDescription='Проверьте соединение и попробуйте снова.'
        onRetry={() => void refetch()}
        isRetrying={isInitialLoading}
        isEmpty={isPageEmpty}
        emptyState={emptyState}
        filters={
          <FilterBar
            defs={EVENT_LOG_FILTER_DEFS}
            value={filters}
            defaults={DEFAULT_EVENT_LOG_FILTERS}
            onChange={setFilters}
          />
        }
      >
        <InfiniteScrollable
          hasMore={hasNextPage}
          isLoadingMore={isFetchingNextPage}
          onLoadMore={() => fetchNextPage().then(() => undefined)}
          loadMoreError={isFetchNextPageError}
          onRetry={retryNextPage}
        >
          <DataTable<AdminEvent>
            toolbarStart={
              <Stack
                direction='row'
                spacing={1.5}
                sx={{ alignItems: 'center', flexWrap: 'wrap' }}
              >
                <Typography
                  variant='subtitle1'
                  sx={{ fontWeight: 600, fontSize: 18 }}
                >
                  {countLabel}
                </Typography>

                <Button
                  variant='contained'
                  size='small'
                  startIcon={<FileDownloadOutlined />}
                  onClick={() => void handleExport()}
                  disabled={isInitialLoading || isExporting || total === 0}
                >
                  {isExporting ? 'Выгрузка…' : 'Выгрузить'}
                </Button>
              </Stack>
            }
            columns={EVENT_COLUMNS}
            rows={events}
            getRowId={(event) => event.id}
            totalMatchingCount={events.length}
            showViewSwitcher={false}
            selection={selection}
            onSelectionChange={setSelection}
            onRowClick={setSelectedEvent}
            empty={emptyState}
          />
        </InfiniteScrollable>
      </PageLayout>

      <EventDetailsDrawer
        event={selectedEvent}
        onClose={() => setSelectedEvent(null)}
        onSelectEvent={setSelectedEvent}
      />
    </>
  );
}
