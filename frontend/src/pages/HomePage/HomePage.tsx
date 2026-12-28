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
import { getDefaultPeriodRange } from '@/pages/HomePage/utils/analyticsFormat';
import { api } from '@/utils/api';
import { toIsoDateTime } from '@/utils/date';
import { useAuth } from '@/utils/hooks/useAuth';
import { isInvalidRange, type DateRangeValue } from '@/utils/types/filters';
import ArrowForwardRounded from '@mui/icons-material/ArrowForwardRounded';
import InsightsOutlined from '@mui/icons-material/InsightsOutlined';
import { Box, Button } from '@mui/material';
import { keepPreviousData, useQuery } from '@tanstack/react-query';

/** Главная страница: итоги и эффекты по опубликованным практикам. */
export function HomePage() {
  const navigate = useNavigate();
  const { isPending: isAuthPending } = useAuth();
  const [range, setRange] = useState<DateRangeValue>(getDefaultPeriodRange());

  const createdFrom = toIsoDateTime(range.from);
  const createdTo = toIsoDateTime(range.to, true);
  const invalidRange = isInvalidRange(range);

  const analyticsQuery = useQuery({
    queryKey: ['cards', 'analytics', range.from, range.to],
    queryFn: ({ signal }) =>
      api.Cards.getAnalytics(
        { created_from: createdFrom, created_to: createdTo },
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

  return (
    <PageLayout
      title='Итоги и эффекты'
      subtitle='Что уже дала база стандартов и лучших практик'
      filters={
        <Box sx={{ maxWidth: 440 }}>
          <DateRangeField
            value={range}
            onChange={setRange}
            fromLabel='Начало периода'
            toLabel='Конец периода'
          />
        </Box>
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
              rangeFrom={range.from || undefined}
              rangeTo={range.to || undefined}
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

          <Box sx={{ display: 'flex', justifyContent: 'flex-end' }}>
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
