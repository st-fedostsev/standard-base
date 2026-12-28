import { useState } from 'react';
import { useNavigate } from 'react-router-dom';

import { PageLayout } from '@/App/PageLayout';
import { DateRangeField } from '@/components/DateRangeField';
import { EmptyState } from '@/components/EmptyState';
import { BarList } from '@/pages/HomePage/components/BarList';
import { KpiCards } from '@/pages/HomePage/components/KpiCards';
import { MonthChart } from '@/pages/HomePage/components/MonthChart';
import { SectionCard } from '@/pages/HomePage/components/SectionCard';
import { TopAuthors } from '@/pages/HomePage/components/TopAuthors';
import { TopPractices } from '@/pages/HomePage/components/TopPractices';
import {
  getDefaultCustomRange,
  getHomePeriodRange,
  isHomePeriod,
  type HomePeriod,
} from '@/pages/HomePage/utils/homePeriod';
import { api } from '@/utils/api';
import { useAuth } from '@/utils/hooks/useAuth';
import { isInvalidRange } from '@/utils/types/filters';
import ArrowForwardRounded from '@mui/icons-material/ArrowForwardRounded';
import InsightsOutlined from '@mui/icons-material/InsightsOutlined';
import { Box, Button, MenuItem, TextField } from '@mui/material';
import { keepPreviousData, useQuery } from '@tanstack/react-query';

const PERIOD_OPTIONS: { value: HomePeriod; label: string }[] = [
  { value: 'all', label: 'За всё время' },
  { value: 'year', label: `Этот год (${new Date().getFullYear()})` },
  { value: 'last12', label: 'Последние 12 месяцев' },
  { value: 'custom', label: 'Указать период…' },
];

