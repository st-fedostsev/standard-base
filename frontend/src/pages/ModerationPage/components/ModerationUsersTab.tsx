import { useMemo, useState } from 'react';

import { DataTable, SORT_LABELS, type Column } from '@/components/DataTable';
import {
  createEmptySelection,
  isRowSelected,
  type TableSelection,
} from '@/components/DataTable/selection';
import { EmptyState } from '@/components/EmptyState';
import { MassActionsPanel } from '@/components/MassActionsPanel';
import { useToast } from '@/components/Toast';
import { TruncatedText } from '@/components/TruncatedText';
import { api } from '@/utils/api';
import type { AdminUser } from '@/utils/types/moderation';
import { ROLE_LABELS, ROLES } from '@/utils/types/roles';
import CheckCircleOutlined from '@mui/icons-material/CheckCircleOutlined';
import PersonAddAltOutlined from '@mui/icons-material/PersonAddAltOutlined';
import { Avatar, Button, Chip, Stack, Typography } from '@mui/material';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

function getUserName(user: AdminUser): string {
  return [user.firstName, user.lastName, user.patronymic]
    .filter(Boolean)
    .join(' ');
}

function getUserInitials(user: AdminUser): string {
  return `${user.firstName.charAt(0)}${user.lastName.charAt(0)}`.toUpperCase();
}

const USER_COLUMNS: Column<AdminUser>[] = [
  {
    key: 'user',
    title: 'Пользователь',
    sortValue: getUserName,
    sortLabels: SORT_LABELS.text,
    render: (user) => (
      <Stack
        direction='row'
        spacing={1.5}
        sx={{ alignItems: 'center', minWidth: 0 }}
      >
        <Avatar
          src={user.avatarUrl ?? undefined}
          alt=''
          sx={{
            width: 32,
            height: 32,
            bgcolor: '#E0E0E0',
            color: '#616161',
            fontSize: 12,
            fontWeight: 600,
          }}
        >
          {getUserInitials(user)}
        </Avatar>

        <TruncatedText value={getUserName(user)} alwaysShowTooltip />
      </Stack>
    ),
  },
  {
    key: 'email',
    title: 'Email',
    sortValue: (user) => user.email,
    sortLabels: SORT_LABELS.text,
    render: (user) => <TruncatedText value={user.email} alwaysShowTooltip />,
  },
  {
    key: 'role',
    title: 'Роль',
    width: 200,
    sortValue: (user) => ROLE_LABELS[user.role],
    sortLabels: SORT_LABELS.text,
    render: (user) => <Chip size='small' label={ROLE_LABELS[user.role]} />,
  },
];

export function ModerationUsersTab() {
  const { showToast } = useToast();
  const queryClient = useQueryClient();
  const [selection, setSelection] =
    useState<TableSelection>(createEmptySelection);

  const usersQuery = useQuery({
    queryKey: ['moderation-users'],
    queryFn: ({ signal }) =>
      api.Admin.getUsers({ role: null, limit: 100, offset: 0 }, signal),
  });

  const users = useMemo(
    () =>
      (usersQuery.data ?? []).filter(
        (user) =>
          user.emailVerified &&
          (user.role === ROLES.Guest || user.role === ROLES.AuthGuest)
      ),
    [usersQuery.data]
  );

  const approveMutation = useMutation({
    mutationFn: async (ids: string[]) => {
      await Promise.all(
        ids.map((id) => api.Admin.updateUser({ id, role: ROLES.Author }))
      );
    },
    onSuccess: async (_result, ids) => {
      const names = users
        .filter((user) => ids.includes(user.id))
        .map(getUserName);
      const isSingle = names.length === 1;
      const message = isSingle
        ? `Пользователь ${names[0]} принят`
        : `Принято пользователей: ${names.length}`;

      setSelection(createEmptySelection());
      await queryClient.invalidateQueries({ queryKey: ['moderation-users'] });
      await queryClient.invalidateQueries({ queryKey: ['cards'] });
      showToast({ message, use: 'success' });
    },
    onError: () => {
      showToast({ message: 'Не удалось принять пользователя', use: 'error' });
    },
  });

  const approve = (ids: string[]) => {
    if (ids.length === 0 || approveMutation.isPending) {
      return;
    }

    approveMutation.mutate(ids);
  };

  const selectedIds = useMemo(
    () =>
      users
        .filter((user) => isRowSelected(selection, user.id))
        .map((user) => user.id),
    [selection, users]
  );

  return (
    <DataTable<AdminUser>
      toolbarStart={
        usersQuery.isError ? (
          <Button size='small' onClick={() => void usersQuery.refetch()}>
            Повторить
          </Button>
        ) : (
          <Typography
            variant='subtitle1'
            sx={{ fontWeight: 600, fontSize: 18 }}
          >
            Ожидают согласования: {users.length}
          </Typography>
        )
      }
      columns={USER_COLUMNS}
      rows={users}
      getRowId={(user) => user.id}
      totalMatchingCount={users.length}
      showViewSwitcher={false}
      selection={selection}
      onSelectionChange={setSelection}
      isLoading={usersQuery.isPending}
      errorText={
        usersQuery.isError ? 'Не удалось загрузить пользователей' : undefined
      }
      massActionsPanel={({ count, selectAll, clear }) => (
        <MassActionsPanel
          count={count}
          onClear={clear}
          onSelectAll={selectAll}
          actions={[
            {
              id: 'approve-users',
              label: 'Принять',
              icon: CheckCircleOutlined,
              disabled: approveMutation.isPending,
              onClick: () => approve(selectedIds),
            },
          ]}
        />
      )}
      kebabMenu={(user) => [
        {
          id: 'approve-user',
          label: 'Принять',
          icon: CheckCircleOutlined,
          disabled: approveMutation.isPending,
          onClick: () => approve([user.id]),
        },
      ]}
      empty={
        <EmptyState
          icon={PersonAddAltOutlined}
          title='Заявок нет'
          description='Новые пользователи появятся здесь после регистрации.'
        />
      }
    />
  );
}
