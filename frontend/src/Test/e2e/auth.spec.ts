import { test, expect } from '../fixtures/mock';
import { btn, field, openLogin, otp } from '../fixtures/ui';

test('AUTH-01: пустая форма не отправляется', async ({ page, mock }) => {
  await page.goto('/login');
  await btn(page, 'Войти').click();
  await expect(page.getByText('Укажите почту')).toBeVisible();
  await expect(page.getByText('Укажите пароль')).toBeVisible();
  expect(mock.count('/users/login')).toBe(0);
});
test('AUTH-02: успешный вход, JSON запроса, восстановление сессии', async ({
  page,
  mock,
}) => {
  await openLogin(page);
  expect(mock.calls.find((c) => c.path === '/users/login')?.body).toEqual({
    email: 'tester@example.test',
    password: 'TestPassword!',
  });
  await otp(page);
  await expect(page).toHaveURL(/\/base/);
  expect(mock.calls.find((c) => c.path === '/users/check_code')?.body).toEqual({
    code_id: 'mock-code',
    code_otp: '012345',
  });
  await page.reload();
  await expect(btn(page, 'Создать')).toBeVisible();
});
for (const status of [401, 500]) {
  test(`AUTH: ошибка входа HTTP ${status} и повтор`, async ({ page, mock }) => {
    mock.respond('/users/login', { status });
    await page.goto('/login');
    await field(page, 'Почта').fill('tester@example.test');
    await field(page, 'Пароль').fill('TestPassword!');
    await btn(page, 'Войти').click();
    await expect(page.getByRole('alert')).toBeVisible();
    mock.clear('/users/login');
    await btn(page, 'Войти').click();
    await expect(page.getByRole('dialog')).toBeVisible();
  });
}
test('AUTH: сетевой сбой входа', async ({ page, mock }) => {
  mock.respond('/users/login', { abort: true });
  await page.goto('/login');
  await field(page, 'Почта').fill('tester@example.test');
  await field(page, 'Пароль').fill('TestPassword!');
  await btn(page, 'Войти').click();
  await expect(page.getByRole('alert')).toBeVisible();
});
test('OTP: короткий код, начальный ноль, отмена и повторное открытие', async ({
  page,
  mock,
}) => {
  await openLogin(page);
  await field(page, 'Код подтверждения').fill('123');
  await expect(btn(page, 'Подтвердить')).toBeDisabled();
  await btn(page, 'Отмена').click();
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await btn(page, 'Ввести код подтверждения').click();
  await expect(page.getByRole('dialog')).toBeVisible();
  expect(mock.count('/users/login')).toBe(1);
  await otp(page);
  await expect(page).toHaveURL(/\/base/);
});
test('OTP: обновление страницы до подтверждения', async ({ page, mock }) => {
  await openLogin(page);
  await page.reload();
  await expect(page.getByRole('heading', { name: 'Вход' })).toBeVisible();
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await expect(field(page, 'Пароль')).toHaveValue('');
  expect(mock.count('/users/check_code')).toBe(0);
});
test('OTP: неверный код остаётся в форме', async ({ page, mock }) => {
  mock.respond('/users/check_code', {
    status: 400,
    json: { detail: 'Неверный код' },
  });
  await openLogin(page);
  await otp(page);
  await expect(page.getByText('Неверный код')).toBeVisible();
  await expect(page.getByRole('dialog')).toBeVisible();
});
for (const status of [422, 429]) {
  test(`OTP: завершение срока/попыток HTTP ${status}`, async ({
    page,
    mock,
  }) => {
    mock.respond('/users/check_code', {
      status,
      json: { detail: 'Код больше не действует' },
    });
    await openLogin(page);
    await otp(page);
    await expect(page.getByRole('dialog')).toHaveCount(0);
    await expect(btn(page, 'Войти')).toBeEnabled();
    await expect(page.getByRole('alert')).toBeVisible();
  });
}
test('OTP: таймер истёк, отправка заблокирована', async ({ page, mock }) => {
  mock.respond('/users/login', {
    json: { code_id: 'mock-code', expires_in: 2 },
  });
  await openLogin(page);
  await field(page, 'Код подтверждения').fill('012345');
  await expect(page.getByText(/Срок действия кода истёк/)).toBeVisible();
  await expect(btn(page, 'Подтвердить')).toBeDisabled();
  expect(mock.count('/users/check_code')).toBe(0);
  await btn(page, 'Назад').click();
  await expect(btn(page, 'Войти')).toBeEnabled();
});
async function registration(
  page: import('@playwright/test').Page,
  invite = false
) {
  await field(page, 'Фамилия').fill('Тестов');
  await field(page, 'Имя').fill('Иван');
  if (!invite) await field(page, 'Почта').fill('tester@example.test');
  await field(page, 'Пароль').fill('TestPassword!');
  await field(page, 'Подтверждение пароля').fill('TestPassword!');
}
test('REG: несовпадающие пароли и успешная регистрация', async ({
  page,
  mock,
}) => {
  await page.goto('/register');
  await registration(page);
  await field(page, 'Подтверждение пароля').fill('OtherPassword!');
  await btn(page, 'Зарегистрироваться').click();
  await expect(page.getByText('Пароли не совпадают')).toBeVisible();
  expect(mock.count('/users/register')).toBe(0);
  await field(page, 'Подтверждение пароля').fill('TestPassword!');
  await btn(page, 'Зарегистрироваться').click();
  await expect(page.getByRole('dialog')).toBeVisible();
  await otp(page);
  await expect(page).toHaveURL(/\/base/);
});
test('INV: отсутствует код приглашения', async ({ page, mock }) => {
  await page.goto('/accept-invite');
  await expect(page.getByRole('alert')).toBeVisible();
  expect(mock.count('/users/accept_invite')).toBe(0);
});
test('INV: активация приглашения', async ({ page, mock }) => {
  await page.goto('/accept-invite?code=11111111-1111-4111-8111-111111111111');
  await registration(page, true);
  await btn(page, 'Активировать аккаунт').click();
  await expect(page).toHaveURL(/\/base/);
  expect(
    mock.calls.find((c) => c.path === '/users/accept_invite')?.body
  ).toMatchObject({
    code: '11111111-1111-4111-8111-111111111111',
    first_name: 'Иван',
  });
});
test('AUTH: переключатель видимости пароля и навигация между формами', async ({
  page,
  mock,
}) => {
  await page.goto('/login');
  await field(page, 'Пароль').fill('TestPassword!');
  await expect(field(page, 'Пароль')).toHaveAttribute('type', 'password');
  await btn(page, 'Показать пароль').click();
  await expect(field(page, 'Пароль')).toHaveAttribute('type', 'text');
  await btn(page, 'Скрыть пароль').click();
  await expect(field(page, 'Пароль')).toHaveAttribute('type', 'password');
  await page.getByRole('link', { name: 'Зарегистрироваться' }).click();
  await expect(page).toHaveURL(/\/register/);
  await page.getByRole('link', { name: 'Войти' }).click();
  await expect(page).toHaveURL(/\/login/);
  expect(mock.count('/users/login')).toBe(0);
});
test('AUTH: HTTP 200 без code_id обрабатывается как ошибка', async ({
  page,
  mock,
}) => {
  mock.respond('/users/login', { json: { msg: 'Неверный email или пароль' } });
  await page.goto('/login');
  await field(page, 'Почта').fill('tester@example.test');
  await field(page, 'Пароль').fill('TestPassword!');
  await btn(page, 'Войти').click();
  await expect(page.getByRole('alert')).toBeVisible();
  await expect(page.getByRole('dialog')).toHaveCount(0);
});
