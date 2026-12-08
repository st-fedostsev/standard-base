import { ApiError } from '@/utils/api';

const FALLBACK_404_MESSAGE =
  'Сервер не поддерживает приглашения. Проверьте, что запущен актуальный backend.';

/**
 * Не показываем пользователю технический `Not Found` от FastAPI. Для 404 на
 * админских invite-ручках это обычно значит, что запущен старый backend.
 */
export function getInviteErrorMessage(
  error: unknown,
  fallback: string
): string {
  if (error instanceof ApiError) {
    if (error.status === 404) {
      return FALLBACK_404_MESSAGE;
    }

    if (
      error.serverMessage &&
      error.serverMessage.toLowerCase() !== 'not found'
    ) {
      return error.serverMessage;
    }
  }

  return fallback;
}
