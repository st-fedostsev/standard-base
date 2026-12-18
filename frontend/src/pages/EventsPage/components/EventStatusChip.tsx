import { LOG_STATUS_LABELS, type LogStatus } from '@/utils/types/events';
import { Chip } from '@mui/material';

const STATUS_COLORS: Record<LogStatus, { bg: string; text: string }> = {
  successful: { bg: '#E3F4E8', text: '#1E6B3A' },
  failed: { bg: '#FDE8E8', text: '#B42318' },
  unknown: { bg: '#EEF2F6', text: '#5B6573' },
};

type EventStatusChipProps = {
  status: LogStatus;
};

export function EventStatusChip({ status }: EventStatusChipProps) {
  const colors = STATUS_COLORS[status];

  return (
    <Chip
      size='small'
      variant='filled'
      label={LOG_STATUS_LABELS[status]}
      sx={{
        bgcolor: colors.bg,
        color: colors.text,
        fontWeight: 600,
        // Перебиваем общий серый стиль Chip внутри ячеек DataTable.
        '&.MuiChip-root.MuiChip-filled': {
          bgcolor: colors.bg,
          color: colors.text,
        },
        '& .MuiChip-label': {
          color: colors.text,
        },
      }}
    />
  );
}
