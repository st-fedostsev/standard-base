import type { ElementType } from 'react';

import {
  formatNumber,
  formatPercent,
} from '@/pages/HomePage/utils/analyticsFormat';
import { NUMERIC_FONT_FAMILY } from '@/pages/HomePage/utils/typography';
import type { AnalyticsMetrics } from '@/utils/types/analytics';
import GroupsOutlined from '@mui/icons-material/GroupsOutlined';
import InsightsOutlined from '@mui/icons-material/InsightsOutlined';
import MenuBookOutlined from '@mui/icons-material/MenuBookOutlined';
import TrendingUpOutlined from '@mui/icons-material/TrendingUpOutlined';
import { Box, Paper, Typography } from '@mui/material';

type KpiCardsProps = {
  totalCards: number;
  metrics: AnalyticsMetrics;
  authorsCount: number;
  categoriesCount: number;
};

type KpiItem = {
  id: string;
  label: string;
  value: string;
  hint: string;
  icon: ElementType;
};

/** Верхние KPI-карточки главной: практики, показатели, эффект и авторы. */
export function KpiCards({
  totalCards,
  metrics,
  authorsCount,
  categoriesCount,
}: KpiCardsProps) {
  const items: KpiItem[] = [
    {
      id: 'cards',
      label: 'Опубликовано практик',
      value: formatNumber(totalCards),
      hint: `в ${formatNumber(categoriesCount)} категориях`,
      icon: MenuBookOutlined,
    },
    {
      id: 'results',
      label: 'Показателей улучшено',
      value: `${formatNumber(metrics.improvedResults)} из ${formatNumber(metrics.totalResults)}`,
      hint: 'с положительным результатом',
      icon: InsightsOutlined,
    },
    {
      id: 'growth',
      label: 'Средний рост показателя',
      value: formatPercent(metrics.averageGrowth),
      hint: 'по улучшенным показателям',
      icon: TrendingUpOutlined,
    },
    {
      id: 'authors',
      label: 'Авторов',
      value: formatNumber(authorsCount),
      hint: 'поделились практиками',
      icon: GroupsOutlined,
    },
  ];

  return (
    <Box
      sx={{
        display: 'grid',
        gridTemplateColumns: {
          xs: 'minmax(0, 1fr)',
          sm: 'repeat(2, minmax(0, 1fr))',
          lg: 'repeat(4, minmax(0, 1fr))',
        },
        gap: 2,
      }}
    >
      {items.map(({ id, label, value, hint, icon: Icon }) => (
        <Paper
          key={id}
          component='article'
          elevation={0}
          sx={{
            display: 'flex',
            flexDirection: 'column',
            minWidth: 0,
            p: { xs: 2, sm: 2.5 },
            borderRadius: 2,
            border: '1px solid',
            borderColor: 'divider',
            boxShadow: '0 12px 36px rgba(25, 118, 210, 0.06)',
          }}
        >
          <Box
            sx={{
              display: 'flex',
              alignItems: 'flex-start',
              justifyContent: 'space-between',
              gap: 1.5,
              minWidth: 0,
            }}
          >
            <Typography
              variant='body2'
              sx={{
                minWidth: 0,
                pt: 0.25,
                color: 'text.secondary',
                lineHeight: 1.35,
              }}
            >
              {label}
            </Typography>

            <Box
              aria-hidden='true'
              sx={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0,
                width: 40,
                height: 40,
                borderRadius: 1.5,
                bgcolor: 'action.selected',
                color: 'primary.main',
              }}
            >
              <Icon fontSize='small' />
            </Box>
          </Box>

          <Typography
            component='p'
            sx={{
              mt: 1,
              fontFamily: NUMERIC_FONT_FAMILY,
              fontVariantNumeric: 'tabular-nums',
              fontSize: { xs: 28, sm: 32 },
              fontWeight: 600,
              lineHeight: 1.1,
              color: '#111111',
              overflowWrap: 'anywhere',
            }}
          >
            {value}
          </Typography>

          <Typography
            variant='body2'
            sx={{
              mt: 1,
              minHeight: '2.7em',
              color: 'text.secondary',
              fontSize: 14,
              lineHeight: 1.35,
            }}
          >
            {hint}
          </Typography>
        </Paper>
      ))}
    </Box>
  );
}
