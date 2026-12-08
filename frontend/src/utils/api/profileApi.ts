import type { AxiosInstance } from 'axios';

import type {
  ChangeEmailRequest,
  ChangeNameRequest,
  ChangePasswordRequest,
  ConfirmEmailChangeRequest,
  ConfirmEmailChangeResponse,
  ProfileCodeResponse,
  ProfileMessageResponse,
} from '@/utils/types/profile';

export class ProfileApi {
  private readonly http: AxiosInstance;

  constructor(http: AxiosInstance) {
    this.http = http;
  }

  /** Сохраняет фамилию, имя и отчество текущего пользователя. */
  changeName = async (
    payload: ChangeNameRequest
  ): Promise<ProfileMessageResponse> => {
    const { data } = await this.http.post<ProfileMessageResponse>(
      '/users/change_name',
      payload
    );

    return data;
  };

  /** Запрашивает смену почты и получает идентификатор OTP-кода. */
  changeEmail = async (
    payload: ChangeEmailRequest
  ): Promise<ProfileCodeResponse> => {
    const { data } = await this.http.post<ProfileCodeResponse>(
      '/users/change_email',
      payload
    );

    return data;
  };

  /** Подтверждает текущую, затем новую почту при смене email. */
  confirmEmailChange = async (
    payload: ConfirmEmailChangeRequest
  ): Promise<ConfirmEmailChangeResponse> => {
    const { data } = await this.http.post<ConfirmEmailChangeResponse>(
      '/users/check_code',
      payload
    );

    return data;
  };

  /** Запрашивает смену пароля и получает идентификатор OTP-кода. */
  changePassword = async (
    payload: ChangePasswordRequest
  ): Promise<ProfileCodeResponse> => {
    const { data } = await this.http.post<ProfileCodeResponse>(
      '/users/change_password',
      payload
    );

    return data;
  };

  /** Загружает новое фото профиля. */
  changeAvatar = async (file: File): Promise<ProfileMessageResponse> => {
    const formData = new FormData();
    formData.append('avatar', file);

    const { data } = await this.http.post<ProfileMessageResponse>(
      '/users/change_avatar',
      formData
    );

    return data;
  };
}
