import { CellLines, SORT_LABELS, type Column } from '@/components/DataTable';
import {
  LOG_CATEGORY_LABELS,
  LOG_NAME_LABELS,
  LOG_STATUS_LABELS,
  type AdminEvent,
  type LogStatus,
} from '@/utils/types/events';
import ChevronRightOutlined from '@mui/icons-material/ChevronRightOutlined';
import { Avatar, Chip, Stack, Typography } from '@mui/material';

import {
  formatEventDateTime,
  getEventUserInitials,
  getEventUserName,
} from './eventUtils';

const STATUS_CHIP_STYLES: Record<
  LogStatus,
  { bgcolor: string; color: string }
> = {
  unknown: { bgcolor: '#E9ECEF', color: '#424242' },
  successful: { bgcolor: '#DDF0DC', color: '#1E5B2A' },
  failed: { bgcolor: '#F8D7DA', color: '#7A1F26' },
};

export const EVENT_COLUMNS: Column<AdminEvent>[] = [
  {
    key: 'user',
    title: 'Пользователь',
    width: 320,
    sortValue: (event) => getEventUserName(event.user),
    sortLabels: SORT_LABELS.text,
    render: (event) => (
      <Stack direction='row' spacing={1.5} sx={{ alignItems: 'center' }}>
        <Avatar
          src={event.user.avatarUrl ?? undefined}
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
          {getEventUserInitials(event.user)}
        </Avatar>

        <CellLines
          primary={getEventUserName(event.user)}
          secondary={event.user.email}
        />
      </Stack>
    ),
  },
  {
    key: 'event',
    title: 'Событие',
    width: 240,
    sortValue: (event) => LOG_NAME_LABELS[event.name],
    sortLabels: SORT_LABELS.text,
    render: (event) => (
      <Typography variant='body2'>{LOG_NAME_LABELS[event.name]}</Typography>
    ),
  },
  {
    key: 'category',
    title: 'Категория',
    width: 180,
    sortValue: (event) => LOG_CATEGORY_LABELS[event.category],
    sortLabels: SORT_LABELS.text,
    render: (event) => (
      <Chip
        size='small'
        variant='filled'
        label={LOG_CATEGORY_LABELS[event.category]}
      />
    ),
  },
  {
    key: 'status',
    title: 'Статус',
    width: 160,
    sortValue: (event) => LOG_STATUS_LABELS[event.status],
    sortLabels: SORT_LABELS.text,
    render: (event) => (
      <Chip
        size='small'
        variant='filled'
        label={LOG_STATUS_LABELS[event.status]}
        sx={STATUS_CHIP_STYLES[event.status]}
      />
    ),
  },
  {
    key: 'created',
    title: 'Дата и время',
    width: 180,
    sortValue: (event) => new Date(event.createdAt).getTime(),
    sortLabels: SORT_LABELS.dateNewFirst,
    render: (event) => (
      <Typography variant='body2'>
        {formatEventDateTime(event.createdAt)}
      </Typography>
    ),
  },
  {
    key: 'open',
    title: '',
    width: 56,
    render: () => (
      <ChevronRightOutlined
        aria-hidden='true'
        sx={{
          display: 'block',
          ml: 'auto',
          color: 'text.secondary',
          opacity: 0,
          transition: 'opacity 120ms ease',
          '.MuiTableRow-root:hover &, .MuiTableRow-root:focus-within &': {
            opacity: 1,
          },
          '@media (hover: none)': { opacity: 1 },
        }}
      />
    ),
  },
];
