import type {
  CardCategory,
  CardExportSelection,
  CardImportMultipleResponse,
  CardImportPreviewResponse,
  CardImportSelectionItem,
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

type ImportCardsPayload = {
  category_id: string;
  visibility: CardVisibility;
  files: File[];
  selection?: CardImportSelectionItem[];
};

function toExportPayload(selection: CardExportSelection) {
  return {
    ids: selection.ids,
    excluded_ids: selection.excludedIds,
    created_from: selection.createdFrom,
    created_to: selection.createdTo,
    title: selection.title,
    author_ids: selection.authorIds,
    statuses: selection.statuses,
    categories: selection.categories,
    visibilities: selection.visibilities,
  };
}

function appendFiles(formData: FormData, files: File[]): void {
  files.forEach((file) => formData.append('files', file, file.name));
}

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

  /** Загружает данные карточек для окна предпросмотра экспорта. */
  previewExport = async (
    selection: CardExportSelection
  ): Promise<CardListResponse> => {
    const { data } = await this.http.post<CardListResponse>(
      '/cards/export_preview',
      toExportPayload(selection)
    );

    return data;
  };

  /** Экспортирует выбранные карточки одним PPTX и сразу скачивает файл. */
  downloadExportMultiple = async (
    selection: CardExportSelection
  ): Promise<void> => {
    const { data } = await this.http.post<Blob>(
      '/cards/export_multiple',
      toExportPayload(selection),
      { responseType: 'blob' }
    );

    downloadBlob(data, 'standarty-i-praktiki.pptx');
  };

  /** Разбирает презентации без сохранения карточек. */
  previewImport = async (files: File[]): Promise<CardImportPreviewResponse> => {
    const formData = new FormData();

    appendFiles(formData, files);

    const { data } = await this.http.post<CardImportPreviewResponse>(
      '/cards/import_preview',
      formData
    );

    return data;
  };

  /** Импортирует все слайды-карточки из нескольких презентаций. */
  importCards = async (
    payload: ImportCardsPayload
  ): Promise<CardImportMultipleResponse> => {
    const formData = new FormData();

    appendFiles(formData, payload.files);

    if (payload.selection && payload.selection.length > 0) {
      formData.append('selection', JSON.stringify(payload.selection));
    }

    const { data } = await this.http.post<CardImportMultipleResponse>(
      '/cards/import_multiple',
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
