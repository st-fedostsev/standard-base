import { test, expect } from '@playwright/test';

// Реальный локальный стенд: Vite :5173, backend :8000, отдельная тестовая БД.
// Никаких моков, удаления пользователей или изменения данных.
test('LIVE: реальные категории и каталог через frontend-прокси', async ({
  page,
}) => {
  const categories = page.waitForResponse(
    (r) => new URL(r.url()).pathname === '/api/cards/get_categories'
  );
  const cards = page.waitForResponse(
    (r) => new URL(r.url()).pathname === '/api/cards/get_cards'
  );
  await page.goto('/base');
  const categoryResponse = await categories;
  const cardsResponse = await cards;
  expect(categoryResponse.ok()).toBeTruthy();
  expect(cardsResponse.ok()).toBeTruthy();
  expect(Array.isArray(await categoryResponse.json())).toBeTruthy();
  const body = await cardsResponse.json();
  expect(body).toEqual(
    expect.objectContaining({
      count: expect.any(Number),
      result: expect.any(Array),
    })
  );
  if (body.result.length) {
    await expect(
      page.getByText(body.result[0].title, { exact: true }).first()
    ).toBeVisible();
  } else {
    await expect(page.getByText('Таблица пуста')).toBeVisible();
  }
});
