import type { AdminUser } from './moderation';

/** Названия событий журнала, приходящие с backend. */
export type LogName =
  'card_created' | 'invite_created' | 'invite_accepted' | 'invite_revoked';

/** Статусы событий журнала и подписи для интерфейса. */
export const LOG_STATUS_LABELS = {
  unknown: 'Неизвестно',
  successful: 'Успешно',
  failed: 'Ошибка',
} as const;

export type LogStatus = keyof typeof LOG_STATUS_LABELS;

/** Категории событий журнала и подписи для интерфейса. */
export const LOG_CATEGORY_LABELS = {
  cards: 'Карточки',
  invites: 'Приглашения',
} as const;

export type LogCategory = keyof typeof LOG_CATEGORY_LABELS;

/** Событие журнала после преобразования ключей API в camelCase. */
export type AdminEvent = {
  id: string;
  user: AdminUser;
  name: LogName;
  status: LogStatus;
  category: LogCategory;
  createdAt: string;
  correlationId: string | null;
  parentEventId: string | null;
  entityType: string | null;
  entityId: string | null;
  payload: Record<string, unknown> | null;
};

/** Тело запроса журнала событий. */
export type AdminEventsRequest = {
  created_from: string | null;
  created_to: string | null;
  name: LogName | null;
  status: LogStatus | null;
  category: LogCategory | null;
  query: string | null;
  event_id?: string | null;
  correlation_id?: string | null;
  entity_type?: string | null;
  entity_id?: string | null;
  limit: number;
  offset: number;
};

/** Страница журнала событий с общим количеством совпадений. */
export type AdminEventsPage = {
  count: number;
  events: AdminEvent[];
};
