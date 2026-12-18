import type { AdminEvent, LogCategory, LogName } from '@/utils/types/events';
import { ROLE_LABELS, type Role } from '@/utils/types/roles';

/** Дополнительная строка в блоке деталей события. */
export type EventDetailItem = {
  id: string;
  label: string;
  value: string;
  copyable?: boolean;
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

function getPayloadString(event: AdminEvent, key: string): string {
  const value = event.payload?.[key];

  return typeof value === 'string' ? value : '';
}

function getPayloadRole(event: AdminEvent): string {
  const role = getPayloadString(event, 'role');

  return ROLE_LABELS[role as Role] ?? role;
}

function getInviteRows(event: AdminEvent): EventDetailItem[] {
  const email = getPayloadString(event, 'email');
  const role = getPayloadRole(event);
  const inviteId = event.entityId ?? event.correlationId ?? '';
  const rows: EventDetailItem[] = [];

  if (email) {
    rows.push({
      id: 'inviteEmail',
      label: 'Email приглашённого',
      value: email,
      copyable: true,
    });
  }

  if (role) {
    rows.push({ id: 'inviteRole', label: 'Роль', value: role });
  }

  if (inviteId) {
    rows.push({
      id: 'inviteId',
      label: 'ID приглашения',
      value: inviteId,
      copyable: true,
    });
  }

  return rows;
}

/**
 * Реестр событий. Тип требует описание для каждого `LogName`, поэтому новое
 * событие нельзя добавить только в одном месте.
 */
export const EVENT_REGISTRY: Record<LogName, EventDescriptor> = {
  card_created: {
    category: 'cards',
    title: 'Создание карточки',
    getDetailsSummary: () => 'Карточка создана',
    getDetailsExtraRows: (event) =>
      event.entityId
        ? [
            {
              id: 'cardId',
              label: 'ID карточки',
              value: event.entityId,
              copyable: true,
            },
          ]
        : [],
  },
  invite_created: {
    category: 'invites',
    title: 'Создано приглашение',
    getDetailsSummary: (event) => {
      const email = getPayloadString(event, 'email');
      return email ? `Приглашение для ${email}` : 'Создано приглашение';
    },
    getDetailsExtraRows: getInviteRows,
  },
  invite_accepted: {
    category: 'invites',
    title: 'Приглашение принято',
    getDetailsSummary: (event) => {
      const email = getPayloadString(event, 'email');
      return email
        ? `Пользователь ${email} принял приглашение`
        : 'Пользователь принял приглашение';
    },
    getDetailsExtraRows: getInviteRows,
  },
  invite_revoked: {
    category: 'invites',
    title: 'Приглашение отозвано',
    getDetailsSummary: (event) => {
      const email = getPayloadString(event, 'email');
      return email
        ? `Приглашение для ${email} отозвано`
        : 'Приглашение отозвано';
    },
    getDetailsExtraRows: getInviteRows,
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
