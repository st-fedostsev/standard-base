import type {
  AdminUpdateCardRequest,
  AdminUpdateUserRequest,
  AdminUser,
  AdminUsersRequest,
} from '@/utils/types/moderation';
import type { AxiosInstance } from 'axios';

type AdminUserResponse = Omit<AdminUser, 'avatarUrl'> & {
  avatar?: string | null;
};

function normalizeAdminUser(data: AdminUserResponse): AdminUser {
  const { avatar, ...rest } = data;

  return {
    ...rest,
    avatarUrl: avatar ? `data:image/jpeg;base64,${avatar}` : null,
  };
}

export class AdminApi {
  private readonly http: AxiosInstance;

  constructor(http: AxiosInstance) {
    this.http = http;
  }

  /** Список пользователей для страницы согласования. */
  getUsers = async (
    payload: AdminUsersRequest,
    signal?: AbortSignal
  ): Promise<AdminUser[]> => {
    const { data } = await this.http.post<AdminUserResponse[]>(
      '/admin/get_users',
      payload,
      { signal }
    );

    return data.map(normalizeAdminUser);
  };

  /** Принять пользователя: меняет роль. */
  updateUser = async (payload: AdminUpdateUserRequest): Promise<void> => {
    await this.http.post('/admin/update_user', payload);
  };

  /** Обновить статус карточки при согласовании. */
  updateCard = async (payload: AdminUpdateCardRequest): Promise<void> => {
    await this.http.post('/admin/update_card', payload);
  };
}
