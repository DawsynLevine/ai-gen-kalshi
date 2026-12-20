// Facebook Pages: login returns every Page the user manages, and each Page becomes its own account.
// Docs: https://developers.facebook.com/docs/video-api/guides/publishing
// Uses the chunked (resumable) video upload, so large files work.
import { open } from 'node:fs/promises';
import { redirectUri, type Config } from '../config.js';
import { form, requestJson, type PlatformAdapter, type PublishProgress } from './types.js';

export function facebookAdapter(cfg: Config): PlatformAdapter {
  const { appId, appSecret } = cfg.facebook;
  const graph = `https://graph.facebook.com/${cfg.graphVersion}`;
  const graphVideo = `https://graph-video.facebook.com/${cfg.graphVersion}`;

  return {
    platform: 'facebook',
    maxBytes: 10 * 1024 * 1024 * 1024,
    isConfigured: () => Boolean(appId && appSecret),

    authUrl(state) {
      const q = new URLSearchParams({
        client_id: appId,
        redirect_uri: redirectUri('facebook'),
        state,
        scope: 'pages_show_list,pages_read_engagement,pages_manage_posts',
      });
      return `https://www.facebook.com/${cfg.graphVersion}/dialog/oauth?${q}`;
    },

    async handleCallback(code) {
      const short = await requestJson(`${graph}/oauth/access_token?${new URLSearchParams({
        client_id: appId, client_secret: appSecret, redirect_uri: redirectUri('facebook'), code,
      })}`);
      const long = await requestJson(`${graph}/oauth/access_token?${new URLSearchParams({
        grant_type: 'fb_exchange_token', client_id: appId, client_secret: appSecret, fb_exchange_token: short.access_token,
      })}`);
      // Page tokens obtained with a long-lived user token do not expire.
      const pages = await requestJson(`${graph}/me/accounts?${new URLSearchParams({
        fields: 'id,name,access_token,picture{url}', limit: '100', access_token: long.access_token,
      })}`);
      return {
        kind: 'facebook_pages',
        pages: (pages.data ?? []).map((p: any) => ({
          pageId: String(p.id), name: p.name ?? null, pictureUrl: p.picture?.data?.url ?? null, pageToken: p.access_token,
        })),
      };
    },

    async refreshIfNeeded() {
      return null;
    },

    async startPublish(input): Promise<PublishProgress> {
      const url = `${graphVideo}/${input.platformUserId}/videos`;
      const start = await requestJson(url, {
        method: 'POST',
        body: form({ upload_phase: 'start', file_size: String(input.fileSize), access_token: input.accessToken }),
      });
      const session = String(start.upload_session_id);
      let from = Number(start.start_offset);
      let to = Number(start.end_offset);

      const fh = await open(input.filePath, 'r');
      try {
        while (from < to) {
          const buf = Buffer.alloc(to - from);
          await fh.read(buf, 0, buf.length, from);
          const body = new FormData();
          body.set('upload_phase', 'transfer');
          body.set('upload_session_id', session);
          body.set('start_offset', String(from));
          body.set('access_token', input.accessToken);
          body.set('video_file_chunk', new Blob([buf]), 'chunk');
          const r = await requestJson(url, { method: 'POST', body });
          from = Number(r.start_offset);
          to = Number(r.end_offset);
        }
      } finally {
        await fh.close();
      }

      await requestJson(url, {
        method: 'POST',
        body: form({ upload_phase: 'finish', upload_session_id: session, description: input.caption, access_token: input.accessToken }),
      });
      return { state: 'processing', ref: String(start.video_id), checkInMs: 20_000 };
    },

    async checkPublish(input, ref) {
      const v = await requestJson(`${graph}/${ref}?${new URLSearchParams({ fields: 'status', access_token: input.accessToken })}`);
      const status = v.status?.video_status;
      if (status === 'ready') return { state: 'published', ref, postId: ref };
      if (status === 'error') return { state: 'failed', retryable: false, error: 'facebook: video processing failed' };
      return { state: 'processing', ref, checkInMs: 20_000 };
    },
  };
}
