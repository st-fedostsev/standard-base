import { useMemo, useState } from 'react';

import { DataTable } from '@/components/DataTable';
import {
  createEmptySelection,
  type TableSelection,
} from '@/components/DataTable/selection';
import { EmptyState } from '@/components/EmptyState';
import { ConfirmDialog } from '@/components/Modals/ConfirmDialog';
import { SearchInput } from '@/components/SearchInput';
import { useToast } from '@/components/Toast';
import { api } from '@/utils/api';
import type { AdminInvite } from '@/utils/types/moderation';
import DeleteOutlined from '@mui/icons-material/DeleteOutlined';
import MailOutlineOutlined from '@mui/icons-material/MailOutlineOutlined';
import SearchOffOutlined from '@mui/icons-material/SearchOffOutlined';
import { Button, Stack, Typography } from '@mui/material';
import { useMutation, useQueryClient } from '@tanstack/react-query';

import { getInviteErrorMessage } from './utils/inviteErrors';
import { INVITE_COLUMNS } from './utils/inviteColumns';
import { useInvitesData } from './utils/useInvitesData';

export function InvitesContent() {
  const { showToast } = useToast();
  const queryClient = useQueryClient();
  const [search, setSearch] = useState('');
  const [selection, setSelection] =
    useState<TableSelection>(createEmptySelection);
  const [revokeTarget, setRevokeTarget] = useState<AdminInvite | null>(null);

  const { invites, total, isPending, isFetching, isError, refetch } =
    useInvitesData();

  const query = search.trim().toLocaleLowerCase('ru');

  const rows = useMemo(
    () =>
      query === ''
        ? invites
        : invites.filter((invite) =>
            invite.email.toLocaleLowerCase('ru').includes(query)
          ),
    [invites, query]
  );

  const hasSearch = query !== '';

  const countLabel = hasSearch
    ? `Найдено: ${rows.length}`
    : `Приглашений: ${total}`;

  const revokeMutation = useMutation({
    mutationFn: (invite: AdminInvite) => api.Admin.revokeInvite(invite.email),
    onSuccess: async (_result, invite) => {
      setRevokeTarget(null);

      await queryClient.invalidateQueries({ queryKey: ['invites'] });

      showToast({
        message: `Приглашение для ${invite.email} отозвано`,
        use: 'success',
      });
    },
    onError: (error) => {
      showToast({
        message: getInviteErrorMessage(
          error,
          'Не удалось отозвать приглашение'
        ),
        use: 'error',
      });
    },
  });

  const emptyState = hasSearch ? (
    <EmptyState
      icon={SearchOffOutlined}
      title='Ничего не найдено'
      description='Измените поисковый запрос или очистите его.'
      action={
        <Button variant='text' onClick={() => setSearch('')}>
          Очистить поиск
        </Button>
      }
    />
  ) : (
    <EmptyState
      icon={MailOutlineOutlined}
      title='Приглашений нет'
      description='Отправьте приглашение — оно появится здесь до активации аккаунта.'
    />
  );

  return (
    <>
      <Stack spacing={2}>
        <SearchInput
          value={search}
          onChange={setSearch}
          placeholder='Поиск по email'
        />

        <DataTable<AdminInvite>
          toolbarStart={
            isError ? (
              <Button
                size='small'
                onClick={() => void refetch()}
                disabled={isFetching}
              >
                {isFetching ? 'Повторяем…' : 'Повторить'}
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
          columns={INVITE_COLUMNS}
          rows={rows}
          getRowId={(invite) => invite.email}
          totalMatchingCount={rows.length}
          showViewSwitcher={false}
          selection={selection}
          onSelectionChange={setSelection}
          kebabMenu={(invite) => [
            {
              id: 'revoke-invite',
              label: 'Отозвать приглашение',
              icon: DeleteOutlined,
              danger: true,
              disabled: revokeMutation.isPending,
              onClick: () => setRevokeTarget(invite),
            },
          ]}
          isLoading={isPending}
          errorText={isError ? 'Не удалось загрузить приглашения' : undefined}
          empty={emptyState}
        />
      </Stack>

      <ConfirmDialog
        open={revokeTarget !== null}
        title='Отозвать приглашение?'
        description={
          revokeTarget === null ? null : (
            <Stack spacing={1}>
              <span>Приглашение для {revokeTarget.email} будет отозвано.</span>
              <span>Ссылка из письма перестанет действовать.</span>
            </Stack>
          )
        }
        pending={revokeMutation.isPending}
        pendingLabel='Отзыв…'
        onCancel={() => {
          if (!revokeMutation.isPending) {
            setRevokeTarget(null);
          }
        }}
        onConfirm={() => {
          if (revokeTarget && !revokeMutation.isPending) {
            revokeMutation.mutate(revokeTarget);
          }
        }}
      />
    </>
  );
}
