/* speech.js — listening to him say the sentence, and deciding generously.

   The whole app exists to get him talking, so the grader is deliberately
   forgiving. A ten-year-old Israeli saying "Has anyone seen my charger?" will
   not come back from the recogniser word-perfect, and a false rejection is the
   fastest way to lose him. Anything close enough that a person would have
   understood him counts. */

const Speech = (function () {
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;

  /* The recogniser writes out contractions inconsistently — sometimes "I'm",
     sometimes "I am", sometimes "im" with no apostrophe at all. Apostrophes are
     stripped FIRST and the table is keyed on what is left, so all three spellings
     land on the same words and the difference stops mattering. */
  const EXPAND = {
    im: 'i am', its: 'it is', thats: 'that is', whats: 'what is',
    lets: 'let us', dont: 'do not', doesnt: 'does not',
    cant: 'can not', cannot: 'can not', wont: 'will not',
    ive: 'i have', hes: 'he is', shes: 'she is', theres: 'there is',
    isnt: 'is not', arent: 'are not', didnt: 'did not',
    youre: 'you are', theyre: 'they are'
  };

  /* Words the recogniser swaps for near-identical sounding ones. Treating
     these as the same word costs nothing — none of them is the point of any
     sentence in the app — and it removes most of the false rejections. */
  const SAME = [
    ['to', 'two', 'too'], ['for', 'four'], ['there', 'their'],
    ['our', 'are'], ['no', 'know'], ['can', 'khan'], ['a', 'uh'],
    ['raz', 'ras', 'roz', 'russ', 'rise']
  ];

  const canon = {};
  SAME.forEach(group => group.forEach(w => canon[w] = group[0]));

  function norm(text) {
    const words = String(text || '').toLowerCase()
      .replace(/[^a-z' ]/g, ' ').replace(/'/g, '')
      .split(/\s+/).filter(Boolean);
    const out = [];
    words.forEach(w => {
      const e = EXPAND[w];
      (e ? e.split(' ') : [w]).forEach(x => out.push(canon[x] || x));
    });
    return out;
  }

  /* How much of the target he actually produced, counting each word once.
     Extra words he added are ignored — a kid who says "um I'm going to Raz's
     house now" said the sentence. */
  function match(heard, target) {
    const want = norm(target);
    const got = norm(heard);
    if (!want.length) return 0;
    const bag = got.slice();
    let hit = 0;
    want.forEach(w => {
      const i = bag.indexOf(w);
      if (i >= 0) { hit++; bag.splice(i, 1); }
    });
    return hit / want.length;
  }

  const PASS = 0.8;

  /* Grades against every alternative the recogniser offered, not just its
     first guess — the right one is often second. */
  function grade(alternatives, target) {
    let best = 0, bestText = '';
    (alternatives || []).forEach(a => {
      const sc = match(a, target);
      if (sc > best) { best = sc; bestText = a; }
    });
    return { ok: best >= PASS, score: best, heard: bestText || (alternatives || [])[0] || '' };
  }

  /* One attempt. `onDone` gets ({ ok, score, heard }) on a result, or null if
     nothing was heard at all — the caller shows those two cases differently. */
  function listen(target, handlers) {
    if (!SR) { handlers.done(null); return { stop() {} }; }
    let r;
    try { r = new SR(); } catch (e) { handlers.done(null); return { stop() {} }; }

    let settled = false;
    r.lang = 'en-US';
    r.interimResults = false;
    r.maxAlternatives = 5;

    r.onresult = ev => {
      if (settled) return;
      settled = true;
      const alts = [];
      for (let i = 0; i < ev.results[0].length; i++) {
        alts.push(ev.results[0][i].transcript.trim());
      }
      handlers.done(grade(alts, target));
    };
    r.onerror = () => { if (!settled) { settled = true; handlers.done(null); } };
    r.onend = () => { if (!settled) { settled = true; handlers.done(null); } };

    try { r.start(); } catch (e) { if (!settled) { settled = true; handlers.done(null); } }
    if (handlers.start) handlers.start();
    return { stop() { try { r.stop(); } catch (e) {} } };
  }

  return { available: !!SR, listen, grade, match, norm, PASS };
})();

window.__speech = Speech;