/** Главная страница: итоги и эффекты по опубликованным практикам. */
export function HomePage() {
  const navigate = useNavigate();
  const { isPending: isAuthPending } = useAuth();
  const [period, setPeriod] = useState<HomePeriod>('all');
  const [customRange, setCustomRange] = useState(getDefaultCustomRange);

  const range = getHomePeriodRange(period, customRange);
  const invalidRange = period === 'custom' && isInvalidRange(customRange);

  const analyticsQuery = useQuery({
    queryKey: [
      'cards',
      'analytics',
      period,
      range.createdFrom,
      range.createdTo,
    ],
    queryFn: ({ signal }) =>
      api.Cards.getAnalytics(
        {
          created_from: range.createdFrom,
          created_to: range.createdTo,
        },
        signal
      ),
    enabled: !isAuthPending && !invalidRange,
    placeholderData: keepPreviousData,
  });

  const data = analyticsQuery.data;
  const isLoading =
    isAuthPending || (!invalidRange && analyticsQuery.isLoading);
  const isError = invalidRange || analyticsQuery.isError;
  const isEmpty =
    !invalidRange &&
    !isAuthPending &&
    !analyticsQuery.isLoading &&
    !analyticsQuery.isError &&
    data !== undefined &&
    data.totalCards === 0;

  const goToBase = () => navigate('/base');

  const handlePeriodChange = (value: string) => {
    if (!isHomePeriod(value)) {
      return;
    }

    if (
      value === 'custom' &&
      customRange.from === '' &&
      customRange.to === ''
    ) {
      setCustomRange(getDefaultCustomRange());
    }

    setPeriod(value);
  };

  return (
    <PageLayout
      title='Итоги и эффекты'
      subtitle='Что уже дала база стандартов и лучших практик'
      actions={
        <TextField
          select
          size='small'
          label='Период'
          value={period}
          onChange={(event) => handlePeriodChange(event.target.value)}
          sx={{
            minWidth: 230,
            '& .MuiOutlinedInput-root': { bgcolor: 'background.paper' },
          }}
        >
          {PERIOD_OPTIONS.map((option) => (
            <MenuItem key={option.value} value={option.value}>
              {option.label}
            </MenuItem>
          ))}
        </TextField>
      }
      filters={
        period === 'custom' ? (
          <Box sx={{ maxWidth: 440 }}>
            <DateRangeField
              value={customRange}
              onChange={setCustomRange}
              fromLabel='Начало периода'
              toLabel='Конец периода'
            />
          </Box>
        ) : undefined
      }
      isLoading={isLoading}
      isError={isError}
      errorTitle={
        invalidRange ? 'Проверьте период' : 'Не удалось загрузить итоги'
      }
      errorDescription={
        invalidRange
          ? 'Начало периода не может быть позже окончания.'
          : 'Проверьте подключение к интернету и попробуйте ещё раз.'
      }
      onRetry={
        invalidRange
          ? undefined
          : () => {
              void analyticsQuery.refetch();
            }
      }
      isRetrying={!invalidRange && analyticsQuery.isFetching}
      isEmpty={isEmpty}
      emptyState={
        <EmptyState
          icon={InsightsOutlined}
          title='Пока нет опубликованных практик'
          description='Когда в базе появятся опубликованные карточки, здесь появятся итоги и эффекты.'
          action={
            <Button variant='contained' onClick={goToBase}>
              Перейти в базу стандартов
            </Button>
          }
        />
      }
    >
      {data && data.totalCards > 0 && (
        <Box
          sx={{
            display: 'flex',
            flexDirection: 'column',
            gap: 2.5,
            minWidth: 0,
          }}
        >
          <KpiCards
            totalCards={data.totalCards}
            metrics={data.metrics}
            authorsCount={data.authors.length}
          />

          <SectionCard
            title='Динамика публикаций'
            subtitle='По месяцам выбранного периода'
          >
            <MonthChart
              months={data.months}
              rangeFrom={range.chartFrom}
              rangeTo={range.chartTo}
            />
          </SectionCard>

          <Box
            sx={{
              display: 'grid',
              gridTemplateColumns: {
                xs: 'minmax(0, 1fr)',
                lg: 'repeat(2, minmax(0, 1fr))',
              },
              gap: 2.5,
              alignItems: 'stretch',
            }}
          >
            <SectionCard
              title='Практики по категориям'
              subtitle='Нажмите на категорию, чтобы открыть её в базе'
            >
              <BarList
                items={data.categories.slice(0, 8).map((category) => ({
                  key: category.id,
                  label: category.name,
                  value: category.count,
                }))}
                onSelect={(categoryId) =>
                  navigate(`/base?category=${categoryId}`)
                }
              />
            </SectionCard>

            <SectionCard title='Практики по отраслям'>
              <BarList
                items={data.industries.slice(0, 8).map((industry) => ({
                  key: industry.name,
                  label: industry.name,
                  value: industry.count,
                }))}
              />
            </SectionCard>
          </Box>

          <Box
            sx={{
              display: 'grid',
              gridTemplateColumns: {
                xs: 'minmax(0, 1fr)',
                lg: 'minmax(0, 2fr) minmax(0, 1fr)',
              },
              gap: 2.5,
              alignItems: 'stretch',
            }}
          >
            <SectionCard
              title='Топ практик по эффекту'
              subtitle='По максимальному улучшению показателя'
            >
              <TopPractices
                cards={data.topCards}
                onOpen={(title) =>
                  navigate(`/base?search=${encodeURIComponent(title)}`)
                }
              />
            </SectionCard>

            <SectionCard
              title='Топ авторов'
              subtitle='По числу опубликованных практик'
            >
              <TopAuthors authors={data.authors.slice(0, 5)} />
            </SectionCard>
          </Box>

          <Box>
            <Button
              variant='contained'
              onClick={goToBase}
              endIcon={<ArrowForwardRounded />}
            >
              Перейти в базу стандартов
            </Button>
          </Box>
        </Box>
      )}
    </PageLayout>
  );
}
