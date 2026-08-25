# English Boy ⚔️

**▶ https://barnoy99.github.io/english-boy/**

An English **speaking** app for a Hebrew-speaking ten-year-old, built so that the English he practises on a screen is the English you hear at the dinner table that evening.

He already has [Word Missile](../English%20Vocabulary%20Game/README.md) for Hebrew↔English vocabulary. This app does the thing that one doesn't: **whole sentences he would really say in this house**, taught as reusable patterns rather than memorised strings, with a daily push to say three of them out loud to an actual person.

Plain HTML/CSS/JS, no build step, works offline. Built for Chrome on an Android phone, portrait. Deep electric blue on purpose — his sisters' apps are teal and violet, and he wanted his own.

## How it works for him

One tap on **קרב חדש** runs a battle: 12 questions, six or seven minutes, drawn mostly from one or two sentence patterns so the pattern lands. Correct answers pay **trophies**, trophies never get spent, and the **trophy road** hands out characters and new sentence packs as the number climbs. There are no lives and no way to lose.

Underneath the big button are the three games on their own, for when he wants a specific one, and **המשימה של היום**.

| Game | What it drills |
|---|---|
| 🧩 בנה משפט | Hebrew prompt → tap English word tiles into order |
| 💬 מה אומרים? | a Hebrew situation → which of three English sentences fits |
| 🎤 תגיד את זה | say the sentence out loud into the microphone |
| 🎯 המשימה של היום | three sentences to actually use at home today |

**The daily mission is the point of the whole app.** Three sentences on big cards; he taps *אמרתי!* after he has said one for real, and a parent holds the ✓ for a second to confirm it. That is worth more trophies than any question in the app, because it is the only thing here that happened out loud, to a person.

## The content is patterns, not sentences

Everything is generated from `data.js`, which holds **31 frames** — a sentence pattern with one slot — and about five slots each, so **144 sentences**:

| Frame | Slots |
|---|---|
| I'm going to ___ | Raz's house · my room · bed · the shower · the kitchen |
| Has anyone seen my ___? | phone · charger · shoes · water bottle · homework |
| Can I have ___, please? | some water · another one · the remote · five more minutes |
| I have a ___ tomorrow | test · math test · trip · game · presentation |

Meeting the same frame five times is what teaches the pattern, and the pattern is what lets him build sentences nobody taught him. Six packs — בבית, חברים, בית ספר, אוכל, יוצאים, אחים ואחיות — of which two are open from the start and the rest arrive on the trophy road.

**The names are his.** `{friend}`, `{sister1}`, `{sister2}` and `{book}` are filled from a profile in the parent panel — Raz, Abigail, Eliya, Harry Potter by default. Change the friend's name and every sentence that mentions him is rewritten immediately. "I'm going to Raz's house" lands differently than "I'm going to my friend's house."

## He is in it

The home screen is him — a cartoon avatar holding a letter block in each hand, drawn as vector shapes in `avatar.js`. The letters change every time he opens the app. Tapping him opens **העיצוב שלי**, where skin tone, hair colour, shirt colour and a cap are his to set; the choice syncs between his devices like any other preference.

There are six poses. `letters` on the home screen, `cheer` on the battle results, and `think` beside the question while he builds a sentence. `speak`, `trophy` and `wave` are drawn and ready but not yet placed — one line each in `app.js` when a screen wants one.

**No photograph of him is in this repository, and none should ever be.** The avatar was drawn from reference and is shapes and numbers; the repo is public.

## Six decisions worth knowing about

**Nothing advances by itself, and he can hear every sentence as often as he likes.** Once a question is answered the sentence is spoken once and then stays on screen with 🔊 **שוב** and 🐢 **לאט** under it — full speed and half speed — plus the sentence itself, which is tappable. It moves on only when he taps **הבא**. The first version spoke the sentence once and immediately took it away, which is the opposite of practice: repetition is how the phrase ends up in his mouth at dinner, so it is now the easiest thing on the screen to do.

**He taps tiles, he does not type.** Word order is the actual problem for a Hebrew speaker — *יש לי* wants to come out as "there is to me" — and free typing turns a word-order exercise into a spelling punishment. Tiles keep the lesson and drop the tax.

**A wrong tile does nothing.** It shakes and stays in the bank; only a correct tap places a word. He cannot build a wrong sentence, so there is nothing to undo and nothing to be told off about. Wrong taps are counted quietly and decide whether the sentence is marked as known.

**The decoy tiles are the mistakes Hebrew speakers actually make.** `close` sits next to "Can you turn off the light?" because *לסגור את האור* makes "close the light" almost irresistible. `there is` and `to me` sit next to "I have a test tomorrow". Traps are listed per frame in `data.js`, and any trap that already appears in the sentence is dropped automatically.

**Saying it out loud unlocks itself.** A sentence has to be built cleanly three times before the app starts asking him to say it. The grader is deliberately generous — contractions are expanded, homophones are folded together, extra words are ignored, and every alternative the recogniser offers is scored, not just its first guess. A miss never costs anything: three goes and it shows him the answer and moves on. A false rejection on a kid's accent is the fastest way to lose him.

