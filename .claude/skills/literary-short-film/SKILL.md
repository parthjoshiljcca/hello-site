---
name: literary-short-film
description: Make a Parth Joshi literary / poetry short film end to end, the way "Man Ek Marusthal" (મન એક મરુસ્થળ, released 5 Dec 2026) was made — writer's poem + scene notes → screenplay HTML/PDF for the writer to confirm → scene-wise clips → lyric-synced bilingual captions → era/age colour grade in 2.39:1 → house credits → 1080p + 4K masters → teaser, trailer, thumbnails, stickers, SRT and Instagram captions. Use whenever the user brings a new poem/story by Suraj Jani (or any writer) and says "new story", "new film", "screenplay", "credits like Man Ek Marusthal", "teaser", "trailer", "thumbnail" or "caption" for such a film.
---

# Literary short film (house workflow)

Built from the Man Ek Marusthal project (Gujarati musical literary short film,
story & words Suraj Jani, screenplay & direction Parth Joshi). Everything in
this folder is copied from the files that produced the released film; the
`pipeline/reference/` scripts still contain that project's absolute paths and
shot names — read them as worked examples, then adapt.

The user writes in Hinglish / Gujarati-in-Latin script (WhatsApp style) and
usually forwards the writer's notes verbatim. Reply in the same mix the user
used in that message. In the बर्बाद-ए-शहादत brief the writer's forwarded
WhatsApp messages were labelled "BHAI...".

## Folder map

| Path | What it is |
|---|---|
| `credits/house_credits.json` | **Canonical credit sequence** (opening + ending), names, durations, placement. Always start from this. |
| `credits/credit.html` + `render.js` | Animated credit card (gold rules, diamond dots, blur-in letter-spacing). `node render.js '<spec>' outdir` → 24 fps PNG frames. |
| `cards/` | Static 1920×1080 cards: `title3.html` (title + native tagline + English italic tagline), `endquote.html`, `crew.html`, `lit.html`; `base.css` has `.guj`, `.dev` (Hindi), `.en` classes. |
| `captions/cap.html` + `capr.js` | Bilingual lyric caption PNGs (native line white, English italic gold below, auto-shrink to 1760 px). Input JSON: `[{gu_fixed, en}, …]` (use the native-script line in `gu_fixed` for Hindi too). |
| `promo/` | `thumbnail.html` (1280×720, OFFICIAL TRAILER tag + date chip), `story_sticker.html` (Releasing Tomorrow), `ticket_sticker.html` (ADMIT ONE premiere ticket with credits), `release_card.html` (1920×1080 release-date card). |
| `screenplay/template_screenplay.html` | Screenplay format used for बर्बाद-ए-शहादत: cover with credits, concept, yellow **Questions for the writer** box, scene cards with POET (V.O.) verse blocks and THEN/NOW split columns, print CSS. |
| `screenplay/topdf_letter.js` | Old Letter-size PDF with page numbers. For A4 use the snippet below. |
| `pipeline/reference/` | Real scripts: `build_final_4k.py` (full edit), `make_teaser.py`, `make_trailer.py` (with synthesized boom/braam/riser), `whisper_words.py`, `align.py` (Sarvam STT alignment), `tts.py` (Sarvam bulbul VO), `wm.py` (find AI-clip watermark box), `grade.sh`, `shotlist.json`, `script.json`, `timeline_marks.json`. |
| `fonts/` | Cormorant Garamond, EB Garamond, Noto Serif Gujarati, Noto Serif Devanagari (all OFL). |

## Workflow

### 1. Poem → screenplay (before any editing)
1. Transcribe the poem **exactly** from the photo: keep nuqtas (ज़, क़, ग़, फ़), line breaks, punctuation like "????", and the signature. Flag any line that reads oddly (e.g. a missing/extra "नहीं") instead of silently fixing it.
2. Map the writer's notes stanza by stanza. Keep his order; mark anything you add as a suggestion; put every conflict (stanza text vs. requested visual, quotes that are misattributed, e.g. Iqbal's "मज़हब नहीं सिखाता…") in the questions box.
3. Fill `template_screenplay.html`. Directions in English, spoken lines in native script. Cover must carry the credits from `house_credits.json`.
4. PDF (A4, light theme, 9-ish pages):
   ```js
   const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();const p=await b.newPage();
   await p.emulateMedia({colorScheme:'light'});await p.goto('file://'+process.argv[2],{waitUntil:'networkidle'});
   await p.evaluate(()=>document.fonts.ready);
   await p.pdf({path:process.argv[3],format:'A4',printBackground:true,margin:{top:'14mm',bottom:'14mm',left:'10mm',right:'10mm'}});await b.close()})()
   ```
   Print CSS must let scene cards break across pages (only `.verse,.side,.dialogue,.beat,.box` avoid breaks) or pages come out half empty. Check the page count and the last page.
5. Send HTML + PDF for the writer to confirm. Don't start the edit until he answers the questions.

### 2. Clips
- User sends scene-wise clips (often AI-generated). Log each in a `shotlist.json` entry: `use`, one-line `note` of what's in it, watermark crop if any.
- Find watermark boxes with `wm.py`; remove with `delogo` or crop (see `grade.sh`).
- Keep clips in `raw/<tag>.mp4`; the edit refers to them by tag.

