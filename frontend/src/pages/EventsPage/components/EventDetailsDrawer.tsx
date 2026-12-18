import type { ReactNode } from 'react';

import { LOG_CATEGORY_LABELS, type AdminEvent } from '@/utils/types/events';
import { ROLE_LABELS } from '@/utils/types/roles';
import CloseOutlined from '@mui/icons-material/CloseOutlined';
import {
  Box,
  Divider,
  Drawer,
  IconButton,
  Stack,
  Typography,
} from '@mui/material';

import {
  formatEventDateTime,
  formatEventDetailedDateTime,
  getEventUserName,
} from '../utils/eventUtils';
import {
  getEventDetailsExtraRows,
  getEventDetailsSummary,
  getEventTitle,
} from '../utils/eventRegistry';
import { EventStatusChip } from './EventStatusChip';

type DetailRowProps = {
  label: string;
  children: ReactNode;
};

function DetailRow({ label, children }: DetailRowProps) {
  return (
    <Box
      sx={{
        display: 'grid',
        gridTemplateColumns: {
          xs: '120px minmax(0, 1fr)',
          sm: '160px minmax(0, 1fr)',
        },
        columnGap: 2,
        alignItems: 'start',
      }}
    >
      <Typography variant='body2' sx={{ color: 'text.secondary' }}>
        {label}
      </Typography>

      <Typography
        variant='body2'
        component='div'
        sx={{ color: 'text.primary', overflowWrap: 'anywhere' }}
      >
        {children}
      </Typography>
    </Box>
  );
}

type EventDetailsDrawerProps = {
  event: AdminEvent | null;
  onClose: () => void;
};

/** Правая панель с деталями выбранного события журнала. */
export function EventDetailsDrawer({
  event,
  onClose,
}: EventDetailsDrawerProps) {
  const summary = event ? getEventDetailsSummary(event) : '';
  const extraRows = event ? getEventDetailsExtraRows(event) : [];

  return (
    <Drawer
      anchor='right'
      open={event !== null}
      onClose={onClose}
      slotProps={{
        paper: {
          sx: {
            width: { xs: '100%', sm: 560 },
            maxWidth: '100%',
          },
        },
      }}
    >
      {event && (
        <Box
          sx={{
            display: 'flex',
            flexDirection: 'column',
            minHeight: '100%',
          }}
        >
          <Box
            sx={{
              display: 'flex',
              alignItems: 'flex-start',
              justifyContent: 'space-between',
              gap: 2,
              p: 3,
              pb: 2,
            }}
          >
            <Typography
              id='event-details-title'
              component='h2'
              variant='h5'
              sx={{ fontWeight: 700, lineHeight: 1.25 }}
            >
              {getEventTitle(event)}
            </Typography>

            <IconButton
              aria-label='Закрыть'
              size='small'
              onClick={onClose}
              sx={{ flexShrink: 0 }}
            >
              <CloseOutlined />
            </IconButton>
          </Box>

          <Divider />

          <Box sx={{ flex: 1, overflowY: 'auto', p: 3 }}>
            <Typography variant='subtitle1' sx={{ fontWeight: 700, mb: 1.5 }}>
              Детали события
            </Typography>

            <Stack spacing={1.25}>
              <DetailRow label='Время'>
                {formatEventDetailedDateTime(event.createdAt)}
              </DetailRow>
              <DetailRow label='Статус'>
                <EventStatusChip status={event.status} />
              </DetailRow>
              {summary && <DetailRow label='Детали'>{summary}</DetailRow>}
              <DetailRow label='Категория'>
                {LOG_CATEGORY_LABELS[event.category]}
              </DetailRow>
              {extraRows.map((row) => (
                <DetailRow key={row.id} label={row.label}>
                  {row.value}
                </DetailRow>
              ))}
            </Stack>

            <Divider sx={{ my: 3 }} />

            <Typography variant='subtitle1' sx={{ fontWeight: 700, mb: 1.5 }}>
              Пользователь
            </Typography>

            <Stack spacing={1.25}>
              <DetailRow label='ФИО'>{getEventUserName(event.user)}</DetailRow>
              <DetailRow label='Email'>{event.user.email}</DetailRow>
              <DetailRow label='Роль'>{ROLE_LABELS[event.user.role]}</DetailRow>
              <DetailRow label='UserID'>{event.user.id}</DetailRow>
              <DetailRow label='Дата регистрации'>
                {formatEventDateTime(event.user.createdAt)}
              </DetailRow>
            </Stack>
          </Box>
        </Box>
      )}
    </Drawer>
  );
}
