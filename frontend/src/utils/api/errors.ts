/**
 * Тело ошибки от backend. Поддерживаются свой формат (error.code) и FastAPI
 * (detail).
 */
export interface ErrorBody {
  error?: {
    code?: string;
    message?: string;
    context?: Record<string, unknown>;
  };
  detail?: unknown;
  msg?: unknown;
  traceId?: string;
}

type ParsedError = {
  code: string;
  message?: string;
  context?: Record<string, unknown>;
  traceId?: string;
};

function parseErrorBody(body: unknown, status: number): ParsedError {
  const fallback: ParsedError = { code: `HTTP_${status}` };
  if (typeof body !== 'object' || body === null) return fallback;

  const { error, detail, msg, traceId } = body as ErrorBody;

  if (error && typeof error.code === 'string') {
    return {
      code: error.code,
      message: error.message,
      context: error.context,
      traceId,
    };
  }
  if (typeof detail === 'string') {
    return { ...fallback, message: detail, traceId };
  }
  if (typeof msg === 'string' && msg) {
    return { ...fallback, message: msg, traceId };
  }
  return { ...fallback, traceId };
}

/**
 * Ошибка API. code и status нужны логике, serverMessage можно показать
 * пользователю.
 */
export class ApiError extends Error {
  readonly status: number;
  readonly code: string;
  readonly serverMessage?: string;
  readonly context?: Record<string, unknown>;
  readonly traceId?: string;

  constructor(body: unknown, status: number, traceIdFromHeader?: string) {
    const parsed = parseErrorBody(body, status);
    super(parsed.code);
    this.name = 'ApiError';
    this.status = status;
    this.code = parsed.code;
    this.serverMessage = parsed.message;
    this.context = parsed.context;
    this.traceId = traceIdFromHeader ?? parsed.traceId;
  }
}

export function getApiErrorMessage(error: unknown, fallback: string): string {
  if (error instanceof ApiError && error.serverMessage) {
    return error.serverMessage;
  }

  return fallback;
}

/**
 * 422/429 при проверке OTP означают, что код больше нельзя использовать: истёк
 * срок, исчерпаны попытки или почта уже занята.
 */
export function isTerminalOtpError(error: unknown): boolean {
  return (
    error instanceof ApiError && (error.status === 422 || error.status === 429)
  );
}
