import type { ApiErrorBody } from '@restaurant/shared';
import { refreshSession } from './refresh-session';

const FALLBACK_ERROR: ApiErrorBody = { code: 'NETWORK_ERROR', message: 'Không kết nối được máy chủ, hãy thử lại' };

export class ApiError extends Error {
  readonly code: string;
  readonly fields: Record<string, string>;

  constructor(
    readonly status: number,
    body: ApiErrorBody,
  ) {
    super(body.message);
    this.code = body.code;
    this.fields = body.fields ?? {};
  }
}

type QueryParams = object;

function buildUrl(path: string, params?: QueryParams) {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params ?? {})) {
    if (value !== undefined && value !== null && value !== '') search.set(key, String(value));
  }
  const query = search.toString();
  return `/api${path}${query ? `?${query}` : ''}`;
}

const PUBLIC_AUTH_URLS = ['/api/auth/login', '/api/auth/register', '/api/auth/logout'];

async function request<T>(method: string, url: string, body?: unknown, canRefresh = true): Promise<T> {
  const isFormData = body instanceof FormData;
  let response: Response;
  try {
    response = await fetch(url, {
      method,
      headers: body === undefined || isFormData ? undefined : { 'Content-Type': 'application/json' },
      body: body === undefined ? undefined : isFormData ? body : JSON.stringify(body),
    });
  } catch {
    throw new ApiError(0, FALLBACK_ERROR);
  }
  if (response.status === 401 && canRefresh && !PUBLIC_AUTH_URLS.includes(url)) {
    const canRetry = (await refreshSession()) || url === '/api/auth/me';
    if (canRetry) return request<T>(method, url, body, false);
  }
  if (!response.ok) {
    const error = (await response.json().catch(() => FALLBACK_ERROR)) as ApiErrorBody;
    throw new ApiError(response.status, error);
  }
  return response.status === 204 ? (undefined as T) : ((await response.json()) as T);
}

export const http = {
  get: <T>(path: string, params?: QueryParams) => request<T>('GET', buildUrl(path, params)),
  post: <T = void>(path: string, body?: unknown) => request<T>('POST', buildUrl(path), body),
  put: <T = void>(path: string, body?: unknown) => request<T>('PUT', buildUrl(path), body),
  delete: <T = void>(path: string) => request<T>('DELETE', buildUrl(path)),
};
