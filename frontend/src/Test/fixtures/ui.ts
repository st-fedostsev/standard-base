import { expect, type Page } from '@playwright/test';
export const btn = (page: Page, name: string | RegExp) =>
  page.getByRole('button', { name, exact: typeof name === 'string' });
export const field = (page: Page, name: string) =>
  page.getByLabel(new RegExp('^' + name + '(?:\\s*\\*)?$'));
export async function openLogin(page: Page) {
  await page.goto('/login');
  await field(page, 'Почта').fill('tester@example.test');
  await field(page, 'Пароль').fill('TestPassword!');
  await btn(page, 'Войти').click();
  await expect(page.getByRole('dialog')).toBeVisible();
}
export async function otp(page: Page, code = '012345') {
  await field(page, 'Код подтверждения').fill(code);
  await btn(page, 'Подтвердить').click();
}
export async function openCards(page: Page) {
  await page.goto('/base');
  await expect(
    page.getByText('Оптимизация процессов', { exact: true })
  ).toBeVisible();
}
export async function fillCard(page: Page, title = 'Новая тестовая карточка') {
  const dialog = page.getByRole('dialog');
  await dialog.locator('[name=title]').filter({ visible: true }).fill(title);
  await dialog.getByRole('combobox', { name: 'Категория' }).click();
  await page.getByRole('option', { name: 'Производство' }).click();
  await dialog
    .locator('[name=industry]')
    .filter({ visible: true })
    .fill('Финансы');
  await dialog
    .locator('[name=personalFlow]')
    .filter({ visible: true })
    .fill('100');
  await dialog
    .locator('[name=event-0]')
    .filter({ visible: true })
    .fill('Проверка');
}
