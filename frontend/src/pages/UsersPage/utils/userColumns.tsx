import { CellLines, SORT_LABELS, type Column } from '@/components/DataTable';
import { TruncatedText } from '@/components/TruncatedText';
import { formatRuDate, toIsoDate } from '@/utils/date';
import type { AdminUser } from '@/utils/types/moderation';
import { ROLE_LABELS } from '@/utils/types/roles';
import { Avatar, Stack, Typography } from '@mui/material';

import { getUserInitials, getUserName } from './userUtils';

function formatUserDate(value: string): string {
  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return '—';
  }

  return formatRuDate(toIsoDate(date));
}

export const USER_COLUMNS: Column<AdminUser>[] = [
  {
    key: 'user',
    title: 'Пользователь',
    width: 300,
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

        <CellLines primary={getUserName(user)} />
      </Stack>
    ),
  },
  {
    key: 'email',
    title: 'Email',
    width: 280,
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
    render: (user) => (
      <Typography variant='body2'>{ROLE_LABELS[user.role]}</Typography>
    ),
  },
  {
    key: 'created',
    title: 'Дата добавления',
    width: 150,
    sortValue: (user) => new Date(user.createdAt).getTime(),
    sortLabels: SORT_LABELS.dateNewFirst,
    render: (user) => (
      <Typography variant='body2'>{formatUserDate(user.createdAt)}</Typography>
    ),
  },
];
