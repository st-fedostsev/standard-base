import type { FilterDef } from '@/utils/types/filters';
import type { AdminUser } from '@/utils/types/moderation';
import { ROLES, ROLE_LABELS, type Role } from '@/utils/types/roles';

export type UserFilters = {
  search: string;
  role: Role | 'all';
};

export const DEFAULT_USER_FILTERS: UserFilters = {
  search: '',
  role: ROLES.Guest,
};

export const USER_FILTER_DEFS: FilterDef[] = [
  {
    type: 'search',
    key: 'search',
    placeholder: 'Поиск по имени, email или ID',
  },
  {
    type: 'select',
    key: 'role',
    label: 'Текущая роль',
    allLabel: 'Все роли',
    options: Object.values(ROLES).map((role) => ({
      value: role,
      label: ROLE_LABELS[role],
    })),
    width: 220,
  },
];

export function getUserName(user: AdminUser): string {
  return [user.firstName, user.lastName, user.patronymic]
    .filter(Boolean)
    .join(' ');
}

export function filterUsers(
  users: AdminUser[],
  filters: UserFilters
): AdminUser[] {
  const search = filters.search.trim().toLowerCase();

  return users.filter((user) => {
    if (filters.role !== 'all' && user.role !== filters.role) {
      return false;
    }

    if (search) {
      const name = getUserName(user).toLowerCase();
      const email = user.email.toLowerCase();
      const id = user.id.toLowerCase();

      if (
        !name.includes(search) &&
        !email.includes(search) &&
        !id.includes(search)
      ) {
        return false;
      }
    }

    return true;
  });
}
