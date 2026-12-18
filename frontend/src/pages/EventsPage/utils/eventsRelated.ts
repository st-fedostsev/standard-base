import { api } from '@/utils/api';
import type { AdminEvent, AdminEventsRequest } from '@/utils/types/events';

const PAGE_SIZE = 100;

function createRelatedRequest(
  correlationId: string,
  offset: number
): AdminEventsRequest {
  return {
    created_from: null,
    created_to: null,
    name: null,
    status: null,
    category: null,
    query: null,
    correlation_id: correlationId,
    limit: PAGE_SIZE,
    offset,
  };
}

export async function fetchRelatedEvents(
  correlationId: string
): Promise<AdminEvent[]> {
  const firstPage = await api.Admin.getEventsPage(
    createRelatedRequest(correlationId, 0)
  );

  const events = [...firstPage.events];

  while (events.length < firstPage.count) {
    const page = await api.Admin.getEventsPage(
      createRelatedRequest(correlationId, events.length)
    );

    if (page.events.length === 0) {
      break;
    }

    events.push(...page.events);
  }

  return events;
}
