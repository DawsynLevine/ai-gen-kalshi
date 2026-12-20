// Settings and secrets for the desktop app, kept in the user's app-data folder.
// Secret values are encrypted with the operating system's keychain (Electron safeStorage).
import { randomBytes } from 'node:crypto';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { app, safeStorage } from 'electron';

export const SECRET_FIELDS = ['tiktokClientSecret', 'instagramAppSecret', 'facebookAppSecret'];

export const DEFAULTS = {
  port: 8787,
  publicUrl: '',
  pipelineOutDir: '',
  tiktokClientKey: '',
  tiktokClientSecret: '',
  tiktokPrivacyLevel: 'SELF_ONLY',
  tiktokBrandedContent: true,
  instagramAppId: '',
  instagramAppSecret: '',
  facebookAppId: '',
  facebookAppSecret: '',
  graphVersion: 'v21.0',
};

const file = () => path.join(app.getPath('userData'), 'settings.json');

const seal = (s) => (safeStorage.isEncryptionAvailable() ? 'enc:' + safeStorage.encryptString(s).toString('base64') : 'raw:' + s);
const unseal = (s) => (s?.startsWith('enc:') ? safeStorage.decryptString(Buffer.from(s.slice(4), 'base64')) : (s ?? '').replace(/^raw:/, ''));

/** Loads settings, creating the encryption key and admin token on first run. */
export function loadAll() {
  const stored = existsSync(file()) ? JSON.parse(readFileSync(file(), 'utf8')) : {};
  const settings = { ...DEFAULTS, ...stored.settings };
  for (const f of SECRET_FIELDS) settings[f] = unseal(stored.secrets?.[f]);
  let encryptionKey = unseal(stored.encryptionKey);
  let adminToken = unseal(stored.adminToken);
  if (!encryptionKey || !adminToken) {
    encryptionKey ||= randomBytes(32).toString('base64');
    adminToken ||= randomBytes(32).toString('base64url');
    saveAll(settings, encryptionKey, adminToken);
  }
  return { settings, encryptionKey, adminToken };
}

export function saveAll(settings, encryptionKey, adminToken) {
  const plain = { ...settings };
  const secrets = {};
  for (const f of SECRET_FIELDS) { secrets[f] = plain[f] ? seal(plain[f]) : ''; delete plain[f]; }
  writeFileSync(file(), JSON.stringify({ settings: plain, secrets, encryptionKey: seal(encryptionKey), adminToken: seal(adminToken) }, null, 2), { mode: 0o600 });
}

/** What the settings screen sees: secrets are never sent back, only whether they are set. */
export function forRenderer(settings) {
  const out = { ...settings, secretsSet: {} };
  for (const f of SECRET_FIELDS) { out.secretsSet[f] = Boolean(settings[f]); out[f] = ''; }
  out.keychain = safeStorage.isEncryptionAvailable();
  return out;
}

/** Applies a save from the settings screen. An empty secret field keeps the saved value. */
export function merge(current, incoming) {
  const next = { ...current };
  for (const key of Object.keys(DEFAULTS)) {
    if (!(key in incoming)) continue;
    if (SECRET_FIELDS.includes(key) && !incoming[key]) continue;
    next[key] = incoming[key];
  }
  next.port = Number(next.port) || DEFAULTS.port;
  next.tiktokBrandedContent = Boolean(next.tiktokBrandedContent);
  return next;
}
