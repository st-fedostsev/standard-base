import { formatRuDate, toIsoDate } from '@/utils/date';
import type { AdminUser } from '@/utils/types/moderation';

const pad = (value: number) => String(value).padStart(2, '0');

const SHORT_MONTHS = [
  'янв.',
  'февр.',
  'мар.',
  'апр.',
  'мая',
  'июн.',
  'июл.',
  'авг.',
  'сент.',
  'окт.',
  'нояб.',
  'дек.',
];

export function getEventUserName(user: AdminUser): string {
  return [user.lastName, user.firstName, user.patronymic]
    .filter(Boolean)
    .join(' ');
}

export function getEventUserInitials(user: AdminUser): string {
  return `${user.firstName.charAt(0)}${user.lastName.charAt(0)}`.toUpperCase();
}

/** Локальные дата и время события: ДД.ММ.ГГГГ ЧЧ:ММ. */
export function formatEventDateTime(value: string): string {
  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return '—';
  }

  const dateLabel = formatRuDate(toIsoDate(date));
  const timeLabel = `${pad(date.getHours())}:${pad(date.getMinutes())}`;

  return `${dateLabel} ${timeLabel}`;
}

/** Дата и время для панели события: «23 окт. в 12:38:03». */
export function formatEventDetailedDateTime(value: string): string {
  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return '—';
  }

  const dateLabel = `${date.getDate()} ${SHORT_MONTHS[date.getMonth()]}`;
  const timeLabel = `${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(
    date.getSeconds()
  )}`;

  return `${dateLabel} в ${timeLabel}`;
}
