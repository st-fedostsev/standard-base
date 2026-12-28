import type {
  CardAnalyticsResponse,
  GetAnalyticsRequest,
} from '@/utils/types/analytics';
import type {
  CardCategory,
  CardListResponse,
  CardResponse,
  CardVisibility,
  CreateCardRequest,
  CreateCardResponse,
  GetCardsRequest,
} from '@/utils/types/cards';
import type { AxiosInstance } from 'axios';

import { downloadBlob, makeSafeFilename } from './utils';

type ImportCardPayload = {
  category_id: string;
  visibility: CardVisibility;
  file: File;
};

export class CardsApi {
  private readonly http: AxiosInstance;

  constructor(http: AxiosInstance) {
    this.http = http;
  }

  getList = async (
    payload: GetCardsRequest,
    signal?: AbortSignal
  ): Promise<CardListResponse> => {
    const { data } = await this.http.post<CardListResponse>(
      '/cards/get_cards',
      payload,
      { signal }
    );

    return data;
  };

  getCategories = async (signal?: AbortSignal): Promise<CardCategory[]> => {
    const { data } = await this.http.post<CardCategory[]>(
      '/cards/get_categories',
      { limit: 100, offset: 0 },
      { signal }
    );

    return data;
  };

  /** Сводка по опубликованным карточкам: KPI, графики, топ практик и авторов. */
  getAnalytics = async (
    payload: GetAnalyticsRequest,
    signal?: AbortSignal
  ): Promise<CardAnalyticsResponse> => {
    const { data } = await this.http.post<CardAnalyticsResponse>(
      '/cards/get_analytics',
      payload,
      { signal }
    );

    return data;
  };

  create = async (
    payload: CreateCardRequest,
    photo?: File | null
  ): Promise<CreateCardResponse> => {
    const formData = new FormData();

    formData.append('data', JSON.stringify(payload));

    if (photo) {
      formData.append('photo', photo, photo.name);
    }

    const { data } = await this.http.post<CreateCardResponse>(
      '/cards/create',
      formData
    );

    return data;
  };

  /** Экспортирует карточку в PPTX и сразу скачивает файл. */
  downloadExport = async (
    card: Pick<CardResponse, 'id' | 'title'>
  ): Promise<void> => {
    const { data } = await this.http.post<Blob>(
      '/cards/export',
      { id: card.id },
      { responseType: 'blob' }
    );

    downloadBlob(data, makeSafeFilename(card.title, 'pptx'));
  };

  /** Импортирует карточку из презентации PPTX. */
  importCard = async (payload: ImportCardPayload): Promise<{ id: string }> => {
    const formData = new FormData();

    formData.append('file', payload.file, payload.file.name);

    const { data } = await this.http.post<{ id: string }>(
      '/cards/import',
      formData,
      {
        params: {
          category_id: payload.category_id,
          visibility: payload.visibility,
        },
      }
    );

    return data;
  };
}
