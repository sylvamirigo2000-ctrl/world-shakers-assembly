WSA CMS — Stage 3 Offline Support

This package builds on the Stage 2 mobile-responsive project.

WHAT THIS STAGE ADDS
- Updated service worker with a new cache version.
- Pre-caching of the WSA app shell, church logo, app icons, mobile stylesheet, and selected static assets.
- Safe caching of same-origin static CSS, JavaScript, image, and font files after they are requested.
- An improved branded offline fallback page.
- Automatic removal of the previous WSA static cache when the new service worker activates.

IMPORTANT LIMITATIONS AND SECURITY
- WSA pages are always requested from the network. Member dashboards, admin pages, login, registration, and other HTML pages are not cached.
- Supabase authentication, database, storage, and function/API requests are never cached.
- Live sermons, announcements, events, member records, giving, and other live information still require internet access unless a separate secure offline data feature is deliberately designed later.
- This stage does not store credentials or personal information offline.

DEPLOYMENT
1. Extract this ZIP.
2. Upload the extracted project contents into the existing WSA GitHub repository, preserving the current folder structure.
3. Replace the existing files when prompted. The key files for this stage are sw.js and offline.html.
4. Commit the changes and wait for Vercel to deploy.
5. Reopen the installed WSA app while connected to the internet once so the updated service worker can install and cache the app shell.
6. After that, you can test the offline fallback by temporarily turning off Wi-Fi and mobile data, then opening or refreshing WSA. Restore internet afterward.

NOTE
The app's first offline visit cannot work until it has successfully loaded online at least once after this update. A service worker update may take a short time to activate. Do not uninstall the WSA app to apply this update.
