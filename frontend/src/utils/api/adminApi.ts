import type {
  AdminDeleteUsersRequest,
  AdminUpdateCardRequest,
  AdminUpdateUserRequest,
  AdminUser,
  AdminUsersPage,
  AdminUsersRequest,
} from '@/utils/types/moderation';
import { getAvatarMimeType } from '@/utils/avatar';
import type { AxiosInstance } from 'axios';

type AdminUserResponse = Omit<AdminUser, 'avatarUrl'> & {
  avatar?: string | null;
};

type AdminUsersResponse = {
  count: number;
  result: AdminUserResponse[];
};

function normalizeAdminUser(data: AdminUserResponse): AdminUser {
  const { avatar, ...rest } = data;

  return {
    ...rest,
    avatarUrl: avatar
      ? `data:${getAvatarMimeType(avatar)};base64,${avatar}`
      : null,
  };
}

export class AdminApi {
  private readonly http: AxiosInstance;

  constructor(http: AxiosInstance) {
    this.http = http;
  }

  /** Страница пользователей вместе с общим количеством совпадений. */
  getUsersPage = async (
    payload: AdminUsersRequest,
    signal?: AbortSignal
  ): Promise<AdminUsersPage> => {
    const { data } = await this.http.post<AdminUsersResponse>(
      '/admin/get_users',
      payload,
      { signal }
    );

    return {
      count: data.count,
      users: data.result.map(normalizeAdminUser),
    };
  };

  /** Список пользователей для страницы согласования. */
  getUsers = async (
    payload: AdminUsersRequest,
    signal?: AbortSignal
  ): Promise<AdminUser[]> => {
    const page = await this.getUsersPage(payload, signal);

    return page.users;
  };

  /** Принять пользователя: меняет роль. */
  updateUser = async (payload: AdminUpdateUserRequest): Promise<void> => {
    await this.http.post('/admin/update_user', payload);
  };

  /** Удалить одного или нескольких пользователей. */
  deleteUsers = async (payload: AdminDeleteUsersRequest): Promise<void> => {
    await this.http.post('/admin/delete_users', payload);
  };

  /** Обновить статус карточки при согласовании. */
  updateCard = async (payload: AdminUpdateCardRequest): Promise<void> => {
    await this.http.post('/admin/update_card', payload);
  };
}
