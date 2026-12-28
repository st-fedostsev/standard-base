import {
  buildMonthSeries,
  formatPracticeCount,
} from '@/pages/HomePage/utils/analyticsFormat';
import { NUMERIC_FONT_FAMILY } from '@/pages/HomePage/utils/typography';
import type { AnalyticsMonth } from '@/utils/types/analytics';
import { Box, Tooltip, Typography } from '@mui/material';

type MonthChartProps = {
  months: AnalyticsMonth[];
  rangeFrom?: string;
  rangeTo?: string;
};

/** Столбчатый график публикаций по месяцам без внешних библиотек. */
export function MonthChart({ months, rangeFrom, rangeTo }: MonthChartProps) {
  const series = buildMonthSeries(months, rangeFrom, rangeTo);

  if (series.length === 0) {
    return (
      <Typography variant='body2' sx={{ color: 'text.secondary' }}>
        Пока нет данных о публикациях за выбранный период.
      </Typography>
    );
  }

  const maxCount = Math.max(...series.map((point) => point.count), 1);

  return (
    <Box
      role='list'
      aria-label='Публикации по месяцам'
      sx={{
        display: 'grid',
        gridTemplateColumns: `repeat(${series.length}, minmax(0, 1fr))`,
        alignItems: 'end',
        gap: { xs: 0.25, sm: 1 },
        pt: 1,
        minWidth: 0,
      }}
    >
      {series.map((point) => {
        const heightPercent =
          point.count > 0 ? Math.max((point.count / maxCount) * 100, 6) : 0;
        const label = `${point.fullLabel}: ${formatPracticeCount(point.count)}`;

        return (
          <Tooltip key={point.key} title={label} arrow>
            <Box
              role='listitem'
              tabIndex={0}
              aria-label={label}
              sx={{
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                minWidth: 0,
                borderRadius: 1,
                outline: 'none',
                '&:focus-visible': {
                  boxShadow: '0 0 0 2px rgba(25, 118, 210, 0.4)',
                },
              }}
            >
              <Typography
                variant='caption'
                aria-hidden='true'
                sx={{
                  height: 18,
                  lineHeight: '18px',
                  fontFamily: NUMERIC_FONT_FAMILY,
                  fontVariantNumeric: 'tabular-nums',
                  fontWeight: 500,
                  color: 'text.secondary',
                  whiteSpace: 'nowrap',
                }}
              >
                {point.count > 0 ? point.count : ''}
              </Typography>

              <Box
                aria-hidden='true'
                sx={{
                  display: 'flex',
                  alignItems: 'flex-end',
                  justifyContent: 'center',
                  width: '100%',
                  height: 150,
                }}
              >
                {point.count > 0 ? (
                  <Box
                    sx={{
                      width: { xs: '70%', sm: '60%' },
                      maxWidth: 32,
                      height: `${heightPercent}%`,
                      borderRadius: '4px 4px 0 0',
                      bgcolor: 'primary.main',
                      transition: 'height 0.2s ease',
                    }}
                  />
                ) : (
                  <Box
                    sx={{
                      width: { xs: '70%', sm: '60%' },
                      maxWidth: 32,
                      height: 2,
                      borderRadius: 1,
                      bgcolor: 'action.hover',
                    }}
                  />
                )}
              </Box>

              <Typography
                variant='caption'
                aria-hidden='true'
                sx={{
                  mt: 0.5,
                  fontSize: { xs: 10, sm: 12 },
                  color: 'text.secondary',
                  whiteSpace: 'nowrap',
                }}
              >
                {point.shortLabel}
              </Typography>
            </Box>
          </Tooltip>
        );
      })}
    </Box>
  );
}
