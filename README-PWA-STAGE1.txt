# WSA CMS — PWA Stage 1 Upgrade

This package is based on the supplied WSA CMS 4 project and adds the first Progressive Web App (PWA) layer.

## Added
- `manifest.webmanifest` — WSA install metadata.
- `sw.js` — service worker with a conservative offline fallback.
- `wsa-pwa.js` — registers the service worker.
- `offline.html` — friendly offline screen.
- `icons/` — WSA app icons generated from the church emblem supplied separately by the user.

## Updated
All 32 existing HTML pages now reference the manifest, mobile app metadata, Apple touch icon, and PWA registration script.

## Important security behaviour
This first service worker does **not** cache Supabase authentication, database, storage, or other API responses. It also does not cache member/admin HTML pages. Online login and database features therefore continue to require an internet connection.

## Deploy
1. Extract this ZIP on your computer.
2. Open your existing WSA repository on GitHub.
3. Upload/replace the updated project files, preserving the original project structure and all existing assets.
4. Commit the changes and allow Vercel to deploy.
5. Open `https://world-shakers-assembly.vercel.app/` in Chrome on Android, or Safari on iPhone.
6. Android: use the browser's Install app / Add to Home screen option.
7. iPhone: use Safari's Share menu, then Add to Home Screen.

## Testing
- Confirm the website still loads and existing login/registration work.
- Confirm the manifest and icons load.
- Confirm service worker registration in the browser's developer tools.
- Test installation on a real Android phone and iPhone.

## Scope
This is Stage 1 PWA preparation only. It does not yet create Android APK/AAB or iOS App Store builds, configure push notification delivery, or guarantee store approval. Those are later stages.
