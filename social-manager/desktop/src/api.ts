export type Platform = 'tiktok' | 'instagram' | 'facebook';
export const PLATFORMS: Platform[] = ['tiktok', 'instagram', 'facebook'];
export const PLATFORM_NAMES: Record<Platform, string> = { tiktok: 'TikTok', instagram: 'Instagram', facebook: 'Facebook' };

export type AccountStatus = 'connected' | 'needs_reauth' | 'error';
export interface Account {
  id: number; platform: Platform; displayName: string | null; avatarUrl: string | null;
  status: AccountStatus; lastError: string | null; tokenExpiresAt: number | null;
}
export interface Group { id: number; name: string; notes: string | null; accounts: Record<Platform, Account | null> }
export interface Summary {
  groups: Group[]; unassigned: Account[];
  counts: Record<Platform, { connected: number; total: number }>;
  connected: number; total: number; platformsConfigured: Record<Platform, boolean>;
}
export interface Media { id: number; filename: string; size: number; default_caption: string | null; source: 'upload' | 'pipeline' }
export type TargetStatus = 'queued' | 'uploading' | 'processing' | 'published' | 'failed' | 'canceled';
export interface Target { id: number; platform: Platform; status: TargetStatus; last_error: string | null; platform_post_id: string | null; attempts: number }
export interface Post { id: number; filename: string; group_name: string; scheduled_at: number; created_at: string; targets: Target[] }
export interface PendingPage { page_id: string; name: string | null; picture_url: string | null }
export interface BatchItem { mediaId: number; groupId: number; caption?: string; platforms?: Platform[] }

export interface DesktopBridge {
  token: string; apiBase: string; os: string;
  openExternal(url: string): Promise<void>;
  getSettings(): Promise<Record<string, any>>;
  saveSettings(s: Record<string, unknown>): Promise<Record<string, any>>;
  pickFolder(): Promise<string | null>;
}
declare global { interface Window { desktop?: DesktopBridge } }

export const desktop = window.desktop;

/** In Electron the token comes from the preload bridge; in a plain browser (development), from ?token= once. */
function token(): string {
  if (desktop) return desktop.token;
  const fromUrl = new URLSearchParams(location.search).get('token');
  if (fromUrl) {
    sessionStorage.setItem('sm-token', fromUrl);
    history.replaceState(null, '', location.pathname);
  }
  return sessionStorage.getItem('sm-token') ?? '';
}
const TOKEN = token();

export class ApiError extends Error {}

async function call<T>(method: string, path: string, body?: unknown): Promise<T> {
  const res = await fetch(path, {
    method,
    headers: { Authorization: `Bearer ${TOKEN}`, ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}) },
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new ApiError(data.error ?? `request failed (${res.status})`);
  return data as T;
}

export const api = {
  summary: () => call<Summary>('GET', '/api/summary'),
  createGroup: (name: string) => call<{ id: number }>('POST', '/api/groups', { name }),
  renameGroup: (id: number, name: string) => call('PATCH', `/api/groups/${id}`, { name }),
  deleteGroup: (id: number) => call('DELETE', `/api/groups/${id}`),
  moveAccount: (id: number, groupId: number | null) => call('PATCH', `/api/accounts/${id}`, { groupId }),
  removeAccount: (id: number) => call('DELETE', `/api/accounts/${id}`),
  startAuth: (platform: Platform, groupId: number | null) => call<{ url: string }>('POST', `/api/auth/${platform}/start`, { groupId }),
  pendingPages: () => call<PendingPage[]>('GET', '/api/facebook/pending-pages'),
  connectPage: (pageId: string, groupId: number | null) => call('POST', `/api/facebook/pending-pages/${encodeURIComponent(pageId)}/connect`, { groupId }),
  importPipeline: (date: string) => call<{ imported: Media[]; skipped: { file: string; reason: string }[] }>('POST', '/api/media/import-pipeline', { date }),
  postBatch: (items: BatchItem[], staggerMinutes: number) => call<{ posts: unknown[] }>('POST', '/api/posts/batch', { items, staggerMinutes }),
  posts: () => call<Post[]>('GET', '/api/posts?limit=100'),
  retry: (id: number) => call('POST', `/api/targets/${id}/retry`),
  cancel: (id: number) => call('POST', `/api/targets/${id}/cancel`),

  /** Uses XMLHttpRequest because fetch can't report upload progress. */
  upload(file: File, caption: string, onProgress: (fraction: number) => void): Promise<Media> {
    return new Promise((resolve, reject) => {
      const xhr = new XMLHttpRequest();
      const q = new URLSearchParams({ filename: file.name, ...(caption ? { caption } : {}) });
      xhr.open('PUT', `/api/media?${q}`);
      xhr.setRequestHeader('Authorization', `Bearer ${TOKEN}`);
      xhr.setRequestHeader('Content-Type', file.type === 'video/quicktime' ? 'video/quicktime' : 'video/mp4');
      xhr.upload.onprogress = (e) => e.lengthComputable && onProgress(e.loaded / e.total);
      xhr.onload = () => {
        const data = (() => { try { return JSON.parse(xhr.responseText); } catch { return {}; } })();
        if (xhr.status >= 200 && xhr.status < 300) resolve(data); else reject(new ApiError(data.error ?? `upload failed (${xhr.status})`));
      };
      xhr.onerror = () => reject(new ApiError('upload failed: the backend could not be reached'));
      xhr.send(file);
    });
  },

  events(onEvent: (e: { type: string }) => void): () => void {
    const es = new EventSource(`/api/events?token=${encodeURIComponent(TOKEN)}`);
    es.onmessage = (m) => { try { onEvent(JSON.parse(m.data)); } catch { /* ignore */ } };
    return () => es.close();
  },
};

export async function openExternal(url: string) {
  if (desktop) await desktop.openExternal(url);
  else window.open(url, '_blank', 'noopener');
}

export const formatBytes = (n: number) =>
  n >= 1e9 ? `${(n / 1e9).toFixed(1)} GB` : n >= 1e6 ? `${(n / 1e6).toFixed(1)} MB` : `${Math.max(1, Math.round(n / 1e3))} KB`;
