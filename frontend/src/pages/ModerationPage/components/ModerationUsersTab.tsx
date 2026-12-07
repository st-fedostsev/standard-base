import { useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';

import {
  DataTable,
  CellLines,
  SORT_LABELS,
  type Column,
} from '@/components/DataTable';
import {
  createEmptySelection,
  isRowSelected,
  type TableSelection,
} from '@/components/DataTable/selection';
import { EmptyState } from '@/components/EmptyState';
import { FilterBar } from '@/components/FilterBar';
import { MassActionsPanel } from '@/components/MassActionsPanel';
import { NonModalSelect } from '@/components/NonModalSelect';
import { useToast } from '@/components/Toast';
import { TruncatedText } from '@/components/TruncatedText';
import { api } from '@/utils/api';
import type { AdminUser } from '@/utils/types/moderation';
import { ROLE_LABELS, ROLES, type Role } from '@/utils/types/roles';
import CheckCircleOutlined from '@mui/icons-material/CheckCircleOutlined';
import PersonAddAltOutlined from '@mui/icons-material/PersonAddAltOutlined';
import {
  Avatar,
  Button,
  Chip,
  MenuItem,
  Stack,
  Typography,
} from '@mui/material';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import {
  DEFAULT_USER_FILTERS,
  USER_FILTER_DEFS,
  applyUserFilters,
  filterUsers,
  getUserName,
  parseUserFilters,
  type UserFilters,
} from '../utils/userFilters';

type ApproveItem = {
  id: string;
  role: Role;
};

const NEW_ROLE_OPTIONS: Role[] = [ROLES.AuthGuest, ROLES.Author];

function getNewRoleValue(
  user: AdminUser,
  newRoles: Record<string, Role>
): Role {
  return (
    newRoles[user.id] ??
    (user.role === ROLES.Guest ? ROLES.AuthGuest : user.role)
  );
}

function getUserInitials(user: AdminUser): string {
  return `${user.firstName.charAt(0)}${user.lastName.charAt(0)}`.toUpperCase();
}

const wrapSx = {
  whiteSpace: 'normal',
  overflowWrap: 'anywhere',
} as const;

const USER_COLUMNS: Column<AdminUser>[] = [
  {
    key: 'user',
    title: 'Пользователь',
    sortValue: getUserName,
    sortLabels: SORT_LABELS.text,
    render: (user) => (
      <Stack direction='row' spacing={1.5} sx={{ alignItems: 'center' }}>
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

        <CellLines primary={getUserName(user)} secondary={`ID ${user.id}`} />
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
    title: 'Текущая роль',
    width: 220,
    sortValue: (user) => ROLE_LABELS[user.role],
    sortLabels: SORT_LABELS.text,
    render: (user) => (
      <Chip
        size='small'
        label={ROLE_LABELS[user.role]}
        sx={{
          height: 'auto',
          maxWidth: '100%',
          '& .MuiChip-label': {
            ...wrapSx,
            py: 0.5,
          },
        }}
      />
    ),
  },
];

export function ModerationUsersTab() {
  const { showToast } = useToast();
  const queryClient = useQueryClient();
  const [searchParams, setSearchParams] = useSearchParams();
  const filters = useMemo(() => parseUserFilters(searchParams), [searchParams]);
  const [selection, setSelection] =
    useState<TableSelection>(createEmptySelection);
  const [newRoles, setNewRoles] = useState<Record<string, Role>>({});

  const usersQuery = useQuery({
    queryKey: ['moderation-users'],
    queryFn: ({ signal }) =>
      api.Admin.getUsers(
        {
          created_from: null,
          created_to: null,
          query: null,
          role: null,
          limit: 100,
          offset: 0,
        },
        signal
      ),
  });

  const allUsers = useMemo(() => usersQuery.data ?? [], [usersQuery.data]);

  const candidateUsers = useMemo(
    () =>
      filters.role === ROLES.Guest
        ? allUsers.filter(
            (user) => user.emailVerified && user.role === ROLES.Guest
          )
        : allUsers,
    [allUsers, filters.role]
  );

  const users = useMemo(
    () => filterUsers(candidateUsers, filters),
    [candidateUsers, filters]
  );

  const getNewRole = (user: AdminUser): Role => getNewRoleValue(user, newRoles);

  const getRoleOptions = (user: AdminUser): Role[] => {
    if (user.role === ROLES.Guest) {
      return NEW_ROLE_OPTIONS;
    }

    return [user.role, ...NEW_ROLE_OPTIONS].filter(
      (role, index, list) => list.indexOf(role) === index
    );
  };

  const setNewRole = (id: string, role: Role) => {
    setNewRoles((current) => ({ ...current, [id]: role }));
  };

  const approveMutation = useMutation({
    mutationFn: async (items: ApproveItem[]) => {
      await Promise.all(
        items.map(({ id, role }) => api.Admin.updateUser({ id, role }))
      );
    },
    onSuccess: async (_result, items) => {
      const accepted = items.map(({ id, role }) => {
        const user = users.find((item) => item.id === id);

        return {
          name: user ? getUserName(user) : 'Пользователь',
          role,
        };
      });
      const isSingle = accepted.length === 1;
      const message = isSingle
        ? `Пользователь ${accepted[0].name} принят с ролью «${ROLE_LABELS[accepted[0].role]}»`
        : `Принято пользователей: ${accepted.length}`;

      setSelection(createEmptySelection());
      setNewRoles((current) => {
        const next = { ...current };
        items.forEach(({ id }) => delete next[id]);
        return next;
      });
      await queryClient.invalidateQueries({ queryKey: ['moderation-users'] });
      await queryClient.invalidateQueries({ queryKey: ['card-authors'] });
      await queryClient.invalidateQueries({ queryKey: ['cards'] });
      showToast({ message, use: 'success' });
    },
    onError: () => {
      showToast({ message: 'Не удалось принять пользователя', use: 'error' });
    },
  });

  const approve = (items: ApproveItem[]) => {
    if (items.length === 0 || approveMutation.isPending) {
      return;
    }

    approveMutation.mutate(items);
  };

  const selectedUsers = useMemo(
    () => users.filter((user) => isRowSelected(selection, user.id)),
    [selection, users]
  );

  const changeFilters = (next: UserFilters) => {
    setSearchParams((prev) => applyUserFilters(prev, next), {
      replace: true,
    });
    setSelection(createEmptySelection());
  };

  const columns: Column<AdminUser>[] = [
    ...USER_COLUMNS,
    {
      key: 'newRole',
      title: 'Новая роль',
      width: 260,
      sortValue: (user) => ROLE_LABELS[getNewRole(user)],
      sortLabels: SORT_LABELS.text,
      render: (user) => (
        <NonModalSelect<Role>
          size='small'
          value={getNewRole(user)}
          onChange={(event) => setNewRole(user.id, event.target.value as Role)}
          disabled={approveMutation.isPending}
          inputProps={{
            'aria-label': `Новая роль для ${getUserName(user)}`,
          }}
          sx={{
            minWidth: 180,
            '& .MuiInputBase-root': { height: 'auto' },
            '& .MuiSelect-select': {
              ...wrapSx,
              py: 1,
            },
          }}
        >
          {getRoleOptions(user).map((role) => (
            <MenuItem key={role} value={role}>
              {ROLE_LABELS[role]}
            </MenuItem>
          ))}
        </NonModalSelect>
      ),
    },
  ];

  const hasNonRoleFilters =
    filters.search.trim() !== '' ||
    filters.created.from !== '' ||
    filters.created.to !== '';

  const countLabel = hasNonRoleFilters
    ? `Найдено: ${users.length}`
    : filters.role === ROLES.Guest
      ? `Ожидают согласования: ${users.length}`
      : filters.role === 'all'
        ? `Всего пользователей: ${users.length}`
        : `Пользователи с ролью «${ROLE_LABELS[filters.role]}»: ${users.length}`;

  const hasFilters = hasNonRoleFilters || filters.role !== ROLES.Guest;

  return (
    <Stack spacing={2}>
      <FilterBar
        defs={USER_FILTER_DEFS}
        value={filters}
        defaults={DEFAULT_USER_FILTERS}
        onChange={changeFilters}
      />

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
              {countLabel}
            </Typography>
          )
        }
        columns={columns}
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
                disabled:
                  approveMutation.isPending ||
                  selectedUsers.every((user) => getNewRole(user) === user.role),
                onClick: () =>
                  approve(
                    selectedUsers.map((user) => ({
                      id: user.id,
                      role: getNewRole(user),
                    }))
                  ),
              },
            ]}
          />
        )}
        kebabMenu={(user) => [
          {
            id: 'approve-user',
            label: 'Принять',
            icon: CheckCircleOutlined,
            disabled:
              approveMutation.isPending || getNewRole(user) === user.role,
            onClick: () => approve([{ id: user.id, role: getNewRole(user) }]),
          },
        ]}
        empty={
          <EmptyState
            icon={PersonAddAltOutlined}
            title={allUsers.length > 0 ? 'Ничего не найдено' : 'Заявок нет'}
            description={
              allUsers.length > 0
                ? 'Измените фильтры или сбросьте их.'
                : 'Новые пользователи появятся здесь после регистрации.'
            }
            action={
              hasFilters ? (
                <Button
                  variant='text'
                  onClick={() => changeFilters(DEFAULT_USER_FILTERS)}
                >
                  Сбросить фильтры
                </Button>
              ) : undefined
            }
          />
        }
      />
    </Stack>
  );
}
