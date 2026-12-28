/** Сводные показатели эффекта по опубликованным карточкам. */
export type AnalyticsMetrics = {
  totalResults: number;
  improvedResults: number;
  averageGrowth: number;
};

/** Количество карточек в категории. */
export type AnalyticsCategory = {
  id: string;
  name: string;
  count: number;
};

/** Количество карточек по названию (отрасль и т. п.). */
export type AnalyticsNameCount = {
  name: string;
  count: number;
};

/** Количество опубликованных карточек за месяц. */
export type AnalyticsMonth = {
  /** Месяц в формате YYYY-MM. */
  month: string;
  count: number;
};

/** Автор и число его опубликованных карточек. */
export type AnalyticsAuthor = {
  id: string;
  name: string;
  count: number;
};

/** Практика с наибольшим улучшением показателя. */
export type AnalyticsTopCard = {
  id: string;
  title: string;
  category: string | null;
  author: string;
  resultTitle: string;
  before: number;
  after: number;
  effectPercent: number;
};

/** Ответ POST /cards/get_analytics после преобразования ключей в camelCase. */
export type CardAnalyticsResponse = {
  totalCards: number;
  metrics: AnalyticsMetrics;
  categories: AnalyticsCategory[];
  industries: AnalyticsNameCount[];
  months: AnalyticsMonth[];
  authors: AnalyticsAuthor[];
  topCards: AnalyticsTopCard[];
};

/** Тело POST /cards/get_analytics — отправляется backend в snake_case. */
export type GetAnalyticsRequest = {
  created_from?: string | null;
  created_to?: string | null;
};
