/* data.js — ALL the content lives here. Edit this file, not the code.

   The whole app is generated from FRAMES: a frame is an English sentence
   pattern with one slot, and each slot fills that slot. 30 frames x ~5 slots
   is ~140 sentences he can say at home — but more importantly he meets each
   pattern five times, so he learns the pattern and can then build sentences
   nobody ever taught him.

   Tokens in {curly braces} are replaced from PROFILE, so the sentences use the
   real names of the real people in this house. Change them in the parent panel
   (long-press the faint dot on the home screen) or right here.

   Fields on a frame:
     id     unique, and never reuse one — progress is stored against it
     pack   which pack it belongs to (see PACKS)
     en     the English, with {x} where the slot goes
     he     the Hebrew, with … where the slot goes
     sit    a Hebrew SITUATION, with {he} replaced by the slot's Hebrew.
            Used by "מה אומרים?" — write it as something that happens to him,
            not as a translation of the sentence.
     traps  decoy word tiles. Pick the mistakes a HEBREW speaker actually makes:
            "close the light", "there is to me a test", "I am go".
            A trap that already appears in the sentence is dropped
            automatically, so it is safe to list a word that only clashes with
            some of the slots.
     slots  [{ en, he }] — en goes into {x}, he goes into … and into {he}.
            Add `sit:` to a slot when the situation needs a different form of
            the word than the sentence does ("לה" in the sentence but "היא"
            in the situation).
*/

const PROFILE = {
  name:    'יהונתן',
  friend:  'Raz',
  sister1: 'Abigail',
  sister2: 'Eliya',
  book:    'Harry Potter'
};

const PACKS = [
  { id: 'home',     he: 'בבית',        icon: '🏠', start: true },
  { id: 'friends',  he: 'חברים',       icon: '🛴', start: true },
  { id: 'school',   he: 'בית ספר',     icon: '🎒' },
  { id: 'food',     he: 'אוכל',        icon: '🍕' },
  { id: 'out',      he: 'יוצאים',      icon: '🚗' },
  { id: 'siblings', he: 'אחים ואחיות', icon: '😤' }
];

