import { SORT_LABELS, type Column } from '@/components/DataTable';
import { TruncatedText } from '@/components/TruncatedText';
import { formatRuDate, toIsoDate } from '@/utils/date';
import type { AdminInvite } from '@/utils/types/moderation';
import { ROLE_LABELS } from '@/utils/types/roles';
import { Typography } from '@mui/material';

function formatInviteDate(value: string): string {
  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return '—';
  }

  return formatRuDate(toIsoDate(date));
}

export const INVITE_COLUMNS: Column<AdminInvite>[] = [
  {
    key: 'email',
    title: 'Email',
    width: 340,
    sortValue: (invite) => invite.email,
    sortLabels: SORT_LABELS.text,
    render: (invite) => (
      <TruncatedText value={invite.email} alwaysShowTooltip />
    ),
  },
  {
    key: 'role',
    title: 'Роль',
    width: 220,
    sortValue: (invite) => ROLE_LABELS[invite.role],
    sortLabels: SORT_LABELS.text,
    render: (invite) => (
      <Typography variant='body2'>{ROLE_LABELS[invite.role]}</Typography>
    ),
  },
  {
    key: 'created',
    title: 'Дата приглашения',
    width: 170,
    sortValue: (invite) => new Date(invite.createdAt).getTime(),
    sortLabels: SORT_LABELS.dateNewFirst,
    render: (invite) => (
      <Typography variant='body2'>
        {formatInviteDate(invite.createdAt)}
      </Typography>
    ),
  },
];
