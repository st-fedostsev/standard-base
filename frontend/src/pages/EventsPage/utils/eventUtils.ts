import { formatRuDate, toIsoDate } from '@/utils/date';
import type { AdminUser } from '@/utils/types/moderation';

const pad = (value: number) => String(value).padStart(2, '0');

export function getEventUserName(user: AdminUser): string {
  return [user.firstName, user.lastName, user.patronymic]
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
