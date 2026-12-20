# Social Manager (desktop app)

The window from the mockup. It starts the backend for you, so this is the only thing you open.

![Groups](docs/groups.png)

## Run it

```
cd social-manager && npm install
cd desktop && npm install
npm start
```

`npm start` builds the backend and the UI, then opens the app. For UI work with hot reload, use `npm run dev`.

## First-time setup (in the app)

1. Click the **gear** (bottom right) and enter your TikTok, Instagram and Facebook app keys. The settings window lists the exact redirect URLs to paste into each platform's developer console. Saving restarts the backend.
2. **Groups → Add Group** for each set of three accounts (`Channel #1`, `Channel #2`, …).
3. In each group, click **Connect TikTok / Instagram / Facebook**. Login opens in your normal browser. The account appears in the app when you finish.
   - Facebook returns every Page you manage, and the app then asks which group each Page goes in.

## Posting

1. Drop videos onto the uploader, or pick a date and click **Import** to load that day's videos from `pipeline/out/<date>/` with their captions. `UNVERIFIED-` files are never imported.
2. Each video gets the next free group automatically. Change it with the dropdown; a group can only get one video per batch.
3. Every caption needs `#ad` (the pipeline's captions already have it).
4. Choose platforms and, optionally, **minutes between groups**, then **Upload & Post**.
5. **Activity** shows each platform's status live, with **Retry** for failures and **Cancel** for posts that haven't started.

## Status dots

- **Green:** connected.
- **Amber:** the last login refresh failed; it tries again hourly.
- **Red:** the login expired or was revoked. Use the **⋯** menu → **Reconnect**.

## Where things are stored

In your app-data folder (for example `~/Library/Application Support/social-manager-desktop` on Mac, `%APPDATA%\social-manager-desktop` on Windows):

- `settings.json`: settings. App secrets, the token encryption key and the app's access token are encrypted with your system keychain. If no keychain is available (some Linux setups), they're stored unencrypted, and Settings says so.
- `data/social-manager.db`: groups, accounts (login tokens encrypted), videos and post history. Uploaded videos are in `data/media/`; pipeline videos are used where they are, not copied.
- `backend.log`: the backend's log.

## Security

- The page can't reach Node or Electron. It gets only the access token and a few actions through `electron/preload.cjs`.
- Platform logins always open in your own browser, never inside the app.
- The backend listens on 127.0.0.1 only and requires the access token on every API call.

## Not done yet

- **No installer.** `npm start` runs it from the repo. Packaging as a `.dmg`/`.exe` (electron-builder) is a later step; the backend would need to be bundled into the app.
- **Platform logins need an https address** for TikTok and usually Meta. Put a tunnel's https URL in Settings → Public URL while testing.
- The TikTok, Instagram and Facebook connections haven't been tried against the real platforms yet (see `../README.md`).
