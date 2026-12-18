import { test, expect } from '@playwright/test';
import {
  getEmailError,
  getPasswordError,
  validateProfileName,
} from '../../utils/validation/auth';
import { formatRuDate, parseRuDate, toIsoDateTime } from '../../utils/date';
import { keysToCamelCase } from '../../utils/api/caseConversion';
import {
  createEmptySelection,
  toggleRow,
  toggleAllMatching,
  getSelectedCount,
  isRowSelected,
} from '../../components/DataTable/selection';

for (const email of [
  '',
  'invalid',
  'name@',
  'name @example.test',
  'name@example',
]) {
  test(`LOGIC: недопустимая почта "${email}"`, () =>
    expect(getEmailError(email)).not.toBeNull());
}
test('LOGIC: корректная почта и пароль', () => {
  expect(getEmailError('name@example.test')).toBeNull();
  expect(getPasswordError('GoodPassword!')).toBeNull();
  expect(getPasswordError('short')).not.toBeNull();
  expect(getPasswordError('lowercase!')).not.toBeNull();
});
test('LOGIC: ФИО, дефис и пустое отчество', () => {
  expect(
    validateProfileName({
      firstName: 'Анна-Мария',
      lastName: 'Иванова',
      patronymic: '',
    })
  ).toEqual({});
  expect(
    validateProfileName({ firstName: '123', lastName: '', patronymic: '' })
  ).toHaveProperty('firstName');
});
test('LOGIC: високосная дата и неверные даты', () => {
  expect(parseRuDate('29.02.2024')).toBe('2024-02-29');
  expect(parseRuDate('29.02.2025')).toBeNull();
  expect(parseRuDate('31.04.2026')).toBeNull();
  expect(formatRuDate('2026-12-12')).toBe('12.12.2026');
  expect(toIsoDateTime('2026-12-12', true)).toBe('2026-12-12T23:59:59.999Z');
});
test('LOGIC: вложенные API-ключи и коллизии', () => {
  expect(
    keysToCamelCase({ expires_in: 120, result: [{ first_name: 'А' }] })
  ).toEqual({ expiresIn: 120, result: [{ firstName: 'А' }] });
  expect(() => keysToCamelCase({ first_name: 1, firstName: 2 })).toThrow();
});
test('LOGIC: выбор всех и исключение строки', () => {
  const empty = createEmptySelection();
  const one = toggleRow(empty, 'a');
  expect(isRowSelected(one, 'a')).toBe(true);
  expect(getSelectedCount(empty, 2)).toBe(0);
  const all = toggleAllMatching(one, 2);
  expect(getSelectedCount(all, 2)).toBe(2);
  const excluded = toggleRow(all, 'a');
  expect(getSelectedCount(excluded, 2)).toBe(1);
  expect(isRowSelected(excluded, 'a')).toBe(false);
});
