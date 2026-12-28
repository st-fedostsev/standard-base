import { toIsoDate } from '@/utils/date';
import type { AnalyticsMonth } from '@/utils/types/analytics';
import type { DateRangeValue } from '@/utils/types/filters';

const MONTHS_SHORT = [
  'янв',
  'фев',
  'мар',
  'апр',
  'май',
  'июн',
  'июл',
  'авг',
  'сен',
  'окт',
  'ноя',
  'дек',
];

const MONTHS_FULL = [
  'январь',
  'февраль',
  'март',
  'апрель',
  'май',
  'июнь',
  'июль',
  'август',
  'сентябрь',
  'октябрь',
  'ноябрь',
  'декабрь',
];

const numberFormatter = new Intl.NumberFormat('ru-RU', {
  maximumFractionDigits: 1,
});

/** Точка графика публикаций по месяцам. */
export type MonthPoint = {
  key: string;
  shortLabel: string;
  fullLabel: string;
  count: number;
};

/** Период по умолчанию: последние 12 месяцев, включая сегодняшний день. */
export function getDefaultPeriodRange(): DateRangeValue {
  const now = new Date();
  const start = new Date(now.getFullYear() - 1, now.getMonth(), now.getDate());

  return { from: toIsoDate(start), to: toIsoDate(now) };
}

/**
 * Строит месяцы для графика в границах периода (не больше 12 месяцев), заполняя
 * пропуски нулями. Без периода — 12 месяцев до последнего месяца с данными.
 */
export function buildMonthSeries(
  months: AnalyticsMonth[],
  rangeFrom?: string,
  rangeTo?: string
): MonthPoint[] {
  const counts = new Map(months.map((item) => [item.month, item.count]));
  const monthKeys = [...counts.keys()].sort();

  if (monthKeys.length === 0) {
    return [];
  }

  const endKey = rangeTo
    ? rangeTo.slice(0, 7)
    : monthKeys[monthKeys.length - 1];
  const [endYear, endMonth] = endKey.split('-').map(Number);

  const defaultStart = new Date(endYear, endMonth - 1 - 11, 1);
  let startKey = `${defaultStart.getFullYear()}-${String(
    defaultStart.getMonth() + 1
  ).padStart(2, '0')}`;

  // Начало периода не даёт показать месяцы раньше него, окно остаётся не больше 12 месяцев.
  const fromKey = rangeFrom?.slice(0, 7);

  if (fromKey && fromKey > startKey && fromKey <= endKey) {
    startKey = fromKey;
  }

  const [startYear, startMonth] = startKey.split('-').map(Number);
  const monthsCount = (endYear - startYear) * 12 + (endMonth - startMonth) + 1;
  const series: MonthPoint[] = [];

  for (let offset = 0; offset < monthsCount; offset += 1) {
    const date = new Date(startYear, startMonth - 1 + offset, 1);
    const year = date.getFullYear();
    const monthIndex = date.getMonth();
    const key = `${year}-${String(monthIndex + 1).padStart(2, '0')}`;

    series.push({
      key,
      shortLabel: MONTHS_SHORT[monthIndex],
      fullLabel: `${MONTHS_FULL[monthIndex]} ${year}`,
      count: counts.get(key) ?? 0,
    });
  }

  return series;
}

/** Число с разделителями разрядов и максимум одним знаком после запятой. */
export function formatNumber(value: number): string {
  return numberFormatter.format(value);
}

/** Процент со знаком «+» для положительных значений. */
export function formatPercent(value: number): string {
  const sign = value > 0 ? '+' : '';

  return `${sign}${formatNumber(value)}%`;
}

/** Склонение слова «практика» по числу. */
export function formatPracticeCount(count: number): string {
  const mod100 = count % 100;
  const mod10 = count % 10;
  let word = 'практик';

  if (mod100 < 11 || mod100 > 14) {
    if (mod10 === 1) {
      word = 'практика';
    } else if (mod10 >= 2 && mod10 <= 4) {
      word = 'практики';
    }
  }

  return `${formatNumber(count)} ${word}`;
}
