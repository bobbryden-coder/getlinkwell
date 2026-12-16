// The cookie choice, and analytics that only start once someone says yes.
//
// Nothing from PostHog is loaded, stored or sent until the visitor presses "Accept". "Minimal only" keeps just the
// answer itself, so they aren't asked on every page. The footer's "Cookie settings" opens the choice again, and
// changing it to minimal removes what PostHog had stored. We ask again after six months.
//
// Used by every page: <script src="/consent.js" defer></script>, plus <button data-cookie-settings> in the footer.
(function () {
  var KEY = 'lw_cookie_choice';
  var SIX_MONTHS = 182 * 24 * 60 * 60 * 1000;
  var box = null;

  function read() {
    try {
      var c = JSON.parse(localStorage.getItem(KEY) || 'null');
      if (c && (c.choice === 'all' || c.choice === 'minimal') && Date.now() - c.at < SIX_MONTHS) return c.choice;
    } catch (e) { /* private window */ }
    return null;
  }
  function save(choice) {
    try { localStorage.setItem(KEY, JSON.stringify({ choice: choice, at: Date.now() })); } catch (e) { /* asked again next time */ }
  }

  function startAnalytics() {
    if (window.posthog) return;
    !function(t,e){var o,n,p,r;e.__SV||(window.posthog=e,e._i=[],e.init=function(i,s,a){function g(t,e){var o=e.split(".");2==o.length&&(t=t[o[0]],e=o[1]),t[e]=function(){t.push([e].concat(Array.prototype.slice.call(arguments,0)))}}(p=t.createElement("script")).type="text/javascript",p.crossOrigin="anonymous",p.async=!0,p.src=s.api_host.replace(".i.posthog.com","-assets.i.posthog.com")+"/static/array.js",(r=t.getElementsByTagName("script")[0]).parentNode.insertBefore(p,r);var u=e;for(void 0!==a?u=e[a]=[]:a="posthog",u.people=u.people||[],u.toString=function(t){var e="posthog";return"posthog"!==a&&(e+="."+a),t||(e+=" (stub)"),e},u.people.toString=function(){return u.toString(1)+".people (stub)"},o="init capture register register_once unregister identify alias set_config reset opt_in_capturing opt_out_capturing has_opted_in_capturing has_opted_out_capturing get_distinct_id getFeatureFlag isFeatureEnabled onFeatureFlags reloadFeatureFlags group".split(" "),n=0;n<o.length;n++)g(u,o[n]);e._i.push([i,s,a])},e.__SV=1)}(document,window.posthog||[]);
    window.posthog.init('phc_wqnkrLGjU7tLDZTHvrCEJ8PpQQMSNtwtVA3nVVMKJofr', {
      api_host: 'https://eu.i.posthog.com',
      person_profiles: 'identified_only'
    });
  }

  // Everything PostHog keeps in the browser: its cookies (set for linkwellhq.com as a whole) and local storage.
  function clearAnalytics() {
    var mine = /^(ph_|__ph|dmn_chk)/;
    try {
      document.cookie.split(';').forEach(function (c) {
        var name = c.split('=')[0].trim();
        if (!mine.test(name)) return;
        var gone = name + '=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/';
        document.cookie = gone;
        document.cookie = gone + '; domain=.' + location.hostname.split('.').slice(-2).join('.');
      });
      [localStorage, sessionStorage].forEach(function (s) {
        Object.keys(s).forEach(function (k) { if (mine.test(k)) s.removeItem(k); });
      });
    } catch (e) { /* private window */ }
  }

  function choose(choice) {
    var running = !!window.posthog;
    save(choice);
    close();
    if (choice === 'all') { startAnalytics(); return; }
    if (running) { try { window.posthog.opt_out_capturing(); } catch (e) { /* not loaded yet */ } }
    clearAnalytics();
    // Already being measured: reload, so nothing keeps running on this page.
    if (running) location.reload();
  }

  function close() { if (box) { box.remove(); box = null; } }

  function ask(focus) {
    if (box) { box.querySelector('button').focus(); return; }
    if (!document.getElementById('lw-cookie-css')) {
      var css = document.createElement('style');
      css.id = 'lw-cookie-css';
      css.textContent =
        '.lw-cookie{position:fixed;left:20px;bottom:20px;z-index:40;width:400px;max-width:calc(100vw - 40px);background:#fff;color:#101114;border:1px solid #e8eaee;border-radius:14px;box-shadow:0 12px 40px rgba(16,17,20,.14);padding:20px;font-family:Inter,-apple-system,sans-serif;text-align:left}' +
        '.lw-cookie h2{font-size:15.5px;font-weight:700;letter-spacing:-.01em;margin:0 0 6px;line-height:1.4}' +
        '.lw-cookie p{font-size:13.5px;line-height:1.55;color:#5c6370;margin:0 0 14px}' +
        '.lw-cookie a{color:#5352e8;text-decoration:underline}' +
        '.lw-cookie div{display:flex;gap:10px}' +
        // The two answers look the same on purpose: saying no has to be as easy as saying yes.
        '.lw-cookie button{flex:1;font:600 14px Inter,-apple-system,sans-serif;padding:10px 12px;border-radius:10px;border:1px solid #101114;background:#101114;color:#fff;cursor:pointer}' +
        '.lw-cookie button:hover{background:#2a2c33}' +
        '.lw-cookie button:focus-visible{outline:2px solid #5352e8;outline-offset:2px}' +
        '@media (max-width:480px){.lw-cookie{left:12px;right:12px;bottom:12px;width:auto;max-width:none;padding:16px}}';
      document.head.appendChild(css);
    }
    box = document.createElement('section');
    box.className = 'lw-cookie';
    box.setAttribute('aria-label', 'Cookie choice');
    box.innerHTML =
      '<h2>Can we use cookies to see how you use this site?</h2>' +
      '<p>They let us record visits (pages, clicks and scrolling) so we can improve it. What you type is hidden. ' +
      'With minimal, we only remember this choice. <a href="/privacy/#cookies">More about cookies</a></p>' +
      '<div><button type="button" data-choice="all">Accept</button><button type="button" data-choice="minimal">Minimal only</button></div>';
    box.addEventListener('click', function (e) {
      var b = e.target.closest('[data-choice]');
      if (b) choose(b.getAttribute('data-choice'));
    });
    document.body.insertBefore(box, document.body.firstChild);
    if (focus) box.querySelector('button').focus();
  }

  document.addEventListener('click', function (ev) {
    if (!ev.target.closest) return;
    if (ev.target.closest('[data-cookie-settings]')) { ask(true); return; }
    // Named events for the main clicks (autocapture records them too). Only for visitors who accepted.
    var a = window.posthog && ev.target.closest('a[href]');
    if (!a) return;
    if (a.href.indexOf('chromewebstore.google.com') !== -1) {
      window.posthog.capture('add_to_chrome_clicked', { location: a.closest('header,nav') ? 'nav' : 'page' });
    } else if (a.href.indexOf('portal.linkwellhq.com') !== -1) {
      window.posthog.capture('sign_in_clicked');
    } else if (a.hasAttribute('data-demo')) {
      window.posthog.capture('request_demo_clicked');
    }
  });

  var choice = read();
  if (choice === 'all') startAnalytics();
  // Cleared on every page: PostHog writes its cookie back as a page closes, after choose() removed it.
  else if (choice === 'minimal') clearAnalytics();
  else ask(false);
})();