### 3. Audio and sync
- Song / recitation from the user. Separate vocals (demucs `htdemucs`) when the music is loud, then word timestamps with faster-whisper `medium`, `int8`, `language` = `gu`/`hi`, `vad_filter=True` (`whisper_words.py`). Sarvam `saarika` STT on 4 s windows (`align.py`) is the fallback for matching poem lines to time.
- Voice-over if needed: Sarvam `bulbul:v3` TTS (`tts.py`; host api.sarvam.ai is proxy-authenticated, send a dummy key). Pace ≈0.82, slower for the last stanza.
- Final mix: `loudnorm=I=-16:TP=-1.5`, music fade-in 1 s, fade-out 4.5 s.

### 4. Edit (see `build_final_4k.py`)
- 24 fps. Cinemascope look: `crop=1280:536:0:<y>` → `scale=1920:804` → `pad=1920:1080:0:138` (2.39:1 inside 16:9). Per-clip `y` reframes.
- Grade by era / age of the hero with the `STAGE` presets (child warm → youth → family → middle cooler → old desaturated; sunset with slow desaturation). For a THEN/NOW film use one preset for the past (warm, low saturation, more grain) and one for the present (cooler, cleaner).
- Finish on every shot: soft bloom (screen blend of a gblur, opacity 0.10), `vignette=angle=0.32`, `noise=alls=5:allf=t`.
- Dips to black between emotional beats (`DIP` table), slow-motion holds (`setpts`), freeze extension (`tpad`).
- Captions: render PNGs with `captions/capr.js`, overlay each from line start −0.15 s with 0.2 s fade in / 0.25 s fade out, never overlapping the next line.
- Masters: 1080p H.264 ~12 Mbps for sharing; 4K `libx265` 10-bit `hvc1` 10 Mbps + `unsharp` for YouTube.

### 5. Credits (house style — do not change without being asked)
Use `credits/house_credits.json`:
- **Opening:** 2.16 s black → "A Gujarati / Musical Literary Short Film" card (change the language/genre line per film, e.g. "A Hindi / Literary Short Film") → small top-bar overlays on the first shots: A Film by · Original Score & Soundscape · Based on an original story by Suraj Jani · Screenplay & Direction. Title card after the prologue.
- **Ending (never just the poet's signature):** 1 s black → title card 8 s → Screenplay & Direction — Parth Joshi → Story & Words — Suraj Jani → Original Score & Soundscape — Parth Joshi → A Film by — Parth Joshi → THE END.
- Spellings: **PARTH JOSHI**, **SURAJ JANI** (check thumbnails and stickers too).

### 6. Promo kit
- Teaser (~30 s) and trailer (~50 s): montage of hero shots in two blocks separated by a credit card, cut to song beats (`beatsA.npy` from librosa), booms/braams on block changes and title, caption on the hero line, end on title card + release card. See `make_trailer.py`.
- Thumbnails 1280×720: one with "OFFICIAL TRAILER" + date chip, one clean for the main film.
- Story sticker ("Releasing Tomorrow") and ticket sticker (ADMIT ONE, credits, date • 11:11 AM • YouTube), transparent PNG: screenshot `#w` with `omitBackground:true`.
- SRT with native + English lines for YouTube (Subtitles → Add language → Upload file → With timing). If spelling is fixed in captions, fix it in the SRT **and** the screenplay PDF too.
- Audience-reaction reel (9:16, after release): `promo/review_reel/`. Cards are re-typed from the user's screenshots (WhatsApp/YouTube), never fabricated; drop unrelated chat text, keep names as the user allows. **Look: editorial film-press style, not template style** — the user rejected gold accents, golden letter-avatars, rounded glass cards, blurred backgrounds and emoji as "AI slop". Use flat near-black (#0a0a0a), a large 4:3-ish crop of the film (1440×804 from the band → 1080×603 at y=328), Inter caps header ("MAN EK MARUSTHAL" + "09 / 17" counter), the quote in plain white EB Garamond / Noto Serif Gujarati with curly quotes, translation in grey italic, attribution "— name" + platform in small grey caps. Emoji are stripped (a mid-sentence emoji becomes " — "). The film audio runs continuously, offset so that a comment naming a timestamp (e.g. "2:01") lands in sync with that moment, followed by that lyric. `node render.js && python3 build.py` (edit `FILM`, the sync time 117.9 and `TARGET_A`; the hook card absorbs the difference so the audio starts in a gap between sung lines, after 1 s of black, with a 2.2 s fade-in).
- Instagram captions: 4–5 options (short/mysterious, reflective question, bilingual, one-liner, engagement CTA) + hashtag block in native script and English. Use real lines from the poem, never invent the poem's content.

### 7. Delivery
- Send deliverables with SendUserFile as they are ready; bundle non-video assets in a zip.
- Remind the user to download: the cloud session's scratchpad is deleted when the session ends. Commit scripts and small assets to the branch, never the big videos.
- Disk: renders pile up fast (Man Ek Marusthal's scratchpad reached 14 GB and filled the disk). Delete superseded versions before a new 4K render.
