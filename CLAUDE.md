# StremCastio: notes for Claude

Cast Stremio streams to a Chromecast / Google TV with working subtitles. Fan project, not affiliated with Stremio.
History per version: CHANGELOG.md (user-facing) and git. This file describes how things are *now* and the lessons
that cost time to learn.

## Owner
Guus (GitHub: katzak12). Speaks Dutch: reply in Dutch, short and plain (he dislikes long texts). He uses an **iPhone**
(iOS 27.2), a Mac (Apple Silicon) and an LG OLED with built-in Google Cast ("[LG] webOS TV …").
- Change only what he asks; he dislikes unrequested layout changes. **No emoji in the UI** (text labels; the gear stays).
- Never put passwords or tokens in chat or code; Guus enters credentials himself.

## Layout
- `app/`: Expo SDK 58 / React Native (iOS + Android).
  - `src/App.tsx`: the main screen and all casting logic (stream state, load/retry, remote modal, next episode).
  - `src/components/`: `Remote.tsx` (full-screen remote, props only), `player.tsx` (rows, sheets, seek bar, CastIcon,
    NextCountdown), `SettingsModal`, `Onboarding`
    (4 picture steps), `ErrorBoundary`, `ui.tsx` (Card/Button/Chips/colors), `LanguagePicker`, `RealDebridCard`, …
  - `src/lib/`: logic without UI, most of it unit-tested (`app/test`). Key files: `stream.ts` (link parsing),
    `subtitles.ts` (Stremio subtitle add-ons, ranking), `meta.ts` (Cinemeta), `cast.ts` (load request, text style),
    `castConnect.ts`, `audioTracks.ts`, `realDebrid.ts`, `streams.ts` (stream add-ons, Dolby version, next episode),
    `settings.ts`, `i18n/` (one file per language: en es pt fr it tr ru ja zh id nl; en.ts is the reference),
    `useAppNotices.ts`, `useTvRejoin.ts`, `usePlaybackGuard.ts` (all automatic reloads), `report.ts`.
  - `modules/intent-extras` (Kotlin, Android: Stremio "external player" intent → URL, title, subtitles) and
    `modules/pasteboard-state` (Swift, iOS: UIPasteboard.changeCount without a paste prompt).
  - `plugins/withCastVolumeButtons.js`: iPhone volume buttons don't change the TV volume (listed before
    react-native-google-cast in app.json).
- `worker/`: Cloudflare Worker "stremcastio-relay": `/vtt` (SRT/ASS → WebVTT with CORS, cached), `/upload` + `/s/`,
  `/tracks` (MKV audio tracks, header only), `/health`. No video ever passes through it (`/media` was removed).
- `.github/workflows/`: `android.yml` (APK + GitHub release), `relay.yml` (worker tests; deploy needs secrets).
- `codemagic.yaml`: workflow `ios-release` (unsigned IPA + AltStore source onto the GitHub release of a tag).
- `scripts/`: `altstore-source.mjs` (+test), `make-icons.cjs` (icons from `app/assets/icon-source.svg`).

## Checks
- `cd app && npm test && npm run typecheck` (also clean with `npx tsc --noEmit --noUnusedLocals`)
- `cd worker && npm test && npx tsc -p .`
- `node --test scripts/*.test.mjs`

## How it works (current)
- **Input**: iPhone: Stremio long-press → "Copy video download link" → Paste (native paste button; a "Link copied"
  label shows next to it for a new copy). Android: Stremio external player → StremCastio (intent extras incl. subs).
- **Subtitles**: OpenSubtitles v3 + user add-ons, with filename + OpenSubtitles hash (`osHash.ts`); ranked by language
  then release match ("Best match"); choice remembered per series (`seriesMemory.ts`), sync per video (`syncMemory.ts`).
  The TV fetches them via the relay (`/vtt`), which merges overlapping cues (`mergeOverlaps`; bump CONVERT_VERSION
  when conversion changes) and keeps top placement (`line:0`) and italics.
- **Audio**: `/tracks` lists the MKV's audio tracks (language guessed from the name when missing, never "English" by
  default). If the default track is TrueHD/DTS, the app **switches by itself to the same film with Dolby sound**
  (`findDolbyVersion(auto)`, note with "Use the original anyway"). Real-Debrid conversion is the fallback.
