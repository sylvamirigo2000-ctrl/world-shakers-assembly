WSA member notification activation + dashboard readability repair

Files:
- dashboard.html: adds the member activation script and stronger sidebar text contrast.
- profile.html: adds the member activation script and stronger sidebar text contrast.
- wsa-member-notifications.js: inserts an activation card into the signed-in member dashboard and profile page.

Installation:
1. Replace dashboard.html in the repository root with this package's dashboard.html.
2. Replace profile.html in the repository root with this package's profile.html.
3. Add/replace wsa-member-notifications.js in the repository root.
4. Commit and wait for Vercel deployment.
5. On a member phone, sign out/in or reload dashboard.html and profile.html.

No SQL migration, VAPID secret, service-worker, or Edge Function changes are included.
Keep the existing working wsa-push.js and sw.js unchanged.
