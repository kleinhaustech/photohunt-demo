# Photo-hunt v14.7b voice clips — licence and source notes

Generated on the box on 2026-11-27. These notes travel with the official pre-rendered clips. Official `LICENSES.csv` stays byte-identical in 7b (invariants); do not fold this into that file in the 7b code build.

## Engine and weights

- **Model:** Kokoro-82M (v1.0, published 2025-01-27; model SHA256 `496dba11…` / `496dba118d1a58f5f3db2efc88dbdc216e0483fc89fe6e47ee1f2c53f18ad1e4`).
- **Official weights:** https://huggingface.co/hexgrad/Kokoro-82M
- **Official inference library:** https://github.com/hexgrad/kokoro (PyPI `kokoro==0.9.4`, Apache License 2.0). Homepage and repository: https://github.com/hexgrad/kokoro
- **G2P:** `misaki[en]==0.9.4` (https://github.com/hexgrad/misaki), used by the official library.
- **System helper:** `espeak-ng` 1.52.0, used by Kokoro as the English out-of-dictionary fallback (not shipped to the client).
- **Box install:** Python 3.12.16 venv at `/workspace/tools/kokoro` (the official PyPI 0.9.4 wheel requires Python `>=3.10,<3.13`; this box's system Python is 3.13.5). Weights cached under `/workspace/tools/kokoro/hf`, not in a cache/dist folder of the game. The 82M model is **not** shipped to the client.

## Licence

- **Weights and inference library: Apache License 2.0.** Confirmed on the official Hugging Face model card (`license: apache-2.0`) and the GitHub / PyPI project (`License :: OSI Approved :: Apache Software License`).
- The model card states Kokoro was trained exclusively on permissive / non-copyrighted audio (public domain, Apache/MIT, and some synthetic audio from closed TTS). It also lists two CC BY training-set items (Koniwa `tnc`, CC BY 3.0, <1 h; SIWIS, CC BY 4.0, <11 h). Those CC BY notes are dataset-level. On the official [VOICES.md](https://huggingface.co/hexgrad/Kokoro-82M/blob/main/VOICES.md), a per-voice CC BY column is attached only to some Japanese and the French `ff_siwis` voices — **not** to the American English voices used here.

## Voice card (speaker chosen)

Picked from the official American English list in VOICES.md (`lang_code='a'`, espeak-ng `en-us` fallback):

| Field | Value |
|---|---|
| Name | **af_heart** |
| Traits | 🚺❤️ (official featured / default voice in the Kokoro README) |
| Overall grade | **A** (highest on the official card) |
| Target quality / training duration | Not separately graded on the card (flagship row) |
| Voice SHA256 (prefix from VOICES.md) | `0ab5709b` |
| Language | US English |

Why this voice: it is the official top-graded, featured US English voice, described with a heart mark, and is the default in the project's own usage example. It is a warm, clear female US English speaker, suitable for short kid-facing lines. **af_bella** (🚺🔥, target quality A, HH hours, overall A−, SHA `8cb64e02`) was the earlier research mention and remains a close alternative; comparison clips are in `samples/compare-af_heart-*.opus` and `samples/compare-af_bella-*.opus`.

Number One approved Kokoro-82M pre-rendered official lines plus a better on-device Web Speech picker on 27 Nov 2026 at 10:04 AM ET (its own call; nothing paid).

## Clips

Official fixed lines from `dist-v14.7a-r2`: 110 unique puzzle `what` strings plus the four fixed UI lines the game actually speaks (`You found, Pip!`, `Play with a grown-up`, `No timer`, `Timer`). Rendered as Opus mono, target 24 kbps VBR (`ffmpeg libopus`, `-application voip`). Mapping: `manifest.json`. “You found them all!” is a result-screen heading only and is not spoken, so it is not in the set.

## v14.7d additions (rendered 2026-12-02, same engine, voice and Opus settings)

- `ui-pip-you-found-pip.opus` re-rendered for the line “You found Pip” (no comma, no exclamation point; Jason, 12/02). The text handed to the engine ends with a period so the last word is clear; the on-screen and manifest text have no punctuation.
- 4 “found them all” clips (`ui-found-all-1..4.opus`) and 9 calm coach clips (`coach-*.opus`, roles mid / low / miss). Script: `_COACH-LINES-v14.7d.md` (kept with the project notes, not shipped).
- 39 clips for the 40 official `what` lines added by the 7c scenes (two scenes share “the flag is smaller”). Every official `what` string now has a clip.
- Total: 166 clips (was 114). Same licence and source as above.
