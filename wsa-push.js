/* WSA Stage 4 browser push registration and send helpers. */
(function () {
  const PUBLIC_VAPID_KEY = 'BD89k7DqWx_J2H9vuFf39z1hNS1leq9llQyLl5qNhcyP9sGNfxzMZieBEJlluPMSN1VspFwwL2lKn8dxK8_HNEw';
  function urlBase64ToUint8Array(base64String) {
    const padding = '='.repeat((4 - base64String.length % 4) % 4);
    const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/');
    const raw = atob(base64); return Uint8Array.from([...raw].map(c => c.charCodeAt(0)));
  }
  async function register(supabaseClient) {
    if (!('serviceWorker' in navigator) || !('PushManager' in window)) throw new Error('This browser does not support web push. Update Chrome or use a supported browser.');
    if (PUBLIC_VAPID_KEY.includes('PASTE_')) throw new Error('The VAPID public key has not been configured yet. Follow the Stage 4 README.');
    const permission = await Notification.requestPermission();
    if (permission !== 'granted') throw new Error('Notification permission was not granted on this device.');
    const registration = await navigator.serviceWorker.ready;
    let subscription = await registration.pushManager.getSubscription();
    if (!subscription) subscription = await registration.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: urlBase64ToUint8Array(PUBLIC_VAPID_KEY) });
    const { data: { session } } = await supabaseClient.auth.getSession();
    if (!session) throw new Error('Please sign in before enabling notifications.');
    const json = subscription.toJSON();
    const { error } = await supabaseClient.from('wsa_push_subscriptions').upsert({
      member_id: session.user.id, endpoint: json.endpoint, subscription: json,
      user_agent: navigator.userAgent, updated_at: new Date().toISOString()
    }, { onConflict: 'endpoint' });
    if (error) throw error;
    return subscription;
  }
  async function disable(supabaseClient) {
    const registration = await navigator.serviceWorker.ready;
    const subscription = await registration.pushManager.getSubscription();
    if (!subscription) return;
    const endpoint = subscription.endpoint;
    await subscription.unsubscribe();
    const { error } = await supabaseClient.from('wsa_push_subscriptions').delete().eq('endpoint', endpoint);
    if (error) throw error;
  }
  window.WSAPush = { register, disable };
})();
