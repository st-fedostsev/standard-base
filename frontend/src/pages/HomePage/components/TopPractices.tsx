import {
  formatNumber,
  formatPercent,
} from '@/pages/HomePage/utils/analyticsFormat';
import { NUMERIC_FONT_FAMILY } from '@/pages/HomePage/utils/typography';
import type { AnalyticsTopCard } from '@/utils/types/analytics';
import ArrowForwardRounded from '@mui/icons-material/ArrowForwardRounded';
import { Box, ButtonBase, Typography } from '@mui/material';

type TopPracticesProps = {
  cards: AnalyticsTopCard[];
  onOpen: (title: string) => void;
};

/** Топ опубликованных практик по максимальному улучшению показателя. */
export function TopPractices({ cards, onOpen }: TopPracticesProps) {
  if (cards.length === 0) {
    return (
      <Typography variant='body2' sx={{ color: 'text.secondary' }}>
        Пока нет практик с положительными показателями за выбранный период.
      </Typography>
    );
  }

  return (
    <Box
      component='ol'
      sx={{
        listStyle: 'none',
        m: 0,
        p: 0,
        display: 'flex',
        flexDirection: 'column',
        gap: 1,
        minWidth: 0,
      }}
    >
      {cards.map((card) => (
        <Box component='li' key={card.id} sx={{ listStyle: 'none' }}>
          <ButtonBase
            type='button'
            onClick={() => onOpen(card.title)}
            aria-label={`Открыть в базе: ${card.title}`}
            sx={{
              display: 'block',
              width: '100%',
              textAlign: 'left',
              p: 1.25,
              borderRadius: 1.5,
              border: '1px solid',
              borderColor: 'divider',
              bgcolor: 'background.paper',
              '&:hover': { bgcolor: 'action.hover' },
            }}
          >
            <Box
              sx={{
                display: 'flex',
                alignItems: 'flex-start',
                justifyContent: 'space-between',
                gap: 1,
                minWidth: 0,
              }}
            >
              <Typography
                variant='subtitle2'
                sx={{ fontWeight: 600, lineHeight: 1.35, minWidth: 0 }}
              >
                {card.title}
              </Typography>

              <Box
                component='span'
                sx={{
                  flexShrink: 0,
                  px: 1,
                  py: 0.25,
                  borderRadius: 1,
                  bgcolor: '#DDF0DC',
                  color: '#1E5B2A',
                  fontFamily: NUMERIC_FONT_FAMILY,
                  fontVariantNumeric: 'tabular-nums',
                  fontSize: 13,
                  fontWeight: 600,
                  lineHeight: 1.4,
                  whiteSpace: 'nowrap',
                }}
              >
                {formatPercent(card.effectPercent)}
              </Box>
            </Box>

            <Typography
              variant='caption'
              sx={{ display: 'block', mt: 0.5, color: 'text.secondary' }}
            >
              {[card.category ?? 'Без категории', card.author].join(' · ')}
            </Typography>

            <Box
              sx={{
                display: 'flex',
                flexWrap: 'wrap',
                alignItems: 'center',
                columnGap: 1,
                rowGap: 0.25,
                mt: 1,
              }}
            >
              <Typography variant='body2' sx={{ minWidth: 0 }}>
                {card.resultTitle}
              </Typography>

              <Typography
                variant='body2'
                sx={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 0.5,
                  color: 'text.secondary',
                  fontFamily: NUMERIC_FONT_FAMILY,
                  fontVariantNumeric: 'tabular-nums',
                  whiteSpace: 'nowrap',
                }}
              >
                {formatNumber(card.before)}
                <ArrowForwardRounded aria-hidden='true' sx={{ fontSize: 14 }} />
                {formatNumber(card.after)}
              </Typography>
            </Box>
          </ButtonBase>
        </Box>
      ))}
    </Box>
  );
}
