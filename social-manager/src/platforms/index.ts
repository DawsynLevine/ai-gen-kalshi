import type { Config } from '../config.js';
import type { Platform } from '../db.js';
import { facebookAdapter } from './facebook.js';
import { instagramAdapter } from './instagram.js';
import { tiktokAdapter } from './tiktok.js';
import type { PlatformAdapter } from './types.js';

export type Adapters = Record<Platform, PlatformAdapter>;

export function createAdapters(cfg: Config): Adapters {
  return { tiktok: tiktokAdapter(cfg), instagram: instagramAdapter(cfg), facebook: facebookAdapter(cfg) };
}
