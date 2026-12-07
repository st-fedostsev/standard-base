import { toIsoDateTime } from '@/utils/date';
import type { DateRangeValue, FilterDef } from '@/utils/types/filters';
import type { AdminUsersRequest } from '@/utils/types/moderation';
import { ROLE_LABELS, ROLES, type Role } from '@/utils/types/roles';

export type UserFilters = {
  created: DateRangeValue;
  search: string;
  role: Role | 'all';
};

export const DEFAULT_USER_FILTERS: UserFilters = {
  created: { from: '', to: '' },
  search: '',
  role: 'all',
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
    placeholder: 'Поиск по имени или email',
  },
  {
    type: 'select',
    key: 'role',
    label: 'Роль',
    allLabel: 'Все роли',
    options: Object.values(ROLES).map((role) => ({
      value: role,
      label: ROLE_LABELS[role],
    })),
    width: 220,
  },
];

export function createUsersRequest(
  filters: UserFilters,
  limit: number,
  offset: number
): AdminUsersRequest {
  return {
    created_from: toIsoDateTime(filters.created.from),
    created_to: toIsoDateTime(filters.created.to, true),
    query: filters.search.trim() || null,
    role: filters.role === 'all' ? null : filters.role,
    limit,
    offset,
  };
}
