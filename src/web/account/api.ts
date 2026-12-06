import type { AccountCopy } from './copy.ts';

export class RequestError extends Error {
  status: number;
  code: string;
  constructor(status: number, code: string) {
    super(code);
    this.status = status;
    this.code = code;
  }
}

export async function request<T = void>(path: string, method = 'GET', data?: unknown, signal?: AbortSignal): Promise<T> {
  const response = await fetch(`/api/v1${path}`, {
    method, signal, credentials: 'same-origin', cache: 'no-store',
    headers: data === undefined ? undefined : { 'Content-Type': 'application/json' },
    body: data === undefined ? undefined : JSON.stringify(data),
  });
  if (!response.ok) {
    const body: { code?: string } = await response.json().catch(() => ({}));
    throw new RequestError(response.status, body.code ?? 'REQUEST_FAILED');
  }
  return (response.status === 204 ? undefined : await response.json()) as T;
}

export function messageFor(error: unknown, copy: AccountCopy) {
  if (!(error instanceof RequestError)) return copy.later;
  switch (error.code) {
    case 'INVALID_LOGIN': return copy.invalidLogin;
    case 'EMAIL_UNVERIFIED': return copy.unverified;
    case 'AUTH_REQUIRED': return copy.sessionEnded;
    case 'INVALID_CODE': return copy.invalidCode;
    case 'PASSKEY_FAILED': return copy.failedPasskey;
    case 'RECENT_LOGIN_REQUIRED': return copy.recent;
    case 'INVALID_PHOTO': return copy.photoInvalid;
    case 'DELETION_PENDING': return copy.deletionPending;
    default: return error.status >= 500 ? copy.later : copy.authFailed;
  }
}
