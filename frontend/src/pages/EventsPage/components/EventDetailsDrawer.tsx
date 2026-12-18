import type { ReactNode } from 'react';

import { useToast } from '@/components/Toast';
import { LOG_CATEGORY_LABELS, type AdminEvent } from '@/utils/types/events';
import { ROLE_LABELS } from '@/utils/types/roles';
import CloseOutlined from '@mui/icons-material/CloseOutlined';
import ContentCopyOutlined from '@mui/icons-material/ContentCopyOutlined';
import {
  Box,
  Divider,
  Drawer,
  IconButton,
  Stack,
  Typography,
} from '@mui/material';
import { useQuery } from '@tanstack/react-query';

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
import { fetchRelatedEvents } from '../utils/eventsRelated';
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

function CopyableValue({ value }: { value: string }) {
  const { showToast } = useToast();

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(value);
      showToast({ message: 'Скопировано', use: 'success' });
    } catch {
      showToast({ message: 'Не удалось скопировать', use: 'error' });
    }
  };

  return (
    <Box
      component='span'
      sx={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: 0.5,
        maxWidth: '100%',
        minWidth: 0,
      }}
    >
      <Box component='span' sx={{ minWidth: 0, overflowWrap: 'anywhere' }}>
        {value}
      </Box>

      <IconButton
        size='small'
        aria-label='Копировать'
        onClick={() => void handleCopy()}
        sx={{ flexShrink: 0, p: 0.25 }}
      >
        <ContentCopyOutlined sx={{ fontSize: 16 }} />
      </IconButton>
    </Box>
  );
}

type EventDetailsDrawerProps = {
  event: AdminEvent | null;
  onClose: () => void;
  onSelectEvent: (event: AdminEvent) => void;
};

/** Правая панель с деталями выбранного события журнала. */
export function EventDetailsDrawer({
  event,
  onClose,
  onSelectEvent,
}: EventDetailsDrawerProps) {
  const summary = event ? getEventDetailsSummary(event) : '';
  const extraRows = event ? getEventDetailsExtraRows(event) : [];
  const correlationId = event?.correlationId ?? null;

  const relatedQuery = useQuery({
    queryKey: ['event-related', correlationId],
    queryFn: () => fetchRelatedEvents(correlationId ?? ''),
    enabled: correlationId !== null,
  });

  const relatedEvents = [...(relatedQuery.data ?? [])].sort(
    (a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()
  );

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
              <DetailRow label='ID события'>
                <CopyableValue value={event.id} />
              </DetailRow>
              {extraRows.map((row) => (
                <DetailRow key={row.id} label={row.label}>
                  {row.copyable ? (
                    <CopyableValue value={row.value} />
                  ) : (
                    row.value
                  )}
                </DetailRow>
              ))}
            </Stack>

            <Divider sx={{ my: 3 }} />

            <Typography variant='subtitle1' sx={{ fontWeight: 700, mb: 1.5 }}>
              Пользователь
            </Typography>

            <Stack spacing={1.25}>
              <DetailRow label='ФИО'>
                <CopyableValue value={getEventUserName(event.user)} />
              </DetailRow>
              <DetailRow label='Email'>
                <CopyableValue value={event.user.email} />
              </DetailRow>
              <DetailRow label='Роль'>{ROLE_LABELS[event.user.role]}</DetailRow>
              <DetailRow label='UserID'>
                <CopyableValue value={event.user.id} />
              </DetailRow>
              <DetailRow label='Дата регистрации'>
                {formatEventDateTime(event.user.createdAt)}
              </DetailRow>
            </Stack>

            {correlationId && (
              <>
                <Divider sx={{ my: 3 }} />

                <Typography
                  variant='subtitle1'
                  sx={{ fontWeight: 700, mb: 1.5 }}
                >
                  Связанные события
                </Typography>

                {relatedQuery.isPending && (
                  <Typography variant='body2' color='text.secondary'>
                    Загрузка…
                  </Typography>
                )}

                {relatedQuery.isError && (
                  <Typography variant='body2' color='error.main'>
                    Не удалось загрузить связанные события
                  </Typography>
                )}

                {!relatedQuery.isPending && !relatedQuery.isError && (
                  <Stack spacing={1}>
                    {relatedEvents.map((related) => {
                      const isCurrent = related.id === event.id;

                      return (
                        <Box
                          key={related.id}
                          component='button'
                          type='button'
                          onClick={() => onSelectEvent(related)}
                          sx={{
                            display: 'flex',
                            flexDirection: 'column',
                            alignItems: 'stretch',
                            gap: 0.5,
                            width: '100%',
                            p: 1.5,
                            textAlign: 'left',
                            font: 'inherit',
                            color: 'inherit',
                            cursor: isCurrent ? 'default' : 'pointer',
                            border: '1px solid',
                            borderColor: isCurrent ? 'primary.main' : 'divider',
                            borderRadius: 1.5,
                            bgcolor: isCurrent
                              ? 'action.selected'
                              : 'background.paper',
                            '&:hover': isCurrent
                              ? undefined
                              : { bgcolor: 'action.hover' },
                          }}
                        >
                          <Box
                            sx={{
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'space-between',
                              gap: 1,
                            }}
                          >
                            <Typography
                              variant='body2'
                              sx={{ fontWeight: 600 }}
                            >
                              {getEventTitle(related)}
                            </Typography>
                            <EventStatusChip status={related.status} />
                          </Box>

                          <Typography variant='caption' color='text.secondary'>
                            {formatEventDetailedDateTime(related.createdAt)} ·{' '}
                            {getEventUserName(related.user)}
                          </Typography>
                        </Box>
                      );
                    })}
                  </Stack>
                )}
              </>
            )}
          </Box>
        </Box>
      )}
    </Drawer>
  );
}
