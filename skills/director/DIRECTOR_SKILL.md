---
name: stickman-director
description: Direct a 2D stickman film across 5 genres (life story, phenomenon explainer, comedy skit, educational, fantasy) with consistent Visual Bible, scale rules, logic mode (Realistic / Stylized / Fictional), script, storyboard.md and film.json.
---

# Stickman director

Output two files in the film folder: **`storyboard.md`** (human-readable plan) and **`film.json`** (the machine contract). Schema: `<home>/schema/film.schema.json` · spec: `<home>/docs/film-json.md`.

## 1. Settle genre, logic mode & frame

Read `docs/visual-bible/REAL_WORLD_RULES.md`, `docs/visual-bible/VISUAL_BIBLE.md`, and `docs/visual-bible/SCALE_RULES.md` first.
- **Genre (pick the right one, never force everything into an explainer):**
  1. *Life story* (character → goal → conflict → climax → resolution)
  2. *Phenomenon explainer* (question → physical mechanism → sequence → illustration → conclusion; verify facts)
  3. *Comedy skit* (setup → escalation → exaggeration → snap back to logic)
  4. *Educational / knowledge* (concept → diagram/metaphor → concrete example → takeaway)
  5. *Fantasy* (define world rules upfront and keep them consistent across all clips)
- **Logic mode:** **Realistic Logic** (default), **Stylized Exaggeration** (intentional comedic/emotional emphasis that snaps back), or **Fictional Rules** (explicit world rules).
- **Theme:** choose by mood (`sunset`, `paper`, `light`, `dark`, `chalkboard`, `blueprint`, `neon`, `studio`), never reuse one look blindly.

| Setting | Default | Notes |
|---|---|---|
| length | 45-60 s (or user target) | ~2.4 words/s English, ~2.8 words/s Vietnamese |
| format | `16:9` | `9:16` for Shorts/Reels/TikTok, `1:1` / `4:5` for feeds |
| voice | `Hải Đăng` / `Thiện Minh` (`vieneu`) | Vietnamese/bilingual local TTS; `am_michael` for Kokoro |
| music | match tone | `pop`, `calm-piano`, `uplifting`, `corporate`, `lofi`, `playful`, `suspense`, `epic`, `ambient` |

## 2. Shape the story - pick ONE engine

**A. Five-beat retention arc (default for explainers & shorts).**
1. *Hook* (first 2-4 s): a counter-intuitive question, a surprising number, or a visual paradox. Never "In this video…".
2. *Disrupt*: state what people assume, then break it in one sentence.
3. *Reveal*: the hidden mechanism / the real obstacle.
4. *Payoff* (1-2 clips): the core insight with a concrete example or number.
5. *Close*: a punchy takeaway + an open question or a clear CTA.

**B. Problem → Solution → Proof → CTA** (product/launch films). Show the pain physically, introduce the product as the turn, prove with real UI/output/metric from the source, end on access/CTA.

**C. Story arc** (motivational): want → obstacle → attempt fails → insight → transformation → invitation.

**D. Listicle** ("3 ways to…"): hook → item 1 → item 2 → item 3 (strongest last) → recap/CTA. One clip per item.

**E. Tutorial**: outcome first (show the result), then steps with one action per clip, then recap.

## 2b. Mandatory Opening & Ending Title Cards (NO KINO branding)

Every episode MUST have both:
1. **Opening Title Card (2–4 s)** before Scene 01 (`sc.tpl.openingTitleCard(...)` or clean `intro` preset) displaying the Vietnamese episode title and topic-matched backdrop.
2. **Ending Title Card (3–5 s)** after the final story scene (`sc.tpl.endingTitleCard(...)` or clean `outro` preset) displaying the Vietnamese episode title + closing message.

Never add "Stickman Kino" or KINO logos/watermarks into `intro`, `outro`, or scene text. Keep all viewer-facing text, narration, dialogue, and subtitles 100% Vietnamese.

## 3. Write the narration & dialogue (MANDATORY unless silent is requested)

- **Default storytelling mode:** Every episode MUST have Vietnamese narration and/or character dialogue (`storytelling_mode: "narration_and_dialogue"` for comedy/stories, `"narrator"` for explainers, `"dialogue"` for conversations). Only set `"silent"` when explicitly asked.
- **Multi-speaker `dialogue` in `film.json`:** Define `"voice_profiles": { "NARRATOR": "Thiện Minh", "CHAR_A": "Hải Đăng", "CHAR_B": "Adam bựa" }` at root, and use `"dialogue": [{ "speaker": "NARRATOR", "text": "...", "pause": 0.35 }, { "speaker": "CHAR_A", "text": "..." }]` inside clips. Never speak speaker labels aloud.
- Spoken Vietnamese, natural punctuation, short sentences, meaningful pauses (`pause: 0.3–0.5`).
- Budget: **≈ 2.4 words/second** English, **≈ 2.8 words/second** Vietnamese. Target **75–120 s** (minimum 60 s for full story episodes) without padding empty scenes.
- One idea per clip; the clip's VO must make sense with its picture.
- Numbers: write them the way they should be spoken ("two thousand", "forty years") unless you want digits read literally.
- Faithfulness: keep the source's claims, names and numbers; strengthen structure, don't invent facts. Mark illustrations as such on screen.
- Put a **callback** at the end to the hook (same object, same line, same place).

