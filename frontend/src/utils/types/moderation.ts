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
  createdAt: string;
};

/** Тело запроса списка пользователей. */
export type AdminUsersRequest = {
  created_from: string | null;
  created_to: string | null;
  query: string | null;
  role: Role | null;
  limit: number;
  offset: number;
};

/** Страница пользователей с общим количеством совпадений. */
export type AdminUsersPage = {
  count: number;
  users: AdminUser[];
};

/** Тело запроса смены роли пользователя. */
export type AdminUpdateUserRequest = {
  id: string;
  role: Role;
};

/** Тело запроса массового удаления пользователей. */
export type AdminDeleteUsersRequest = {
  ids: string[];
};

/** Приглашение пользователя. */
export type AdminInvite = {
  createdAt: string;
  email: string;
  role: Role;
};

/** Тело запроса приглашения пользователя. */
export type InviteUserRequest = {
  email: string;
  role: Role;
};

/** Тело запроса списка приглашений. */
export type AdminInvitesRequest = {
  created_from: string | null;
  created_to: string | null;
  email: string | null;
  role: Role | null;
  limit: number;
  offset: number;
};

/** Страница приглашений с общим количеством совпадений. */
export type AdminInvitesPage = {
  count: number;
  invites: AdminInvite[];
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
