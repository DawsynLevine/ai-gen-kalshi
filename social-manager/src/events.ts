import { EventEmitter } from 'node:events';

/** In-process bus; the server streams it to the UI as Server-Sent Events. */
export type AppEvent =
  | { type: 'target'; target: unknown }
  | { type: 'account'; accountId: number; status: string; error: string | null };

export class Events extends EventEmitter {
  publish(e: AppEvent) { this.emit('event', e); }
}
