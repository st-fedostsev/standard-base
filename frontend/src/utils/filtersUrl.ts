import type { DateRangeValue } from '@/utils/types/filters';

const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

/** Читает строковый параметр; отсутствующее значение — пустая строка. */
export function readStringParam(params: URLSearchParams, key: string): string {
  return params.get(key) ?? '';
}

/** Читает повторяющийся параметр без пустых значений и дублей. */
export function readListParam(params: URLSearchParams, key: string): string[] {
  return [...new Set(params.getAll(key).filter(Boolean))];
}

/** Читает диапазон дат, отбрасывая значения не в формате YYYY-MM-DD. */
export function readDateRangeParam(
  params: URLSearchParams,
  fromKey: string,
  toKey: string,
  fallback: DateRangeValue
): DateRangeValue {
  const from = params.get(fromKey) ?? '';
  const to = params.get(toKey) ?? '';

  return {
    from: ISO_DATE_RE.test(from) ? from : fallback.from,
    to: ISO_DATE_RE.test(to) ? to : fallback.to,
  };
}

/** Записывает строку, удаляя параметр для пустого или дефолтного значения. */
export function writeStringParam(
  params: URLSearchParams,
  key: string,
  value: string,
  defaultValue = ''
): void {
  if (value !== '' && value !== defaultValue) {
    params.set(key, value);
  } else {
    params.delete(key);
  }
}

/** Записывает массив повторяющимися параметрами. */
export function writeListParam(
  params: URLSearchParams,
  key: string,
  values: readonly string[]
): void {
  params.delete(key);

  for (const value of new Set(values)) {
    if (value) {
      params.append(key, value);
    }
  }
}

/** Записывает диапазон дат. Пустые границы удаляются из URL. */
export function writeDateRangeParam(
  params: URLSearchParams,
  fromKey: string,
  toKey: string,
  value: DateRangeValue
): void {
  params.delete(fromKey);
  params.delete(toKey);

  if (value.from) {
    params.set(fromKey, value.from);
  }

  if (value.to) {
    params.set(toKey, value.to);
  }
}
