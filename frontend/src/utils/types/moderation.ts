import type { CardStatus } from './cards';
import type { Role } from './roles';

/** Решение по заявке на согласование. */
export type ModerationAction = 'approve' | 'reject';

/** Пользователь в админском списке. */
export type AdminUser = {
  id: string;
  firstName: string;
  lastName: string;
  patronymic: string | null;
  email: string;
  role: Role;
  emailVerified: boolean;
  avatarUrl: string | null;
};

/** Тело запроса списка пользователей. */
export type AdminUsersRequest = {
  role: Role | null;
  limit: number;
  offset: number;
};

/** Тело запроса смены роли пользователя. */
export type AdminUpdateUserRequest = {
  id: string;
  role: Role;
};

/**
 * Тело запроса обновления карточки. Backend ждёт все поля, даже если они null.
 * Ключи остаются snake_case, потому что запросы не конвертируются клиентом.
 */
export type AdminUpdateCardRequest = {
  id: string;
  title: string | null;
  category_id: string | null;
  status: CardStatus;
};
