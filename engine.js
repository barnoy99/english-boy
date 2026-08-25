/* engine.js — content selection, mastery tracking and progression.
   Knows nothing about the DOM. Inspect it live via window.__engine. */

const Engine = (function () {
  const KEY = 'englishBoy_state';

  /* A sentence is tracked on three separate skills, because they are three
     different abilities: putting the words in order, recognising the sentence
     that fits a situation, and actually saying it out loud. */
  const SKILLS = { build: 'b', pick: 'p', say: 'k' };

  /* Leitner box -> how many battles until the item comes back. */
  const INTERVALS = [0, 1, 2, 4, 8, 16];
  const SOLID_BOX = 3;          // three clean builds unlocks "say it"

  let s = null;
  let battle = null;
  let audioOk = true;           // set by the app once the voice list has loaded
  let micOk = false;            // set by the app if SpeechRecognition exists

  /* ---------- state ---------- */

  function fresh() {
    return {
      profile: Object.assign({}, PROFILE),
      mastery: {},    // itemKey -> 0..1
      box: {},        // itemKey -> Leitner box 0..5
      seen: {},       // itemKey -> times asked
      due: {},        // itemKey -> battle number it becomes due again
      battle: 0,      // battles finished; the clock the Leitner boxes run on
      /* Trophies are never spent, only accumulated — so the balance is simply
         the lifetime total, and two devices can always be merged by taking
         the higher number. */
      earned: 0,
      trophyEpoch: 0, // bumped by a deliberate reset, so a reset beats max-wins
      main: 'zap',    // the character on the home screen
      look: null,     // his avatar: { skin, hair, shirt, cap }. null = the default
      packsOn: [],    // packs a parent opened early
      packsOff: [],   // packs a parent closed
      streak: 0,
      lastDay: null,
      mission: null,  // { day, ids:[sid], said:[sid], done:[sid] }
      mic: true,
      goal: 12,       // questions per battle
      /* Settings and the profile are the parent's, so the most recently
         CHANGED copy should win. `updatedAt` cannot answer that: every answer
         he gives bumps it, and merely opening the app on a new device bumps it
         too (creating the day's mission saves) — which made a fresh install
         look newer than the tablet that had been in use for a month, and the
         friend's name never came down. This moves only when a setting does. */
      settingsAt: 0
    };
  }

  function load() {
    try {
      const raw = localStorage.getItem(KEY);
      s = raw ? JSON.parse(raw) : fresh();
    } catch (e) { s = fresh(); }

    const base = fresh();
    Object.keys(base).forEach(k => { if (s[k] === undefined) s[k] = base[k]; });
    s.profile = Object.assign({}, PROFILE, s.profile || {});

    // drop anything that points at content no longer in data.js
    const live = new Set(all().map(x => x.sid));
    ['mastery', 'box', 'seen', 'due'].forEach(m => {
      Object.keys(s[m]).forEach(k => {
        const sid = k.slice(2);
        if (!live.has(sid)) delete s[m][k];
      });
    });
    if (!CHARS.find(c => c.id === s.main)) s.main = 'zap';
    s.packsOn = (s.packsOn || []).filter(id => PACKS.find(p => p.id === id));
    s.packsOff = (s.packsOff || []).filter(id => PACKS.find(p => p.id === id));
    return s;
  }

  let onSave = null;

  function save() {
    s.updatedAt = Date.now();
    try { localStorage.setItem(KEY, JSON.stringify(s)); } catch (e) {}
    if (onSave) onSave();
  }

  function reset() { s = fresh(); save(); return s; }

  /* ---------- the sentences ---------- */

  /* {curly} tokens are filled from the profile, so every sentence in the app
     names the actual people in this house. */
  function fill(str) {
    return String(str).replace(/\{(\w+)\}/g, (m, k) =>
      s && s.profile && s.profile[k] !== undefined ? s.profile[k] : m);
  }

  /* Tiles ignore punctuation — otherwise the tile carrying the question mark
     gives away which word goes last. The full punctuated sentence is what
     gets shown and spoken once he is right. */
  function tokens(en) {
    return en.replace(/["?!.,]/g, '').split(/\s+/).filter(Boolean);
  }

  const sid = (frame, i) => frame.id + '#' + i;

  function build(frame, i) {
    const slot = frame.slots[i];
    const en = fill(frame.en.replace('{x}', slot.en));
    return {
      sid: sid(frame, i),
      frame: frame,
      pack: frame.pack,
      en: en,
      he: frame.he.replace('…', slot.he),
      sit: fill(frame.sit.replace('{he}', slot.sit || slot.he)),
      answer: tokens(en)
    };
  }

  /* Every sentence in data.js, open or not. Rebuilt on demand so a change to
     the profile in the parent panel shows up immediately. */
  function all() {
    const out = [];
    FRAMES.forEach(f => f.slots.forEach((_, i) => out.push(build(f, i))));
    return out;
  }

  /* A pack opens on the trophy road, unless a parent has forced it either
     way. `packsOff` wins over `packsOn` so that turning something off is
     always reliable. */
  function packOpen(id) {
    if (s.packsOff.indexOf(id) >= 0) return false;
    if (s.packsOn.indexOf(id) >= 0) return true;
    const p = PACKS.find(x => x.id === id);
    if (p && p.start) return true;
    const r = ROAD.find(x => x.type === 'pack' && x.id === id);
    return r ? trophies() >= r.at : false;
  }

  function openPacks() { return PACKS.filter(p => packOpen(p.id)); }
  function sentences() { return all().filter(x => packOpen(x.pack)); }
  function find(id) { return all().find(x => x.sid === id) || null; }

  /* ---------- scoring ---------- */

  const key = (skill, id) => SKILLS[skill] + ':' + id;

  function m(k) { return s.mastery[k] || 0; }
  function box(k) { return s.box[k] || 0; }

  function record(k, correct) {
    const cur = m(k);
    s.mastery[k] = correct
      ? Math.min(1, cur + 0.25 * (1 - cur) + 0.06)
      : Math.max(0, cur - 0.30);
    s.seen[k] = (s.seen[k] || 0) + 1;

    const b = box(k);
    const nb = correct ? Math.min(5, b + 1) : Math.max(0, b - 2);
    s.box[k] = nb;
    // a miss is due again inside this same battle; a hit waits out its box
    s.due[k] = s.battle + (correct ? INTERVALS[nb] : 0);
    save();
  }

  /* How well he owns a sentence overall — building it counts double, because
     that is the skill the other two rest on. */
  function score(id) {
    return (2 * m(key('build', id)) + m(key('pick', id)) + m(key('say', id))) / 4;
  }

  function canSay(id) { return box(key('build', id)) >= SOLID_BOX; }

  /* ---------- picking ---------- */

  function weightedPick(list) {
    const total = list.reduce((a, x) => a + x.w, 0);
    if (total <= 0) return list[Math.floor(Math.random() * list.length)];
    let r = Math.random() * total;
    for (const x of list) { r -= x.w; if (r <= 0) return x; }
    return list[list.length - 1];
  }

  function shuffle(a) {
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }

  /* Favours what is due, what is weak, and what he has never seen. Items that
     are not due yet are damped rather than banned, so a short session always
     has something to ask. */
  function weight(id) {
    const k = key('build', id);
    let w = 1 + 4 * (1 - score(id));
    if (!s.seen[k]) w += 4;
    if ((s.due[k] || 0) <= s.battle) w += 3; else w *= 0.25;
    return w;
  }

  /* Pick n distinct sentences from a pool, weakest-first but random. */
  function pickSome(pool, n, taken) {
    const out = [];
    const left = pool.filter(x => !taken.has(x.sid));
    while (out.length < n && left.length) {
      const cand = left.map(x => ({ x: x, w: weight(x.sid) }));
      const got = weightedPick(cand).x;
      out.push(got);
      taken.add(got.sid);
      left.splice(left.indexOf(got), 1);
    }
    return out;
  }

  /* ---------- questions ---------- */

  /* Decoy tiles are the mistakes a Hebrew speaker actually makes. Any trap
     that already appears in this sentence is dropped — otherwise the same
     word would sit on the board twice and neither tile would be wrong. */
  function traps(item) {
    const joined = ' ' + item.answer.join(' ').toLowerCase() + ' ';
    const usable = (item.frame.traps || [])
      .filter(t => joined.indexOf(' ' + t.toLowerCase() + ' ') < 0);
    const n = item.answer.length <= 3 ? 2 : 3;
    return shuffle(usable.slice()).slice(0, n);
  }

  function buildQ(item) {
    return {
      type: 'build',
      sid: item.sid,
      key: key('build', item.sid),
      en: item.en,
      he: item.he,
      answer: item.answer.slice(),
      tiles: shuffle(item.answer.concat(traps(item)))
    };
  }

  /* Three real sentences, one of which fits the situation. The wrong two come
     from OTHER frames, so the thing he has to tell apart is the pattern —
     which is what the situation is really testing. */
  function pickQ(item) {
    const pool = sentences().filter(x => x.frame.id !== item.frame.id);
    const seenFrames = new Set();
    const others = [];
    shuffle(pool);
    for (const cand of pool) {
      if (seenFrames.has(cand.frame.id)) continue;
      seenFrames.add(cand.frame.id);
      // prefer a distractor from the same pack — same world, different thing to say
      if (cand.pack === item.pack) others.unshift(cand); else others.push(cand);
      if (others.length > 12) break;
    }
    const wrong = others.slice(0, 2);
    if (wrong.length < 2) return buildQ(item);
    return {
      type: 'pick',
      sid: item.sid,
      key: key('pick', item.sid),
      en: item.en,
      he: item.he,
      sit: item.sit,
      options: shuffle([item.en, wrong[0].en, wrong[1].en])
    };
  }

  function sayQ(item) {
    return {
      type: 'say',
      sid: item.sid,
      key: key('say', item.sid),
      en: item.en,
      he: item.he
    };
  }

  /* Which game a sentence gets. Everything starts as a build; once the words
     go in the right order three times running it starts asking him to say it
     out loud, which is the whole point of the app. */
  function chooseType(item) {
    const b = box(key('build', item.sid));
    if (b >= SOLID_BOX) {
      const r = Math.random();
      if (micOk && s.mic && r < 0.45) return 'say';
      if (r < 0.8) return 'pick';
      return 'build';
    }
    if (b >= 1 && Math.random() < 0.3) return 'pick';
    return 'build';
  }

  function makeQuestion(item, force) {
    let t = force || chooseType(item);
    if (t === 'say' && !(micOk && s.mic)) t = 'build';
    if (t === 'say') return sayQ(item);
    if (t === 'pick') return pickQ(item);
    return buildQ(item);
  }

  /* ---------- battles ---------- */

  /* Most of a battle comes from one or two frames, on purpose. Five sentences
     off the same pattern in one session is how the pattern sticks — and a
     pattern is what lets him say things nobody taught him. */
  function focusFrames(n) {
    const open = FRAMES.filter(f => packOpen(f.pack));
    const cand = open.map(f => {
      const w = f.slots.reduce((a, _, i) => a + weight(sid(f, i)), 0) / f.slots.length;
      return { x: f, w: w };
    });
    const out = [];
    while (out.length < n && cand.length) {
      const got = weightedPick(cand);
      out.push(got.x.id);
      cand.splice(cand.indexOf(got), 1);
    }
    return out;
  }

  /* opts.type locks the whole battle to one game — that is what the buttons
     under the big one on the home screen do. */
  function startBattle(opts) {
    opts = opts || {};
    let pool = sentences();
    if (opts.type === 'say') {
      const ready = pool.filter(x => canSay(x.sid));
      // before he has mastered anything there is nothing to say out loud yet,
      // so the mode falls back to the strongest sentences he has met
      pool = ready.length >= 4 ? ready
           : pool.filter(x => box(key('build', x.sid)) >= 1);
      if (pool.length < 4) pool = sentences();
    }
    const goal = Math.min(s.goal, pool.length);
    const taken = new Set();

    const focus = focusFrames(2);
    const focusPool = pool.filter(x => focus.indexOf(x.frame.id) >= 0);
    const items = pickSome(focusPool, Math.round(goal * 0.6), taken);
    items.push.apply(items, pickSome(pool, goal - items.length, taken));

    // interleave so the same frame never lands twice in a row
    shuffle(items);
    for (let i = 1; i < items.length; i++) {
      if (items[i].frame.id !== items[i - 1].frame.id) continue;
      const j = items.findIndex((x, k) => k > i &&
        x.frame.id !== items[i - 1].frame.id &&
        (k + 1 >= items.length || items[k + 1].frame.id !== items[i].frame.id));
      if (j > 0) { const t = items[i]; items[i] = items[j]; items[j] = t; }
    }

    battle = { items: items, i: 0, correct: 0, total: 0, trophies: 0,
               focus: focus, force: opts.type || null };
    return { total: items.length, focus: focus };
  }

  function next() {
    if (!battle || battle.i >= battle.items.length) return null;
    const q = makeQuestion(battle.items[battle.i], battle.force);
    q.index = battle.i;
    q.of = battle.items.length;
    battle.i++;
    return q;
  }

  /* `clean` is false when he got there with hints or after wrong taps: he
     keeps the question, keeps a trophy, and keeps his mood — but the sentence
     comes back later in the session instead of being marked as known. */
  function answer(q, correct, clean) {
    if (!q) return 0;
    if (clean === undefined) clean = correct;
    record(q.key, correct && clean);

    let pay = 0;
    if (correct) {
      if (q.type === 'build') pay = clean ? PAY.build : PAY.buildHinted;
      else if (q.type === 'pick') pay = PAY.pick;
      else if (q.type === 'say') pay = PAY.say;
    }
    if (battle) {
      battle.total++;
      if (correct) battle.correct++;
      battle.trophies += pay;
    }
    if (pay) { s.earned += pay; save(); }
    return pay;
  }

  function todayKey(d) {
    d = d || new Date();
    return new Date(d.getTime() - d.getTimezoneOffset() * 60000)
      .toISOString().slice(0, 10);
  }

  /* Returns true the first time it is called on a new day, and moves the
     streak on. Called by whichever comes first — a battle or a mission. */
  function touchDay() {
    const today = todayKey();
    if (s.lastDay === today) return false;
    const y = new Date(); y.setDate(y.getDate() - 1);
    s.streak = (s.lastDay === todayKey(y)) ? s.streak + 1 : 1;
    s.lastDay = today;
    return true;
  }

  function finishBattle() {
    const acc = battle && battle.total ? battle.correct / battle.total : 0;
    const before = trophies();

    let bonus = 0;
    if (acc >= 0.85) bonus = PAY.acc85;
    else if (acc >= 0.6) bonus = PAY.acc60;

    s.battle++;
    const newDay = touchDay();
    s.earned += bonus;

    const rewards = roadBetween(before, trophies());
    const rankBefore = rankAt(before), rankNow = rank();
    save();

    const out = {
      gained: (battle ? battle.trophies : 0) + bonus,
      bonus: bonus,
      accuracy: acc,
      correct: battle ? battle.correct : 0,
      total: battle ? battle.total : 0,
      streak: s.streak,
      newDay: newDay,
      rewards: rewards,
      rankUp: rankNow.he !== rankBefore.he ? rankNow : null
    };
    battle = null;
    return out;
  }

  /* ---------- trophies, road and ranks ---------- */

  function trophies() { return Math.max(0, s.earned || 0); }

  function roadBetween(a, b) {
    return ROAD.filter(r => r.at > a && r.at <= b);
  }

  function rankAt(t) {
    let r = RANKS[0];
    RANKS.forEach(x => { if (t >= x.at) r = x; });
    return r;
  }
  function rank() { return rankAt(trophies()); }

  function nextReward() {
    return ROAD.find(r => r.at > trophies()) || null;
  }

  function road() {
    const t = trophies();
    return ROAD.map(r => Object.assign({}, r, {
      open: t >= r.at,
      char: r.type === 'char' ? CHARS.find(c => c.id === r.id) : null,
      pack: r.type === 'pack' ? PACKS.find(p => p.id === r.id) : null
    }));
  }

  function charOpen(id) {
    const r = ROAD.find(x => x.type === 'char' && x.id === id);
    return r ? trophies() >= r.at : false;
  }

  function setMain(id) {
    if (charOpen(id)) { s.main = id; touchSettings(); save(); }
  }

  /* How his avatar looks. A preference like any other, so it rides the
     settings timestamp and follows him between devices. */
  function setLook(k, v) {
    s.look = Object.assign({}, Avatar.DEFAULT, s.look || {});
    s.look[k] = v;
    touchSettings();
    save();
  }
  function look() { return Object.assign({}, Avatar.DEFAULT, s.look || {}); }

  function resetTrophies() {
    s.trophyEpoch = (s.trophyEpoch || 0) + 1;
    s.earned = 0;
    s.main = 'zap';
    save();
  }

  /* ---------- the daily mission ---------- */

  /* Three sentences to actually say to a human being today. They are picked
     from what he is already practising — a mission he cannot say yet is a
     mission he will skip. */
  function pickMission(n) {
    const pool = sentences();
    const known = pool.filter(x => box(key('build', x.sid)) >= 1);
    const from = known.length >= n ? known : pool;
    const out = [];
    const frames = new Set();
    shuffle(from.slice()).forEach(x => {
      if (out.length >= n || frames.has(x.frame.id)) return;
      frames.add(x.frame.id);
      out.push(x.sid);
    });
    return out;
  }

  function mission() {
    const today = todayKey();
    if (!s.mission || s.mission.day !== today) {
      s.mission = { day: today, ids: pickMission(3), said: [], done: [] };
      save();
    }
    // a sentence can vanish if a pack is closed or data.js changes
    s.mission.ids = s.mission.ids.filter(id => find(id));
    return s.mission;
  }

  function markSaid(id) {
    const ms = mission();
    if (ms.ids.indexOf(id) >= 0 && ms.said.indexOf(id) < 0) { ms.said.push(id); save(); }
  }

  /* The parent's tick. Worth more than any question in the app, because this
     is the only thing here that happened out loud, to a person. */
  function confirm(id) {
    const ms = mission();
    if (ms.ids.indexOf(id) < 0 || ms.done.indexOf(id) >= 0) return null;
    const before = trophies();
    ms.done.push(id);
    if (ms.said.indexOf(id) < 0) ms.said.push(id);
    s.earned += PAY.mission;
    record(key('say', id), true);
    const newDay = touchDay();
    save();
    return { gained: PAY.mission, rewards: roadBetween(before, trophies()), newDay: newDay };
  }

  /* ---------- cross-device merge ---------- */

  /* Called by sync.js with the copy from another device. Every field has a
     rule that cannot lose work:
       per-item progress : whichever device practised that item more
       earned            : the higher lifetime total (it only ever grows)
       packs on/off      : union, with `off` winning a conflict
       streak            : whichever device has the later day
       today's mission   : the later day, or the union if it is the same day
       settings          : whichever device was touched more recently */
  function mergeState(r) {
    if (!r || typeof r !== 'object') return false;

    const keys = new Set(Object.keys(s.seen || {}).concat(Object.keys(r.seen || {})));
    keys.forEach(k => {
      const mine = (s.seen || {})[k] || 0;
      const theirs = (r.seen || {})[k] || 0;
      if (theirs <= mine) return;
      // take that item's whole record together, so the four fields stay coherent
      s.seen[k] = theirs;
      if (r.mastery && r.mastery[k] !== undefined) s.mastery[k] = r.mastery[k];
      if (r.box && r.box[k] !== undefined) s.box[k] = r.box[k];
      if (r.due && r.due[k] !== undefined) s.due[k] = r.due[k];
    });

    const union = (a, b) => Array.from(new Set((a || []).concat(b || [])));
    s.battle = Math.max(s.battle || 0, r.battle || 0);

    /* Trophies: a newer reset epoch replaces the total outright. Otherwise the
       higher lifetime total wins, because neither device may lose a trophy. */
    const mine = s.trophyEpoch || 0, theirs = r.trophyEpoch || 0;
    if (theirs > mine) { s.trophyEpoch = theirs; s.earned = r.earned || 0; }
    else if (theirs === mine) { s.earned = Math.max(s.earned || 0, r.earned || 0); }

    s.packsOn = union(s.packsOn, r.packsOn);
    s.packsOff = union(s.packsOff, r.packsOff);

    if (r.lastDay && (!s.lastDay || r.lastDay > s.lastDay)) {
      s.lastDay = r.lastDay; s.streak = r.streak || 0;
    } else if (r.lastDay && r.lastDay === s.lastDay) {
      s.streak = Math.max(s.streak || 0, r.streak || 0);
    }

    if (r.mission && (!s.mission || r.mission.day > s.mission.day)) {
      s.mission = r.mission;
    } else if (r.mission && s.mission && r.mission.day === s.mission.day) {
      /* Opening the app on a second device generates that device's own three
         sentences for today. If he has not started them here, the ones he is
         already part-way through elsewhere are the real mission. */
      if (!s.mission.said.length && !s.mission.done.length && r.mission.ids) {
        s.mission.ids = r.mission.ids.slice();
      }
      s.mission.said = union(s.mission.said, r.mission.said);
      s.mission.done = union(s.mission.done, r.mission.done);
    }

    /* Preferences and the profile belong to the parent, so the copy that was
       most recently CHANGED wins — not the copy most recently saved. A device
       that has never had a setting touched (settingsAt 0) has no opinion and
       always accepts the other one. `updatedAt` is the fallback for a record
       written before this field existed. */
    const theirSettings = r.settingsAt || r.updatedAt || 0;
    const mySettings = s.settingsAt || 0;
    if (theirSettings > mySettings) {
      if (r.mic !== undefined) s.mic = r.mic;
      if (r.goal !== undefined) s.goal = r.goal;
      if (r.profile) s.profile = Object.assign({}, PROFILE, r.profile);
      if (r.main && CHARS.find(c => c.id === r.main)) s.main = r.main;
      if (r.look) s.look = r.look;
      s.settingsAt = theirSettings;
    }
    if (!charOpen(s.main)) s.main = 'zap';
    save();
    return true;
  }

  /* ---------- parent panel ---------- */

  /* One row per frame, weakest first: how well he owns the pattern and how
     many times it has come up. */
  function report() {
    return FRAMES.filter(f => packOpen(f.pack)).map(f => {
      const ids = f.slots.map((_, i) => sid(f, i));
      const sc = ids.reduce((a, id) => a + score(id), 0) / ids.length;
      const seen = ids.reduce((a, id) =>
        a + Object.keys(SKILLS).reduce((b, sk) => b + (s.seen[key(sk, id)] || 0), 0), 0);
      const said = ids.filter(id => canSay(id)).length;
      return {
        // the slot marker is for the generator, not for a human reading a list
        id: f.id, pack: f.pack, en: fill(f.en).replace('{x}', '…'), he: f.he,
        score: sc, seen: seen, said: said, of: ids.length
      };
    }).sort((a, b) => a.score - b.score);
  }

  function touchSettings() { s.settingsAt = Date.now(); }

  function setPack(id, on) {
    const rmOn = s.packsOn.indexOf(id), rmOff = s.packsOff.indexOf(id);
    if (rmOn >= 0) s.packsOn.splice(rmOn, 1);
    if (rmOff >= 0) s.packsOff.splice(rmOff, 1);
    const p = PACKS.find(x => x.id === id);
    const roadR = ROAD.find(x => x.type === 'pack' && x.id === id);
    const naturallyOpen = (p && p.start) || (roadR && trophies() >= roadR.at);
    if (on && !naturallyOpen) s.packsOn.push(id);
    if (!on && naturallyOpen) s.packsOff.push(id);
    touchSettings();
    save();
  }

  function setProfile(k, v) {
    v = String(v || '').trim();
    if (!v) return;
    s.profile[k] = v;
    touchSettings();
    save();
  }

  function set(k, v) {
    if (k === 'mic') s.mic = !!v;
    if (k === 'goal') s.goal = Math.max(6, Math.min(20, v | 0));
    touchSettings();
    save();
  }

  load();

  return {
    get state() { return s; },
    SOLID_BOX,
    load, save, reset,
    all, sentences, find, openPacks, packOpen, fill, tokens,
    startBattle, next, answer, finishBattle,
    buildQ, pickQ, sayQ, makeQuestion, chooseType, canSay, score, box, key,
    record, weight,
    trophies, rank, rankAt, road, roadBetween, nextReward, charOpen, setMain,
    resetTrophies,
    mission, markSaid, confirm, todayKey,
    report, setPack, setProfile, set, setLook, look,
    mergeState,
    setOnSave(fn) { onSave = fn; },
    setAudio(on) { audioOk = !!on; },
    setMic(on) { micOk = !!on; },
    get audioOk() { return audioOk; },
    get micOk() { return micOk && s.mic; },
    get inBattle() { return battle !== null; }
  };
})();

window.__engine = Engine;
