/* avatar.js — him, drawn as vector shapes.

   Hand-authored SVG on a 200x210 viewBox: head, shoulders and arms, because
   the hands have to be visible to hold things and the home screen has no room
   for a full figure. Nothing here is an image file — no assets, no licence,
   nothing to download, and it recolours instantly when he changes his look.

   Every part is a function of `look`, so one swatch tap repaints the lot.
   A pose supplies its own arms plus the mouth and eyes that go with it;
   everything else is shared. To add a pose, add an entry to POSES — arms are
   drawn last, over the body, which is what lets a hand reach the chin.

   Inspect it live with window.__avatar.svg('cheer'). */

const Avatar = (function () {

  const DEFAULT = { skin: '#c98d63', hair: '#241a14', shirt: '#ffc02e', cap: false };

  /* Swatches for the picker. First of each is the default. */
  const OPTIONS = {
    skin:  ['#c98d63', '#f0c9a5', '#dda87c', '#a86a41', '#7d4a28', '#5a3418'],
    hair:  ['#241a14', '#3b2415', '#6b4423', '#a9662f', '#d9b26a', '#f2f2f2'],
    shirt: ['#ffc02e', '#1273e6', '#2fd07a', '#ff5c72', '#ffffff', '#0c2043']
  };

  const shade = hex => {
    const n = parseInt(hex.slice(1), 16);
    const f = c => Math.max(0, Math.round(c * 0.8));
    return '#' + [f(n >> 16 & 255), f(n >> 8 & 255), f(n & 255)]
      .map(v => v.toString(16).padStart(2, '0')).join('');
  };

  /* ---------- the parts everything shares ---------- */

  function torso(L) {
    const dark = shade(L.shirt);
    return (
      /* shoulders and chest, running off the bottom of the frame */
      '<path d="M46 210 Q44 156 74 140 Q100 150 126 140 Q156 156 154 210 Z" fill="' + L.shirt + '"/>' +
      /* collar */
      '<path d="M80 138 Q100 156 120 138 Q110 134 100 134 Q90 134 80 138 Z" fill="' + dark + '"/>' +
      /* sleeve hems */
      '<path d="M46 210 Q44 170 58 152 L74 168 Q60 182 60 210 Z" fill="' + dark + '" opacity=".35"/>' +
      '<path d="M154 210 Q156 170 142 152 L126 168 Q140 182 140 210 Z" fill="' + dark + '" opacity=".35"/>'
    );
  }

  function neck(L) {
    return '<path d="M88 108 L112 108 L112 136 Q100 144 88 136 Z" fill="' + shade(L.skin) + '"/>';
  }

  function head(L) {
    return (
      '<circle cx="63" cy="80" r="7.5" fill="' + L.skin + '"/>' +
      '<circle cx="137" cy="80" r="7.5" fill="' + L.skin + '"/>' +
      '<ellipse cx="100" cy="76" rx="37" ry="41" fill="' + L.skin + '"/>'
    );
  }

  /* Tight curls read better as a cluster of circles than as one outline. */
  function hair(L) {
    const curls = [
      [72, 48, 14], [88, 37, 15], [106, 35, 15], [124, 43, 14],
      [134, 57, 12], [64, 62, 12], [138, 68, 11], [80, 30, 12], [116, 30, 12]
    ];
    return '<path d="M62 76 Q58 34 100 30 Q142 34 138 76 Q130 54 100 52 Q70 54 62 76 Z" fill="' + L.hair + '"/>' +
      curls.map(c => '<circle cx="' + c[0] + '" cy="' + c[1] + '" r="' + c[2] + '" fill="' + L.hair + '"/>').join('');
  }

  function cap(L) {
    const dark = shade(L.shirt);
    return (
      // a little hair still shows under a cap, or it reads as a bald head
      '<path d="M62 78 Q60 58 68 50 L132 50 Q140 58 138 78 Q130 62 100 60 Q70 62 62 78 Z" fill="' + L.hair + '"/>' +
      '<path d="M64 56 Q66 24 100 22 Q134 24 136 56 Z" fill="' + L.shirt + '"/>' +
      '<path d="M56 56 Q100 48 144 56 Q146 68 100 66 Q54 68 56 56 Z" fill="' + dark + '"/>' +
      '<circle cx="100" cy="30" r="4" fill="' + dark + '"/>'
    );
  }

  /* ---------- expressions ---------- */

  const EYES = {
    /* pupils sit low and central for a straight-ahead look */
    ahead: [0, 0],
    up:    [0, -2],
    side:  [2.5, -1]
  };

  function face(L, mouth, eyes) {
    const [dx, dy] = EYES[eyes || 'ahead'];
    const brow = shade(L.hair);
    return (
      '<path d="M75 60 Q86 54 97 59" stroke="' + brow + '" stroke-width="2.8" fill="none" stroke-linecap="round"/>' +
      '<path d="M103 59 Q114 54 125 60" stroke="' + brow + '" stroke-width="2.8" fill="none" stroke-linecap="round"/>' +
      '<ellipse cx="85" cy="78" rx="6.5" ry="7.5" fill="#fff"/>' +
      '<ellipse cx="115" cy="78" rx="6.5" ry="7.5" fill="#fff"/>' +
      '<circle cx="' + (85 + dx) + '" cy="' + (79 + dy) + '" r="4.4" fill="#2a1c12"/>' +
      '<circle cx="' + (115 + dx) + '" cy="' + (79 + dy) + '" r="4.4" fill="#2a1c12"/>' +
      '<circle cx="' + (86.6 + dx) + '" cy="' + (77 + dy) + '" r="1.5" fill="#fff"/>' +
      '<circle cx="' + (116.6 + dx) + '" cy="' + (77 + dy) + '" r="1.5" fill="#fff"/>' +
      '<path d="M100 84 q3 5 -2 6" stroke="' + shade(L.skin) + '" stroke-width="2.2" fill="none" stroke-linecap="round"/>' +
      MOUTHS[mouth || 'smile']()
    );
  }

  const MOUTHS = {
    /* the open grin from the photographs — teeth showing */
    smile: () =>
      '<path d="M80 97 Q100 118 120 97 Z" fill="#7a2b2b"/>' +
      '<path d="M82 98 Q100 104 118 98 Z" fill="#fff"/>',
    /* shouting with delight */
    big: () =>
      '<ellipse cx="100" cy="102" rx="17" ry="14" fill="#7a2b2b"/>' +
      '<path d="M85 96 Q100 101 115 96 Z" fill="#fff"/>' +
      '<ellipse cx="100" cy="112" rx="7" ry="4" fill="#c9524f"/>',
    /* pursed, off to one side — the thinking face */
    small: () =>
      '<path d="M91 99 Q100 105 111 99" stroke="#7a2b2b" stroke-width="3" fill="none" stroke-linecap="round"/>',
    /* mid-word */
    oh: () =>
      '<ellipse cx="100" cy="101" rx="9" ry="11" fill="#7a2b2b"/>' +
      '<ellipse cx="100" cy="107" rx="5" ry="3" fill="#c9524f"/>'
  };

  /* ---------- arms ---------- */

  /* Arms are one thick round-capped stroke plus a hand, so a pose is two
     curves and two circles rather than an outline to redraw. */
  function arm(L, d) {
    return '<path d="' + d + '" stroke="' + L.skin + '" stroke-width="15" fill="none" ' +
           'stroke-linecap="round" stroke-linejoin="round"/>';
  }
  function hand(L, x, y, r) {
    return '<circle cx="' + x + '" cy="' + y + '" r="' + (r || 10) + '" fill="' + L.skin + '"/>';
  }

  /* The arm that is not doing anything. Tucked close to the body so it reads
     as an arm rather than as a lump on the shirt. */
  const restLeft  = L => arm(L, 'M64 156 Q54 174 57 194') + hand(L, 57, 196, 8.5);
  const restRight = L => arm(L, 'M136 156 Q146 174 143 194') + hand(L, 143, 196, 8.5);

  /* A letter block for him to hold. */
  function block(x, y, rot, letter) {
    return '<g transform="translate(' + x + ',' + y + ') rotate(' + rot + ')">' +
      '<rect x="-19" y="-19" width="38" height="38" rx="9" fill="#ffffff" stroke="#0e2c5c" stroke-width="2.5"/>' +
      '<rect x="-19" y="8" width="38" height="11" rx="5" fill="#cfe0f7"/>' +
      '<text x="0" y="9" text-anchor="middle" font-size="26" font-weight="800" fill="#0e2c5c" ' +
      'font-family="Baloo 2, Rubik, Arial, sans-serif">' + letter + '</text></g>';
  }

  function trophyProp(x, y) {
    return '<g transform="translate(' + x + ',' + y + ')">' +
      '<path d="M-13 -16 h26 v9 a13 13 0 0 1 -26 0 Z" fill="#ffc02e"/>' +
      '<path d="M-13 -13 h-7 a7 7 0 0 0 7 9 Z" fill="#e0a614"/>' +
      '<path d="M13 -13 h7 a7 7 0 0 1 -7 9 Z" fill="#e0a614"/>' +
      '<rect x="-3" y="-4" width="6" height="10" fill="#e0a614"/>' +
      '<rect x="-10" y="6" width="20" height="5" rx="2" fill="#e0a614"/></g>';
  }

  /* ---------- the poses ---------- */

  const POSES = {

    /* Home. Both hands up, a letter block in each — the picture he asked for. */
    letters: {
      mouth: 'smile', eyes: 'ahead',
      arms: (L, o) => {
        const ls = (o.letters || ['A', 'B']);
        return arm(L, 'M66 158 Q38 148 34 122') + hand(L, 34, 120) +
               arm(L, 'M134 158 Q162 148 166 122') + hand(L, 166, 120) +
               block(34, 108, -10, ls[0]) + block(166, 108, 10, ls[1]);
      }
    },

    /* Won the battle. Straight out of the photograph on the trampoline. */
    cheer: {
      mouth: 'big', eyes: 'ahead',
      arms: L =>
        arm(L, 'M66 158 Q38 126 44 62') + hand(L, 44, 55, 10.5) +
        arm(L, 'M134 158 Q162 126 156 62') + hand(L, 156, 55, 10.5)
    },

    /* Working out a sentence: one hand at the chin, eyes up. */
    think: {
      mouth: 'small', eyes: 'up',
      arms: L =>
        restLeft(L) +
        arm(L, 'M138 158 Q150 134 124 114') + hand(L, 119, 110, 8.5)
    },

    /* Saying it out loud — mid-word, with the sound coming out. */
    speak: {
      mouth: 'oh', eyes: 'ahead',
      arms: L =>
        restLeft(L) +
        arm(L, 'M138 158 Q154 136 136 112') + hand(L, 132, 107, 8.5) +
        '<g fill="none" stroke="#38e1ff" stroke-width="3.5" stroke-linecap="round" opacity=".9">' +
        '<path d="M156 92 q9 8 0 16"/><path d="M167 84 q15 16 0 32"/></g>'
    },

    /* Holding up a reward. */
    trophy: {
      mouth: 'big', eyes: 'ahead',
      arms: L =>
        arm(L, 'M66 158 Q32 112 70 34') + hand(L, 74, 28, 9) +
        arm(L, 'M134 158 Q168 112 130 34') + hand(L, 126, 28, 9) +
        trophyProp(100, 20)
    },

    /* Hello. */
    wave: {
      mouth: 'smile', eyes: 'side',
      arms: L =>
        restLeft(L) +
        arm(L, 'M136 156 Q164 138 158 96') + hand(L, 157, 90, 10)
    }
  };

  /* ---------- assembly ---------- */

  function svg(pose, look, opts) {
    opts = opts || {};
    const L = Object.assign({}, DEFAULT, look || {});
    const P = POSES[pose] || POSES.letters;
    return '<svg viewBox="0 0 200 210" class="av" role="img" aria-hidden="true">' +
      torso(L) + neck(L) + head(L) + (L.cap ? cap(L) : hair(L)) +
      face(L, P.mouth, P.eyes) + P.arms(L, opts) +
      '</svg>';
  }

  return { svg, OPTIONS, DEFAULT, POSES: Object.keys(POSES) };
})();

window.__avatar = Avatar;