## 4. Direct the pictures & Visual Bible (so Animator never guesses)

Before writing `scenes.js`, define the episode's **Character Sheet** (consistent ID, preset, clothes, `size`), **Environment Sheet**, **Prop Sheet** (relative `size` per `docs/visual-bible/SCALE_RULES.md`), and **Scale Reference** (e.g. adult `size` vs door/house/handheld props).

For every clip write `visual` and specify: **who/what appears**, **exact spatial zone & relative size**, **look/movement direction**, **camera framing**, **action sequence (3 beats)**, **environment/weather**, and **start/end state** for continuity:

- **A visible change every 2-3 s**: a pose change, a prop pop, a camera move, a chart growing, a word highlighting.
- **Concrete metaphors over labels**: a mountain that shrinks, a snowball that grows, a funnel that floods, a wall that crumbles, a thread that links a claim to its source.
- **Physical action**: the figure walks, points, pushes, climbs, throws, sits, celebrates. Never idle for more than ~2 s.
- **One focal point** at a time; screen text ≤ 6 words, max 2 text blocks on screen.
- **Continuity**: end each clip on a pose/object/direction the next clip opens on, or use matching transitions (`exit("wipe-left")` → `enter("wipe-left")`).
- **Semantic colour**: theme accents are slots - `a1` problem/danger/old way, `a2` hero/solution, `a3` reward/evidence. Keep it to these three.
- **Format-aware**: 16:9 → left/centre/right staging, lateral moves, clean third for text. 9:16 → stacked vertically, bigger figure (size 420+), captions low (`captions: "pop"`), action in the middle 60 %.

Catalogue to draw from (run `stickman list props|poses|characters|themes|transitions`): ~190 props (documents, devices, money, charts, nature, transport, science, cinema…), 58 poses, 14 characters (classic, zeke, office, exec, builder, scientist, grad, king, chef, dress, kid, robot, agent…), 8 themes, 15 transitions, environments (city, hills, mountains, road, ocean, room, office, stage, space, night, park), charts (bar, line, pie/donut, counter, stat, progress, gauge, flow, timeline, venn, versus, network, pyramid, cycle, matrix, funnel, table, balance).

## 5. Write the files

`storyboard.md` - one table row per clip:

| Clip | Beat | On screen (3 beats) | VO | SFX / music | Transition out |
|---|---|---|---|---|---|

`film.json` - example:

```json
{
  "$schema": "../../schema/film.schema.json",
  "title": "Why compound interest feels like magic",
  "format": "16:9",
  "theme": "paper",
  "voice": { "provider": "vieneu", "voice": "Hải Đăng", "speed": 1.0 },
  "music": { "style": "calm-piano", "volume": 1 },
  "captions": false,
  "clips": [
    { "id": "intro", "intro": { "style": "logo", "logo": "piggybank", "title": "The [magic] of time", "subtitle": "compound interest in 50 seconds" } },
    { "id": "hook", "label": "Golden hook", "duration": "auto",
      "vo": "Put one hundred dollars away today. In forty years, it could be worth over two thousand.",
      "visual": "Figure drops a coin in a piggy bank; a counter races from $100 to $2,172.",
      "sfx": [{ "at": 0.9, "name": "coin", "volume": 0.5 }] },
    { "id": "outro", "outro": { "style": "cta", "title": "Start [today]", "cta": "Subscribe", "url": "youtube.com/@you" } }
  ]
}
```

- `id`: short, letters first (`hook`, `c2`, `demo-1`). Becomes the scene id in `scenes.js`.
- `duration: "auto"` = VO length + 0.4 s lead + 0.6 s tail (rounded to 0.5 s). Use a number for wordless clips; `tail` to hold an ending; `voSpan: true` when one VO intentionally spans the next clips.
- `sfx[].at` is local seconds inside the clip; names from `stickman list sfx` (pop, whoosh, ding, success, stamp, typewriter, keyboard, coin, page, impact, riser…).

## 6. Optional: AI-video prompt package

After `film.json` exists, `stickman prompts <dir>` writes `prompts.md`: one self-contained text-to-video prompt per clip (style lock, character lock, 3 timed beats, quoted VO, narrator + music continuity, negatives) for Gemini Omni Flash / Veo / Sora / Kling. Give each clip a strong `visual` (and optional `beats: [{ "t": "0-3s", "do": "…" }]`) to make these good.

## Checklist before handing to the animator

- [ ] intro preset (3-4 s, title = hook) and outro preset (CTA) are in `film.json`
- [ ] hook lands in the first 3 s after the intro; last content clip closes with takeaway + question/CTA
- [ ] ≈ 2.4 words/s per clip; total length on target
- [ ] every clip has `visual`, a distinct job, and 3 planned beats
- [ ] no unsupported facts; illustrative numbers flagged
- [ ] format-specific staging decided; theme + accents assigned meanings
- [ ] `film.json` validates (`stickman compose <dir>` fails loudly if not)
