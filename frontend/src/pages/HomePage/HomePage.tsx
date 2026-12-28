import { useState } from 'react';
import { useNavigate } from 'react-router-dom';

import { PageLayout } from '@/App/PageLayout';
import { EmptyState } from '@/components/EmptyState';
import { useAuth } from '@/utils/hooks/useAuth';
import { api } from '@/utils/api';
import { BarList } from '@/pages/HomePage/components/BarList';
import { KpiCards } from '@/pages/HomePage/components/KpiCards';
import { MonthChart } from '@/pages/HomePage/components/MonthChart';
import { SectionCard } from '@/pages/HomePage/components/SectionCard';
import { TopAuthors } from '@/pages/HomePage/components/TopAuthors';
import { TopPractices } from '@/pages/HomePage/components/TopPractices';
import {
  getPeriodStart,
  type HomePeriod,
} from '@/pages/HomePage/utils/analyticsFormat';
import ArrowForwardRounded from '@mui/icons-material/ArrowForwardRounded';
import InsightsOutlined from '@mui/icons-material/InsightsOutlined';
import { Box, Button, ToggleButton, ToggleButtonGroup } from '@mui/material';
import { keepPreviousData, useQuery } from '@tanstack/react-query';

const PERIOD_OPTIONS: { value: HomePeriod; label: string }[] = [
  { value: 'all', label: 'За всё время' },
  { value: 'year', label: '12 месяцев' },
];

/** Главная страница: итоги и эффекты по опубликованным практикам. */
export function HomePage() {
  const navigate = useNavigate();
  const { isPending: isAuthPending } = useAuth();
  const [period, setPeriod] = useState<HomePeriod>('all');

  const periodStart = getPeriodStart(period);

  const analyticsQuery = useQuery({
    queryKey: ['cards', 'analytics', period],
    queryFn: ({ signal }) =>
      api.Cards.getAnalytics(
        periodStart ? { created_from: periodStart } : {},
        signal
      ),
    enabled: !isAuthPending,
    placeholderData: keepPreviousData,
  });

  const data = analyticsQuery.data;
  const isLoading = isAuthPending || analyticsQuery.isLoading;
  const isEmpty =
    !isAuthPending &&
    !analyticsQuery.isLoading &&
    !analyticsQuery.isError &&
    data !== undefined &&
    data.totalCards === 0;

  const goToBase = () => navigate('/base');

  return (
    <PageLayout
      title='Итоги и эффекты'
      subtitle='Что уже дала база стандартов и лучших практик'
      actions={
        <ToggleButtonGroup
          value={period}
          exclusive
          size='small'
          aria-label='Период статистики'
          onChange={(_, value) => {
            if (value === 'all' || value === 'year') {
              setPeriod(value);
            }
          }}
        >
          {PERIOD_OPTIONS.map((option) => (
            <ToggleButton key={option.value} value={option.value}>
              {option.label}
            </ToggleButton>
          ))}
        </ToggleButtonGroup>
      }
      isLoading={isLoading}
      isError={analyticsQuery.isError}
      errorTitle='Не удалось загрузить итоги'
      errorDescription='Проверьте подключение к интернету и попробуйте ещё раз.'
      onRetry={() => {
        void analyticsQuery.refetch();
      }}
      isRetrying={analyticsQuery.isFetching}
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
            categoriesCount={data.categories.length}
          />

          <SectionCard
            title='Динамика публикаций'
            subtitle='За 12 месяцев до последней публикации'
          >
            <MonthChart months={data.months} />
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
