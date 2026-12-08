import { api } from '@/utils/api';
import type { AdminUser } from '@/utils/types/moderation';
import { keepPreviousData, useQuery } from '@tanstack/react-query';

import { createUsersRequest, type UserFilters } from './userFilters';

const PAGE_SIZE = 100;

export type UsersPageData = {
  users: AdminUser[];
  total: number;
};

/**
 * Загружает всех пользователей, подходящих под серверные фильтры. DataTable
 * сортирует строки на клиенте, поэтому для корректной сортировки и массового
 * выбора нужны все страницы, а не только первая.
 */
async function loadUsers(
  filters: UserFilters,
  signal: AbortSignal
): Promise<UsersPageData> {
  const firstPage = await api.Admin.getUsersPage(
    createUsersRequest(filters, PAGE_SIZE, 0),
    signal
  );

  if (firstPage.count <= firstPage.users.length) {
    return { users: firstPage.users, total: firstPage.count };
  }

  const users = [...firstPage.users];
  let previousLength = users.length;

  while (users.length < firstPage.count) {
    const page = await api.Admin.getUsersPage(
      createUsersRequest(filters, PAGE_SIZE, users.length),
      signal
    );

    if (page.users.length === 0) {
      break;
    }

    users.push(...page.users);

    // Защита от бесконечного цикла, если сервер вернул те же строки.
    if (users.length === previousLength) {
      break;
    }

    previousLength = users.length;
  }

  return { users, total: firstPage.count };
}

export function useUsersPageData(filters: UserFilters) {
  const query = useQuery({
    queryKey: [
      'users',
      {
        createdFrom: filters.created.from,
        createdTo: filters.created.to,
        query: filters.search.trim(),
        role: filters.role,
      },
    ],
    queryFn: ({ signal }) => loadUsers(filters, signal),
    placeholderData: keepPreviousData,
  });

  return {
    users: query.data?.users ?? [],
    total: query.data?.total ?? 0,
    isPending: query.isPending,
    isFetching: query.isFetching,
    isError: query.isError,
    refetch: query.refetch,
  };
}
