import { CellLines, SORT_LABELS, type Column } from '@/components/DataTable';
import {
  LOG_CATEGORY_LABELS,
  LOG_STATUS_LABELS,
  type AdminEvent,
} from '@/utils/types/events';
import ChevronRightOutlined from '@mui/icons-material/ChevronRightOutlined';
import { Avatar, Chip, Stack, Typography } from '@mui/material';

import { EventStatusChip } from '../components/EventStatusChip';
import {
  formatEventDateTime,
  getEventUserInitials,
  getEventUserName,
} from './eventUtils';
import { getEventDetailsSummary, getEventTitle } from './eventRegistry';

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
    sortValue: getEventTitle,
    sortLabels: SORT_LABELS.text,
    render: (event) => (
      <CellLines
        primary={getEventTitle(event)}
        secondary={getEventDetailsSummary(event) || undefined}
      />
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
    render: (event) => <EventStatusChip status={event.status} />,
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
