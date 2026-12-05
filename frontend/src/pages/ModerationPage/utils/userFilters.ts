import type { DateRangeValue, FilterDef } from '@/utils/types/filters';
import type { AdminUser } from '@/utils/types/moderation';
import { ROLE_LABELS, ROLES, type Role } from '@/utils/types/roles';

export type UserFilters = {
  created: DateRangeValue;
  search: string;
  role: Role | 'all';
};

export const DEFAULT_USER_FILTERS: UserFilters = {
  created: { from: '', to: '' },
  search: '',
  role: ROLES.Guest,
};

export const USER_FILTER_DEFS: FilterDef[] = [
  {
    type: 'dateRange',
    key: 'created',
    fromLabel: 'С',
    toLabel: 'По',
  },
  {
    type: 'search',
    key: 'search',
    placeholder: 'Поиск по имени, email или GUID',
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
  const from = filters.created.from;
  const to = filters.created.to;

  return users.filter((user) => {
    if (filters.role !== 'all' && user.role !== filters.role) {
      return false;
    }

    const createdDate = user.createdAt?.slice(0, 10) ?? '';

    if (from && (!createdDate || createdDate < from)) {
      return false;
    }

    if (to && (!createdDate || createdDate > to)) {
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
