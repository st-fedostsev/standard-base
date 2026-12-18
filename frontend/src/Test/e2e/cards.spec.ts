import { test, expect } from '../fixtures/mock';
import { btn, openCards, fillCard } from '../fixtures/ui';

test('CARDS: гость видит каталог без кнопок редактирования', async ({
  page,
}) => {
  await openCards(page);
  await expect(btn(page, 'Создать')).toHaveCount(0);
  await expect(btn(page, 'Импортировать')).toHaveCount(0);
});
test('CARDS: поиск, URL, повторная загрузка и сброс', async ({
  page,
  mock,
}) => {
  await openCards(page);
  const search = page.getByPlaceholder('Поиск по названию');
  await search.fill('Обучение');
  await expect(
    page.getByText('Оптимизация процессов', { exact: true })
  ).toHaveCount(0);
  await expect(
    page.getByText('Обучение сотрудников', { exact: true })
  ).toBeVisible();
  expect(
    mock.calls.filter((c) => c.path === '/cards/get_cards').at(-1)?.body.title
  ).toBe('Обучение');
  await page.reload();
  await expect(search).toHaveValue('Обучение');
  await search.clear();
  await expect(
    page.getByText('Оптимизация процессов', { exact: true })
  ).toBeVisible();
});
test('CARDS: пустая выдача и сброс фильтров', async ({ page }) => {
  await openCards(page);
  await page
    .getByPlaceholder('Поиск по названию')
    .fill('Несуществующий материал');
  await expect(
    page.getByText(/По выбранным условиям карточек нет/)
  ).toBeVisible();
  await btn(page, 'Сбросить фильтры').click();
  await expect(
    page.getByText('Оптимизация процессов', { exact: true })
  ).toBeVisible();
});
test('CARDS: пустой каталог', async ({ page, mock }) => {
  mock.empty();
  await page.goto('/base');
  await expect(page.getByText('Таблица пуста')).toBeVisible();
});
test('CARDS: ошибка API и восстановление', async ({ page, mock }) => {
  mock.respond('/cards/get_cards', { status: 500 });
  await page.goto('/base');
  await expect(page.getByText('Не удалось загрузить карточки')).toBeVisible();
  mock.clear('/cards/get_cards');
  await btn(page, /Повторить|Попробовать снова/).click();
  await expect(
    page.getByText('Оптимизация процессов', { exact: true })
  ).toBeVisible();
});
test('CARDS: таблица, карточки и предпросмотр', async ({ page }) => {
  await openCards(page);
  await btn(page, 'Карточки').click();
  await expect(btn(page, 'Карточки')).toHaveAttribute('aria-pressed', 'true');
  await expect(
    page.getByText('Оптимизация процессов', { exact: true })
  ).toBeVisible();
  await btn(page, 'Таблица').click();
  await page.getByText('Оптимизация процессов', { exact: true }).hover();
  await btn(page, 'Действия со строкой').first().click();
  await page.getByRole('menuitem', { name: 'Предпросмотр' }).click();
  await expect(page.getByRole('dialog')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog')).toHaveCount(0);
});
test('CARDS: пустая форма не вызывает API', async ({ page, mock }) => {
  mock.login();
  await openCards(page);
  await btn(page, 'Создать').click();
  await btn(page, 'Отправить на модерацию').click();
  await expect(
    page.locator('[name=title]').filter({ visible: true })
  ).toHaveAttribute('aria-invalid', 'true');
  expect(mock.count('/cards/create')).toBe(0);
});
for (const action of ['Отмена', 'Escape', 'reload'] as const) {
  test(`CARDS: несохранённая карточка — ${action}`, async ({ page, mock }) => {
    mock.login();
    await openCards(page);
    await btn(page, 'Создать').click();
    await page
      .locator('[name=title]')
      .filter({ visible: true })
      .fill('Несохранённое название');
    if (action === 'reload') await page.reload();
    else if (action === 'Escape') await page.keyboard.press('Escape');
    else await btn(page, action).click();
    await expect(page.getByRole('dialog')).toHaveCount(0);
    expect(mock.count('/cards/create')).toBe(0);
    await btn(page, 'Создать').click();
    await expect(
      page.locator('[name=title]').filter({ visible: true })
    ).toHaveValue('');
  });
}
test('CARDS: создание, multipart, успешное завершение', async ({
  page,
  mock,
}) => {
  mock.login('admin');
  await openCards(page);
  await btn(page, 'Создать').click();
  await fillCard(page);
  await btn(page, 'Отправить на модерацию').click();
  await expect(page.getByRole('dialog')).toHaveCount(0);
  expect(mock.count('/cards/create')).toBe(1);
  expect(mock.calls.find((c) => c.path === '/cards/create')?.raw).toContain(
    '"title":"Новая тестовая карточка"'
  );
  await page.reload();
  await expect(
    page.getByText('Новая тестовая карточка', { exact: true })
  ).toBeVisible();
});
test('CARDS: отказ сохранения сохраняет заполненную форму', async ({
  page,
  mock,
}) => {
  mock.login();
  mock.respond('/cards/create', { status: 500 });
  await openCards(page);
  await btn(page, 'Создать').click();
  await fillCard(page);
  await btn(page, 'Отправить на модерацию').click();
  await expect.poll(() => mock.count('/cards/create')).toBe(1);
  await expect(btn(page, 'Отправить на модерацию')).toBeEnabled();
  await expect(
    page.locator('[name=title]').filter({ visible: true })
  ).toHaveValue('Новая тестовая карточка');
});
test('CARDS: импорт без файла', async ({ page, mock }) => {
  mock.login();
  await openCards(page);
  await btn(page, 'Импортировать').click();
  await page
    .getByRole('dialog')
    .getByRole('button', { name: 'Импортировать' })
    .click();
  await expect(page.getByText('Выберите презентацию PPTX')).toBeVisible();
  expect(mock.count('/cards/import')).toBe(0);
});
test('CARDS: экспорт вызывает запрос и скачивание', async ({ page, mock }) => {
  mock.login();
  await openCards(page);
  await page.getByText('Оптимизация процессов', { exact: true }).hover();
  await btn(page, 'Действия со строкой').first().click();
  const download = page.waitForEvent('download');
  await page.getByRole('menuitem', { name: 'Экспортировать карточку' }).click();
  expect((await download).suggestedFilename()).toMatch(/\.pptx$/);
  expect(
    mock.calls.find((c) => c.path === '/cards/export')?.body
  ).toMatchObject({ id: 'card-1' });
});
test('CARDS: сортировка по названию', async ({ page }) => {
  await openCards(page);
  await btn(page, 'Сортировка: Название').click();
  await page.getByRole('menuitem', { name: 'От А до Я' }).click();
  await expect(page.getByRole('row').nth(1)).toContainText(
    'Обучение сотрудников'
  );
  await btn(page, 'Сортировка: Название').click();
  await page.getByRole('menuitem', { name: 'От Я до А' }).click();
  await expect(page.getByRole('row').nth(1)).toContainText(
    'Оптимизация процессов'
  );
});
test('CARDS: выбор строки и снятие выбора', async ({ page, mock }) => {
  mock.login();
  await openCards(page);
  const selected = page.getByRole('checkbox', {
    name: 'Выбрать строку card-1',
  });
  await selected.check();
  await expect(selected).toBeChecked();
  await selected.uncheck();
  await expect(selected).not.toBeChecked();
});
test('CARDS: метрики, новые мероприятия, файл большого размера', async ({
  page,
  mock,
}) => {
  mock.login();
  await openCards(page);
  await btn(page, 'Создать').click();
  await fillCard(page);
  const dialog = page.getByRole('dialog');
  await expect(
    dialog.locator('[name=event-1]').filter({ visible: true })
  ).toBeVisible();
  await dialog
    .locator('[name=metric-0-title]')
    .filter({ visible: true })
    .fill('Конверсия');
  await dialog.locator('[name=metric-0-before]').fill('10');
  await dialog.locator('[name=metric-0-after]').fill('20');
  await expect(dialog.getByText('Положительный результат')).toBeVisible();
  await btn(page, 'Очистить').click();
  await expect(
    dialog.locator('[name=metric-0-title]').filter({ visible: true })
  ).toHaveValue('');
  await dialog.locator('input[type=file]').setInputFiles({
    name: 'large.png',
    mimeType: 'image/png',
    buffer: Buffer.alloc(3 * 1024 * 1024 + 1),
  });
  await expect(dialog.getByText('Файл больше 3 МБ')).toBeVisible();
  expect(mock.count('/cards/create')).toBe(0);
});
test('CARDS: импорт — multipart и параметры категории', async ({
  page,
  mock,
}) => {
  mock.login();
  await openCards(page);
  await btn(page, 'Импортировать').click();
  const dialog = page.getByRole('dialog');
  await dialog.getByRole('combobox', { name: 'Категория' }).click();
  await page.getByRole('option', { name: 'Производство' }).click();
  await dialog.locator('input[type=file]').setInputFiles({
    name: 'fixture.pptx',
    mimeType:
      'application/vnd.openxmlformats-officedocument.presentationml.presentation',
    buffer: Buffer.from('mock-only-pptx'),
  });
  await dialog.getByRole('button', { name: 'Импортировать' }).click();
  await expect(dialog).toHaveCount(0);
  const request = mock.calls.find((c) => c.path === '/cards/import');
  expect(request?.query.get('category_id')).toBe('cat-1');
  expect(request?.raw).toContain('filename="fixture.pptx"');
});
test('CARDS: фильтр категории отправляет идентификатор', async ({
  page,
  mock,
}) => {
  await openCards(page);
  await btn(page, 'Категория').click();
  await page.getByRole('checkbox', { name: 'Производство' }).click();
  await expect(
    page.getByRole('checkbox', { name: 'Производство' })
  ).toBeChecked();
  await expect
    .poll(
      () =>
        mock.calls.filter((c) => c.path === '/cards/get_cards').at(-1)?.body
          .categories
    )
    .toEqual(['cat-1']);
  await page.keyboard.press('Escape');
  await expect(
    page.getByText('Оптимизация процессов', { exact: true })
  ).toBeVisible();
});
test('CARDS: диапазон дат и открытие календаря', async ({ page, mock }) => {
  await openCards(page);
  await btn(page, 'Открыть календарь: Создано с').click();
  await expect(
    page.getByRole('button', { name: /^1 [а-яё]+ [0-9]{4} г\.$/i })
  ).toBeVisible();
  await page.keyboard.press('Escape');
  const from = page.getByLabel('Создано с', { exact: true });
  await from.fill('01.03.2026');
  await from.press('Tab');
  await expect
    .poll(
      () =>
        mock.calls.filter((c) => c.path === '/cards/get_cards').at(-1)?.body
          .created_from
    )
    .toBe('2026-03-01T00:00:00.000Z');
});
test('CARDS: импорт — ошибка сервера, форма остаётся', async ({
  page,
  mock,
}) => {
  mock.login();
  mock.respond('/cards/import', { status: 422 });
  await openCards(page);
  await btn(page, 'Импортировать').click();
  const dialog = page.getByRole('dialog');
  await dialog.getByRole('combobox', { name: 'Категория' }).click();
  await page.getByRole('option', { name: 'Производство' }).click();
  await dialog.locator('input[type=file]').setInputFiles({
    name: 'fixture.pptx',
    mimeType:
      'application/vnd.openxmlformats-officedocument.presentationml.presentation',
    buffer: Buffer.from('mock-only-pptx'),
  });
  await dialog.getByRole('button', { name: 'Импортировать' }).click();
  await expect(
    dialog.getByText('Не удалось импортировать презентацию. Проверьте файл.')
  ).toBeVisible();
  await expect(dialog).toBeVisible();
});
test('CARDS: при двойном клике отправляется одна карточка', async ({
  page,
  mock,
}) => {
  mock.login('admin');
  mock.respond('/cards/create', { delay: 700, json: { msg: 'OK' } });
  await openCards(page);
  await btn(page, 'Создать').click();
  await fillCard(page);
  await btn(page, 'Отправить на модерацию').dblclick();
  await expect(page.getByRole('dialog')).toHaveCount(0);
  expect(mock.count('/cards/create')).toBe(1);
});
test('CARDS: бесконечная прокрутка запрашивает следующую страницу', async ({
  page,
  mock,
}) => {
  mock.seed(36);
  await page.goto('/base');
  await expect(page.getByText('Материал 30', { exact: true })).toBeAttached();
  await page.getByText('Материал 30', { exact: true }).scrollIntoViewIfNeeded();
  await expect
    .poll(() =>
      mock.calls.some(
        (c) => c.path === '/cards/get_cards' && c.body.offset === 30
      )
    )
    .toBe(true);
  await expect(page.getByText('Материал 36', { exact: true })).toBeAttached();
});
