import { test, expect } from '../fixtures/mock';
import { btn, field } from '../fixtures/ui';

test.beforeEach(async ({ page, mock }) => {
  mock.login();
  await page.goto('/profile');
  await expect(btn(page, 'Изменить ФИО')).toBeVisible();
});
test('PROFILE: данные профиля только для чтения', async ({ page }) => {
  await expect(field(page, 'Почта')).toHaveValue('tester@example.test');
  await expect(field(page, 'Имя')).not.toBeEditable();
});
test('PROFILE: отмена изменений ФИО', async ({ page, mock }) => {
  await btn(page, 'Изменить ФИО').click();
  await page
    .getByRole('dialog')
    .getByLabel(/^Имя(?:\s*\*)?$/)
    .fill('Алексей');
  await btn(page, 'Отмена').click();
  await expect(field(page, 'Имя')).toHaveValue('Иван');
  expect(mock.count('/users/change_name')).toBe(0);
});
test('PROFILE: сохранение ФИО, запрос и перезагрузка', async ({
  page,
  mock,
}) => {
  await btn(page, 'Изменить ФИО').click();
  await page
    .getByRole('dialog')
    .getByLabel(/^Имя(?:\s*\*)?$/)
    .fill('Алексей');
  await btn(page, 'Применить').click();
  await expect(page.getByRole('dialog')).toHaveCount(0);
  expect(
    mock.calls.find((c) => c.path === '/users/change_name')?.body
  ).toMatchObject({ first_name: 'Алексей', last_name: 'Тестов' });
  await page.reload();
  await expect(field(page, 'Имя')).toHaveValue('Алексей');
});
test('PROFILE: повтор прежней почты не отправляется', async ({
  page,
  mock,
}) => {
  await btn(page, 'Изменить почту').click();
  await field(page, 'Новая почта').fill('tester@example.test');
  await btn(page, 'Отправить код').click();
  await expect(page.getByText('Новая почта совпадает с текущей')).toBeVisible();
  expect(mock.count('/users/change_email')).toBe(0);
});
test('PROFILE: запрос смены почты и отмена OTP', async ({ page, mock }) => {
  await btn(page, 'Изменить почту').click();
  await field(page, 'Новая почта').fill('new@example.test');
  await btn(page, 'Отправить код').click();
  await expect(page.getByText('Подтверждение текущей почты')).toBeVisible();
  expect(
    mock.calls.find((c) => c.path === '/users/change_email')?.body
  ).toEqual({ new_email: 'new@example.test' });
  await btn(page, 'Отмена').click();
  expect(mock.count('/users/check_code')).toBe(0);
});
test('PROFILE: несовпадающие новые пароли', async ({ page, mock }) => {
  await btn(page, 'Изменить пароль').click();
  await field(page, 'Текущий пароль').fill('OldPassword!');
  await field(page, 'Новый пароль').fill('NewPassword!');
  await field(page, 'Подтверждение нового пароля').fill('OtherPassword!');
  await btn(page, 'Отправить код').click();
  await expect(page.getByText('Пароли не совпадают')).toBeVisible();
  expect(mock.count('/users/change_password')).toBe(0);
});
test('PROFILE: запрос смены пароля и закрытие OTP', async ({ page, mock }) => {
  await btn(page, 'Изменить пароль').click();
  await field(page, 'Текущий пароль').fill('OldPassword!');
  await field(page, 'Новый пароль').fill('NewPassword!');
  await field(page, 'Подтверждение нового пароля').fill('NewPassword!');
  await btn(page, 'Отправить код').click();
  await expect(
    page.getByText('Подтверждение пароля', { exact: true })
  ).toBeVisible();
  expect(
    mock.calls.find((c) => c.path === '/users/change_password')?.body
  ).toEqual({ current_password: 'OldPassword!', new_password: 'NewPassword!' });
  await btn(page, 'Отмена').click();
  expect(mock.count('/users/check_code')).toBe(0);
});
test('PROFILE: недопустимый формат аватара не отправляется', async ({
  page,
  mock,
}) => {
  await page.locator('input[type=file]').setInputFiles({
    name: 'fixture.txt',
    mimeType: 'text/plain',
    buffer: Buffer.from('test'),
  });
  await expect(
    page.getByText('Выберите изображение в формате JPG, PNG или WebP')
  ).toBeVisible();
  expect(mock.count('/users/change_avatar')).toBe(0);
});
test('PROFILE: PNG отправляется multipart', async ({ page, mock }) => {
  const png = Buffer.from(
    'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+Xud0AAAAASUVORK5CYII=',
    'base64'
  );
  await page
    .locator('input[type=file]')
    .setInputFiles({ name: 'fixture.png', mimeType: 'image/png', buffer: png });
  await expect(page.getByText('Фото профиля обновлено')).toBeVisible();
  expect(
    mock.calls.find((c) => c.path === '/users/change_avatar')?.raw
  ).toContain('filename="fixture.png"');
});
test('PROFILE: подтверждение почты двумя кодами, выход из сессии', async ({
  page,
  mock,
}) => {
  await btn(page, 'Изменить почту').click();
  await field(page, 'Новая почта').fill('new@example.test');
  await btn(page, 'Отправить код').click();
  await expect(page.getByText('Подтверждение текущей почты')).toBeVisible();
  mock.respond('/users/check_code', {
    json: { code_id: 'second-code', expires_in: 120 },
  });
  await field(page, 'Код подтверждения').fill('012345');
  await btn(page, 'Подтвердить').click();
  await expect(page.getByText('Подтверждение новой почты')).toBeVisible();
  mock.respond('/users/check_code', { json: { msg: 'Данные сохранены' } });
  await field(page, 'Код подтверждения').fill('123456');
  await btn(page, 'Подтвердить').click();
  await expect(page).toHaveURL(/\/login/);
  expect(
    mock.calls.filter((c) => c.path === '/users/check_code').map((c) => c.body)
  ).toEqual([
    { code_id: 'mock-code', code_otp: '012345' },
    { code_id: 'second-code', code_otp: '123456' },
  ]);
  await expect.poll(() => mock.count('/users/logout')).toBe(1);
});
test('PROFILE: OTP подтверждает смену пароля, выход из сессии', async ({
  page,
  mock,
}) => {
  await btn(page, 'Изменить пароль').click();
  await field(page, 'Текущий пароль').fill('OldPassword!');
  await field(page, 'Новый пароль').fill('NewPassword!');
  await field(page, 'Подтверждение нового пароля').fill('NewPassword!');
  await btn(page, 'Отправить код').click();
  await expect(
    page.getByText('Подтверждение пароля', { exact: true })
  ).toBeVisible();
  mock.respond('/users/check_code', { json: { msg: 'Данные сохранены' } });
  await field(page, 'Код подтверждения').fill('012345');
  await btn(page, 'Подтвердить').click();
  await expect(page).toHaveURL(/\/login/);
  await expect.poll(() => mock.count('/users/logout')).toBe(1);
  expect(mock.calls.find((c) => c.path === '/users/check_code')?.body).toEqual({
    code_id: 'mock-code',
    code_otp: '012345',
  });
});
