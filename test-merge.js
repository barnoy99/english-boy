/* test-merge.js — the cross-device merge rules, run with `node test-merge.js`.

   The merge is the one part of this app that cannot be checked by playing it:
   every rule is about a SECOND device, and a mistake shows up as progress or a
   preference quietly vanishing rather than as anything breaking. This exact
   class of bug has already shipped twice here. */

const fs = require('fs');
const path = require('path');

const SRC = ['data.js', 'avatar.js', 'engine.js']
  .map(f => fs.readFileSync(path.join(__dirname, f), 'utf8')).join('\n');

/* The suite runs inside one millisecond, so the engine's Date.now() would
   stamp every device identically and "changed later" would be untestable.
   Each device gets a controllable clock; tick() makes time explicit where it
   is the thing under test. */
let clock = 1756000000000;
const tick = ms => { clock += (ms || 1000); };
class FakeDate extends Date {
  constructor(...a) { if (a.length) super(...a); else super(clock); }
  static now() { return clock; }
}

function device(seed) {
  const store = seed ? { englishBoy_state: JSON.stringify(seed) } : {};
  const win = {};
  new Function('window', 'localStorage', 'Date', SRC)(win, {
    getItem: k => (k in store ? store[k] : null),
    setItem: (k, v) => { store[k] = v; }
  }, FakeDate);
  return win.__engine;
}

const copy = e => JSON.parse(JSON.stringify(e.state));

let failures = 0;
function check(name, got, want) {
  const ok = JSON.stringify(got) === JSON.stringify(want);
  if (!ok) failures++;
  console.log((ok ? '  ok   ' : '  FAIL ') + name +
              (ok ? '' : '\n         got ' + JSON.stringify(got) +
                         ', wanted ' + JSON.stringify(want)));
}

/* ---------------------------------------------------------------- */
console.log('\nhis avatar follows him between devices');

{
  const tablet = device(null);
  tablet.setLook('shirt', '#1273e6');
  tablet.setLook('hair', '#d9b26a');
  check('changing his look stamps the settings clock',
        tablet.state.settingsAt > 0, true);
  const cloud = copy(tablet);

  tick();
  const phone = device(null);
  /* Booting alone writes a save (it generates the day's mission), which is
     precisely what used to make a new device look "newer" than the real one. */
  phone.mission();
  check('the new phone looks newer by updatedAt',
        phone.state.updatedAt > cloud.updatedAt, true);

  phone.mergeState(cloud);
  check('his shirt came down anyway', phone.look().shirt, '#1273e6');
  check('and his hair', phone.look().hair, '#d9b26a');
}

{
  const a = device(null);
  a.setLook('shirt', '#2fd07a');
  const cloud = copy(a);

  const b = device(null);
  b.mergeState(cloud);
  tick();
  b.setLook('shirt', '#ff5c72');          // he changes it for real, later
  const newer = copy(b);

  a.mergeState(newer);
  check('a genuinely newer change wins', a.look().shirt, '#ff5c72');
  a.mergeState(cloud);                     // the stale copy syncs in late
  check('a stale copy cannot undo it', a.look().shirt, '#ff5c72');
}

{
  const a = device(null);
  a.setLook('cap', true);
  const cloud = copy(a);
  delete cloud.settingsAt;                 // written before the field existed
  const b = device(null);
  b.mergeState(cloud);
  check('a legacy record falls back to updatedAt', b.look().cap, true);
}

/* ---------------------------------------------------------------- */
console.log('\nthe rest of the settings still behave');

{
  const a = device(null);
  a.set('goal', 16);
  a.setProfile('friend', 'Yotam');
  const cloud = copy(a);

  tick();
  const b = device(null);
  b.mission();
  b.mergeState(cloud);
  check('battle length carried', b.state.goal, 16);
  check('the friend carried', b.state.profile.friend, 'Yotam');
  check('and every sentence rebuilt around him',
        b.find('going-to#0').en, "I'm going to Yotam's house");
}

/* ---------------------------------------------------------------- */
console.log('\nnothing he has done can be lost');

{
  const a = device(null);
  a.startBattle();
  let q; while ((q = a.next())) a.answer(q, true, true);
  a.finishBattle();
  const cloud = copy(a);

  const b = device(null);
  b.mergeState(cloud);
  check('trophies carried', b.trophies(), a.trophies());
  check('per-sentence progress carried',
        Object.keys(cloud.seen).every(k => b.state.seen[k] === cloud.seen[k] &&
                                           b.state.box[k] === cloud.box[k]), true);

  b.startBattle();
  while ((q = b.next())) b.answer(q, true, true);
  b.finishBattle();
  const before = b.trophies();
  b.mergeState(cloud);                     // the older copy syncs in again
  check('an older copy cannot lower trophies', b.trophies(), before);
}

/* ---------------------------------------------------------------- */
console.log(failures ? '\n' + failures + ' FAILED\n' : '\nall passed\n');
process.exit(failures ? 1 : 0);
