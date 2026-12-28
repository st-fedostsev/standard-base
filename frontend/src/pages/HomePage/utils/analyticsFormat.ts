import type { AnalyticsMonth } from '@/utils/types/analytics';

/** Период, за который считаются итоги на главной. */
export type HomePeriod = 'all' | 'year';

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

/** Начало периода «12 месяцев» для серверного фильтра created_from. */
export function getPeriodStart(period: HomePeriod): string | null {
  if (period !== 'year') {
    return null;
  }

  const now = new Date();
  const start = new Date(now.getFullYear(), now.getMonth() - 11, 1);

  return start.toISOString();
}

/** Строит 12 месяцев до последнего месяца с данными, заполняя пропуски нулями. */
export function buildMonthSeries(months: AnalyticsMonth[]): MonthPoint[] {
  if (months.length === 0) {
    return [];
  }

  const counts = new Map(months.map((item) => [item.month, item.count]));
  const latestKey = [...counts.keys()].sort().at(-1);

  if (!latestKey) {
    return [];
  }

  const [latestYear, latestMonth] = latestKey.split('-').map(Number);
  const series: MonthPoint[] = [];

  for (let offset = 11; offset >= 0; offset -= 1) {
    const date = new Date(latestYear, latestMonth - 1 - offset, 1);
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
