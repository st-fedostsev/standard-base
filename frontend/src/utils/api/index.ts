import { AdminApi } from '@/utils/api/adminApi';
import { AuthApi } from '@/utils/api/authApi';
import { CardsApi } from '@/utils/api/cardsApi';
import { createHttpClient } from '@/utils/api/client';
import { ProfileApi } from '@/utils/api/profileApi';
import type { AxiosInstance } from 'axios';

import { NotificationsApi } from './notificationsApi';

export { ApiError, type ErrorBody } from '@/utils/api/errors';
export { DEFAULT_TIMEOUT_MS, onAccessError } from '@/utils/api/client';
export {
  AccessErrors,
  isAccessStatus,
  ResponseStatuses,
  type AccessStatus,
  type ResponseStatus,
} from '@/utils/api/utils';

/**
 * Реестр всех API приложения. Новый раздел: класс в utils/api/<name>.ts, поле
 * здесь и строка в конструкторе. Параметр http нужен для тестов: можно передать
 * клиент-заглушку.
 */
export default class Api {
  public readonly Auth: AuthApi;
  public readonly Notifications: NotificationsApi;
  public readonly Cards: CardsApi;
  public readonly Admin: AdminApi;
  public readonly Profile: ProfileApi;

  constructor(http: AxiosInstance = createHttpClient()) {
    this.Auth = new AuthApi(http);
    this.Notifications = new NotificationsApi(http);
    this.Cards = new CardsApi(http);
    this.Admin = new AdminApi(http);
    this.Profile = new ProfileApi(http);
  }
}

/** Общий экземпляр для приложения: import { api } from "@/utils/api" */
export const api = new Api();