const FRAMES = [

  /* ============================ בבית ============================ */

  { id: 'going-to', pack: 'home',
    en: "I'm going to {x}", he: 'אני הולך …',
    sit: 'אתה יוצא מהסלון ורוצה להגיד לאמא שאתה הולך {he}',
    traps: ['am', 'go', 'goes', 'the'],
    slots: [
      { en: "{friend}'s house", he: 'לרז' },
      { en: 'my room',          he: 'לחדר שלי' },
      { en: 'bed',              he: 'לישון' },
      { en: 'the shower',       he: 'להתקלח' },
      { en: 'the kitchen',      he: 'למטבח' }
    ] },

  { id: 'seen-my', pack: 'home',
    en: 'Has anyone seen my {x}?', he: 'מישהו ראה את … שלי?',
    sit: 'אתה מחפש את {he} שלך בכל הבית ולא מוצא',
    traps: ['have', 'did', 'saw', 'someone'],
    slots: [
      { en: 'phone',        he: 'הטלפון' },
      { en: 'charger',      he: 'המטען' },
      { en: 'shoes',        he: 'הנעליים' },
      { en: 'water bottle', he: 'בקבוק המים' },
      { en: 'homework',     he: 'שיעורי הבית' }
    ] },

  { id: 'cant-find', pack: 'home',
    en: "I can't find my {x}", he: 'אני לא מוצא את … שלי',
    sit: 'חיפשת את {he} שלך חמש דקות ואתה מוותר',
    traps: ['not', 'no', 'finding', 'am'],
    slots: [
      { en: 'other sock', he: 'הגרב השנייה' },
      { en: 'keys',       he: 'המפתחות' },
      { en: 'notebook',   he: 'המחברת' },
      { en: 'headphones', he: 'האוזניות' },
      { en: 'jacket',     he: 'המעיל' }
    ] },

  { id: 'can-i-have', pack: 'home',
    en: 'Can I have {x}, please?', he: 'אפשר לקבל …, בבקשה?',
    sit: 'אתה רוצה לבקש {he} בנימוס',
    traps: ['may', 'get', 'to', 'do'],
    slots: [
      { en: 'some water',        he: 'קצת מים' },
      { en: 'another one',       he: 'עוד אחד' },
      { en: 'the remote',        he: 'את השלט' },
      { en: 'five more minutes', he: 'עוד חמש דקות' },
      { en: 'a snack',           he: 'חטיף' }
    ] },

  { id: 'im-feeling', pack: 'home',
    en: "I'm {x}", he: 'אני …',
    sit: 'אתה מרגיש {he} ורוצה שידעו',
    traps: ['am', 'have', 'feel', 'very'],
    slots: [
      { en: 'hungry',   he: 'רעב' },
      { en: 'tired',    he: 'עייף' },
      { en: 'bored',    he: 'משועמם' },
      { en: 'freezing', he: 'קופא מקור' },
      { en: 'thirsty',  he: 'צמא' }
    ] },

  { id: 'wait-second', pack: 'home',
    en: "Wait a second, I'm {x}", he: 'רגע, אני …',
    sit: 'קוראים לך לארוחה אבל אתה {he}',
    traps: ['one', 'minute', 'am', 'the'],
    slots: [
      { en: 'coming',          he: 'בא' },
      { en: 'almost done',     he: 'כמעט מסיים' },
      { en: 'in the bathroom', he: 'בשירותים' },
      { en: 'on the phone',    he: 'בטלפון' },
      { en: 'busy',            he: 'עסוק' }
    ] },

  /* "close the light" is the classic Hebrew-speaker mistake, so `close` and
     `open` are trap tiles in exactly the sentence where they are tempting. */
  { id: 'turn-off', pack: 'home',
    en: 'Can you turn off the {x}?', he: 'אפשר לכבות את ה…?',
    sit: 'אתה רוצה שמישהו יכבה את ה{he}',
    traps: ['close', 'open', 'on', 'do'],
    slots: [
      { en: 'light',           he: 'אור' },
      { en: 'TV',              he: 'טלוויזיה' },
      { en: 'music',           he: 'מוזיקה' },
      { en: 'air conditioner', he: 'מזגן' },
      { en: 'fan',             he: 'מאוורר' }
    ] },

  { id: 'i-forgot', pack: 'home',
    en: 'I forgot to {x}', he: 'שכחתי …',
    sit: 'אתה כבר במיטה ונזכר ששכחת {he}',
    traps: ['forget', 'forgetting', 'for', 'that'],
    slots: [
      { en: 'brush my teeth', he: 'לצחצח שיניים' },
      { en: 'take my bag',    he: 'לקחת את התיק' },
      { en: 'turn it off',    he: 'לכבות את זה' },
      { en: 'call {friend}',  he: 'להתקשר לרז' },
      { en: 'do my homework', he: 'לעשות שיעורים' }
    ] },

  { id: 'going-to-read', pack: 'home',
    en: "I'm going to read {x} in my room", he: 'אני הולך לקרוא … בחדר שלי',
    sit: 'אתה לוקח {he} והולך לחדר',
    traps: ['read', 'reading', 'at', 'on'],
    slots: [
      { en: '{book}',       he: 'את הארי פוטר' },
      { en: 'my book',      he: 'את הספר שלי' },
      { en: 'a comic',      he: 'את הקומיקס' },
      { en: 'this chapter', he: 'את הפרק הזה' }
    ] },

  /* ============================ חברים ============================ */

  { id: 'can-i-go', pack: 'friends',
    en: 'Can I go to {x}?', he: 'אפשר ללכת ל…?',
    sit: 'אתה מבקש רשות ללכת ל{he}',
    traps: ['may', 'going', 'at', 'in'],
    slots: [
      { en: "{friend}'s house", he: 'רז' },
      { en: 'the park',         he: 'פארק' },
      { en: 'the pool',         he: 'בריכה' },
      { en: 'the mall',         he: 'קניון' },
      { en: 'the game',         he: 'משחק' }
    ] },

  { id: 'do-you-want', pack: 'friends',
    en: 'Do you want to {x} with me?', he: 'אתה רוצה … איתי?',
    sit: 'אתה מזמין את רז {he} איתך',
    traps: ['are', 'does', 'will', 'my'],
    slots: [
      { en: 'play',          he: 'לשחק' },
      { en: 'come',          he: 'לבוא' },
      { en: 'ride bikes',    he: 'לרכוב על אופניים' },
      { en: 'watch a movie', he: 'לראות סרט' },
      { en: 'play football', he: 'לשחק כדורגל' }
    ] },

  { id: 'lets', pack: 'friends',
    en: "Let's {x}!", he: 'בוא …!',
    sit: 'משעמם לכם ואתה מציע ש{he}',
    traps: ['we', 'come', 'us', 'to'],
    slots: [
      { en: 'go outside',     he: 'נצא החוצה' },
      { en: 'play a game',    he: 'נשחק משחק' },
      { en: 'start again',    he: 'נתחיל מהתחלה' },
      { en: 'go to the park', he: 'נלך לפארק' },
      { en: 'do it together', he: 'נעשה את זה ביחד' }
    ] },

  { id: 'im-at', pack: 'friends',
    en: "I'm at {x}", he: 'אני …',
    sit: 'אמא מתקשרת לשאול איפה אתה — אתה {he}',
    traps: ['in', 'on', 'to', 'the'],
    slots: [
      { en: "{friend}'s house", he: 'אצל רז' },
      { en: 'home',             he: 'בבית' },
      { en: 'the park',         he: 'בפארק' },
      { en: 'school',           he: 'בבית הספר' },
      { en: "my grandma's",     he: 'אצל סבתא' }
    ] },

  { id: 'be-there', pack: 'friends',
    en: "I'll be there in {x}", he: 'אני אהיה שם בעוד …',
    sit: 'רז מחכה לך ואתה מגיע בעוד {he}',
    traps: ['will', 'am', 'after', 'be'],
    slots: [
      { en: 'five minutes', he: 'חמש דקות' },
      { en: 'ten minutes',  he: 'עשר דקות' },
      { en: 'a second',     he: 'שנייה' },
      { en: 'half an hour', he: 'חצי שעה' }
    ] },

  /* ============================ בית ספר ============================ */

  /* Hebrew "יש לי" turns into "there is to me" in a beginner's mouth, so
     `there is` and `to me` are tiles he has to learn NOT to reach for. */
  { id: 'i-have', pack: 'school',
    en: 'I have a {x} tomorrow', he: 'יש לי … מחר',
    sit: 'אתה מספר בארוחת ערב שיש לך {he} מחר',
    traps: ['there is', 'is', 'got', 'to me'],
    slots: [
      { en: 'test',         he: 'מבחן' },
      { en: 'math test',    he: 'מבחן במתמטיקה' },
      { en: 'trip',         he: 'טיול' },
      { en: 'game',         he: 'משחק' },
      { en: 'presentation', he: 'מצגת' }
    ] },

  { id: 'i-finished', pack: 'school',
    en: 'I finished my {x}', he: 'סיימתי את …',
    sit: 'סיימת את {he} ואתה מודיע',
    traps: ['finish', 'ended', 'am', 'the'],
    slots: [
      { en: 'homework', he: 'שיעורי הבית' },
      { en: 'book',     he: 'הספר' },
      { en: 'project',  he: 'הפרויקט' },
      { en: 'dinner',   he: 'הארוחה' },
      { en: 'test',     he: 'המבחן' }
    ] },

  { id: 'dont-understand', pack: 'school',
    en: "I don't understand this {x}", he: 'אני לא מבין את …',
    sit: 'אתה תקוע על {he} ומבקש עזרה',
    traps: ['not', 'no', 'am', "doesn't"],
    slots: [
      { en: 'word',     he: 'המילה הזאת' },
      { en: 'question', he: 'השאלה הזאת' },
      { en: 'sentence', he: 'המשפט הזה' },
      { en: 'exercise', he: 'התרגיל הזה' },
      { en: 'game',     he: 'המשחק הזה' }
    ] },

  { id: 'what-does-mean', pack: 'school',
    en: 'What does "{x}" mean?', he: 'מה זה אומר "…"?',
    sit: 'ראית את המילה {he} באנגלית ואין לך מושג מה זה',
    traps: ['is', 'means', 'do', 'it'],
    slots: [
      { en: 'brave',  he: 'brave' },
      { en: 'weird',  he: 'weird' },
      { en: 'enough', he: 'enough' },
      { en: 'borrow', he: 'borrow' }
    ] },

  { id: 'i-need', pack: 'school',
    en: 'I need {x}', he: 'אני צריך …',
    sit: 'אתה צריך {he} כדי להמשיך',
    traps: ['am', 'have', 'need to', 'the'],
    slots: [
      { en: 'help',       he: 'עזרה' },
      { en: 'a pencil',   he: 'עיפרון' },
      { en: 'more time',  he: 'עוד זמן' },
      { en: 'a break',    he: 'הפסקה' },
      { en: 'your phone', he: 'את הטלפון שלך' }
    ] },

  /* ============================ אוכל ============================ */

  { id: 'whats-for', pack: 'food',
    en: "What's for {x}?", he: 'מה יש ל…?',
    sit: 'אתה נכנס למטבח ורעב — מה יש ל{he}?',
    traps: ['there is', 'is', 'eat', 'the'],
    slots: [
      { en: 'dinner',    he: 'ארוחת ערב' },
      { en: 'lunch',     he: 'צהריים' },
      { en: 'breakfast', he: 'בוקר' },
      { en: 'dessert',   he: 'קינוח' }
    ] },

  { id: 'dont-like', pack: 'food',
    en: "I don't like {x}", he: 'אני לא אוהב …',
    sit: 'שמו לך בצלחת {he}',
    traps: ['not', 'no', 'likes', 'am'],
    slots: [
      { en: 'tomatoes',   he: 'עגבניות' },
      { en: 'spicy food', he: 'אוכל חריף' },
      { en: 'soup',       he: 'מרק' },
      { en: 'onions',     he: 'בצל' },
      { en: 'fish',       he: 'דגים' }
    ] },

  { id: 'it-tastes', pack: 'food',
    en: 'It tastes {x}', he: 'הטעם של זה …',
    sit: 'טעמת את האוכל וזה {he}',
    traps: ['is', 'taste', 'so', 'the'],
    slots: [
      { en: 'great',       he: 'מעולה' },
      { en: 'really good', he: 'ממש טוב' },
      { en: 'weird',       he: 'מוזר' },
      { en: 'too spicy',   he: 'חריף מדי' },
      { en: 'amazing',     he: 'מדהים' }
    ] },

  { id: 'can-i-leave', pack: 'food',
    en: 'Can I {x} now?', he: 'אפשר … עכשיו?',
    sit: 'סיימת לאכול ואתה רוצה {he}',
    traps: ['may', 'do', 'to', 'am'],
    slots: [
      { en: 'leave the table', he: 'לקום מהשולחן' },
      { en: 'go play',         he: 'ללכת לשחק' },
      { en: 'have dessert',    he: 'לקבל קינוח' },
      { en: 'watch something', he: 'לראות משהו' }
    ] },

  /* ============================ יוצאים ============================ */

  { id: 'when-are-we', pack: 'out',
    en: 'When are we {x}?', he: 'מתי אנחנו …?',
    sit: 'כולם מתארגנים ואתה רוצה לדעת מתי {he}',
    traps: ['do', 'we are', 'will', 'go'],
    slots: [
      { en: 'leaving',     he: 'יוצאים' },
      { en: 'coming back', he: 'חוזרים' },
      { en: 'eating',      he: 'אוכלים' },
      { en: 'going home',  he: 'הולכים הביתה' }
    ] },

  { id: 'how-long', pack: 'out',
    en: 'How long until we {x}?', he: 'עוד כמה זמן עד ש…?',
    sit: 'אתם באוטו כבר המון זמן, עוד כמה זמן עד ש{he}?',
    traps: ['much', 'time', 'are', 'to'],
    slots: [
      { en: 'get there', he: 'נגיע' },
      { en: 'leave',     he: 'יוצאים' },
      { en: 'eat',       he: 'אוכלים' },
      { en: 'come back', he: 'חוזרים' }
    ] },

  { id: 'are-we-going', pack: 'out',
    en: 'Are we going to the {x}?', he: 'אנחנו הולכים ל…?',
    sit: 'שמעת שאולי נוסעים ל{he} ואתה בודק',
    traps: ['do', 'we are', 'is', 'go'],
    slots: [
      { en: 'beach',  he: 'ים' },
      { en: 'park',   he: 'פארק' },
      { en: 'mall',   he: 'קניון' },
      { en: 'pool',   he: 'בריכה' },
      { en: 'movies', he: 'קולנוע' }
    ] },

  { id: 'how-much', pack: 'out',
    en: 'How much is {x}?', he: 'כמה עולה …?',
    sit: 'אתה בקיוסק ורוצה לדעת כמה עולה {he}',
    traps: ['many', 'cost', 'costs', 'are'],
    slots: [
      { en: 'this',          he: 'זה' },
      { en: 'the ice cream', he: 'הגלידה' },
      { en: 'this game',     he: 'המשחק הזה' },
      { en: 'that one',      he: 'ההוא' }
    ] },

  /* ======================= אחים ואחיות ======================= */

  { id: 'took-my', pack: 'siblings',
    en: '{x} took my phone!', he: '… לקחה לי את הטלפון!',
    sit: '{he} לקחה לך את הטלפון ואתה צועק לאמא',
    traps: ['take', 'taked', 'takes', 'the'],
    slots: [
      { en: '{sister1}', he: 'אביגיל' },
      { en: '{sister2}', he: 'אליה' },
      { en: 'She',       he: 'היא' }
    ] },

  { id: 'tell-stop', pack: 'siblings',
    en: 'Tell {x} to stop!', he: 'תגידו … להפסיק!',
    sit: '{he} מעצבנת אותך כבר עשר דקות',
    traps: ['say', 'stop', 'that', 'she'],
    slots: [
      { en: '{sister1}', he: 'לאביגיל', sit: 'אביגיל' },
      { en: '{sister2}', he: 'לאליה',   sit: 'אליה' },
      { en: 'her',       he: 'לה',      sit: 'היא' }
    ] },

  { id: 'leave-me', pack: 'siblings',
    en: "Leave me alone, I'm {x}", he: 'תעזבו אותי, אני …',
    sit: 'נכנסים לך לחדר בזמן שאתה {he}',
    traps: ['am', 'me', 'my', 'the'],
    slots: [
      { en: 'reading',           he: 'קורא' },
      { en: 'busy',              he: 'עסוק' },
      { en: 'doing my homework', he: 'עושה שיעורים' },
      { en: 'playing',           he: 'משחק' },
      { en: 'trying to sleep',   he: 'מנסה לישון' }
    ] },

  { id: 'my-turn', pack: 'siblings',
    en: "It's my turn to {x}", he: 'תורי …',
    sit: 'התור שלך {he} והיא לא מוותרת',
    traps: ['is', 'mine', 'turn', 'the'],
    slots: [
      { en: 'play',           he: 'לשחק' },
      { en: 'choose',         he: 'לבחור' },
      { en: 'sit in front',   he: 'לשבת מקדימה' },
      { en: 'use the tablet', he: 'להשתמש בטאבלט' }
    ] }
];

