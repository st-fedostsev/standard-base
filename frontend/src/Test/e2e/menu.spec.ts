import { test, expect } from '../fixtures/mock';
import { btn, openCards } from '../fixtures/ui';
test('MENU: выход из аккаунта и перезагрузка', async ({ page, mock }) => {
  mock.login();
  await openCards(page);
  await btn(page, 'Меню пользователя').click();
  await page.getByText('Выйти', { exact: true }).click();
  await expect.poll(() => mock.count('/users/logout')).toBe(1);
  await page.reload();
  await expect(btn(page, 'Создать')).toHaveCount(0);
});
test('MENU: уведомление читается, запрос содержит ID', async ({
  page,
  mock,
}) => {
  mock.login();
  await openCards(page);
  await btn(page, /Уведомления/).click();
  await expect(page.getByText('Тестовое уведомление')).toBeVisible();
  await btn(page, 'Прочитать').click();
  await expect.poll(() => mock.count('/users/read_notification')).toBe(1);
  expect(
    mock.calls.find((c) => c.path === '/users/read_notification')?.body
  ).toEqual({ id: 'note-1' });
  await expect(page.getByText('Прочитано ✓✓')).toBeVisible();
});
test('MENU: ошибка уведомлений и повтор', async ({ page, mock }) => {
  mock.login();
  mock.respond('/users/notifications', { status: 500 });
  await openCards(page);
  await btn(page, /Уведомления/).click();
  await expect(
    page.getByText('Не удалось загрузить уведомления.')
  ).toBeVisible();
  mock.clear('/users/notifications');
  await btn(page, 'Повторить').click();
  await expect(page.getByText('Тестовое уведомление')).toBeVisible();
});
test('ROUTE: неизвестная страница показывает экран ошибки', async ({
  page,
}) => {
  await page.goto('/nonexistent-test-page');
  await expect(
    page.getByText(/страниц[аыу].*не найдена|не удалось открыть|404/i).first()
  ).toBeVisible();
});
test('NAV: Главная должна открывать каталог', async ({ page }) => {
  await openCards(page);
  await page.getByRole('link', { name: 'Главная', exact: true }).click();
  await expect(page).toHaveURL(/\/base(?:\?|$)/);
  await expect(
    page.getByText('Оптимизация процессов', { exact: true })
  ).toBeVisible();
});
test('NAV: Журнал событий должен открывать рабочую страницу', async ({
  page,
  mock,
}) => {
  mock.login('admin');
  await openCards(page);
  await page.getByRole('link', { name: 'Журнал событий', exact: true }).click();
  await expect(page).toHaveURL(/\/events/);
  await expect(
    page.getByText('Страница не найдена', { exact: true })
  ).toHaveCount(0);
  await expect(
    page.getByRole('heading', { name: 'Журнал событий', exact: true })
  ).toBeVisible();
});
