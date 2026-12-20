# Social Manager (backend)

> Most people should use the desktop app in [`desktop/`](desktop/README.md), which starts this backend for you. This page is for running the backend on its own.

Posts the pipeline's finished videos to **groups** of accounts. Each group holds one TikTok, one Instagram and one Facebook account, and each group gets its own video. Everything goes through each platform's official API and OAuth login. Passwords are never stored.

```
pipeline/out/<date>/*.mp4 + .txt ──import──▶ media
                                                 │  POST /api/posts/batch  (video A → Group 1, video B → Group 2, …)
                                                 ▼
                               posts (1 per group) ──▶ post_targets (1 per platform) = job queue
                                                 │
                                   worker: refresh token → upload → poll → published / failed
                                                 │
                                   live status to the UI over /api/events
```

## Setup

1. `npm install`
2. `cp .env.example .env`, then run `npm run gen-key` twice: once for `TOKEN_ENCRYPTION_KEY` and once for `ADMIN_API_TOKEN`.
3. Create the platform apps and put their keys in `.env`. Each one must list `<PUBLIC_URL>/auth/<platform>/callback` as its redirect URL.
   - **TikTok** ([developers.tiktok.com](https://developers.tiktok.com)): Login Kit + Content Posting API, scopes `user.info.basic` and `video.publish`. Posts are **private only** (`SELF_ONLY`) until TikTok approves your app's audit.
   - **Instagram**: a Meta app with *Instagram API with Instagram Login*, scopes `instagram_business_basic` and `instagram_business_content_publish`. Each account must be a **Business or Creator** account.
   - **Facebook**: a Meta app with Facebook Login for Business, scopes `pages_show_list`, `pages_read_engagement` and `pages_manage_posts`. It posts to **Pages**, not personal profiles.
   - TikTok and Meta usually require an `https` redirect URL. For local testing, put a tunnel's https address in `PUBLIC_URL`.
4. `npm run dev` (or `npm run build && npm start`). The server listens on 127.0.0.1 only. Set `UI_DIR` to a built UI folder (`desktop/dist`) to serve the app's screens at `/`.

## Data

SQLite in `data/social-manager.db` (Node's built-in `node:sqlite`, no database server needed). Tokens are encrypted with AES-256-GCM using `TOKEN_ENCRYPTION_KEY`. Tokens are never sent to the UI. If you lose the key, every account has to be reconnected.

## API

Every `/api` route needs `Authorization: Bearer <ADMIN_API_TOKEN>`.

| Method & path | What it does |
|---|---|
| `GET /api/summary` | Groups, each with its 3 platform slots and status; unassigned accounts; footer counts |
| `POST /api/groups` `{name}` · `PATCH`/`DELETE /api/groups/:id` | Manage groups |
| `POST /api/auth/:platform/start` `{groupId?}` → `{url}` | Open `url` in a browser to log in to the account. It's added to that group |
| `GET /auth/:platform/callback` | Where the platform sends the user back (public, checked by one-time `state`) |
| `GET /api/facebook/pending-pages` · `POST /api/facebook/pending-pages/:pageId/connect` `{groupId}` | Facebook returns every Page you manage; put each one in a group |
| `PATCH /api/accounts/:id` `{groupId}` · `DELETE /api/accounts/:id` | Move or remove an account |
| `PUT /api/media?filename=x.mp4&caption=…` (raw body) | Upload a video (.mp4/.mov, up to 10 GB) |
| `POST /api/media/import-pipeline` `{date:"2026-12-20"}` | Add that day's pipeline videos with their `.txt` captions. Skips `UNVERIFIED-` files and videos without a caption |
| `POST /api/posts/batch` | `{items:[{mediaId, groupId, caption?, captions?:{tiktok,instagram,facebook}, platforms?, scheduledAt?}], staggerMinutes?}` |
| `GET /api/posts` | Recent posts with per-platform status |
| `POST /api/targets/:id/retry` · `/cancel` | Retry a failed post, or cancel one that hasn't started |
| `GET /api/events?token=…` | Server-Sent Events: post and account status changes |

## Rules built in

- **One account per platform per group**, and **one video per group per batch**.
- **`#ad` required.** A batch is refused if any caption lacks `#ad`. The pipeline's `.txt` captions already include it. Pass `"notAnAd": true` only for posts that aren't promotions.
- **TikTok branded-content toggle** is on by default (`TIKTOK_BRANDED_CONTENT`), which labels posts as a paid partnership.
- **Stagger.** `staggerMinutes` spaces groups apart so they don't all post at once.
- **Batches are all or nothing.** If one group is missing an account or needs to reconnect, nothing is queued.

## Retries and failures

- Rate limits (429) and platform 5xx errors are retried 5 times, starting at 30 s and doubling.
- An expired or revoked login marks the account `needs_reauth` (red dot) and fails its posts with a message. Reconnect the account, then retry the post.
- Tokens are refreshed hourly in the background (TikTok every day, Instagram before its 60 days run out; Facebook Page tokens don't expire).
- If the server stops mid-upload, the job runs again 30 minutes later. In rare cases that can post twice if the first upload actually finished.

## Not done yet

- **The adapters have not been run against the live APIs.** They follow the platforms' current docs, but they are covered only by tests with fake platforms. Test each one with a single test account before connecting all 30.
- TikTok's audit asks the posting UI to show the creator's name and allowed privacy options, and to get explicit consent before each post. The UI needs to do this.
- Single process and single machine. Swap SQLite for Postgres and the queue for BullMQ/Redis only if it ever needs to run on several servers.
