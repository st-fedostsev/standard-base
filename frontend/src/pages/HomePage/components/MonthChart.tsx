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

const PLOT_HEIGHT = 180;
const TICK_COUNT = 4;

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

  const maxCount = Math.max(...series.map((point) => point.count), 0);
  const niceMax = Math.max(4, Math.ceil(maxCount / TICK_COUNT) * TICK_COUNT);
  const tickStep = niceMax / TICK_COUNT;
  const ticks = Array.from(
    { length: TICK_COUNT + 1 },
    (_, index) => index * tickStep
  );

  return (
    <Box sx={{ display: 'flex', gap: 1, minWidth: 0, pt: 1 }}>
      <Box
        aria-hidden='true'
        sx={{
          position: 'relative',
          flexShrink: 0,
          width: 28,
          height: PLOT_HEIGHT,
        }}
      >
        {ticks.map((tick) => (
          <Typography
            key={tick}
            variant='caption'
            sx={{
              position: 'absolute',
              right: 0,
              bottom: `${(tick / niceMax) * 100}%`,
              transform: 'translateY(50%)',
              fontFamily: NUMERIC_FONT_FAMILY,
              fontVariantNumeric: 'tabular-nums',
              lineHeight: 1,
              color: 'text.secondary',
              whiteSpace: 'nowrap',
            }}
          >
            {tick}
          </Typography>
        ))}
      </Box>

      <Box sx={{ flexGrow: 1, minWidth: 0 }}>
        <Box sx={{ position: 'relative', height: PLOT_HEIGHT }}>
          {ticks.map((tick) => (
            <Box
              key={tick}
              aria-hidden='true'
              sx={{
                position: 'absolute',
                left: 0,
                right: 0,
                bottom: `${(tick / niceMax) * 100}%`,
                borderTop: '1px solid',
                borderColor: tick === 0 ? 'divider' : 'action.hover',
              }}
            />
          ))}

          <Box
            role='list'
            aria-label='Публикации по месяцам'
            sx={{
              position: 'relative',
              display: 'grid',
              gridTemplateColumns: `repeat(${series.length}, minmax(0, 1fr))`,
              alignItems: 'end',
              gap: { xs: 0.25, sm: 1 },
              height: '100%',
            }}
          >
            {series.map((point) => {
              const heightPercent = (point.count / niceMax) * 100;
              const label = `${point.fullLabel}: ${formatPracticeCount(point.count)}`;

              return (
                <Tooltip key={point.key} title={label} arrow>
                  <Box
                    role='listitem'
                    tabIndex={0}
                    aria-label={label}
                    sx={{
                      position: 'relative',
                      display: 'flex',
                      alignItems: 'flex-end',
                      justifyContent: 'center',
                      minWidth: 0,
                      height: '100%',
                      borderRadius: 1,
                      outline: 'none',
                      '&:hover .home-month-bar, &:focus-visible .home-month-bar':
                        {
                          bgcolor: 'primary.dark',
                        },
                      '&:focus-visible': {
                        boxShadow: '0 0 0 2px rgba(25, 118, 210, 0.4)',
                      },
                    }}
                  >
                    {point.count > 0 && (
                      <Box
                        className='home-month-bar'
                        sx={{
                          width: { xs: '70%', sm: '60%' },
                          maxWidth: 32,
                          height: `${heightPercent}%`,
                          borderRadius: '6px 6px 0 0',
                          bgcolor: 'primary.main',
                          transition:
                            'height 0.2s ease, background-color 0.15s ease',
                        }}
                      />
                    )}
                  </Box>
                </Tooltip>
              );
            })}
          </Box>
        </Box>

        <Box
          aria-hidden='true'
          sx={{
            display: 'grid',
            gridTemplateColumns: `repeat(${series.length}, minmax(0, 1fr))`,
            gap: { xs: 0.25, sm: 1 },
            mt: 0.75,
          }}
        >
          {series.map((point) => (
            <Typography
              key={point.key}
              variant='caption'
              sx={{
                textAlign: 'center',
                fontSize: { xs: 10, sm: 12 },
                color: 'text.secondary',
                whiteSpace: 'nowrap',
              }}
            >
              {point.shortLabel}
            </Typography>
          ))}
        </Box>
      </Box>
    </Box>
  );
}
