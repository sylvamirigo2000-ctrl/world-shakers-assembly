/* WSA member notification invitation and profile control — Stage 4 correction. */
(function(){
  function esc(s){return String(s||'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));}
  function makeCard(){
    const card=document.createElement('section'); card.id='wsa-member-push-card';
    card.style.cssText='margin:18px 0;padding:20px;border:1px solid #e6c56b;border-radius:14px;background:#fffaf0;color:#17243b;';
    card.innerHTML='<h2 style="margin:0 0 8px;font-size:1.15rem">🔔 Stay connected with World Shakers Assembly</h2><p style="margin:0 0 14px;line-height:1.5">Enable notifications to receive church announcements, sermons, events and important updates.</p><div style="display:flex;gap:10px;flex-wrap:wrap"><button type="button" id="wsa-push-enable" style="background:#d7a83d;color:#17243b;border:0;border-radius:8px;padding:11px 16px;font-weight:700;cursor:pointer">Enable notifications</button><button type="button" id="wsa-push-disable" style="background:#eee;border:0;border-radius:8px;padding:11px 16px;cursor:pointer">Disable notifications</button></div><p id="wsa-push-status" role="status" style="margin:12px 0 0;font-size:.9rem"></p>';
    return card;
  }
  async function init(){
    if(!window.supabaseClient || !window.WSAPush) return;
    const host=document.getElementById('dash-loaded-content')||document.querySelector('.dash-content')||document.querySelector('main');
    if(!host || document.getElementById('wsa-member-push-card')) return;
    const card=makeCard();
    const welcome=host.querySelector('.dash-welcome');
    if(welcome && welcome.parentNode) welcome.insertAdjacentElement('afterend',card); else host.prepend(card);
    const status=card.querySelector('#wsa-push-status');
    const enable=card.querySelector('#wsa-push-enable');
    const disable=card.querySelector('#wsa-push-disable');
    function say(t){status.textContent=t;}
    if(!('serviceWorker' in navigator)||!('PushManager' in window)){
      say('This browser does not support web push. Use an updated browser and install WSA on your phone.');
      enable.disabled=true; return;
    }
    if(Notification.permission==='granted') say('Notifications are allowed on this device. You can register this device below if needed.');
    else if(Notification.permission==='denied') say('Notifications are blocked in your browser settings. Allow them for this site in your phone settings, then return here.');
    else say('Notifications are not enabled on this device yet. Tap Enable notifications and allow the permission request.');
    enable.addEventListener('click',async()=>{enable.disabled=true;say('Registering this device…');try{await window.WSAPush.register(window.supabaseClient);say('This device is now registered for WSA notifications.');}catch(e){say(e.message||'Could not enable notifications.');}finally{enable.disabled=false;}});
    disable.addEventListener('click',async()=>{disable.disabled=true;try{await window.WSAPush.disable(window.supabaseClient);say('Notifications have been disabled on this device.');}catch(e){say(e.message||'Could not disable notifications.');}finally{disable.disabled=false;}});
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init);else init();
})();
