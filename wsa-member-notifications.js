/* WSA member push activation controls. Uses the existing Stage 4 push registration. */
(function () {
  function makeCard(context) {
    const card = document.createElement('section');
    card.id = 'wsa-member-push-card-' + context;
    card.style.cssText = 'margin:18px 0;padding:20px;border:1px solid #e6c56b;border-radius:14px;background:#fffaf0;color:#17243b;';
    card.innerHTML = `
      <h2 style="margin:0 0 8px;font-size:1.12rem">🔔 Stay connected with World Shakers Assembly</h2>
      <p style="margin:0 0 14px;line-height:1.5">Enable notifications to receive church announcements, sermons, events and important updates.</p>
      <div style="display:flex;gap:10px;flex-wrap:wrap">
        <button type="button" data-wsa-enable style="background:#d7a83d;color:#17243b;border:0;border-radius:8px;padding:11px 16px;font-weight:700;cursor:pointer">Enable notifications</button>
        <button type="button" data-wsa-disable style="background:#eee;color:#17243b;border:0;border-radius:8px;padding:11px 16px;cursor:pointer">Disable on this device</button>
      </div>
      <p data-wsa-status role="status" aria-live="polite" style="margin:12px 0 0;font-size:.9rem"></p>`;
    return card;
  }
  async function init() {
    const client = window.supabaseClient;
    if (!client || !window.WSAPush) {
      console.warn('WSA member notifications: Supabase client or push helper is not available.');
      return;
    }
    const host = document.getElementById('dash-loaded-content');
    if (!host) return;
    const context = location.pathname.toLowerCase().includes('profile') ? 'profile' : 'dashboard';
    if (document.getElementById('wsa-member-push-card-' + context)) return;
    const card = makeCard(context);
    const welcome = host.querySelector('.dash-welcome');
    if (welcome) welcome.insertAdjacentElement('afterend', card);
    else host.prepend(card);
    const status = card.querySelector('[data-wsa-status]');
    const enable = card.querySelector('[data-wsa-enable]');
    const disable = card.querySelector('[data-wsa-disable]');
    const say = message => { status.textContent = message; };
    if (!('serviceWorker' in navigator) || !('PushManager' in window) || !('Notification' in window)) {
      say('This browser does not support push notifications. Please use an up-to-date browser.');
      enable.disabled = true;
      return;
    }
    if (Notification.permission === 'granted') say('Notifications are allowed on this device. Enable notifications to register this device with WSA.');
    else if (Notification.permission === 'denied') say('Notifications are blocked by your browser or phone. Change this site’s notification permission in your device/browser settings, then return here.');
    else say('Notifications are not enabled yet. Tap Enable notifications and choose Allow when your phone asks.');

    enable.addEventListener('click', async () => {
      enable.disabled = true;
      say('Connecting this device to WSA notifications…');
      try {
        await window.WSAPush.register(client);
        say('Success! This device is registered to receive WSA push notifications.');
      } catch (error) {
        console.error('WSA push activation failed:', error);
        say(error && error.message ? error.message : 'Could not enable notifications. Please try again.');
      } finally { enable.disabled = false; }
    });
    disable.addEventListener('click', async () => {
      disable.disabled = true;
      try {
        await window.WSAPush.disable(client);
        say('Notifications have been disabled on this device. You can enable them again at any time.');
      } catch (error) {
        console.error('WSA push disable failed:', error);
        say(error && error.message ? error.message : 'Could not disable notifications on this device.');
      } finally { disable.disabled = false; }
    });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
