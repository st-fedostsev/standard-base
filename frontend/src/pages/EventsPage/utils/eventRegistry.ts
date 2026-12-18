import type { AdminEvent, LogCategory, LogName } from '@/utils/types/events';

/** Дополнительная строка в блоке деталей события. */
export type EventDetailItem = {
  id: string;
  label: string;
  value: string;
};

/**
 * Описание события журнала. Из него строятся название, пояснение, фильтр по
 * типу события и дополнительные поля правой панели.
 */
export type EventDescriptor = {
  category: LogCategory;
  title: string;
  getDetailsSummary?: (event: AdminEvent) => string;
  getDetailsExtraRows?: (event: AdminEvent) => EventDetailItem[];
  isFilterable?: boolean;
};

/**
 * Реестр событий. Тип требует описание для каждого `LogName`, поэтому новое
 * событие нельзя добавить только в одном месте.
 */
export const EVENT_REGISTRY: Record<LogName, EventDescriptor> = {
  card_created: {
    category: 'cards',
    title: 'Создание карточки',
    getDetailsSummary: () => 'Карточка создана',
    getDetailsExtraRows: (event) => [
      {
        id: 'eventId',
        label: 'ID события',
        value: event.id,
      },
    ],
  },
};

export function getEventDescriptor(
  eventName: string
): EventDescriptor | undefined {
  return EVENT_REGISTRY[eventName as LogName];
}

export function getEventTitle(event: AdminEvent): string {
  return getEventDescriptor(event.name)?.title ?? event.name;
}

export function getEventDetailsSummary(event: AdminEvent): string {
  return getEventDescriptor(event.name)?.getDetailsSummary?.(event) ?? '';
}

export function getEventDetailsExtraRows(event: AdminEvent): EventDetailItem[] {
  return getEventDescriptor(event.name)?.getDetailsExtraRows?.(event) ?? [];
}

export function getFilterableEvents(): Array<{
  name: LogName;
  descriptor: EventDescriptor;
}> {
  return (Object.keys(EVENT_REGISTRY) as LogName[])
    .map((name) => ({ name, descriptor: EVENT_REGISTRY[name] }))
    .filter(({ descriptor }) => descriptor.isFilterable !== false);
}
