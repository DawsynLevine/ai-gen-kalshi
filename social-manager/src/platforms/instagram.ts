// Instagram API with Instagram Login: publishes Reels to Business/Creator accounts.
// Docs: https://developers.facebook.com/docs/instagram-platform/content-publishing
// Uses resumable upload, so the video does not need a public URL.
import { createReadStream } from 'node:fs';
import { Readable } from 'node:stream';
import { redirectUri, type Config } from '../config.js';
import { form, requestJson, type PlatformAdapter, type PublishProgress, type TokenSet } from './types.js';

const DAY = 24 * 60 * 60 * 1000;

export function instagramAdapter(cfg: Config): PlatformAdapter {
  const { appId, appSecret } = cfg.instagram;
  const graph = `https://graph.instagram.com/${cfg.graphVersion}`;

  return {
    platform: 'instagram',
    maxBytes: 1024 * 1024 * 1024, // check current Reels limits in Meta's docs
    isConfigured: () => Boolean(appId && appSecret),

    authUrl(state) {
      const q = new URLSearchParams({
        client_id: appId,
        redirect_uri: redirectUri('instagram'),
        response_type: 'code',
        scope: 'instagram_business_basic,instagram_business_content_publish',
        state,
      });
      return `https://www.instagram.com/oauth/authorize?${q}`;
    },

    async handleCallback(code) {
      const short = await requestJson('https://api.instagram.com/oauth/access_token', {
        method: 'POST',
        body: form({ client_id: appId, client_secret: appSecret, grant_type: 'authorization_code', redirect_uri: redirectUri('instagram'), code }),
      });
      // Swap the 1-hour token for a 60-day one.
      const long = await requestJson(`https://graph.instagram.com/access_token?${new URLSearchParams({
        grant_type: 'ig_exchange_token', client_secret: appSecret, access_token: short.access_token,
      })}`);
      const me = await requestJson(`${graph}/me?${new URLSearchParams({ fields: 'user_id,username,profile_picture_url', access_token: long.access_token })}`);
      return {
        kind: 'account',
        account: {
          platformUserId: String(me.user_id ?? me.id),
          displayName: me.username ?? null,
          avatarUrl: me.profile_picture_url ?? null,
          tokens: { accessToken: long.access_token, expiresAt: Date.now() + long.expires_in * 1000 },
        },
      };
    },

    async refreshIfNeeded(tokens, now) {
      // Long-lived tokens last 60 days; refresh once fewer than 10 days remain.
      if (!tokens.expiresAt || tokens.expiresAt - now > 10 * DAY) return null;
      const r = await requestJson(`https://graph.instagram.com/refresh_access_token?${new URLSearchParams({
        grant_type: 'ig_refresh_token', access_token: tokens.accessToken,
      })}`);
      return { accessToken: r.access_token, expiresAt: now + r.expires_in * 1000 };
    },

    async startPublish(input): Promise<PublishProgress> {
      const container = await requestJson(`${graph}/${input.platformUserId}/media`, {
        method: 'POST',
        body: form({ media_type: 'REELS', upload_type: 'resumable', caption: input.caption.slice(0, 2200), access_token: input.accessToken }),
      });
      const uploadUri = container.uri ?? `https://rupload.facebook.com/ig-api-upload/${cfg.graphVersion}/${container.id}`;
      await requestJson(uploadUri, {
        method: 'POST',
        headers: { Authorization: `OAuth ${input.accessToken}`, offset: '0', file_size: String(input.fileSize) },
        body: Readable.toWeb(createReadStream(input.filePath)) as ReadableStream,
        duplex: 'half',
      } as RequestInit);
      return { state: 'processing', ref: String(container.id), checkInMs: 15_000 };
    },

    async checkPublish(input, ref) {
      const c = await requestJson(`${graph}/${ref}?${new URLSearchParams({ fields: 'status_code,status', access_token: input.accessToken })}`);
      if (c.status_code === 'IN_PROGRESS') return { state: 'processing', ref, checkInMs: 15_000 };
      if (c.status_code !== 'FINISHED') {
        return { state: 'failed', retryable: false, error: `instagram: container ${c.status_code}: ${c.status ?? ''}`.trim() };
      }
      const pub = await requestJson(`${graph}/${input.platformUserId}/media_publish`, {
        method: 'POST',
        body: form({ creation_id: ref, access_token: input.accessToken }),
      });
      return { state: 'published', ref, postId: String(pub.id) };
    },
  };
}

