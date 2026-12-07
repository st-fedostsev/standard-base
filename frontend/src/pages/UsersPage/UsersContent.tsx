import { useMemo, useState } from 'react';

import { PageLayout } from '@/App/PageLayout';
import { DataTable } from '@/components/DataTable';
import {
  createEmptySelection,
  isRowSelected,
  type TableSelection,
} from '@/components/DataTable/selection';
import { EmptyState } from '@/components/EmptyState';
import { FilterBar } from '@/components/FilterBar';
import { MassActionsPanel } from '@/components/MassActionsPanel';
import { ConfirmDialog } from '@/components/Modals/ConfirmDialog';
import { useToast } from '@/components/Toast';
import { api } from '@/utils/api';
import { useAuth } from '@/utils/hooks/useAuth';
import { useDebouncedValue } from '@/utils/hooks/useDebouncedValue';
import { isFiltered } from '@/utils/types/filters';
import type { AdminUser } from '@/utils/types/moderation';
import type { Role } from '@/utils/types/roles';
import AddIcon from '@mui/icons-material/Add';
import DeleteOutlined from '@mui/icons-material/DeleteOutlined';
import EditOutlined from '@mui/icons-material/EditOutlined';
import PeopleOutlined from '@mui/icons-material/PeopleOutlined';
import SearchOffOutlined from '@mui/icons-material/SearchOffOutlined';
import { Button, Stack, Typography } from '@mui/material';
import { useMutation, useQueryClient } from '@tanstack/react-query';

import { ChangeUserRoleModal } from './components/ChangeUserRoleModal';
import { USER_COLUMNS } from './utils/userColumns';
import {
  DEFAULT_USER_FILTERS,
  USER_FILTER_DEFS,
  type UserFilters,
} from './utils/userFilters';
import { useUsersPageData } from './utils/useUsersPageData';
import { getUserName } from './utils/userUtils';

