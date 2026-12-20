import path from 'node:path';
import { AccountStore } from './accounts.js';
import { config } from './config.js';
import { TokenCipher } from './crypto.js';
import { openDb } from './db.js';
import { Events } from './events.js';
import { createAdapters } from './platforms/index.js';
import { buildServer } from './server.js';
import { Worker } from './worker.js';

if (!config.adminApiToken) throw new Error('Set ADMIN_API_TOKEN in .env (run: npm run gen-key)');

const db = openDb(path.join(config.dataDir, 'social-manager.db'));
const cipher = new TokenCipher(config.encryptionKey);
const accounts = new AccountStore(db, cipher);
const adapters = createAdapters(config);
const events = new Events();
const worker = new Worker(db, adapters, accounts, events);
const app = buildServer({ db, adapters, accounts, events, cfg: config });

for (const [name, a] of Object.entries(adapters)) {
  if (!a.isConfigured()) app.log.warn(`${name}: app keys not set; connecting ${name} accounts is disabled`);
}

await app.listen({ port: config.port, host: '127.0.0.1' });
worker.start();

const shutdown = async () => {
  worker.stop();
  await app.close();
  db.close();
  process.exit(0);
};
process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
