import { useMemo, useState } from 'react';

import { PageLayout } from '@/App/PageLayout';
import { DataTable } from '@/components/DataTable';
import {
  createEmptySelection,
  type TableSelection,
} from '@/components/DataTable/selection';
import { EmptyState } from '@/components/EmptyState';
import { FilterBar } from '@/components/FilterBar';
import { isFiltered } from '@/utils/types/filters';
import type { AdminEvent } from '@/utils/types/events';
import HistoryOutlined from '@mui/icons-material/HistoryOutlined';
import SearchOffOutlined from '@mui/icons-material/SearchOffOutlined';
import { Button, Typography } from '@mui/material';

import { EventDetailsDrawer } from './components/EventDetailsDrawer';
import { EVENT_COLUMNS } from './utils/eventColumns';
import {
  DEFAULT_EVENT_LOG_FILTERS,
  EVENT_LOG_FILTER_DEFS,
  filterEvents,
  type EventLogFilters,
} from './utils/eventFilters';
import { useEventsPageData } from './utils/useEventsPageData';

export function EventsContent() {
  const [filters, setFilters] = useState<EventLogFilters>(
    DEFAULT_EVENT_LOG_FILTERS
  );
  const [selection, setSelection] =
    useState<TableSelection>(createEmptySelection);
  const [selectedEvent, setSelectedEvent] = useState<AdminEvent | null>(null);

  const { events, total, isPending, isFetching, isError, refetch } =
    useEventsPageData(filters);

  const rows = useMemo(() => filterEvents(events, filters), [events, filters]);

  const hasFilters = isFiltered(filters, DEFAULT_EVENT_LOG_FILTERS);

  const countLabel = hasFilters
    ? `Найдено: ${rows.length}`
    : `Всего событий: ${total}`;

  const isPageEmpty = !isPending && !isError && rows.length === 0;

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

  return (
    <>
      <PageLayout
        title='Журнал событий'
        isLoading={isPending}
        isError={isError && events.length === 0}
        errorTitle='Не удалось загрузить журнал событий'
        errorDescription='Проверьте соединение и попробуйте снова.'
        onRetry={() => void refetch()}
        isRetrying={isFetching}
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
        <DataTable<AdminEvent>
          toolbarStart={
            <Typography
              variant='subtitle1'
              sx={{ fontWeight: 600, fontSize: 18 }}
            >
              {countLabel}
            </Typography>
          }
          columns={EVENT_COLUMNS}
          rows={rows}
          getRowId={(event) => event.id}
          totalMatchingCount={rows.length}
          showViewSwitcher={false}
          selection={selection}
          onSelectionChange={setSelection}
          onRowClick={setSelectedEvent}
          empty={emptyState}
        />
      </PageLayout>

      <EventDetailsDrawer
        event={selectedEvent}
        onClose={() => setSelectedEvent(null)}
      />
    </>
  );
}
