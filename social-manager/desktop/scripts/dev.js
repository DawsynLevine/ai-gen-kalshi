// Development: Vite serves the UI with hot reload, and Electron loads it from there.
import { spawn } from 'node:child_process';
import { createServer } from 'vite';

const server = await createServer({ configFile: 'vite.config.ts' });
await server.listen();
const url = server.resolvedUrls.local[0];
const electron = spawn('npx', ['electron', '.'], { stdio: 'inherit', env: { ...process.env, VITE_DEV_URL: url } });
electron.on('exit', async (code) => { await server.close(); process.exit(code ?? 0); });
