// TikTok Login Kit + Content Posting API (Direct Post).
// Docs: https://developers.tiktok.com/doc/content-posting-api-reference-direct-post
// Until TikTok approves the app's audit, posts can only be SELF_ONLY (private).
import { open } from 'node:fs/promises';
import { redirectUri, type Config } from '../config.js';
import { ApiError, form, requestJson, type PlatformAdapter, type PublishInput, type PublishProgress, type TokenSet } from './types.js';

const API = 'https://open.tiktokapis.com/v2';
const MB = 1024 * 1024;
const CHUNK = 32 * MB;

/** TikTok's chunk rules: chunks of 5–64 MB, the last one may be larger (up to 128 MB); under 64 MB, send one chunk. */
export function tiktokChunkPlan(size: number): { chunkSize: number; count: number } {
  if (size <= 64 * MB) return { chunkSize: size, count: 1 };
  return { chunkSize: CHUNK, count: Math.floor(size / CHUNK) };
}

interface TikTokEnvelope<T> { data: T; error: { code: string; message: string } }

function unwrap<T>(res: TikTokEnvelope<T>): T {
  if (res.error && res.error.code !== 'ok') {
    const authExpired = ['access_token_invalid', 'scope_not_authorized'].includes(res.error.code);
    throw new ApiError(`tiktok: ${res.error.code}: ${res.error.message}`, authExpired ? 401 : 400, res, authExpired);
  }
  return res.data;
}

export function tiktokAdapter(cfg: Config): PlatformAdapter {
  const { clientKey, clientSecret, privacyLevel, brandedContent } = cfg.tiktok;
  const bearer = (token: string) => ({ Authorization: `Bearer ${token}`, 'Content-Type': 'application/json; charset=UTF-8' });

  const toTokens = (r: any, now = Date.now()): TokenSet => ({
    accessToken: r.access_token,
    refreshToken: r.refresh_token,
    expiresAt: now + r.expires_in * 1000,
    refreshExpiresAt: now + r.refresh_expires_in * 1000,
  });

  return {
    platform: 'tiktok',
    maxBytes: 4 * 1024 * MB,
    isConfigured: () => Boolean(clientKey && clientSecret),

    authUrl(state) {
      const q = new URLSearchParams({
        client_key: clientKey,
        scope: 'user.info.basic,video.publish',
        response_type: 'code',
        redirect_uri: redirectUri('tiktok'),
        state,
      });
      return `https://www.tiktok.com/v2/auth/authorize/?${q}`;
    },

    async handleCallback(code) {
      const tok = await requestJson(`${API}/oauth/token/`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: form({ client_key: clientKey, client_secret: clientSecret, code, grant_type: 'authorization_code', redirect_uri: redirectUri('tiktok') }),
      });
      if (tok.error) throw new ApiError(`tiktok: ${tok.error}: ${tok.error_description}`, 400, tok);
      const info = unwrap<any>(await requestJson(`${API}/user/info/?fields=open_id,display_name,avatar_url`, { headers: bearer(tok.access_token) }));
      return {
        kind: 'account',
        account: {
          platformUserId: info.user.open_id ?? tok.open_id,
          displayName: info.user.display_name ?? null,
          avatarUrl: info.user.avatar_url ?? null,
          tokens: toTokens(tok),
        },
      };
    },

    async refreshIfNeeded(tokens, now) {
      // Access tokens last 24 hours; refresh when under 1 hour remains.
      if (tokens.expiresAt == null || tokens.expiresAt - now > 60 * 60 * 1000) return null;
      if (!tokens.refreshToken) throw new ApiError('tiktok: no refresh token; reconnect the account', 401, null, true);
      const tok = await requestJson(`${API}/oauth/token/`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: form({ client_key: clientKey, client_secret: clientSecret, grant_type: 'refresh_token', refresh_token: tokens.refreshToken }),
      });
      if (tok.error) throw new ApiError(`tiktok refresh: ${tok.error}: ${tok.error_description}`, 401, tok, true);
      return toTokens(tok, now);
    },

    async startPublish(input: PublishInput): Promise<PublishProgress> {
      // TikTok requires checking the creator's allowed settings before each post.
      const creator = unwrap<any>(await requestJson(`${API}/post/publish/creator_info/query/`, { method: 'POST', headers: bearer(input.accessToken) }));
      const options: string[] = creator.privacy_level_options ?? [];
      if (!options.includes(privacyLevel)) {
        return { state: 'failed', retryable: false, error: `TikTok privacy level ${privacyLevel} is not allowed for this account (allowed: ${options.join(', ')})` };
      }

      const { chunkSize, count } = tiktokChunkPlan(input.fileSize);
      const init = unwrap<{ publish_id: string; upload_url: string }>(await requestJson(`${API}/post/publish/video/init/`, {
        method: 'POST',
        headers: bearer(input.accessToken),
        body: JSON.stringify({
          post_info: {
            title: input.caption.slice(0, 2200),
            privacy_level: privacyLevel,
            brand_content_toggle: brandedContent, // paid partnership disclosure
            brand_organic_toggle: false,
          },
          source_info: { source: 'FILE_UPLOAD', video_size: input.fileSize, chunk_size: chunkSize, total_chunk_count: count },
        }),
      }));

      const fh = await open(input.filePath, 'r');
      try {
        for (let i = 0; i < count; i++) {
          const start = i * chunkSize;
          const end = i === count - 1 ? input.fileSize : start + chunkSize; // exclusive
          const buf = Buffer.alloc(end - start);
          await fh.read(buf, 0, buf.length, start);
          const res = await fetch(init.upload_url, {
            method: 'PUT',
            headers: { 'Content-Type': 'video/mp4', 'Content-Length': String(buf.length), 'Content-Range': `bytes ${start}-${end - 1}/${input.fileSize}` },
            body: buf,
          });
          if (!res.ok) throw new ApiError(`tiktok upload chunk ${i + 1}/${count} failed: ${res.status} ${await res.text()}`, res.status, null);
        }
      } finally {
        await fh.close();
      }
      return { state: 'processing', ref: init.publish_id, checkInMs: 10_000 };
    },

    async checkPublish(input, ref) {
      const s = unwrap<any>(await requestJson(`${API}/post/publish/status/fetch/`, {
        method: 'POST',
        headers: bearer(input.accessToken),
        body: JSON.stringify({ publish_id: ref }),
      }));
      if (s.status === 'PUBLISH_COMPLETE') {
        // TikTok's field name is spelled this way.
        const ids: string[] = s.publicaly_available_post_id ?? [];
        return { state: 'published', ref, postId: ids[0] ? String(ids[0]) : null };
      }
      if (s.status === 'FAILED') return { state: 'failed', retryable: false, error: `tiktok: ${s.fail_reason ?? 'publish failed'}` };
      return { state: 'processing', ref, checkInMs: 15_000 };
    },
  };
}
