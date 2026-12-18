import type {
  CardVisibility,
  CreateCardRequest,
  CreateCardResult,
} from '@/utils/types/cards';

export type MetricPair = {
  title: string;
  enabled: boolean;
  before: string;
  after: string;
};

export type FormValues = {
  visibility: CardVisibility;
  title: string;
  personalFlow: string;
  industry: string;
  categoryId: string;
  metrics: MetricPair[];
  events: string[];
  files: File[];
};

export type MetricErrors = {
  title?: string;
  before?: string;
  after?: string;
};

export type FormErrors = {
  title?: string;
  personalFlow?: string;
  industry?: string;
  categoryId?: string;
  events?: Array<string | undefined>;
  metrics?: MetricErrors[];
};

export const METRIC_PAIRS_COUNT = 3;
export const MAX_EVENTS = 10;

/** Мягкие лимиты полей: защищают от случайно огромного текста. */
export const TITLE_MAX_LENGTH = 120;
export const SHORT_TEXT_MAX_LENGTH = 60;
export const METRIC_TITLE_MAX_LENGTH = 80;
export const EVENT_MAX_LENGTH = 300;

export function createEmptyForm(): FormValues {
  return {
    visibility: 'public',
    title: '',
    personalFlow: '',
    industry: '',
    categoryId: '',
    metrics: Array.from({ length: METRIC_PAIRS_COUNT }, () => ({
      title: '',
      enabled: false,
      before: '',
      after: '',
    })),
    events: [''],
    files: [],
  };
}

/** Оставляет цифры и один десятичный разделитель. */
export function sanitizeDecimal(value: string): string {
  const cleaned = value.replace(/[^\d.,]/g, '');
  const separatorIndex = cleaned.search(/[.,]/);

  if (separatorIndex === -1) {
    return cleaned;
  }

  const separator = cleaned[separatorIndex];
  const integerPart = cleaned.slice(0, separatorIndex).replace(/[.,]/g, '');
  const fractionPart = cleaned.slice(separatorIndex + 1).replace(/[.,]/g, '');

  return `${integerPart}${separator}${fractionPart}`;
}

export function parseMetricNumber(value: string): number | null {
  const normalized = sanitizeDecimal(value).replace(',', '.');

  if (!normalized) {
    return null;
  }

  const number = Number(normalized);

  return Number.isFinite(number) ? number : null;
}

export function hasMetricContent(metric: MetricPair): boolean {
  return Boolean(
    metric.title.trim() || metric.before.trim() || metric.after.trim()
  );
}

export function validate(values: FormValues): FormErrors {
  const errors: FormErrors = {};

  if (!values.title.trim()) {
    errors.title = 'Укажите заголовок';
  }

  if (!values.personalFlow.trim()) {
    errors.personalFlow = 'Укажите показатель личного потока';
  }

  if (!values.industry.trim()) {
    errors.industry = 'Укажите отрасль';
  }

  if (!values.categoryId) {
    errors.categoryId = 'Выберите категорию';
  }

  if (!values.events.some((event) => event.trim())) {
    errors.events = values.events.map((event, index) =>
      index === 0 && !event.trim() ? 'Опишите мероприятие' : undefined
    );
  }

  const metricErrors = values.metrics.map((metric) => {
    const pairErrors: MetricErrors = {};

    if (!metric.title.trim()) {
      pairErrors.title = 'Укажите название показателя';
    }

    if (parseMetricNumber(metric.before) === null) {
      pairErrors.before = 'Укажите числовое значение «Было»';
    }

    if (parseMetricNumber(metric.after) === null) {
      pairErrors.after = 'Укажите числовое значение «Стало»';
    }

    return pairErrors;
  });

  if (
    metricErrors.some((metric) => metric.title || metric.before || metric.after)
  ) {
    errors.metrics = metricErrors;
  }

  return errors;
}

/** Короткое описание ошибок для Toast. */
export function getValidationMessage(errors: FormErrors): string {
  const missing: string[] = [];

  if (errors.title) missing.push('Заголовок');
  if (errors.categoryId) missing.push('Категория');
  if (errors.industry) missing.push('Отрасль');
  if (errors.personalFlow) missing.push('Пилотный поток');

  errors.events?.forEach((error, index) => {
    if (error) missing.push(`Мероприятие ${index + 1}`);
  });

  const metricIssues =
    errors.metrics
      ?.map((metric, index) => {
        const fields: string[] = [];

        if (metric.title) fields.push('название');
        if (metric.before) fields.push('«Было»');
        if (metric.after) fields.push('«Стало»');

        return fields.length > 0
          ? `Показатель ${index + 1}: ${fields.join(', ')}`
          : null;
      })
      .filter((issue): issue is string => issue !== null) ?? [];

  const parts: string[] = [];

  if (missing.length > 0) {
    parts.push(`Заполните обязательные поля: ${missing.join(', ')}`);
  }

  if (metricIssues.length > 0) {
    parts.push(metricIssues.join('. '));
  }

  return parts.length > 0 ? `${parts.join('. ')}.` : 'Заполните форму';
}

export function toCreateCardRequest(values: FormValues): CreateCardRequest {
  const toResult = (metric: MetricPair): CreateCardResult => {
    const before = parseMetricNumber(metric.before);
    const after = parseMetricNumber(metric.after);

    // До этой функции форма проходит validate.
    if (!metric.title.trim() || before === null || after === null) {
      throw new Error('Некорректно заполнен показатель');
    }

    return {
      title: metric.title.trim(),
      before,
      after,
      is_positive: metric.enabled,
    };
  };

  return {
    title: values.title.trim(),
    industry: values.industry.trim(),
    pilot_stream: values.personalFlow.trim(),
    results: [
      toResult(values.metrics[0]),
      toResult(values.metrics[1]),
      toResult(values.metrics[2]),
    ],
    activities: values.events.map((event) => event.trim()).filter(Boolean),
    category_id: values.categoryId,
    visibility: values.visibility,
  };
}

export function isEmptyDraft(values: FormValues): boolean {
  return (
    values.visibility === 'public' &&
    !values.title.trim() &&
    !values.personalFlow.trim() &&
    !values.industry.trim() &&
    !values.categoryId &&
    values.metrics.every((metric) => !hasMetricContent(metric)) &&
    values.events.every((event) => !event.trim()) &&
    values.files.length === 0
  );
}

export function hasDraftContent(values: FormValues): boolean {
  return !isEmptyDraft(values);
}