- **Real-Debrid route** (measured 2026-11-29 with a real link): `/streaming/transcode/{id}` → `apple.original` is H.264
  Baseline at the file's size (4K), `apple.high` is 1080p H.264 8 Mbit/s; both AAC, VOD playlists, CORS `*`, 5 s
  segments. The app uses `high` and **warms it up** from the phone first (`warmUpHls`): cold start ~9 s, starting
  10 min in took ~4 min (RD converts sequentially from the start) → resume via RD warns it can take minutes.
  RD key: from the Torrentio link (`/resolve/realdebrid/KEY/`) or a device-code link (Settings → Real-Debrid).
- **Casting**: one bottom button "Cast to TV" (remembered TV, else the picker; casts at once) + "Change TV".
  `weCast` decides "playing ours" (URL matching alone failed on the LG). `usePlaybackGuard` owns every automatic
  reload: start-up retry on IDLE+ERROR or 20 s on "Default Media Receiver" (max 2), seek back if the TV starts > 90 s
  ahead, stuck watchdog (BUFFERING 25 s) only mid-play, play after a pause > 10 min reloads; never while busy.
  Back from background: active scan, ping, rejoin the remembered TV (`rejoinTv`). Resume position is saved only
  while PLAYING.
- **Next episode**: queued on the TV (works with the phone locked). Last 20 s of an episode: Netflix-style card
  "Next episode in N s" (main screen and remote): Play now = `queueNext` (or `playNextEpisode`), Cancel = sleep
  "end of video" (drops the queue). Fallback: 10 s countdown when an episode ended and the TV didn't move on.
- **Relay**: shared default = Guus's worker (app.json `extra.relayUrl`), subtitles only, no video passes his account. Free Cloudflare plan never bills; on 429 the app suggests making one's own (Deploy button).
- **Diagnostics**: Settings → More settings → Info (TV state, URLs, last JS error), "Report a problem" (GitHub issue,
  links cut to host and keys hidden), "Copy diagnostics". Ask Guus for that screen when casting misbehaves.

## Lessons (cost time before)
- react-native-google-cast iOS ignores `textTrackStyle` in the load request and misspells `foreroundColor`: call
  `setTextTrackStyle` after every load and send both keys.
- iOS drops a Modal presented while an Alert or the cast picker is closing: open the remote via `openRemote()`
  (false, then true after 450 ms); wait 800 ms after picking a TV before the "continue watching?" alert.
- `app/.gitignore` must ignore only `/android/` and `/ios/`: a bare `ios/` once kept the module code out of every build.
- Android Cast framework pinned to 22.1.0 (23.x needs Kotlin 2.4).
- GitHub macOS runners never picked up iOS jobs; iOS builds only on Codemagic (~8 min).
- Chromecast can't play TrueHD/DTS (silent). Big files with Dolby sound play fine directly, even remuxes.
- `gh release create` once failed with 403 "Resource not accessible by integration" (v0.8.1/0.8.2); a later run worked.

## Release
- Only when Guus asks ("maak een build"); bundle changes. Bump `version`, `ios.buildNumber`, `android.versionCode` in
  `app/app.json`, move CHANGELOG "Unreleased" to the version (Keep a Changelog, user-facing English).
- Guus allows Claude to merge its own PRs into main without asking. Then run `android.yml` manually on main with
  `release_tag` = v<version> (creates tag + release with the CHANGELOG section as notes + APK). Guus starts the
  Codemagic "iOS release" build for that tag himself; it adds the IPA and `altstore-source.json`.
- AltStore/SideStore source: https://github.com/katzak12/stremcastio/releases/latest/download/altstore-source.json
  (screenshots from `docs/screenshots`). Install guide: INSTALL.md (NL + EN). AltStore PAL is not an option.
- Relay deploy: `cd worker && npx wrangler deploy` (Cloudflare token as a network secret); ask Guus first, it is live.

## Conventions
- License: PolyForm Noncommercial 1.0.0 plus permission for Stremio's developers (any use); versions before
  2026-11-29 were MIT.
- Commit trailers: Co-Authored-By: Claude.
- Planned wishes go in `ROADMAP.md` (Dutch) when Guus asks ("zet op de updatelijst").
- Not yet verified on hardware: the Android intent bridge, `line:0` placement, the RD warm-up and auto Dolby switch.
