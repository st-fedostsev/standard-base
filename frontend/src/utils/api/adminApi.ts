import type {
  AdminDeleteUsersRequest,
  AdminInvite,
  AdminInvitesPage,
  AdminInvitesRequest,
  AdminUpdateCardRequest,
  AdminUpdateUserRequest,
  AdminUser,
  AdminUsersPage,
  AdminUsersRequest,
  InviteUserRequest,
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

type AdminInvitesResponse = {
  count: number;
  result: AdminInvite[];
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

  /** Пригласить пользователя по email. */
  inviteUser = async (payload: InviteUserRequest): Promise<void> => {
    await this.http.post('/admin/invite_user', payload);
  };

  /** Страница отправленных приглашений. */
  getInvitesPage = async (
    payload: AdminInvitesRequest,
    signal?: AbortSignal
  ): Promise<AdminInvitesPage> => {
    const { data } = await this.http.post<AdminInvitesResponse>(
      '/admin/get_invites',
      payload,
      { signal }
    );

    return {
      count: data.count,
      invites: data.result,
    };
  };

  /** Отозвать приглашение по email. */
  revokeInvite = async (email: string): Promise<void> => {
    await this.http.post('/admin/revoke_invite', { email });
  };

  /** Обновить статус карточки при согласовании. */
  updateCard = async (payload: AdminUpdateCardRequest): Promise<void> => {
    await this.http.post('/admin/update_card', payload);
  };
}
