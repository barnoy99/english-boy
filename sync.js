/* sync.js — keeps progress the same on every device he uses.

   Shape of the deal: localStorage is always the source of truth locally and
   the app is fully usable with no network. Firebase is a courier. On start
   (and whenever he comes back to the app) the remote copy is merged in via
   Engine.mergeState — never assigned over the top — and the merged result is
   written back. Every write is debounced, so a battle of 12 answers costs
   one round trip, not twelve.

   If Firebase is unreachable, blocked, or simply not configured, every
   function here quietly does nothing. */

const Sync = (function () {
  /* This database is shared with Le-Francais-au-Quotidien, whose security
     rules open the `progress` subtree and nothing else — so this app lives at
     a sibling key beside its `progress/user1` and Abigail's
     `progress/abigailEnglish`. Separate keys, no collision, and no rules
     change was needed. */
  const SYNC_PATH = 'progress/englishBoy';
  const PUSH_DELAY = 1500;

  let ref = null;
  let ready = false;      // a first successful read happened; safe to write
  let timer = null;
  let onChange = null;
  let status = 'off';     // off | connecting | synced | local

  /* A page served from localhost is a development copy. It must never write to
     the live record — a test run could hand him hundreds of trophies, and because
     merge keeps the HIGHER lifetime total that could not be undone from a
     normal client. Dev builds stay on localStorage; the parent panel says so. */
  const IS_DEV = /^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname);

  function configured() {
    return !IS_DEV
        && typeof FIREBASE_CONFIG !== 'undefined'
        && FIREBASE_CONFIG.apiKey
        && FIREBASE_CONFIG.apiKey.indexOf('YOUR_') !== 0
        && typeof firebase !== 'undefined';
  }

  function init(cb) {
    onChange = cb;
    if (!configured()) { status = 'off'; return false; }
    try {
      if (!firebase.apps.length) firebase.initializeApp(FIREBASE_CONFIG);
      ref = firebase.database().ref(SYNC_PATH);
    } catch (e) { status = 'local'; return false; }

    status = 'connecting';
    Engine.setOnSave(push);
    pull();

    /* Coming back to the app is exactly when another device may have moved
       on. Mid-battle is left alone so nothing shifts under his feet.

       Leaving is just as important: a phone that gets locked the moment a
       battle ends can be frozen before the debounced write has fired, and
       that battle would then only exist on this device. Going hidden flushes
       the pending write immediately. */
    document.addEventListener('visibilitychange', function () {
      if (document.hidden) push(true);
      else if (!Engine.inBattle) pull();
    });
    window.addEventListener('pagehide', function () { push(true); });

    /* A first pull that failed leaves `ready` false, which would silently
       disable writing for the whole session — so a phone that loses wifi in
       the playground would never sync again until it was restarted. Retry
       whenever the network comes back. */
    window.addEventListener('online', function () {
      if (!ready || status === 'local') pull();
    });
    return true;
  }

  function pull() {
    if (!ref) return Promise.resolve(false);
    return ref.once('value').then(function (snap) {
      const remote = snap.val();
      const merged = remote ? Engine.mergeState(remote) : false;
      ready = true;
      status = 'synced';
      push(true);                 // publish the merged result (or seed an empty node)
      if (onChange) onChange(merged);
      return merged;
    }).catch(function () {
      status = 'local';           // offline or blocked — carry on locally
      if (onChange) onChange(false);
      return false;
    });
  }

  function push(now) {
    if (!ref || !ready) return;
    clearTimeout(timer);
    const write = function () {
      try {
        // Firebase rejects undefined; a JSON round trip also drops functions
        ref.set(JSON.parse(JSON.stringify(Engine.state)))
           .then(function () { status = 'synced'; })
           .catch(function () { status = 'local'; });
      } catch (e) { status = 'local'; }
    };
    if (now === true) write(); else timer = setTimeout(write, PUSH_DELAY);
  }

  return {
    init: init, pull: pull, push: push, configured: configured,
    get isDev() { return IS_DEV; },
    get status() { return status; },
    get path() { return SYNC_PATH; }
  };
})();

window.__sync = Sync;
