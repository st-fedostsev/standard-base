import { test, expect } from '../fixtures/mock';
import { btn, field } from '../fixtures/ui';

test.beforeEach(({ mock }) => mock.login('admin'));
test('ADMIN: список пользователей и вкладка приглашений', async ({ page }) => {
  await page.goto('/users');
  await expect(page.getByText('anna@example.test')).toBeVisible();
  await page.getByRole('tab', { name: 'Приглашённые' }).click();
  await expect(page.getByText('invite@example.test')).toBeVisible();
  await page.getByRole('tab', { name: 'Активные' }).click();
  await expect(page.getByText('anna@example.test')).toBeVisible();
});
test('ADMIN: некорректный email приглашения', async ({ page, mock }) => {
  await page.goto('/users');
  await btn(page, 'Пригласить пользователя').click();
  await field(page, 'Почта').fill('not-email');
  await btn(page, 'Отправить приглашение').click();
  await expect(page.getByText('Введите корректный адрес почты')).toBeVisible();
  expect(mock.count('/admin/invite_user')).toBe(0);
});
test('ADMIN: отправка приглашения и появление в списке', async ({
  page,
  mock,
}) => {
  await page.goto('/users');
  await btn(page, 'Пригласить пользователя').click();
  await field(page, 'Почта').fill('new@example.test');
  await btn(page, 'Отправить приглашение').click();
  await expect(page.getByRole('dialog')).toHaveCount(0);
  expect(
    mock.calls.find((c) => c.path === '/admin/invite_user')?.body
  ).toMatchObject({ email: 'new@example.test' });
  await page.getByRole('tab', { name: 'Приглашённые' }).click();
  await expect(page.getByText('new@example.test')).toBeVisible();
});
test('ADMIN: отзыв приглашения отменяется без запроса', async ({
  page,
  mock,
}) => {
  await page.goto('/users');
  await page.getByRole('tab', { name: 'Приглашённые' }).click();
  await page.getByText('invite@example.test').hover();
  await btn(page, 'Действия со строкой').first().click();
  await page.getByRole('menuitem', { name: 'Отозвать приглашение' }).click();
  await btn(page, 'Отмена').click();
  expect(mock.count('/admin/revoke_invite')).toBe(0);
  await expect(page.getByText('invite@example.test')).toBeVisible();
});
test('ADMIN: смена роли — отмена', async ({ page, mock }) => {
  await page.goto('/users');
  await page.getByText('anna@example.test').hover();
  await btn(page, 'Действия со строкой').first().click();
  await page.getByRole('menuitem', { name: 'Изменить роль' }).click();
  await btn(page, 'Отмена').click();
  expect(mock.count('/admin/update_user')).toBe(0);
});
test('ADMIN: удаление — отмена', async ({ page, mock }) => {
  await page.goto('/users');
  await page.getByText('anna@example.test').hover();
  await btn(page, 'Действия со строкой').first().click();
  await page.getByRole('menuitem', { name: 'Удалить' }).click();
  await btn(page, 'Отмена').click();
  expect(mock.count('/admin/delete_users')).toBe(0);
  await expect(page.getByText('anna@example.test')).toBeVisible();
});
test('ADMIN: вкладки согласования', async ({ page }) => {
  await page.goto('/moderation');
  await expect(
    page.getByText('Карточка на проверке', { exact: true })
  ).toBeVisible();
  await page.getByRole('tab', { name: 'Пользователи' }).click();
  await expect(page.getByText('anna@example.test')).toBeVisible();
  await page.getByRole('tab', { name: 'Карточки' }).click();
  await expect(
    page.getByText('Карточка на проверке', { exact: true })
  ).toBeVisible();
});
test('ADMIN: смена роли сохраняется в модели API', async ({ page, mock }) => {
  await page.goto('/users');
  await page.getByText('anna@example.test').hover();
  await btn(page, 'Действия со строкой').first().click();
  await page.getByRole('menuitem', { name: 'Изменить роль' }).click();
  await page
    .getByRole('dialog')
    .getByRole('combobox', { name: 'Роль' })
    .click();
  await page.getByRole('option', { name: 'Автор', exact: true }).click();
  await btn(page, 'Сохранить').click();
  await expect(page.getByRole('dialog')).toHaveCount(0);
  expect(mock.calls.find((c) => c.path === '/admin/update_user')?.body).toEqual(
    { id: 'user-2', role: 'author' }
  );
  await page.reload();
  await expect(page.getByText('Автор', { exact: true })).toBeVisible();
});
test('ADMIN: подтверждённое удаление в изолированной модели', async ({
  page,
  mock,
}) => {
  await page.goto('/users');
  await page.getByText('anna@example.test').hover();
  await btn(page, 'Действия со строкой').first().click();
  await page.getByRole('menuitem', { name: 'Удалить' }).click();
  await page
    .getByRole('dialog')
    .getByRole('button', { name: 'OK', exact: true })
    .click();
  await expect(page.getByText('anna@example.test')).toHaveCount(0);
  expect(
    mock.calls.find((c) => c.path === '/admin/delete_users')?.body
  ).toEqual({ ids: ['user-2'] });
});
test('ADMIN: подтверждённый отзыв приглашения', async ({ page, mock }) => {
  await page.goto('/users');
  await page.getByRole('tab', { name: 'Приглашённые' }).click();
  await page.getByText('invite@example.test').hover();
  await btn(page, 'Действия со строкой').first().click();
  await page.getByRole('menuitem', { name: 'Отозвать приглашение' }).click();
  await page
    .getByRole('dialog')
    .getByRole('button', { name: 'OK', exact: true })
    .click();
  await expect(
    page.getByText('invite@example.test', { exact: true })
  ).toHaveCount(0);
  expect(
    mock.calls.find((c) => c.path === '/admin/revoke_invite')?.body
  ).toEqual({ email: 'invite@example.test' });
});
for (const decision of [
  { label: 'Принять', status: 'published' },
  { label: 'Отклонить', status: 'returned' },
]) {
  test(`ADMIN: модерация карточки — ${decision.label}`, async ({
    page,
    mock,
  }) => {
    await page.goto('/moderation');
    await page.getByText('Карточка на проверке', { exact: true }).hover();
    await btn(page, 'Действия со строкой').first().click();
    await page.getByRole('menuitem', { name: decision.label }).click();
    await expect(
      page.getByText('Карточка на проверке', { exact: true })
    ).toHaveCount(0);
    expect(
      mock.calls.find((c) => c.path === '/admin/update_card')?.body
    ).toMatchObject({ id: 'card-3', status: decision.status });
  });
}
test('ADMIN: поиск приглашений и пустой результат', async ({ page, mock }) => {
  await page.goto('/users');
  await page.getByRole('tab', { name: 'Приглашённые' }).click();
  await expect(page.getByText('invite@example.test')).toBeVisible();
  const requestsBefore = mock.count('/admin/get_invites');
  await page.getByPlaceholder('Поиск по email').fill('missing@example.test');
  await expect(page.getByText('Ничего не найдено')).toBeVisible();
  // Приглашения загружаются заранее, поиск выполняется локально.
  expect(mock.count('/admin/get_invites')).toBe(requestsBefore);
});
