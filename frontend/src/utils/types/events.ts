import type { AdminUser } from './moderation';

/** Названия событий журнала и подписи для интерфейса. */
export const LOG_NAME_LABELS = {
  card_created: 'Создание карточки',
} as const;

export type LogName = keyof typeof LOG_NAME_LABELS;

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
};

/** Тело запроса журнала событий. */
export type AdminEventsRequest = {
  created_from: string | null;
  created_to: string | null;
  name: LogName | null;
  status: LogStatus | null;
  category: LogCategory | null;
  limit: number;
  offset: number;
};

/** Страница журнала событий с общим количеством совпадений. */
export type AdminEventsPage = {
  count: number;
  events: AdminEvent[];
};
