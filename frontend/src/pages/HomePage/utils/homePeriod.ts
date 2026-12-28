import { toIsoDate, toIsoDateTime } from '@/utils/date';
import type { DateRangeValue } from '@/utils/types/filters';

/** Режимы периода на главной. */
export const HOME_PERIODS = ['all', 'year', 'last12', 'custom'] as const;

export type HomePeriod = (typeof HOME_PERIODS)[number];

/** Проверяет, что значение из select — известный режим периода. */
export function isHomePeriod(value: string): value is HomePeriod {
  return HOME_PERIODS.some((period) => period === value);
}

/** Границы периода для запроса и графика. */
export type HomePeriodRange = {
  createdFrom: string | null;
  createdTo: string | null;
  chartFrom?: string;
  chartTo?: string;
};

/**
 * Значение периода по умолчанию для режима «Указать период»: с начала года по
 * сегодня.
 */
export function getDefaultCustomRange(): DateRangeValue {
  const now = new Date();
  const firstDay = `${now.getFullYear()}-01-01`;

  return { from: firstDay, to: toIsoDate(now) };
}

/** Превращает выбранный период в параметры запроса аналитики. */
export function getHomePeriodRange(
  period: HomePeriod,
  customRange: DateRangeValue
): HomePeriodRange {
  const now = new Date();

  if (period === 'all') {
    return { createdFrom: null, createdTo: null };
  }

  if (period === 'year') {
    const from = `${now.getFullYear()}-01-01`;
    const to = `${now.getFullYear()}-12-31`;

    return {
      createdFrom: toIsoDateTime(from),
      createdTo: toIsoDateTime(to, true),
      chartFrom: from,
      chartTo: to,
    };
  }

  if (period === 'last12') {
    const start = new Date(now.getFullYear(), now.getMonth() - 11, 1);
    const from = toIsoDate(start);
    const to = toIsoDate(now);

    return {
      createdFrom: toIsoDateTime(from),
      createdTo: null,
      chartFrom: from,
      chartTo: to,
    };
  }

  const hasRange = customRange.from !== '' && customRange.to !== '';

  return {
    createdFrom: toIsoDateTime(customRange.from),
    createdTo: toIsoDateTime(customRange.to, true),
    chartFrom: hasRange ? customRange.from : undefined,
    chartTo: hasRange ? customRange.to : undefined,
  };
}
