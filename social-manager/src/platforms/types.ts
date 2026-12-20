import type { Platform } from '../db.js';

export interface TokenSet {
  accessToken: string;
  refreshToken?: string | null;
  /** epoch ms; null = does not expire */
  expiresAt: number | null;
  refreshExpiresAt?: number | null;
}

export interface ConnectedAccount {
  platformUserId: string;
  displayName: string | null;
  avatarUrl: string | null;
  tokens: TokenSet;
}

export interface FacebookPage {
  pageId: string;
  name: string | null;
  pictureUrl: string | null;
  pageToken: string;
}

export type ConnectResult =
  | { kind: 'account'; account: ConnectedAccount }
  | { kind: 'facebook_pages'; pages: FacebookPage[] };

export interface PublishInput {
  accessToken: string;
  platformUserId: string;
  filePath: string;
  fileSize: number;
  caption: string;
}

export type PublishProgress =
  | { state: 'processing'; ref: string; checkInMs?: number }
  | { state: 'published'; ref: string; postId: string | null }
  | { state: 'failed'; error: string; retryable: boolean };

export interface PlatformAdapter {
  platform: Platform;
  /** Largest file the platform accepts through its API. */
  maxBytes: number;
  isConfigured(): boolean;
  authUrl(state: string): string;
  handleCallback(code: string): Promise<ConnectResult>;
  /** Refresh tokens if they expire soon. Returns null when nothing needed doing. */
  refreshIfNeeded(tokens: TokenSet, now: number): Promise<TokenSet | null>;
  /** Uploads the file and starts publishing. */
  startPublish(input: PublishInput): Promise<PublishProgress>;
  /** Called again while the platform is still processing. */
  checkPublish(input: PublishInput, ref: string): Promise<PublishProgress>;
}

export class ApiError extends Error {
  constructor(
    message: string,
    readonly status: number,
    readonly body: unknown,
    /** The login is no longer valid; the user must reconnect the account. */
    readonly authExpired = status === 401,
  ) {
    super(message);
  }
  get retryable(): boolean {
    return this.status === 429 || this.status >= 500 || this.status === 0;
  }
}

export async function requestJson<T = any>(url: string, init: RequestInit = {}): Promise<T> {
  let res: Response;
  try {
    res = await fetch(url, init);
  } catch (err) {
    throw new ApiError(`network error calling ${new URL(url).host}: ${(err as Error).message}`, 0, null);
  }
  const text = await res.text();
  let body: any = text;
  try { body = text ? JSON.parse(text) : null; } catch { /* keep text */ }
  if (!res.ok) {
    const detail = body?.error?.message ?? body?.error_description ?? body?.error ?? text.slice(0, 300);
    // Meta returns error code 190 for an invalid or expired token.
    const authExpired = res.status === 401 || body?.error?.code === 190;
    throw new ApiError(`${new URL(url).host} ${res.status}: ${typeof detail === 'string' ? detail : JSON.stringify(detail)}`, res.status, body, authExpired);
  }
  return body as T;
}

export const form = (params: Record<string, string>) => new URLSearchParams(params);
