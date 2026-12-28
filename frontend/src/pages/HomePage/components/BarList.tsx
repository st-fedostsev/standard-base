import { formatNumber } from '@/pages/HomePage/utils/analyticsFormat';
import { NUMERIC_FONT_FAMILY } from '@/pages/HomePage/utils/typography';
import { Box, ButtonBase, Tooltip, Typography } from '@mui/material';

type BarListItem = {
  key: string;
  label: string;
  value: number;
};

type BarListProps = {
  items: BarListItem[];
  onSelect?: (key: string) => void;
  emptyText?: string;
};

/** Горизонтальные столбцы: категории, отрасли и другие распределения. */
export function BarList({
  items,
  onSelect,
  emptyText = 'Пока нет данных за выбранный период.',
}: BarListProps) {
  if (items.length === 0) {
    return (
      <Typography variant='body2' sx={{ color: 'text.secondary' }}>
        {emptyText}
      </Typography>
    );
  }

  const maxValue = Math.max(...items.map((item) => item.value), 1);

  const renderRow = (item: BarListItem) => {
    const width = Math.max((item.value / maxValue) * 100, 4);

    return (
      <>
        <Box
          sx={{
            display: 'flex',
            alignItems: 'baseline',
            justifyContent: 'space-between',
            gap: 1,
            minWidth: 0,
          }}
        >
          <Tooltip title={item.label} arrow>
            <Typography variant='body2' noWrap sx={{ minWidth: 0 }}>
              {item.label}
            </Typography>
          </Tooltip>

          <Typography
            variant='body2'
            sx={{
              flexShrink: 0,
              fontFamily: NUMERIC_FONT_FAMILY,
              fontVariantNumeric: 'tabular-nums',
              fontWeight: 500,
            }}
          >
            {formatNumber(item.value)}
          </Typography>
        </Box>

        <Box
          aria-hidden='true'
          sx={{
            mt: 0.75,
            height: 6,
            borderRadius: 3,
            bgcolor: 'action.hover',
            overflow: 'hidden',
          }}
        >
          <Box
            sx={{
              width: `${width}%`,
              height: '100%',
              borderRadius: 3,
              bgcolor: 'primary.main',
            }}
          />
        </Box>
      </>
    );
  };

  return (
    <Box
      component='ol'
      sx={{
        listStyle: 'none',
        m: 0,
        p: 0,
        display: 'flex',
        flexDirection: 'column',
        gap: 1.25,
        minWidth: 0,
      }}
    >
      {items.map((item) => (
        <Box
          component='li'
          key={item.key}
          sx={{ listStyle: 'none', minWidth: 0 }}
        >
          {onSelect ? (
            <ButtonBase
              type='button'
              onClick={() => onSelect(item.key)}
              sx={{
                display: 'block',
                width: '100%',
                textAlign: 'left',
                p: 0.75,
                m: -0.75,
                borderRadius: 1,
                '&:hover': { bgcolor: 'action.hover' },
              }}
            >
              {renderRow(item)}
            </ButtonBase>
          ) : (
            <Box sx={{ p: 0.75, m: -0.75 }}>{renderRow(item)}</Box>
          )}
        </Box>
      ))}
    </Box>
  );
}