export function UsersContent() {
  const { user } = useAuth();
  const { showToast } = useToast();
  const queryClient = useQueryClient();

  const [filters, setFilters] = useState<UserFilters>(DEFAULT_USER_FILTERS);
  const [selection, setSelection] =
    useState<TableSelection>(createEmptySelection);
  const [roleUser, setRoleUser] = useState<AdminUser | null>(null);
  const [deleteTargets, setDeleteTargets] = useState<AdminUser[] | null>(null);

  const debouncedSearch = useDebouncedValue(filters.search, 300);

  const queryFilters: UserFilters = {
    ...filters,
    search: debouncedSearch,
  };

  const { users, total, isPending, isFetching, isError, refetch } =
    useUsersPageData(queryFilters);

  const selectedUsers = useMemo(
    () => users.filter((item) => isRowSelected(selection, item.id)),
    [selection, users]
  );

  const hasSelfSelected = selectedUsers.some((item) => item.id === user?.id);

  const updateRoleMutation = useMutation({
    mutationFn: ({ id, role }: { id: string; role: Role }) =>
      api.Admin.updateUser({ id, role }),
    onSuccess: async () => {
      setRoleUser(null);
      setSelection(createEmptySelection());

      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['users'] }),
        queryClient.invalidateQueries({ queryKey: ['moderation-users'] }),
        queryClient.invalidateQueries({ queryKey: ['card-authors'] }),
      ]);

      showToast({ message: 'Роль пользователя изменена', use: 'success' });
    },
    onError: () => {
      showToast({ message: 'Не удалось изменить роль', use: 'error' });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (targets: AdminUser[]) => {
      const results = await Promise.allSettled(
        targets.map((target) => api.Admin.deleteUser({ id: target.id }))
      );

      return {
        deleted: results.filter((result) => result.status === 'fulfilled')
          .length,
        failed: results.filter((result) => result.status === 'rejected').length,
      };
    },
    onSuccess: async ({ deleted, failed }) => {
      setSelection(createEmptySelection());
      setDeleteTargets(null);

      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['users'] }),
        queryClient.invalidateQueries({ queryKey: ['moderation-users'] }),
        queryClient.invalidateQueries({ queryKey: ['card-authors'] }),
        queryClient.invalidateQueries({ queryKey: ['cards'] }),
        queryClient.invalidateQueries({ queryKey: ['moderation-cards'] }),
      ]);

      if (deleted > 0) {
        showToast({
          message:
            deleted === 1
              ? 'Пользователь удалён'
              : `Удалено пользователей: ${deleted}`,
          use: failed > 0 ? 'warning' : 'success',
        });
      }

      if (failed > 0) {
        showToast({
          message:
            deleted === 0
              ? 'Не удалось удалить пользователей'
              : `Не удалось удалить пользователей: ${failed}`,
          use: 'error',
        });
      }
    },
    onError: () => {
      showToast({ message: 'Не удалось удалить пользователей', use: 'error' });
    },
  });

  const changeFilters = (next: UserFilters) => {
    setFilters(next);
    setSelection(createEmptySelection());
  };

  const saveRole = (role: Role) => {
    if (!roleUser || updateRoleMutation.isPending) {
      return;
    }

    updateRoleMutation.mutate({ id: roleUser.id, role });
  };

  const hasFilters = isFiltered(queryFilters, DEFAULT_USER_FILTERS);

  const countLabel = hasFilters
    ? `Найдено: ${total}`
    : `Всего пользователей: ${total}`;

  const emptyState = hasFilters ? (
    <EmptyState
      icon={SearchOffOutlined}
      title='Ничего не найдено'
      description='Измените фильтры или сбросьте их.'
      action={
        <Button
          variant='text'
          onClick={() => changeFilters(DEFAULT_USER_FILTERS)}
        >
          Сбросить фильтры
        </Button>
      }
    />
  ) : (
    <EmptyState
      icon={PeopleOutlined}
      title='Пользователей нет'
      description='Здесь появятся зарегистрированные пользователи.'
    />
  );

  const deleteDescription =
    deleteTargets === null ? null : (
      <Stack spacing={1}>
        <span>Без возможности восстановить.</span>

        <span>
          {deleteTargets.length === 1
            ? `Пользователь «${getUserName(deleteTargets[0])}» будет удалён.`
            : `Будет удалено пользователей: ${deleteTargets.length}.`}
        </span>

        <span>
          Материалы останутся в базе, автор будет отображаться как «Неизвестно».
        </span>
      </Stack>
    );

  return (
    <>
      <PageLayout
        title='Пользователи'
        isLoading={isPending}
        isError={isError && users.length === 0}
        errorTitle='Не удалось загрузить пользователей'
        errorDescription='Проверьте соединение и попробуйте снова.'
        onRetry={() => void refetch()}
        isRetrying={isFetching}
        actions={
          <Button
            variant='contained'
            startIcon={<AddIcon />}
            disabled
            title='Создание пользователей появится позже'
          >
            Создать
          </Button>
        }
        filters={
          <FilterBar
            defs={USER_FILTER_DEFS}
            value={filters}
            defaults={DEFAULT_USER_FILTERS}
            onChange={changeFilters}
          />
        }
      >
        <DataTable<AdminUser>
          toolbarStart={
            <Typography
              variant='subtitle1'
              sx={{ fontWeight: 600, fontSize: 18 }}
            >
              {countLabel}
            </Typography>
          }
          columns={USER_COLUMNS}
          rows={users}
          getRowId={(item) => item.id}
          totalMatchingCount={total}
          showViewSwitcher={false}
          selection={selection}
          onSelectionChange={setSelection}
          massActionsPanel={({ count, selectAll, clear }) => (
            <MassActionsPanel
              count={count}
              onClear={clear}
              onSelectAll={selectAll}
              clearLabel='Сбросить'
              actions={[
                {
                  id: 'delete-users',
                  label: 'Удалить',
                  icon: DeleteOutlined,
                  danger: true,
                  disabled:
                    deleteMutation.isPending ||
                    hasSelfSelected ||
                    selectedUsers.length === 0,
                  onClick: () => {
                    if (selectedUsers.length > 0) {
                      setDeleteTargets(selectedUsers);
                    }
                  },
                },
              ]}
            />
          )}
          kebabMenu={(item) =>
            item.id === user?.id
              ? []
              : [
                  {
                    id: 'change-user-role',
                    label: 'Изменить роль',
                    icon: EditOutlined,
                    disabled: updateRoleMutation.isPending,
                    onClick: () => setRoleUser(item),
                  },
                  {
                    id: 'delete-user',
                    label: 'Удалить',
                    icon: DeleteOutlined,
                    danger: true,
                    disabled: deleteMutation.isPending,
                    onClick: () => setDeleteTargets([item]),
                  },
                ]
          }
          empty={emptyState}
        />
      </PageLayout>

      <ChangeUserRoleModal
        key={roleUser?.id ?? 'empty'}
        user={roleUser}
        pending={updateRoleMutation.isPending}
        onClose={() => {
          if (!updateRoleMutation.isPending) {
            setRoleUser(null);
          }
        }}
        onSave={saveRole}
      />

      <ConfirmDialog
        open={deleteTargets !== null}
        title={
          deleteTargets?.length === 1
            ? 'Удалить данного пользователя?'
            : 'Удалить выбранных пользователей?'
        }
        description={deleteDescription}
        pending={deleteMutation.isPending}
        pendingLabel='Удаление…'
        onCancel={() => {
          if (!deleteMutation.isPending) {
            setDeleteTargets(null);
          }
        }}
        onConfirm={() => {
          if (
            deleteTargets &&
            deleteTargets.length > 0 &&
            !deleteMutation.isPending
          ) {
            deleteMutation.mutate(deleteTargets);
          }
        }}
      />
    </>
  );
}
