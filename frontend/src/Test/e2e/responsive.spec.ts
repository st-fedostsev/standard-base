import { test, expect } from '../fixtures/mock';
import { field } from '../fixtures/ui';
test('UI: форма входа помещается в экран, поля доступны', async ({ page }) => {
  await page.goto('/login');
  await expect(field(page, 'Почта')).toBeVisible();
  await expect(field(page, 'Пароль')).toBeVisible();
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= window.innerWidth + 1
    )
  ).toBe(true);
});
test('UI: каталог помещается в экран', async ({ page }) => {
  await page.goto('/base');
  await expect(
    page.getByText('Оптимизация процессов', { exact: true })
  ).toBeVisible();
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= window.innerWidth + 1
    )
  ).toBe(true);
});
