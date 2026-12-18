import { readFileSync } from 'node:fs';
import { test, expect, type Page } from '@playwright/test';
import { btn, field, otp } from '../fixtures/ui';

// Запускаются только через run_isolated.py: новая временная БД и DEV-уведомитель.
// Никакие пользовательские аккаунты и существующие данные не используются.
const logPath = process.env.PW_ISOLATED_DEV_LOG;
const email = 'playwright-fixture@example.test';
const password = process.env.PW_ISOLATED_PASSWORD;
test.skip(!logPath || !password, 'Нужен изолированный стенд run_isolated.py');

async function loginFixture(page: Page) {
  const before = readFileSync(logPath!, 'utf8').length;
  await page.goto('/login');
  await field(page, 'Почта').fill(email);
  await field(page, 'Пароль').fill(password!);
  await btn(page, 'Войти').click();
  await expect(page.getByRole('dialog')).toBeVisible();
  let code = '';
  await expect
    .poll(() => {
      // Только письмо, созданное текущим тестом для синтетического адреса.
      const entry = readFileSync(logPath!, 'utf8')
        .slice(before)
        .match(/Notification: playwright-fixture@example\.test Вход (\d{6}) /);
      code = entry?.[1] ?? '';
      return code.length;
    })
    .toBe(6);
  await otp(page, code);
  await expect(page).toHaveURL(/\/base/);
  await expect(btn(page, 'Создать').first()).toBeVisible();
}

async function createForm(page: Page, title: string, metrics: boolean) {
  await btn(page, 'Создать').first().click();
  const dialog = page.getByRole('dialog');
  await dialog.locator('[name=title]').filter({ visible: true }).fill(title);
  await dialog.getByRole('combobox', { name: 'Категория' }).click();
  await page.getByRole('option', { name: 'Процессы' }).click();
  await dialog
    .locator('[name=industry]')
    .filter({ visible: true })
    .fill('Тестирование');
  await dialog
    .locator('[name=personalFlow]')
    .filter({ visible: true })
    .fill('100');
  await dialog
    .locator('[name=event-0]')
    .filter({ visible: true })
    .fill('Проверка сохранения');
  if (metrics) {
    for (let i = 0; i < 3; i++) {
      await dialog
        .locator(`[name=metric-${i}-title]`)
        .filter({ visible: true })
        .fill('Показатель ' + (i + 1));
      await dialog.locator(`[name=metric-${i}-before]`).fill('10');
      await dialog.locator(`[name=metric-${i}-after]`).fill('20');
    }
  }
}
test('LIVE: вход, сохранение ФИО на сервере и повторное чтение', async ({
  page,
}) => {
  await loginFixture(page);
  await page.goto('/profile');
  await btn(page, 'Изменить ФИО').click();
  await page
    .getByRole('dialog')
    .getByLabel(/^Имя(?:\s*\*)?$/)
    .fill('Тестовый');
  const saved = page.waitForResponse(
    (r) => new URL(r.url()).pathname === '/api/users/change_name'
  );
  await btn(page, 'Применить').click();
  expect((await saved).status()).toBe(200);
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await expect(field(page, 'Имя')).toHaveValue('Тестовый');
  const me = page
    .waitForResponse((r) => new URL(r.url()).pathname === '/api/users/me')
    .then((response) => response.json());
  await page.reload();
  expect(await me).toMatchObject({ first_name: 'Тестовый' });
  await expect(field(page, 'Имя')).toHaveValue('Тестовый');
});
test('LIVE: создание карточки с 3 показателями и повторное чтение', async ({
  page,
}) => {
  const title = 'Playwright - три показателя';
  await loginFixture(page);
  await createForm(page, title, true);
  const created = page.waitForResponse(
    (r) => new URL(r.url()).pathname === '/api/cards/create'
  );
  await btn(page, 'Отправить на модерацию').click();
  expect((await created).status()).toBe(200);
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await page.reload();
  await expect(page.getByText(title, { exact: true })).toBeVisible();
});
test('LIVE: карточку без необязательных показателей можно сохранить', async ({
  page,
}) => {
  const title = 'Playwright - без показателей';
  await loginFixture(page);
  await createForm(page, title, false);
  const created = page.waitForResponse(
    (r) => new URL(r.url()).pathname === '/api/cards/create'
  );
  await btn(page, 'Отправить на модерацию').click();
  const response = await created;
  expect(
    response.status(),
    'Форма разрешает пустые показатели; backend должен принять карточку'
  ).toBe(200);
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await page.reload();
  await expect(page.getByText(title, { exact: true })).toBeVisible();
});
