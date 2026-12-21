WSA CMS — STAGE 4: MOBILE PUSH NOTIFICATIONS
============================================
This package builds on your working Stage 3 ZIP. It keeps the church logo, PWA installation, mobile CSS and offline fallback, and adds real device push notifications.

WHAT IS INCLUDED
- Device notification enable/disable page: notification-center.html
- Service worker push receive + notification click handling
- Secure Supabase Edge Function: supabase/functions/wsa-send-push/index.ts
- Database migration: stage4_push_notifications.sql
- Device subscriptions tied to the signed-in WSA member
- Existing in-app notifications are also created for selected recipients
- Admin-created groups and exact sender audience grants
- Campaign history and dead-device subscription cleanup

AUDIENCE / AUTHORITY
- Administrators (members.role='admin') and the General Overseer have full send authority.
- Other leaders cannot send until an administrator creates an active grant for that member.
- A grant is exact: all members, one branch, one group, or one individual. The Edge Function checks the grant server-side; browser UI restrictions are not relied on for security.
- Admins create groups and add members from the Mobile Push page. Your query showed no pre-existing department/group membership tables, so Stage 4 adds a flexible group facility.
- Branch targeting uses members.branch_id and branches.

IMPORTANT PLATFORM REQUIREMENT
A website cannot silently enable OS/browser notifications. Each member must tap Enable notifications on this device and approve the browser permission prompt. After that, the device subscription is registered automatically. Members can disable it from the same page. The device must have internet to receive push.

DEPLOYMENT — FOLLOW IN ORDER
1. Extract this ZIP. Upload the contents of the inner folder "WSA CMS 4" to the root of your existing GitHub website repository, replacing same-named files. Do not upload the outer folder as an extra nested level.
2. In Supabase Dashboard → SQL Editor, run stage4_push_notifications.sql once.
3. Generate a VAPID key pair. The easiest safe method is with a trusted local web-push tool or Node web-push CLI. The public key is safe to place in the browser; the private key MUST remain only in Supabase secrets. Never put the private key in GitHub or send it in chat.
4. In wsa-push.js, replace PASTE_VAPID_PUBLIC_KEY_HERE with the VAPID PUBLIC key only.
5. In Supabase → Edge Functions, create function named wsa-send-push and paste the contents of supabase/functions/wsa-send-push/index.ts. Deploy it.
6. In Supabase → Edge Functions → Secrets, set:
   SUPABASE_URL = your project URL
   SUPABASE_ANON_KEY = your publishable/anon key
   SUPABASE_SERVICE_ROLE_KEY = your service_role secret (never expose it in browser/GitHub)
   VAPID_PUBLIC_KEY = same public key used in wsa-push.js
   VAPID_PRIVATE_KEY = private VAPID key
   VAPID_SUBJECT = mailto:your-real-admin-email@example.com (replace with an email you control)
7. Commit and wait for Vercel deployment. Open WSA once online so the updated service worker (cache v4) activates.
8. Sign in as an administrator and open notification-center.html. Authorise a test leader if needed. Create a group if needed, add member UUIDs, and set the exact sending scope.
9. On each test member's Android phone, open the installed WSA app, sign in, open notification-center.html and tap Enable notifications on this device. Approve the browser prompt.
10. Send a test notification to one individual first. Confirm the device receives it and that an in-app notification appears. Then test branch/group/all audiences.

HOW TO FIND A MEMBER UUID
Supabase → Table Editor → members → copy the id column for the member. Use this UUID when granting a leader, adding a group member, or sending to an individual.

SECURITY NOTES
- Never expose the Supabase service_role key or VAPID private key in HTML, JavaScript, GitHub or Vercel public environment variables.
- The Supabase anon/publishable key already used by the existing website is not a secret.
- Push payloads should contain brief, non-sensitive notification text. Do not include prayer requests, health details, pastoral/confidential information, or private member data in push messages.
- Browser notification permission is device/browser-specific; members may need to enable each device separately.
- This package does not change the existing in-app notification table's RLS policies. If those policies currently block service-role inserts, the Edge Function's service-role insert will still bypass RLS.

TROUBLESHOOTING
- If Edge Function deployment reports npm:web-push import failure, share the exact deployment error before changing anything.
- If notifications do not arrive, first check Notification permission, confirm device subscription exists in wsa_push_subscriptions, and verify all five Edge Function secrets.
- iPhone/iPad: install WSA to the Home Screen and use a supported iOS/iPadOS version; browser tab push is not equivalent to installed web-app push.
- Stage 3 offline fallback remains available, but push notifications themselves require connectivity.
