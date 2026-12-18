import { test as base, expect, type Route } from '@playwright/test';

type Role = 'guest' | 'auth_guest' | 'author' | 'admin';
type Body = Record<string, unknown>;
type Reply = {
  status?: number;
  json?: unknown;
  abort?: boolean;
  delay?: number;
};
type Call = {
  path: string;
  body: Body;
  raw: string;
  query: URLSearchParams;
  method: string;
};
const category = { id: 'cat-1', name: 'Производство' };
const person = {
  id: 'user-1',
  first_name: 'Иван',
  last_name: 'Тестов',
  patronymic: null,
  email: 'tester@example.test',
  avatar: null,
  role: 'author' as Role,
};
const otherUser = {
  ...person,
  id: 'user-2',
  first_name: 'Анна',
  last_name: 'Примерова',
  email: 'anna@example.test',
  role: 'guest' as Role,
  email_verified: true,
  created_at: '2026-03-01T10:00:00Z',
};
function card(id: string, title: string, status = 'published') {
  return {
    id,
    title,
    industry: 'Финансы',
    pilot_stream: '100',
    results: [{ title: 'Конверсия', before: 10, after: 20, is_positive: true }],
    activities: ['Проверка процесса'],
    photo: null,
    category,
    author: person,
    status,
    visibility: 'public',
    created_at: '2026-03-01T10:00:00Z',
  };
}

