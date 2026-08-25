/* app.js — everything that touches the DOM. Poke at it via window.__app. */

(function () {
  const $ = id => document.getElementById(id);
  const el = (tag, cls, txt) => {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
    if (txt !== undefined) n.textContent = txt;
    return n;
  };

  let q = null;          // the question on screen
  let plan = null;       // { total, focus }
  let answered = 0;
  let busy = false;      // ignore taps while feedback is playing
  let mode = null;       // null = mixed battle, otherwise the locked game
  const party = [];      // celebrations waiting to be shown

  const TITLES = {
    build: 'סדר את המשפט באנגלית',
    pick:  'מה אומרים במצב הזה?',
    say:   'תגיד את זה בקול'
  };

  /* ---------- screens ---------- */

  function show(id) {
    document.querySelectorAll('.screen').forEach(s => s.classList.remove('active'));
    $('screen-' + id).classList.add('active');
  }

  function sparkle(x, y, n) {
    const box = $('sparkles');
    for (let i = 0; i < (n || 10); i++) {
      const s = el('i', 'spark', ['✨', '⭐', '🏆', '💫'][i % 4]);
      s.style.left = x + 'px';
      s.style.top = y + 'px';
      s.style.setProperty('--dx', (Math.random() * 160 - 80) + 'px');
      s.style.setProperty('--dy', (-Math.random() * 140 - 40) + 'px');
      s.style.animationDelay = (i * 25) + 'ms';
      box.appendChild(s);
      setTimeout(() => s.remove(), 900);
    }
  }

  function sparkleAt(node, n) {
    const r = node.getBoundingClientRect();
    sparkle(r.left + r.width / 2, r.top + r.height / 2, n);
  }

  /* The two letters he holds on the home screen. Picked once per launch, so
     there is something a little different to look at each time he opens it. */
  const AZ = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
  const heldLetters = (function () {
    const a = AZ[Math.floor(Math.random() * 26)];
    let b = a;
    while (b === a) b = AZ[Math.floor(Math.random() * 26)];
    return [a, b];
  })();

  /* Him, drawn. `pose` picks the arms and the expression. */
  function avatarNode(pose, cls) {
    const n = el('div', 'avatar ' + (cls || ''));
    n.innerHTML = Avatar.svg(pose, Engine.look(), { letters: heldLetters });
    return n;
  }

  /* A character is an emoji on a gradient disc — no art to license, nothing
     to download, and it still reads as a roster. */
  function charNode(c, cls) {
    const n = el('div', 'char ' + (cls || 'char-sm'), c.emoji);
    n.style.background = 'radial-gradient(120% 120% at 30% 20%, ' +
      c.color + ', rgba(0,0,0,.45))';
    return n;
  }

  /* ---------- home ---------- */

  function renderHome() {
    const s = Engine.state;
    const t = Engine.trophies();
    $('stat-trophies').textContent = '🏆 ' + t;
    $('stat-streak').textContent = '🔥 ' + s.streak;
    $('hero-hello').textContent = 'קדימה ' + s.profile.name + '!';
    $('cta-sub').textContent = s.goal + ' שאלות';

    const rank = Engine.rank();
    $('rank-icon').textContent = rank.icon;
    $('rank-name').textContent = rank.he;

    /* The bar measures the gap between the last reward and the next one, not
       the whole road — otherwise it barely moves for weeks. */
    const nxt = Engine.nextReward();
    const prev = Engine.road().filter(r => r.open).pop();
    const from = prev ? prev.at : 0;
    const to = nxt ? nxt.at : t;
    const pct = nxt ? Math.max(0, Math.min(1, (t - from) / (to - from))) : 1;
    $('rank-bar').style.width = (pct * 100) + '%';
    $('rank-next').textContent = nxt ? (to - t) + ' 🏆 לפרס הבא' : 'הכול נפתח!';

    /* He is the one on the home screen now — the emoji badge that used to sit
       here is gone, which is what he asked for. The characters he unlocks are
       still chosen and shown on the trophy road, so that reward still lands. */
    const box = $('main-char');
    box.innerHTML = '';
    const me = avatarNode('letters', 'avatar-hero');
    me.onclick = () => { Voice.sfx.pop(); openLook(); };
    box.appendChild(me);

    const ms = Engine.mission();
    const btn = $('btn-mission');
    $('mission-count').textContent = ms.done.length + '/' + ms.ids.length;
    btn.classList.toggle('done', ms.ids.length > 0 && ms.done.length >= ms.ids.length);

    $('mode-say').classList.toggle('off', !Engine.micOk);
    $('no-voice').classList.toggle('hidden', Voice.hasVoice());

    /* A quiet cloud in the corner is the only sign he needs that the tablet
       and the phone are the same save. It appears only once a round trip has
       actually succeeded — never on hope. */
    $('stat-sync').classList.toggle('hidden',
      typeof Sync === 'undefined' || Sync.status !== 'synced');
  }

  /* ---------- a battle ---------- */

  function startBattle(locked) {
    Voice.unlock();
    mode = locked || null;
    plan = Engine.startBattle(locked ? { type: locked } : {});
    answered = 0;
    show('play');
    nextQuestion();
  }

  function renderProgress() {
    const box = $('progress');
    box.innerHTML = '';
    for (let i = 0; i < plan.total; i++) {
      box.appendChild(el('i', i < answered ? 'done' : (i === answered ? 'now' : '')));
    }
    $('play-trophies').textContent = '🏆 ' + Engine.trophies();
  }

  function nextQuestion() {
    q = Engine.next();
    if (!q) return finishBattle();
    busy = false;
    renderProgress();
    $('play-title').textContent = TITLES[q.type] || '';
    $('play-foot').innerHTML = '';
    $('play-body').innerHTML = '';
    if (q.type === 'build') renderBuild();
    else if (q.type === 'pick') renderPick();
    else renderSay();
  }

  function advance() {
    answered++;
    nextQuestion();
  }

  /* What happens once a question is answered. Nothing moves on by itself any
     more: he decides when to go on, and until he does he can hear the sentence
     as many times as he likes, at speed or slowed right down. Repetition is
     the point of the app — the old behaviour spoke the sentence once and took
     it away, which is the opposite of practice. */
  function replayBar(text, note) {
    const foot = $('play-foot');
    foot.innerHTML = '';
    if (note) foot.appendChild(el('div', 'pay', note));

    const again = el('button', 'replay');
    again.appendChild(el('span', null, '🔊'));
    again.appendChild(el('span', null, 'שוב'));
    again.onclick = () => { Voice.sfx.pop(); Voice.speak(text, { rate: 0.85 }); };

    const slow = el('button', 'replay');
    slow.appendChild(el('span', null, '🐢'));
    slow.appendChild(el('span', null, 'לאט'));
    slow.onclick = () => { Voice.sfx.pop(); Voice.speak(text, { rate: 0.5 }); };

    const next = el('button', 'next-btn', 'הבא ➜');
    next.onclick = () => { Voice.stop(); advance(); };

    foot.appendChild(again);
    foot.appendChild(slow);
    foot.appendChild(next);
    return { again, slow, next };
  }

  /* Say it once on arrival, then leave it under his thumb. */
  function speakAndOffer(text, note) {
    Voice.speak(text, { rate: 0.85 });
    return replayBar(text, note);
  }

  /* ---------- game 1: build the sentence ---------- */

  function renderBuild() {
    const body = $('play-body');
    let hints = 0, wrong = 0, placed = 0;

    /* Company while he works it out. Deliberately small — this screen also
       has to hold the prompt, the answer line and the whole tile bank. */
    const withMe = el('div', 'prompt-row');
    withMe.appendChild(avatarNode('think', 'avatar-tiny'));
    withMe.appendChild(el('div', 'prompt', q.he));
    body.appendChild(withMe);

    const line = el('div', 'slot-line');
    const slots = q.answer.map(() => {
      const sl = el('div', 'slot');
      line.appendChild(sl);
      return sl;
    });
    body.appendChild(line);

    const bank = el('div', 'bank');
    const tiles = q.tiles.map(word => {
      const b = el('button', 'tile', word);
      b.dataset.word = word;
      bank.appendChild(b);
      return b;
    });
    body.appendChild(bank);

    const clearHints = () => tiles.forEach(t => t.classList.remove('hint'));

    /* The next tile that is both correct and still in the bank. */
    function nextRight() {
      const want = q.answer[placed];
      return tiles.find(t => !t.classList.contains('used') && t.dataset.word === want);
    }

    function place(tile) {
      tile.classList.add('used');
      clearHints();
      const slot = slots[placed];
      slot.classList.add('filled');
      slot.innerHTML = '';
      slot.appendChild(el('span', 'tile', tile.dataset.word));
      placed++;
      Voice.sfx.pop();
      if (placed >= q.answer.length) done();
    }

    /* Only a correct tap moves a tile. A wrong one shakes and stays where it
       is — he cannot build a wrong sentence, and there is nothing to undo. */
    tiles.forEach(t => {
      t.onclick = () => {
        if (busy) return;
        if (t.dataset.word === q.answer[placed]) { place(t); return; }
        wrong++;
        Voice.sfx.oops();
        t.classList.add('wrong');
        setTimeout(() => t.classList.remove('wrong'), 320);
      };
    });

    function done() {
      busy = true;
      const clean = hints === 0 && wrong <= 1;
      const pay = Engine.answer(q, true, clean);
      line.innerHTML = '';
      const reveal = el('div', 'reveal', q.en);
      line.appendChild(reveal);
      bank.innerHTML = '';
      if (clean) { Voice.sfx.good(); sparkleAt(line, 12); }
      // the sentence itself is a replay button too — the obvious thing to tap
      reveal.classList.add('tappable');
      reveal.onclick = () => { Voice.sfx.pop(); Voice.speak(q.en, { rate: 0.85 }); };
      speakAndOffer(q.en, pay ? '+' + pay + ' 🏆' : '');
    }

    /* The hint ladder: show which word is next, then say the whole sentence,
       then start placing words for him. He can always get out of a question. */
    const hint = el('button', 'hint-btn', '💡 רמז');
    hint.onclick = () => {
      if (busy) return;
      hints++;
      if (hints === 1) {
        const t = nextRight();
        if (t) { clearHints(); t.classList.add('hint'); }
      } else if (hints === 2) {
        Voice.speak(q.en, { rate: 0.7 });
      } else {
        for (let i = 0; i < 2 && placed < q.answer.length; i++) {
          const t = nextRight();
          if (t) place(t);
        }
      }
    };
    $('play-foot').appendChild(hint);
  }

  /* ---------- game 2: what do you say? ---------- */

  function renderPick() {
    const body = $('play-body');
    body.appendChild(el('div', 'prompt sit', q.sit));

    const box = el('div', 'choices');
    const buttons = q.options.map(text => {
      const b = el('button', 'choice', text);
      b.onclick = () => {
        if (busy) return;
        busy = true;
        const ok = text === q.en;
        const pay = Engine.answer(q, ok, ok);
        buttons.forEach(other => {
          if (other.textContent === q.en) other.classList.add('right');
          else if (other === b) other.classList.add('wrong');
          else other.classList.add('dim');
        });
        if (ok) { Voice.sfx.good(); sparkleAt(b, 10); }
        else Voice.sfx.oops();
        buttons.forEach(other => {
          if (other.textContent !== q.en) return;
          other.classList.add('tappable');
          other.onclick = () => { Voice.sfx.pop(); Voice.speak(q.en, { rate: 0.85 }); };
        });
        speakAndOffer(q.en, ok ? (pay ? '+' + pay + ' 🏆' : '') : 'זה מה שאומרים ☝');
      };
      box.appendChild(b);
      return b;
    });
    body.appendChild(box);
  }

  /* ---------- game 3: say it out loud ---------- */

  function renderSay() {
    const body = $('play-body');
    let tries = 0, listening = false, session = null;

    body.appendChild(el('div', 'prompt', q.he));

    const card = el('div', 'mic-card');
    /* The English is blurred until he asks for it, so the first instinct is
       to produce the sentence rather than read it — but asking is free and
       unlimited, because guessing at a pronunciation helps nobody. */
    const en = el('div', 'mic-en veiled', q.en);
    card.appendChild(en);
    const status = el('div', 'mic-status', 'אפשר לשמוע כמה פעמים שרוצים 👂');
    card.appendChild(status);

    const row = el('div', 'mic-row');
    const listen = el('button', 'mic-act mic-listen');
    listen.appendChild(el('span', null, '👂'));
    listen.appendChild(el('span', null, 'שמע'));
    const rec = el('button', 'mic-act mic-rec');
    rec.appendChild(el('span', null, '🎤'));
    rec.appendChild(el('span', null, 'הקלט'));
    row.appendChild(listen);
    row.appendChild(rec);
    card.appendChild(row);
    body.appendChild(card);

    listen.onclick = () => {
      if (listening) return;
      en.classList.remove('veiled');
      Voice.sfx.pop();
      Voice.speak(q.en, { rate: 0.75 });
    };

    function settle(res) {
      listening = false;
      rec.classList.remove('listening');
      listen.disabled = false;
      tries++;

      if (res && res.ok) {
        busy = true;
        en.classList.remove('veiled');
        const pay = Engine.answer(q, true, true);
        status.textContent = '🎉 מעולה!' + (pay ? '  +' + pay + ' 🏆' : '');
        Voice.sfx.win();
        sparkleAt(card, 16);
        replayBar(q.en, pay ? '+' + pay + ' 🏆' : '');
        return;
      }

      Voice.sfx.pop();
      if (!res) status.textContent = 'לא הצלחתי לשמוע 🤷 נסה שוב';
      else status.textContent = 'שמעתי "' + res.heard + '" — שמע שוב ונסה עוד פעם';

      /* Three goes and the app moves on with the answer shown. Nothing here
         is scored against him for trying and missing. */
      if (tries >= 3) {
        busy = true;
        en.classList.remove('veiled');
        Engine.answer(q, false, false);
        status.textContent = 'יופי שניסית! 💪 שמע אותו כמה פעמים';
        speakAndOffer(q.en, '');
      }
    }

    rec.onclick = () => {
      if (listening || busy) return;
      Voice.stop();                     // never record over the synthesiser
      listening = true;
      listen.disabled = true;
      rec.classList.add('listening');
      status.textContent = 'מקשיב…';
      session = Speech.listen(q.en, { done: settle });
    };

    const skip = el('button', 'next-btn', 'דלג ➜');
    skip.onclick = () => {
      if (session) session.stop();
      Voice.stop();
      Engine.answer(q, false, false);
      advance();
    };
    $('play-foot').appendChild(skip);
  }

  /* ---------- end of a battle ---------- */

  function finishBattle() {
    const r = Engine.finishBattle();
    const pct = Math.round(r.accuracy * 100);

    party.length = 0;
    if (r.rankUp) party.push({
      icon: r.rankUp.icon, text: 'דרגה חדשה: ' + r.rankUp.he, note: null
    });
    r.rewards.forEach(rw => {
      if (rw.type === 'char') {
        const c = CHARS.find(x => x.id === rw.id);
        party.push({ icon: c.emoji, text: 'נפתחה דמות חדשה!',
                     note: c.he + ' · ' + RARITY[c.rarity] });
      } else {
        const p = PACKS.find(x => x.id === rw.id);
        party.push({ icon: p.icon, text: 'נפתחה חבילה חדשה!',
                     note: p.he + ' — משפטים חדשים בקרב הבא' });
      }
    });

    const body = $('play-body');
    body.innerHTML = '';
    $('play-title').textContent = 'סוף הקרב';
    $('play-foot').innerHTML = '';

    body.appendChild(avatarNode(r.accuracy >= 0.6 ? 'cheer' : 'think', 'avatar-mid'));

    const card = el('div', 'prompt');
    card.appendChild(el('div', null, r.correct + ' מתוך ' + r.total + ' נכון (' + pct + '%)'));
    card.appendChild(el('div', null, '+' + r.gained + ' 🏆'));
    if (r.bonus) card.appendChild(el('div', null, 'בונוס דיוק: +' + r.bonus + ' 🏆'));
    if (r.newDay) card.appendChild(el('div', null, '🔥 ' + r.streak + ' ימים ברצף'));
    body.appendChild(card);
    Voice.sfx.win();
    sparkleAt(card, 18);

    const b = el('button', 'hint-btn', 'לבית ➜');
    b.onclick = () => { renderHome(); show('home'); drainParty(); };
    $('play-foot').appendChild(b);
  }

  /* ---------- celebrations ---------- */

  function drainParty() {
    if (!party.length) return;
    const item = party.shift();
    $('celebrate-icon').textContent = item.icon;
    $('celebrate-text').textContent = item.text;
    const note = $('celebrate-note');
    note.textContent = item.note || '';
    note.classList.toggle('hidden', !item.note);
    $('celebrate').classList.remove('hidden');
    Voice.sfx.coin();
  }

  /* ---------- the daily mission ---------- */

  function renderMission() {
    const ms = Engine.mission();
    $('mission-trophies').textContent = '🏆 ' + Engine.trophies();
    const body = $('mission-body');
    body.innerHTML = '';

    ms.ids.forEach(id => {
      const item = Engine.find(id);
      if (!item) return;
      const said = ms.said.indexOf(id) >= 0;
      const done = ms.done.indexOf(id) >= 0;

      const card = el('div', 'm-card' + (done ? ' done' : ''));
      card.appendChild(el('div', 'm-he', item.he));
      card.appendChild(el('div', 'm-en', item.en));

      /* This is the card he rehearses from before saying it to a person, so
         both speeds belong here as much as anywhere. */
      const row = el('div', 'm-row');
      const hear = el('button', 'm-listen', '🔊');
      hear.onclick = () => { Voice.unlock(); Voice.speak(item.en, { rate: 0.8 }); };
      row.appendChild(hear);
      const slow = el('button', 'm-listen', '🐢');
      slow.onclick = () => { Voice.unlock(); Voice.speak(item.en, { rate: 0.5 }); };
      row.appendChild(slow);

      const act = el('button', 'm-act' + (done ? ' ok' : said ? ' said' : ''),
                     done ? 'אושר ✓' : said ? 'ממתין לאישור…' : 'אמרתי!');
      act.onclick = () => {
        if (done || said) return;
        Engine.markSaid(id);
        Voice.sfx.pop();
        renderMission();
      };
      row.appendChild(act);

      /* The parent's tick is a long press, so it is not something he can tap
         through on the way past. */
      if (!done) {
        const ok = el('button', 'm-confirm');
        ok.appendChild(el('span', null, '✓'));
        ok.appendChild(el('span', null, 'הורה'));
        let timer = null;
        const start = ev => {
          ev.preventDefault();
          ok.classList.add('arm');
          timer = setTimeout(() => {
            ok.classList.remove('arm');
            const res = Engine.confirm(id);
            if (!res) return;
            Voice.sfx.coin();
            sparkleAt(ok, 14);
            res.rewards.forEach(rw => {
              if (rw.type === 'char') {
                const c = CHARS.find(x => x.id === rw.id);
                party.push({ icon: c.emoji, text: 'נפתחה דמות חדשה!',
                             note: c.he + ' · ' + RARITY[c.rarity] });
              } else {
                const p = PACKS.find(x => x.id === rw.id);
                party.push({ icon: p.icon, text: 'נפתחה חבילה חדשה!', note: p.he });
              }
            });
            renderMission();
            renderHome();
            drainParty();
          }, 800);
        };
        const cancel = () => { clearTimeout(timer); ok.classList.remove('arm'); };
        ok.addEventListener('pointerdown', start);
        ok.addEventListener('pointerup', cancel);
        ok.addEventListener('pointerleave', cancel);
        ok.addEventListener('pointercancel', cancel);
        row.appendChild(ok);
      }

      card.appendChild(row);
      body.appendChild(card);
    });

    if (!ms.ids.length) body.appendChild(el('div', 'banner', 'אין משימה היום'));
  }

  /* ---------- העיצוב שלי ---------- */

  /* Four choices, no economy and nothing to unlock: this is about the avatar
     being HIS, not about another thing to grind for. Every change repaints the
     preview immediately, which is most of the fun. */
  const LOOK_ROWS = [
    { k: 'skin',  he: 'צבע עור' },
    { k: 'hair',  he: 'צבע שיער' },
    { k: 'shirt', he: 'חולצה' }
  ];

  function renderLook() {
    const look = Engine.look();
    const prev = $('look-preview');
    prev.innerHTML = '';
    prev.appendChild(avatarNode('wave', 'avatar-hero'));

    const box = $('look-controls');
    box.innerHTML = '';
    LOOK_ROWS.forEach(row => {
      box.appendChild(el('h3', 'look-label', row.he));
      const strip = el('div', 'swatches');
      Avatar.OPTIONS[row.k].forEach(colour => {
        const b = el('button', 'swatch' + (look[row.k] === colour ? ' on' : ''));
        b.style.background = colour;
        b.onclick = () => {
          Engine.setLook(row.k, colour);
          Voice.sfx.pop();
          renderLook();
          renderHome();
        };
        strip.appendChild(b);
      });
      box.appendChild(strip);
    });

    box.appendChild(el('h3', 'look-label', 'כובע'));
    const capRow = el('div', 'row-controls');
    [true, false].forEach(v => {
      const b = el('button', 'chip' + (!!look.cap === v ? ' on' : ''), v ? 'עם כובע' : 'בלי כובע');
      b.onclick = () => {
        Engine.setLook('cap', v);
        Voice.sfx.pop();
        renderLook();
        renderHome();
      };
      capRow.appendChild(b);
    });
    box.appendChild(capRow);
  }

  function openLook() { renderLook(); show('look'); }

  /* ---------- the trophy road ---------- */

  function renderRoad() {
    const s = Engine.state;
    const t = Engine.trophies();
    $('road-trophies').textContent = '🏆 ' + t;
    const body = $('road-body');
    body.innerHTML = '';

    const nxt = Engine.nextReward();
    Engine.road().forEach(stop => {
      const row = el('button', 'stop' + (stop.open ? '' : ' locked') +
                     (nxt && nxt.at === stop.at ? ' current' : '') +
                     (stop.char && s.main === stop.char.id ? ' equipped' : ''));

      if (stop.char) row.appendChild(charNode(stop.char, 'char-sm'));
      else row.appendChild(el('div', 'char char-sm', stop.pack.icon));

      const mid = el('div', 'stop-mid');
      mid.appendChild(el('div', 'stop-name',
        stop.char ? stop.char.he : stop.pack.he));
      mid.appendChild(el('div', 'stop-sub', stop.char
        ? RARITY[stop.char.rarity] + (stop.open ? ' · לחיצה כדי לבחור' : '')
        : 'חבילת משפטים'));
      row.appendChild(mid);
      row.appendChild(el('div', 'stop-at', stop.open ? '✓' : stop.at + ' 🏆'));

      row.onclick = () => {
        if (!stop.char || !stop.open) return;
        Engine.setMain(stop.char.id);
        Voice.sfx.pop();
        renderRoad();
        renderHome();
      };
      body.appendChild(row);
    });
  }

  /* ---------- parent panel ---------- */

  const PROFILE_FIELDS = [
    { k: 'name',    he: 'השם שלו' },
    { k: 'friend',  he: 'חבר טוב' },
    { k: 'sister1', he: 'אחות' },
    { k: 'sister2', he: 'אחות' },
    { k: 'book',    he: 'ספר אהוב' }
  ];

  function openParent() {
    const s = Engine.state;
    $('parent-voice').textContent = Voice.hasVoice()
      ? '🔊 קול: ' + Voice.voiceName()
      : '🔇 אין קול אנגלי מותקן במכשיר';

    const syncText = {
      synced: '☁️ מסונכרן בין המכשירים',
      connecting: '☁️ מתחבר…',
      local: '📴 ללא חיבור — נשמר במכשיר הזה בלבד',
      off: (typeof Sync !== 'undefined' && Sync.isDev)
             ? '🛠️ גרסת פיתוח — לא מסונכרן'
             : '📴 סנכרון כבוי — נשמר במכשיר הזה בלבד'
    };
    $('parent-sync').textContent =
      typeof Sync !== 'undefined' ? (syncText[Sync.status] || Sync.status) : syncText.off;

    /* Editing a name here rewrites every sentence that mentions it, which is
       the whole reason the app feels like it is about him. */
    const prof = $('parent-profile'); prof.innerHTML = '';
    PROFILE_FIELDS.forEach(f => {
      const row = el('div', 'profile-row');
      row.appendChild(el('label', null, f.he));
      const input = el('input');
      input.value = s.profile[f.k] || '';
      input.onchange = () => { Engine.setProfile(f.k, input.value); renderHome(); };
      row.appendChild(input);
      prof.appendChild(row);
    });

    const packs = $('parent-packs'); packs.innerHTML = '';
    PACKS.forEach(p => {
      const on = Engine.packOpen(p.id);
      const b = el('button', 'chip' + (on ? ' on' : ''), p.icon + ' ' + p.he);
      b.onclick = () => { Engine.setPack(p.id, !on); openParent(); renderHome(); };
      packs.appendChild(b);
    });

    const goal = $('parent-goal'); goal.innerHTML = '';
    [8, 12, 16].forEach(n => {
      const b = el('button', 'chip' + (s.goal === n ? ' on' : ''), n + ' שאלות');
      b.onclick = () => { Engine.set('goal', n); openParent(); renderHome(); };
      goal.appendChild(b);
    });

    const mic = $('parent-mic'); mic.innerHTML = '';
    [true, false].forEach(v => {
      const b = el('button', 'chip' + (s.mic === v ? ' on' : ''), v ? 'פעיל' : 'כבוי');
      b.onclick = () => { Engine.set('mic', v); openParent(); renderHome(); };
      mic.appendChild(b);
    });
    if (!Speech.available) {
      mic.appendChild(el('span', 'parent-note', 'הדפדפן הזה לא תומך בזיהוי דיבור'));
    }

    const list = $('parent-mastery'); list.innerHTML = '';
    Engine.report().forEach(r => {
      const row = el('div', 'm-row-p');
      const bar = el('span', 'm-bar');
      const fill = el('i');
      fill.style.width = Math.round(r.score * 100) + '%';
      bar.appendChild(fill);
      row.appendChild(bar);
      row.appendChild(el('span', 'en', r.en));
      row.appendChild(el('span', 'n', r.said + '/' + r.of + ' · ' + r.seen));
      list.appendChild(row);
    });

    $('parent').classList.remove('hidden');
  }

  /* ---------- wiring ---------- */

  function longPress(node, ms, fn) {
    let timer = null;
    const start = () => { timer = setTimeout(fn, ms); };
    const cancel = () => clearTimeout(timer);
    node.addEventListener('pointerdown', start);
    node.addEventListener('pointerup', cancel);
    node.addEventListener('pointerleave', cancel);
    node.addEventListener('pointercancel', cancel);
  }

  function boot() {
    Engine.setMic(Speech.available);

    $('btn-battle').onclick = () => startBattle(null);
    $('btn-mission').onclick = () => { Voice.unlock(); renderMission(); show('mission'); };
    $('rank-strip').onclick = () => { renderRoad(); show('road'); };
    document.querySelectorAll('.mode').forEach(b => {
      b.onclick = () => startBattle(b.dataset.mode);
    });

    document.querySelectorAll('[data-back]').forEach(b => {
      b.onclick = () => { Voice.stop(); renderHome(); show('home'); drainParty(); };
    });

    $('celebrate-ok').onclick = () => {
      $('celebrate').classList.add('hidden');
      renderHome();
      drainParty();
    };

    longPress($('parent-gate'), 800, openParent);
    $('parent-close').onclick = () => { $('parent').classList.add('hidden'); renderHome(); };
    $('parent-trophies').onclick = () => {
      if (!confirm('לאפס את כל הגביעים והדמויות? ההתקדמות בלימוד נשמרת.')) return;
      Engine.resetTrophies(); openParent(); renderHome();
    };
    $('parent-reset').onclick = () => {
      if (!confirm('למחוק הכול ולהתחיל מחדש?')) return;
      Engine.reset(); openParent(); renderHome();
    };

    /* The voice list arrives after the first paint on some browsers, so the
       "no English voice" banner has to be re-checked once it lands. */
    if (window.speechSynthesis) {
      speechSynthesis.addEventListener('voiceschanged', () => {
        Engine.setAudio(Voice.hasVoice());
        renderHome();
      });
    }
    Engine.setAudio(Voice.hasVoice());

    if (typeof Sync !== 'undefined') {
      Sync.init(function () { renderHome(); });
    }

    renderHome();
  }

  document.addEventListener('DOMContentLoaded', boot);

  window.__app = {
    startBattle, renderHome, renderMission, renderRoad, openParent,
    get q() { return q; },
    get plan() { return plan; }
  };
})();
