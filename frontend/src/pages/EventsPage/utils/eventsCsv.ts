import { api } from '@/utils/api';
import { toIsoDate } from '@/utils/date';
import {
  LOG_CATEGORY_LABELS,
  LOG_STATUS_LABELS,
  type AdminEvent,
} from '@/utils/types/events';
import { ROLE_LABELS } from '@/utils/types/roles';

import { createEventsRequest, type EventLogFilters } from './eventFilters';
import { formatEventDetailedDateTime, getEventUserName } from './eventUtils';
import { getEventTitle } from './eventRegistry';

const EXPORT_PAGE_SIZE = 100;

export async function fetchAllEventsForExport(
  filters: EventLogFilters
): Promise<AdminEvent[]> {
  const firstPage = await api.Admin.getEventsPage(
    createEventsRequest(filters, EXPORT_PAGE_SIZE, 0)
  );

  const events = [...firstPage.events];

  while (events.length < firstPage.count) {
    const page = await api.Admin.getEventsPage(
      createEventsRequest(filters, EXPORT_PAGE_SIZE, events.length)
    );

    if (page.events.length === 0) {
      break;
    }

    events.push(...page.events);
  }

  return events;
}

function escapeCsvValue(value: string): string {
  if (/[";\n\r]/.test(value)) {
    return `"${value.replace(/"/g, '""')}"`;
  }

  return value;
}

export function downloadEventsCsv(events: AdminEvent[]): void {
  const header = [
    'Время',
    'Событие',
    'Категория',
    'Статус',
    'Пользователь',
    'Email',
    'Роль',
    'UserID',
    'ID события',
  ];

  const rows = events.map((event) => [
    formatEventDetailedDateTime(event.createdAt),
    getEventTitle(event),
    LOG_CATEGORY_LABELS[event.category],
    LOG_STATUS_LABELS[event.status],
    getEventUserName(event.user),
    event.user.email,
    ROLE_LABELS[event.user.role],
    event.user.id,
    event.id,
  ]);

  const csv = [header, ...rows]
    .map((row) => row.map(escapeCsvValue).join(';'))
    .join('\r\n');

  const blob = new Blob([`\uFEFF${csv}`], {
    type: 'text/csv;charset=utf-8;',
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');

  link.href = url;
  link.download = `events_${toIsoDate(new Date())}.csv`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 0);
}