/* ---------------------------------------------------------------- */

/* מסלול הגביעים — the trophy road.
   Trophies are never spent, only accumulated, so every reward here is
   unlocked simply by passing its number and nothing has to be stored.
   `pack` rewards open a new set of sentences, which is what keeps new
   content arriving as he plays. */
const ROAD = [
  { at: 0,    type: 'char', id: 'zap' },
  { at: 40,   type: 'char', id: 'ninja' },
  { at: 90,   type: 'pack', id: 'school' },
  { at: 160,  type: 'char', id: 'fox' },
  { at: 240,  type: 'pack', id: 'food' },
  { at: 340,  type: 'char', id: 'robo' },
  { at: 460,  type: 'pack', id: 'out' },
  { at: 600,  type: 'char', id: 'wizard' },
  { at: 760,  type: 'pack', id: 'siblings' },
  { at: 950,  type: 'char', id: 'dragon' },
  { at: 1200, type: 'char', id: 'alien' },
  { at: 1500, type: 'char', id: 'phantom' }
];

/* Our own characters — our own names and colours, drawn from an emoji on a
   gradient badge, so there is nothing to license and nothing to download. */
const CHARS = [
  { id: 'zap',     emoji: '⚡', name: 'Zap',     he: 'זאפ',   color: '#ffc02e', rarity: 0 },
  { id: 'ninja',   emoji: '🥷', name: 'Shadow',  he: 'שאדו',  color: '#5b6bff', rarity: 1 },
  { id: 'fox',     emoji: '🦊', name: 'Rusty',   he: 'ראסטי', color: '#ff8a3d', rarity: 1 },
  { id: 'robo',    emoji: '🤖', name: 'Bolt',    he: 'בולט',  color: '#31e1ff', rarity: 2 },
  { id: 'wizard',  emoji: '🧙', name: 'Merlin',  he: 'מרלין', color: '#a05bff', rarity: 2 },
  { id: 'dragon',  emoji: '🐉', name: 'Ember',   he: 'אמבר',  color: '#ff5c72', rarity: 3 },
  { id: 'alien',   emoji: '👽', name: 'Nova',    he: 'נובה',  color: '#2fd07a', rarity: 3 },
  { id: 'phantom', emoji: '👻', name: 'Phantom', he: 'פנטום', color: '#c9c4ff', rarity: 4 }
];

const RARITY = ['רגיל', 'נדיר', 'אפי', 'מיתי', 'אגדי'];

const RANKS = [
  { at: 0,    he: 'מתחיל',  icon: '🌱' },
  { at: 150,  he: 'ברונזה', icon: '🥉' },
  { at: 350,  he: 'כסף',    icon: '🥈' },
  { at: 600,  he: 'זהב',    icon: '🥇' },
  { at: 950,  he: 'יהלום',  icon: '💎' },
  { at: 1400, he: 'אלוף',   icon: '👑' }
];

/* Trophies per answer. A clean build is worth more than one that needed
   hints, and saying it out loud is worth the most — that is the whole point
   of the app. */
const PAY = {
  build: 3, buildHinted: 1,
  pick: 2,
  say: 4,
  mission: 5,
  acc85: 6, acc60: 3
};