**Trophies are never spent.** That makes the balance simply the lifetime total, which means two devices can always be merged by taking the higher number — no purchase can go missing. Characters and packs unlock by passing a threshold, so nothing about the road has to be stored at all.

## The parent panel

Long-press the faint `·` in the top corner for 0.8s.

- **העולם שלו** — his name, his friend, his sisters, his book; every sentence follows
- **חבילות משפטים** — open a pack early, or close one
- **אורך קרב** — 8, 12 or 16 questions
- **מיקרופון** — the speaking game, on by default
- **שליטה** — per-pattern mastery, weakest first, with how many times each has come up
- **איפוס גביעים** — wipes trophies and characters, keeps everything he has learned
- **איפוס הכל** — wipes everything

## Under the hood

| File | Role |
|---|---|
| `data.js` | All the content: frames, slots, packs, the trophy road, the characters. Edit this, not the code. |
| `avatar.js` | Him, as vector shapes: the parts, the six poses and the colour swatches. `window.__avatar` |
| `engine.js` | DOM-free. Mastery, spaced repetition, question generation, battles, trophies, the mission. `window.__engine` |
| `speech.js` | Microphone capture and the forgiving sentence grader. `window.__speech` |
| `audio.js` | English TTS + WebAudio sound effects. `Voice` |
| `app.js` | Screens, the three game renderers, the trophy road, the parent panel. `window.__app` |
| `sync.js` | Cross-device progress sync. `window.__sync` |

**Spaced repetition** is Leitner boxes 0–5, scheduled in battles rather than days — he might play twice in one evening or skip three days. A hit moves an item up a box and pushes it out 0/1/2/4/8/16 battles; a miss drops it two boxes and brings it back inside the same session. Building, choosing and saying are tracked as three separate skills against the same sentence, because they are three different abilities.

**A battle is mostly one or two patterns.** 60% of the questions come from two frames picked for weakness, the rest from anywhere, and the queue is then rearranged so the same frame never lands twice in a row.

**The app waits for speech to finish** before moving to the next question, with a 4-second backstop in case a speech engine never reports the end. Advancing on a fixed timer cut sentences in half and the next question then talked over what was left.

**Characters are emoji on a gradient disc.** Original names and colours, nothing to license and nothing to download. The format is borrowed; the characters are ours.

**`node test-merge.js`** runs the merge rules over two simulated devices on a controlled clock. Run it after touching `mergeState` — including when adding any new preference, which must go in the settings branch or it will silently not follow him between devices.

**Cross-device sync** shares the Le-Francais-au-Quotidien Firebase project, at `progress/englishBoy` — a sibling of that app's `progress/user1` and of Abigail's `progress/abigailEnglish`. Its rules already open that subtree, so no console change was needed and no app can reach another's data.

localStorage stays the source of truth; Firebase is only a courier. The remote copy is **merged** in, never assigned over the top. Per-item progress goes to whichever device practised that item more; trophies take the maximum; the streak follows the later day; today's mission merges if it is the same day, is replaced if the other device has moved on, and is adopted wholesale if he has already started it elsewhere but not here.

**Settings carry their own timestamp, and this matters.** They used to merge on `updatedAt` — but `updatedAt` moves on every save, including the save that booting triggers when it generates the day's mission, before the pull has landed. A brand new phone therefore always looked "newer" than a tablet a month into use, and the parent's settings and the profile — his friend's name, which a dozen sentences are built from — silently never came down. `settingsAt` moves only when a setting actually changes; a device that has never had one touched has no opinion and accepts the other side.

**Writes are flushed when the app goes away** (`visibilitychange` to hidden, and `pagehide`), because a phone locked the instant a battle ends can be frozen before the debounced write fires — and that battle would then exist on one device only. A failed first pull also used to disable writing for the rest of the session, so losing wifi once meant no sync until a restart; it now retries when the network returns.

**A page served from localhost never syncs**, so a dev build cannot hand him a thousand trophies that the max-wins merge would then make permanent. The parent panel shows 🛠️ when that is why sync is off.

**If the device has no English voice**, a banner says so and the app still works — the sentences are just not spoken.

## Running it

```bash
python -m http.server 8022 --directory "C:\Users\User\Documents\Claude Code\Claude for the Kids\Jonathan\English Boy"
```

A preview config named `english-boy` (port 8022) is registered in `.claude/launch.json`.

The microphone needs a secure context: it works on `localhost` and on the live HTTPS site, but not over plain `http://` on a local network address.

Progress lives in `localStorage` under `englishBoy_state`.

## Deploying

`git push` to `origin/main` — GitHub Pages rebuilds in about a minute. Same-origin files are served network-first, so a deploy reaches him on the next launch rather than the one after. Bump `CACHE_VERSION` in `sw.js` when the file list changes.

## Not built yet

- Story mode: original wizard-school micro-chapters, tap any word for Hebrew, a chapter unlocked per battle
- Letter-tile spelling, aimed only at the words Israeli kids reliably misspell (*because, friend, school, know, write, tomorrow, enough*)
- A two-player card: the parent reads an English line, he answers