export const test = base.extend<{
  mock: {
    login: (role?: Role) => void;
    seed: (count: number) => void;
    calls: Call[];
    respond: (path: string, reply: Reply) => void;
    clear: (path: string) => void;
    empty: () => void;
    count: (path: string) => number;
  };
}>({
  mock: [
    async ({ page }, use) => {
      let signedIn = false;
      let user = { ...person };
      let cards = [
        card('card-1', 'Оптимизация процессов'),
        card('card-2', 'Обучение сотрудников'),
        card('card-3', 'Карточка на проверке', 'review'),
      ];
      let users = [{ ...otherUser }];
      let invites = [
        {
          email: 'invite@example.test',
          role: 'author',
          created_at: '2026-03-01T10:00:00Z',
        },
      ];
      let notifications = [
        {
          id: 'note-1',
          user_id: user.id,
          title: 'Тестовое уведомление',
          description: 'Проверка уведомлений',
          read: false,
          action_label: null,
          action_url: null,
        },
      ];
      const calls: Call[] = [];
      const replies = new Map<string, Reply>();
      const unknown: string[] = [];
      const pageErrors: string[] = [];
      page.on('pageerror', (error) => pageErrors.push(error.message));
      const fulfill = (route: Route, json: unknown, status = 200) =>
        route.fulfill({ status, json });
      await page.route(/^http:\/\/127\.0\.0\.1:4173\/api\//, async (route) => {
        const request = route.request();
        const url = new URL(request.url());
        const path = url.pathname.replace(/^\/api/, '');
        const raw = request.postData() ?? '';
        let body: Body = {};
        try {
          body = request.postDataJSON() ?? {};
        } catch {
          /* multipart retained as raw */
        }
        calls.push({
          path,
          body,
          raw,
          query: url.searchParams,
          method: request.method(),
        });
        const override = replies.get(path);
        if (override) {
          if (override.delay)
            await new Promise((resolve) => setTimeout(resolve, override.delay));
          if (override.abort) return route.abort('failed');
          return fulfill(route, override.json ?? {}, override.status ?? 200);
        }
        const slice = <T>(list: T[]) => ({
          count: list.length,
          result: list.slice(
            Number(body.offset ?? 0),
            Number(body.offset ?? 0) + Number(body.limit ?? 100)
          ),
        });
        switch (path) {
          case '/users/refresh':
            return signedIn
              ? fulfill(route, { access_token: 'mock-test-token' })
              : fulfill(route, { detail: 'Нет сессии' }, 401);
          case '/users/me':
            return fulfill(route, user);
          case '/users/login':
          case '/users/register':
          case '/users/change_email':
          case '/users/change_password':
            return fulfill(route, { code_id: 'mock-code', expires_in: 120 });
          case '/users/check_code':
          case '/users/accept_invite':
            signedIn = true;
            return fulfill(route, { access_token: 'mock-test-token' });
          case '/users/logout':
            signedIn = false;
            return fulfill(route, { msg: 'OK' });
          case '/users/change_name':
            user = { ...user, ...body };
            return fulfill(route, { msg: 'OK' });
          case '/users/change_avatar':
            return fulfill(route, { msg: 'OK' });
          case '/cards/get_categories':
            return fulfill(route, [category]);
          case '/cards/get_cards': {
            let list = [...cards];
            if (typeof body.title === 'string') {
              const title = body.title.toLowerCase();
              list = list.filter((c) => c.title.toLowerCase().includes(title));
            }
            if (Array.isArray(body.statuses) && body.statuses.length)
              list = list.filter((c) =>
                (body.statuses as string[]).includes(c.status)
              );
            else if (user.role !== 'admin')
              list = list.filter((c) => c.status === 'published');
            if (Array.isArray(body.categories) && body.categories.length)
              list = list.filter((c) =>
                (body.categories as string[]).includes(c.category.id)
              );
            return fulfill(route, slice(list));
          }
          case '/cards/create': {
            const data = raw.match(/name="data"\r?\n\r?\n([^\r\n]+)/)?.[1];
            if (!data) return fulfill(route, { detail: 'Нет данных' }, 422);
            const payload = JSON.parse(data);
            cards.push({
              ...card('created-' + cards.length, payload.title, 'review'),
              ...payload,
            });
            return fulfill(route, { msg: 'OK' });
          }
          case '/cards/import':
            return fulfill(route, { id: 'imported-card' });
          case '/cards/export':
            return route.fulfill({
              status: 200,
              contentType:
                'application/vnd.openxmlformats-officedocument.presentationml.presentation',
              body: 'mock download',
            });
          case '/admin/get_users':
            return fulfill(
              route,
              slice(
                users.filter(
                  (u) =>
                    !body.query ||
                    (u.email + u.first_name + u.last_name)
                      .toLowerCase()
                      .includes(String(body.query).toLowerCase())
                )
              )
            );
          case '/admin/update_user':
            users = users.map((u) =>
              u.id === body.id ? { ...u, role: body.role as Role } : u
            );
            return fulfill(route, {});
          case '/admin/delete_users':
            users = users.filter((u) => !(body.ids as string[]).includes(u.id));
            return fulfill(route, {});
          case '/admin/get_invites':
            return fulfill(
              route,
              slice(
                invites.filter(
                  (i) => !body.email || i.email.includes(String(body.email))
                )
              )
            );
          case '/admin/invite_user':
            invites.push({
              email: String(body.email),
              role: String(body.role),
              created_at: '2026-03-01T10:00:00Z',
            });
            return fulfill(route, {});
          case '/admin/revoke_invite':
            invites = invites.filter((i) => i.email !== body.email);
            return fulfill(route, {});
          case '/admin/update_card':
            cards = cards.map((c) =>
              c.id === body.id ? { ...c, status: String(body.status) } : c
            );
            return fulfill(route, {});
          case '/users/notifications':
            return fulfill(route, {
              result: notifications.length,
              unread_count: notifications.filter((n) => !n.read).length,
              data: notifications,
            });
          case '/users/read_notification':
            notifications = notifications.map((n) =>
              n.id === body.id ? { ...n, read: true } : n
            );
            return fulfill(route, {});
          default:
            unknown.push(path);
            return fulfill(route, { detail: 'Unhandled mock endpoint' }, 501);
        }
      });
      await use({
        login: (role = 'author') => {
          signedIn = true;
          user = { ...user, role };
        },
        seed: (count) => {
          cards = Array.from({ length: count }, (_, i) =>
            card('seed-' + i, 'Материал ' + (i + 1))
          );
        },
        calls,
        respond: (path, reply) => replies.set(path, reply),
        clear: (path) => {
          replies.delete(path);
        },
        empty: () => {
          cards = [];
          users = [];
          invites = [];
          notifications = [];
        },
        count: (path) => calls.filter((call) => call.path === path).length,
      });
      expect(unknown, 'Необработанные запросы API').toEqual([]);
      expect(pageErrors, 'Необработанные исключения JavaScript').toEqual([]);
    },
    { auto: true },
  ],
});
export { expect };
