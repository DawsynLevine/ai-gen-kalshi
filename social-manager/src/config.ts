import { existsSync } from 'node:fs';
import path from 'node:path';

if (existsSync('.env')) process.loadEnvFile('.env');

const env = (name: string, fallback = ''): string => process.env[name] ?? fallback;

const port = Number(env('PORT', '8787'));

export const config = {
  port,
  publicUrl: env('PUBLIC_URL', `http://localhost:${port}`).replace(/\/$/, ''),
  dataDir: path.resolve(env('DATA_DIR', './data')),
  pipelineOutDir: path.resolve(env('PIPELINE_OUT_DIR', '../pipeline/out')),
  /** Built desktop UI to serve at /, so the UI and API share one origin. */
  uiDir: env('UI_DIR') ? path.resolve(env('UI_DIR')) : null,
  encryptionKey: env('TOKEN_ENCRYPTION_KEY'),
  adminApiToken: env('ADMIN_API_TOKEN'),
  tiktok: {
    clientKey: env('TIKTOK_CLIENT_KEY'),
    clientSecret: env('TIKTOK_CLIENT_SECRET'),
    privacyLevel: env('TIKTOK_PRIVACY_LEVEL', 'SELF_ONLY'),
    brandedContent: env('TIKTOK_BRANDED_CONTENT', 'true') === 'true',
  },
  instagram: {
    appId: env('INSTAGRAM_APP_ID'),
    appSecret: env('INSTAGRAM_APP_SECRET'),
  },
  facebook: {
    appId: env('FACEBOOK_APP_ID'),
    appSecret: env('FACEBOOK_APP_SECRET'),
  },
  graphVersion: env('META_GRAPH_VERSION', 'v21.0'),
};

export type Config = typeof config;

export function redirectUri(platform: string): string {
  return `${config.publicUrl}/auth/${platform}/callback`;
}
