/* WSA member push activation controls — Stage 4 repair. */
(function () {
  const CARD_ID = 'wsa-member-push-card';
  function cardMarkup() {
    return `
      <section id="${CARD_ID}" aria-labelledby="wsa-push-heading"
        style="margin:18px 0;padding:20px;border:1px solid #e6c56b;border-radius:14px;background:#fffaf0;color:#17243b;box-shadow:0 4px 16px rgba(18,33,62,.06)">
        <h2 id="wsa-push-heading" style="margin:0 0 8px;font-size:1.12rem;color:#17243b">🔔 Stay connected with World Shakers Assembly</h2>
        <p style="margin:0 0 14px;line-height:1.55;color:#344054">Enable notifications to receive church announcements, sermons, events and important updates.</p>
        <div style="display:flex;gap:10px;flex-wrap:wrap">
          <button type="button" data-wsa-enable style="background:#d7a83d;color:#17243b;border:0;border-radius:8px;padding:11px 16px;font-weight:700;cursor:pointer">Enable notifications</button>
          <button type="button" data-wsa-disable style="background:#e9edf2;color:#17243b;border:1px solid #cbd5e1;border-radius:8px;padding:11px 16px;cursor:pointer">Disable on this device</button>
        </div>
        <p data-wsa-status role="status" aria-live="polite" style="margin:12px 0 0;font-size:.92rem;color:#344054"></p>
      </section>`;
  }
  async function init() {
    const host = document.getElementById('dash-loaded-content');
    if (!host || document.getElementById(CARD_ID)) return;
    const client = window.supabaseClient;
    if (!client || !window.WSAPush) {
      console.error('WSA notification activation unavailable: shared Supabase client or WSAPush helper missing.');
      return;
    }

    const sessionResult = await client.auth.getSession();
    if (!sessionResult.data || !sessionResult.data.session) return;

    const welcome = host.querySelector('.dash-welcome');
    const wrapper = document.createElement('div');
    wrapper.innerHTML = cardMarkup();
    const card = wrapper.firstElementChild;
    if (welcome) welcome.insertAdjacentElement('afterend', card);
    else host.prepend(card);

    const status = card.querySelector('[data-wsa-status]');
    const enable = card.querySelector('[data-wsa-enable]');
    const disable = card.querySelector('[data-wsa-disable]');
    const say = text => { status.textContent = text; };

    if (!('serviceWorker' in navigator) || !('PushManager' in window) || !('Notification' in window)) {
      say('This browser does not support push notifications. Please use an updated supported browser.');
      enable.disabled = true;
      return;
    }

    function updateStatus() {
      if (Notification.permission === 'granted') {
        say('Notifications are allowed on this device. If this device has not been registered yet, tap Enable notifications.');
      } else if (Notification.permission === 'denied') {
        say('Notifications are blocked by your phone or browser. Change this site’s notification permission in device/browser settings, then return here.');
      } else {
        say('Notifications are not enabled yet. Tap Enable notifications and choose Allow when your phone asks.');
      }
    }
    updateStatus();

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