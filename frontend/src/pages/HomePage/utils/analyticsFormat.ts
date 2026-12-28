import type { AnalyticsMonth } from '@/utils/types/analytics';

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

/**
 * Строит месяцы для графика: в границах периода (не больше 12 месяцев) или 12
 * месяцев до последнего месяца с данными, заполняя пропуски нулями.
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

  let endYear: number;
  let endMonth: number;
  let monthsCount = 12;

  if (rangeFrom && rangeTo) {
    const [toYear, toMonth] = rangeTo.slice(0, 7).split('-').map(Number);
    const [fromYear, fromMonth] = rangeFrom.slice(0, 7).split('-').map(Number);

    endYear = toYear;
    endMonth = toMonth;
    monthsCount = Math.min(
      Math.max((toYear - fromYear) * 12 + (toMonth - fromMonth) + 1, 1),
      12
    );
  } else {
    const latestKey = monthKeys[monthKeys.length - 1];
    const [latestYear, latestMonth] = latestKey.split('-').map(Number);

    endYear = latestYear;
    endMonth = latestMonth;
  }

  const series: MonthPoint[] = [];

  for (let offset = monthsCount - 1; offset >= 0; offset -= 1) {
    const date = new Date(endYear, endMonth - 1 - offset, 1);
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
