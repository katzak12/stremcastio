# StremCastio: notes for Claude

Cast Stremio streams to a Chromecast with working subtitles. See README.md for the full picture.

## Owner
Guus (GitHub: katzak12). Speaks Dutch: reply in Dutch. He uses an **iPhone** (iOS 27.2) and a Mac (Apple Silicon).

## Layout
- `app/`: Expo SDK 58 / React Native app (Android + iOS). UI in `src/App.tsx`; logic in `src/lib/*`
  (stream parsing, subtitle search via Stremio add-ons + Cinemeta, relay, cast load request).
  `modules/intent-extras/` is a local Expo module (Kotlin) that exposes Android intent extras (Stremio "external player" → subtitles).
- `worker/`: Cloudflare Worker "stremcastio-relay". Converts SRT/ASS → WebVTT with CORS so the Chromecast shows subtitles.
  KV namespace `subcast-subs` (id in wrangler.toml) is already created in Guus's Cloudflare account.
- `.github/workflows/`: android.yml (APK, works), ios.yml (unsigned IPA), relay.yml (tests + deploy).
- `codemagic.yaml`: iOS build fallback. **Works**: build #1 produced StremCastio.ipa.

## Checks
- `cd app && npm test && npm run typecheck`
- `cd worker && npm test && npx tsc -p .`

## Status (2026-11-25)
- Android APK builds on GitHub Actions. Cast framework is pinned to 22.1.0, because 23.x needs Kotlin 2.4.
- iOS: GitHub macOS runners never picked up the job ("not acquired by runner", tried macos-latest, macos-15-intel, macos-26).
  Codemagic builds the IPA fine (~8 min).
- Installing on the iPhone: AltStore PAL can't install unsigned IPAs, so we use **Sideloadly** on the Mac.
  Apple ID login in Sideloadly failed (-22406, then "2FA requested second time", then -22405) after many attempts.
  Logging in on account.apple.com also failed. The password in 1Password may be outdated, or Apple rate-limited the account.
  **Solved 2026-11-25**: after resetting the Apple password, Sideloadly installed Codemagic build #2 on the iPhone
  (trusted developer + Developer Mode on). Free Apple ID: the app expires after 7 days, re-install via Sideloadly.
- Guus's relay is **deployed** at https://stremcastio-relay.stremcastio-relay.workers.dev (KV binding SUBS) and is the
  shared default (app.json extra.relayUrl). Since 0.5.1 it runs with MEDIA_PROXY=off (subtitles only; see 0.5.1).
  Redeploy: `cd worker && npx wrangler deploy` (needs CLOUDFLARE_API_TOKEN). For CI deploys, relay.yml still needs the
  GitHub secrets `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID`.
- Features added 2026-11-25 (not yet tested on the phone): UI in English by default, app language picker
  (Settings → Languages; en, es, pt, fr, it, tr, ru, ja, zh, id, nl in `src/lib/i18n.ts`), subtitle languages with
  English locked first and a searchable "+" list (`LanguagePicker.tsx`), artwork/IMDb rating/runtime/genres from
  Cinemeta (`src/lib/meta.ts`), title + poster on the TV, progress bar with tap-to-seek, settings icon same size as cast icon.
  Also: subtitle sync remembered per video + subtitle file (`syncMemory.ts`); automatic next episode: while an episode
  plays, the next one's stream (via a Stremio stream add-on, `streams.ts`; Torrentio debrid links are auto-detected)
  plus subtitle is put in the Chromecast queue. New, simpler app icon (play triangle + subtitle bars).
  Also: continue watching (`resume.ts`, asks on cast), sleep timer (TV-side via a one-item queue with
  `playbackDuration`, plus an in-app backup timer; "end of video" drops the queued next episode), Chromecast volume
  slider (CastSession get/setVolume), audio-track picker (only shown when the TV reports >1 audio track, i.e. mostly
  HLS/DASH), subtitle colour/background options applied live via setTextTrackStyle.
- Relay conversion (deployed 2026-11-25): ASS/SRT override tags {\i1}/{\b1}/{\u1} become <i>/<b>/<u>; top placement
  ({\an7-9}, legacy {\a5-7}, or an ASS style with top Alignment) becomes the VTT cue setting `line:0`; VTT
  line/position/align settings are kept; ASS vector drawings ({\p1}) are skipped. Colours/fonts are dropped on purpose:
  the TV applies one readable look (default STANDARD_LOOK in cast.ts = Netflix-style white with black outline, fontScale 1, no box; "Use the standard style" button in Settings). Whether the Chromecast honours
  `line:0` is not yet verified on hardware.
- Audio: Chromecast can't play DTS/TrueHD (no sound). The app warns when the filename says DTS/TrueHD and offers
  "Find a version with Dolby audio" (same movie/episode via the stream add-on, DD/DDP only, closest quality;
  `findPlayableAudioStream` in streams.ts). The next-episode picker also avoids DTS/TrueHD. Transcoding was rejected:
  not possible on iOS/Workers, and too costly/complex on a server.
- Sharing for free (2026-11-25): AltStore **Classic**/SideStore source, generated from the built app's Info.plist by
  `scripts/altstore-source.mjs` (AltStore refuses installs when version/permissions differ). Codemagic workflow
  `ios-release` runs on tags `v*`: builds the IPA and uploads `StremCastio.ipa` + `altstore-source.json` to that GitHub
  release (needs GITHUB_TOKEN in Codemagic env group "github"). android.yml attaches the APK to the same release
  (via `gh release upload`; softprops/action-gh-release failed on v0.2.0, so that release had no APK). A missing APK can
  be added later: run the Android workflow manually with input `release_tag` = the tag.
  Source URL: https://github.com/katzak12/stremcastio/releases/latest/download/altstore-source.json
  Release = bump `version`, `ios.buildNumber`, `android.versionCode` in app/app.json, then push tag v<version>.
  User guide: INSTALL.md (NL + EN). AltStore PAL is not an option without a paid Apple Developer account.
- 0.2.1 fixes (from Guus's test): the iOS bridge of react-native-google-cast ignores `textTrackStyle` in the load
  request (commented out) and reads foreground colour from a misspelt key `foreroundColor`; so the TV showed its own
  default (white on black box). We now call setTextTrackStyle after every load (activateSubtitles) and send both keys.
  Subtitle options: colour (white/yellow/cyan/green), edge (outline/shadow/raised/depressed/none), background
  (none/see-through/solid), font, size; "Use the TV standard" resets. Casting: last TV remembered (castConnect.ts),
  "Cast to TV" connects straight to it, waits while CONNECTING, and loadMedia retries (with a timeout) while the
  receiver starts. When already "connected" (button shows the TV name) the app pings the TV first (requestStatus, 3 s);
  a hang or a failed load drops the dead session and reconnects to the same TV once, then casts (reconnectAndCast).
- 0.2.2 audio-track choice (VLC-style, from Guus's test): the relay's `GET /tracks?u=` reads the MKV header (EBML,
  first 1 MB, follows the SeekHead if Tracks lies further) and returns the audio tracks with a cast URL each.
  The Chromecast can't switch tracks in a plain MKV, so `GET /media?u=&p=` proxies the file and changes single
  header bytes: other audio tracks get TrackType 0x20 (players skip unknown types), the chosen one FlagDefault=1.
  Only the requested range containing those bytes is read by the Worker; the rest is piped natively (FixedLengthStream).
  App (`audioTracks.ts`): picker in the Video card when a file has >1 audio track; default = last picked language
  (`settings.audioLanguage`), never TrueHD/DTS when a playable track exists, no commentary; changing it while playing
  re-casts at the same position. MP4 files are not handled (no picker). Needs the relay redeployed.
  **Not verified on hardware**: whether the Chromecast honours the patched header, and whether debrid hosts
  accept requests from Cloudflare (they may block datacenter IPs). The queued next episode still uses the default track.
- 0.2.5 (from Guus's test on a Google TV, where DD 5.1 English via /media gave no sound; cause unknown: TV volume, the
  header patch, or DD passthrough): full-screen remote (Modal) opens once per video when it starts on the TV:
  poster/title, big seek bar, −30/−10/play/+10/+30, volume slider with mute (CastSession isMute/setMute; shows
  "muted" in orange), subtitles on/off + sync, audio track, speed (setPlaybackRate), sleep timer, up next, stop.
  The main screen keeps a small "now playing" card with play/pause and "Open remote". iPhone volume buttons no longer
  change the TV volume: `plugins/withCastVolumeButtons.js` sets physicalVolumeButtonsWillControlDeviceVolume = false
  (must be listed before react-native-google-cast in app.json; verified with expo prebuild).
- 0.2.6 (Guus's LG C4 test: casting needed 3 taps: 1st only the blue cast icon, 2nd showed the title loading then
  dropped, 3rd worked; the volume slider did nothing on the TV's built-in Cast): after picking a TV the app waits
  800 ms before casting (iOS drops the "continue watching?" alert while the picker closes); when the TV goes IDLE with
  idleReason ERROR within a minute of a load, the app loads again by itself (2 retries, then "TV couldn't play");
  volume slider removed; while playing, the bottom "Cast to TV" button becomes a now-playing bar (poster, title,
  audio track, subtitles, play/pause; tap = open remote). Relay /media fetches the patched head and the rest in parallel.
  Also: "[LG] webOS TV …" in the picker is the TV's built-in Google Cast.
- 0.2.7: the now-playing bar/remote never showed with an audio track picked: the app compared the URL the TV reports
  with the relay URL it sent by exact string, and iOS re-encodes it. Now `sameMediaUrl` (stream.ts) compares decoded
  forms, also checks contentId and the last URL we loaded.
- 0.2.8: with 0.2.7 the now-playing bar still didn't show on Guus's LG, so URL matching alone isn't it. Now a stream
  counts as playing when we loaded it ourselves (`weCast`) and the TV hasn't reported IDLE FINISHED/CANCELLED and the
  session is still connected, whatever URL comes back. Settings → Info shows version/build and diagnostics
  (TV state, TV URL, URL we sent, why "ours" is yes/no): ask Guus for a screenshot of it if casting UI misbehaves.
- 0.2.9 (Guus: 0.2.8 works, "echt top"): only our remote remains: the SDK's expanded controller is off
  (`expandedController: false` in app.json) and the Cast icon is wrapped (`CastIcon`, pointerEvents none on the native
  button) so a tap while connected shows our own choice (open remote / stop casting) instead of the SDK sheet with a
  volume slider. Subtitles can be switched mid-film in the remote (re-cast at the same position; "Off" just hides the
  track). Sleep timer moved to the bottom; "left" dropped from the time. `weCast` no longer resets on a dropped
  connection (happens when the app returns from the background); when the app knows no stream (restarted), the bar
  and remote show what the TV reports (title/poster from mediaInfo.metadata).
- 0.3.0 (Guus: less clutter, "everything under its own tab"): main screen shows the video plus two `OptionRow`s
  (Audio, Subtitles) that open a `Sheet` (pageSheet modal) with the options; the link text field only shows without a
  stream. The remote: progress, transport, speed chips right below, then `Section`s that unfold in place (Audio,
  Subtitles incl. sync, Up next, Sleep timer), Stop at the bottom. After a brief disconnect (app back from background)
  the bar stays for up to 20 s with "Reconnecting…" instead of switching to the Cast button.
  Guus dislikes unrequested layout changes: change only what he asks.
- 0.3.1: remote's bottom button is "Stop casting" (ends the session). 0.3.2: own relay per user: "Deploy to
  Cloudflare" button (README + Settings → Relay, `lib/relaySetup.ts`, deploys `worker/` from this repo; Cloudflare
  provisions the KV itself). When the app becomes active after that and the clipboard holds a *.workers.dev address
  that answers /health, it offers to use it.
- 0.3.3: first-run introduction (`components/Onboarding.tsx`, `settings.onboarded`): 5 steps (welcome, languages,
  relay: standard or own via `useOwnRelay` hook shared with Settings, optional stream add-on, how to use). Skippable;
  Settings → How to use → "Show introduction" sets onboarded=false to show it again.
- 0.4.0 Real-Debrid streaming (`lib/realDebrid.ts`, Guus: "as easy as possible, best result"): playback choice in
  `playbackTarget()` (App.tsx): original file when the chosen audio is the file's default and playable (best quality);
  else RD HLS when an RD token exists; else the relay /media patch. Token = key in the Torrentio link
  (`/resolve/realdebrid/KEY/`, zero setup) or a linked account (Settings → Real-Debrid, device-code flow with the
  open-source client id X245A4XAIBGVM, refresh via /oauth/v2/token; stored as settings.rdAuth). RD id: from the
  download link (/d/{id}/), found by following the add-on redirect, else POST /unrestrict/link. Then
  /streaming/transcode/{id} (apple.full = HLS, all audio as AAC) + /streaming/mediaInfos/{id} (details.audio keyed
  eng1, eng2…). The audio key in the HLS path is swapped when present; after loading, the app also selects the wanted
  language among the TV-reported audio tracks. If the TV fails on RD's HLS (CORS unknown!), the auto-retry falls back
  to the normal path for that video (`rdBroken`). With RD available, no "no sound on TV" warnings. Intro is now 3 steps
  (welcome, languages, how to use); relay + add-on setup only in Settings. **Not verified on hardware**: RD HLS on
  the Chromecast, the HLS path shape, mediaInfos field names (taken from Go client libs; RD docs host unreachable).
- 0.4.1: Guus wants **no emoji in the UI** (text labels instead; the header gear stays). "Open remote" and tapping
  the bar did nothing: iOS drops a Modal presented while an Alert/the TV picker is closing, leaving remoteOpen stuck
  true. Always open via `openRemote()` (set false, then true after 450 ms). Seek bar: 48-pt touch strip, drag with
  live preview, seeks on release, keeps the touch from the ScrollView (onResponderTerminationRequest false).
- 0.5.0 (Guus: plan for ~100 users, "own relay by default"): no shared relay for new installs. app.json
  extra.relayUrl is empty and the "bake in RELAY_URL" CI steps are gone. Installs from before keep Guus's relay via
  LEGACY_SHARED_RELAY in settings.ts (saved settings without relayUrl). The intro (4 steps) has a relay step with the
  Deploy to Cloudflare button (useOwnRelay fills the address in). Without a relay the main screen shows a "Relay"
  card with the same button, and casting works without subtitles. README explains the per-user relay.
- 0.5.1 (Guus: "think hard, a fix that works for everyone and doesn't hurt me"): REVERTED 0.5.0's own-relay-by-default.
  Reasoning: the free Cloudflare plan never bills (limit = requests fail for the day); the real risk to Guus was
  films passing through his account via /media. So the shared relay is the default again (zero setup, 3-step intro)
  but subtitles-only: wrangler.toml `MEDIA_PROXY = "off"` → /media returns 403, /tracks returns url '' for tracks
  that would need a patch, /health reports media:false. /vtt responses are cached (Cache API). Other audio tracks /
  TrueHD go via the viewer's Real-Debrid; without RD, the app only lists tracks it can deliver (default or with a URL).
  Own relay stays optional (Settings), can set MEDIA_PROXY=on. Deployed to Guus's worker 2026-11-27.
- 0.5.2: intro is 4 steps: welcome, "What you need" (Stremio + Torrentio + debrid, same Wi-Fi, iOS Local Network
  permission = "Allow" or the TV is never found, Real-Debrid makes languages/TrueHD work), languages, how to use.
  INSTALL.md (NL+EN) got the same "What you need" section.
- 0.6.0: (1) Stremio add-on on the relay (`worker/src/stremio.ts`): /stremio/{base64url(torrentio base)}/manifest.json
  and /stream/{type}/{id}.json → fetches the user's Torrentio streams and returns them with
  externalUrl `stremcastio://cast?url=…&title=filename` (max 20, cached 10 min). App: `StremioAddonCard` (Settings,
  empty start screen, intro's last step) builds stremio:// install link from settings.detectedAddon (saved from the
  last Torrentio debrid link via addonFromStreamUrl) or streamAddons; else asks to paste the Torrentio link.
  **Not verified**: whether Stremio on iOS opens externalUrl with a custom scheme, and whether Torrentio accepts
  requests from Cloudflare Workers. (2) Clipboard banner: on app start/foreground, iOS `hasUrlAsync` (no paste
  prompt) → card with the native paste button. (3) Update banner: `lib/updates.ts` checks GitHub latest release
  every 12 h, compares with expoConfig.version. Items 4/5 (report button, per-series subtitle memory) in ROADMAP.md.
- 0.6.1 (made the 0.6.0 add-on robust): the add-on no longer fetches Torrentio server-side (Torrentio may block
  Cloudflare IPs) and needs no config: /stremio/manifest.json, /stremio/stream/{type}/{id}.json returns one entry with
  externalUrl https://<relay>/open?type&id (Stremio can always open https; a custom scheme maybe not on iOS); /open is
  a page redirecting to stremcastio://pick?type&id with a button fallback. Old /stremio/{cfg}/… links still work.
  App: incoming `pick` → `listStreams` (streams.ts, from the phone via the user's add-on: streamAddons + detectedAddon;
  `rankStreams`: debrid-cached first, add-on order, TrueHD/DTS down unless RD) → "Choose a stream" sheet → acceptStream.
  Verified by Guus 2026-11-28: the Stremio entry opens Safari → app → stream list works.
- 0.6.2: stream picker rows (`StreamRow`, `lib/streamInfo.ts` `streamDetails`): line 1 quality (4K/1080p, Dolby
  Vision/HDR10+/HDR, Remux/BluRay/WEB-DL) + size; "Audio: TrueHD Atmos 7.1 · DD+ 5.1" (warns "no sound on TV" when no
  RD); "Languages:" from Torrentio's flag emoji (converted to names, no emoji shown) and words like ITA/MULTi; then
  "Ready to play" ([RD+]) and the full file name.
- 0.6.3 (Guus: "says English but speaks another language"): mkv.ts no longer applies Matroska's "missing language =
  English" default (dubbed releases often omit it): it guesses from the track name (script: Cyrillic→rus, іїєґ→ukr,
  Arabic, Hebrew, Greek, CJK; or words like French/Deutsch), else "und", shown as "Unknown language". An explicit tag
  is never overridden (Russian releases name the English track "Оригинал"). streamInfo: "ENG" next to SUB(S)/SRT/SDH
  is ignored (subtitles), and a Cyrillic release name adds Russian/Ukrainian.
- Relay (2026-11-28, no app release needed): `mergeOverlaps` in convert.ts turns subtitles that are on screen at the
  same time into one cue (lines in start/file order). Separate overlapping cues made the Chromecast stack the later
  one ABOVE the earlier one (Guus: "the second line goes above"). Partial overlaps are split into segments; cues with
  different placement (line:0 signs) stay apart. The /vtt cache key includes CONVERT_VERSION (bump it whenever the
  conversion changes). Guus then asked how two-line subtitles should sit: bottom-anchored, growing upward, is the
  standard (Netflix/BBC/WebVTT); nothing changed.
- 0.6.4 (Guus: after a long pause it keeps loading forever; picking another source of the same film after "continue
  watching" seems to crash): play after a pause > 10 min (`resumeOrReload`, remote + bar buttons) loads the video
  again at the same spot (fresh link) instead of client.play(); a watchdog reloads at the current position when the TV
  is BUFFERING/LOADING for 25 s (at most every 2 min). Crash diagnosis: `lib/crashLog.ts` records fatal JS errors
  (ErrorUtils global handler, installed in index.ts) and an ErrorBoundary around Main shows "Something went wrong /
  Try again" instead of closing; the last error shows in Settings → Info ("Last error: …"). The crash cause itself is
  not known yet: ask Guus for that Info screenshot.
- 0.7.0: (1) `lib/osHash.ts`: OpenSubtitles moviehash from two 64 KB ranges of the stream (BigInt; reference test with
  a fixture), passed to subtitle add-ons as Stremio extras `videoHash`/`videoSize` next to `filename`. `rankSubtitles`
  now orders within a language by `releaseScore` (same release group +3, source +2, resolution +1); score >= 3 marks
  `releaseMatch` → "Best match" in the subtitle sheet. (2) `lib/seriesMemory.ts`: the user's subtitle pick (lang +
  source) per series imdb id, used by runSearch and the queued next episode; the next episode also gets the
  remembered spoken language (`settings.audioLanguage`) via /tracks + `resolvePlayback` (RD HLS when needed);
  nextUp.castUrl = what the TV got. (3) Settings → Info "Copy diagnostics". (4) New local iOS module
  `modules/pasteboard-state` (Swift, UIPasteboard.changeCount, no paste prompt; autolinking verified with
  expo-modules-autolinking resolve, Swift compiled only on Codemagic): the copied-link card only shows for a new copy
  (stamp stored after paste/dismiss; Android compares the text).
- 0.7.1 (Guus: "Reconnecting…" bar never reconnected; tapping the Cast icon and picking the TV did): when the bar is
  in its reconnect grace (now 30 s) within 30 s of the app becoming active and the session is NOT_CONNECTED, the app
  calls startSession(remembered TV) itself (after 1 s, then every 6 s); joining a TV that runs our receiver attaches
  without stopping playback. Connected without media status → requestStatus. Tapping the bar while reconnecting
  retries; its play button is a spinner then.
- 0.7.2 (Guus: saw no next episode at all): streams picked via the Stremio entry now keep the Stremio id
  (`idFromStremio` → StreamInfo.imdbId/season/episode), so the IMDb lookup no longer guesses from the file name.
  The app can start the next episode itself (`playNextEpisode`: the prepared queue stream, else findEpisodeStream →
  acceptStream, then loadOnTv(0) once subtitles + audio tracks are in, max 15 s): remote's "Up next" shows whenever
  Cinemeta knows a next episode, with "Play now"; when an episode ends (IDLE FINISHED) and the TV didn't move on, a
  10 s countdown card (`NextCountdown`, Play now / Cancel) replaces the bar (needs autoNext on, sleep timer off).
  The bar's reconnect grace ends when the TV is connected and IDLE (video ended/stopped is not a dropped connection).
  Setting "Play the next episode automatically" lives in Settings → Stream add-ons.
- 0.7.3 (Guus: make "Reconnecting…" faster/stabler): on AppState active (while weCast/bar grace) the app starts an
  active discovery scan and, if the SDK still says CONNECTED, pings the TV (2.5 s); a dead session is dropped and
  rejoined at once (rejoinTv(true)). While reconnecting: try immediately, again when the TV appears in discovery,
  every 3 s; CONNECTING stuck for 6 s is restarted; once connected, requestStatus every 2 s until media status comes.
  The bar keeps the poster/title while reconnecting. (iosSuspendSessionsWhenBackgrounded was already false.)
- 0.8.0 (Guus: less clutter): the "Cast button in Stremio" add-on is gone from the app (StremioAddonCard,
  lib/stremioAddon.ts removed; the relay's /stremio and /open routes and the app's `pick` link handling stay, so
  existing installs keep working). Intro = 4 pictures with the thing to tap lit up (pulsing ring, rest dimmed):
  copy the link in Stremio (Android: open with StremCastio), paste here, spoken language + subtitles, cast
  (+ iOS Local Network note). Settings shows only Languages, Subtitle style, Subtitle relay (status + "make my own" /
  "use the shared relay"); everything else (auto next, subtitle sources, stream add-ons, Real-Debrid, relay address,
  intro, Info/diagnostics) is under "More settings" (collapsed). Shared relay stays the default; when it answers 429
  (Cloudflare free daily limit) on /tracks (`lib/relayBusy.ts`), the main screen suggests making one's own relay.
  `SHARED_RELAY` (settings.ts) = app.json extra.relayUrl.
- 0.8.1: new installs start in the phone's language (`phoneAppLanguage` in settings.ts via expo-localization,
  English when the app doesn't speak it); the intro's first page has an "App language" row to change it.
- 0.8.2: Settings → More settings → Stream add-ons has a drop-down of services (`lib/streamServices.ts`: Torrentio,
  AIOStreams, Comet, MediaFusion, Other) with an "Open {name} setup" button (ElfHosted public instances for the last
  three) and a paste field for the personal manifest link; the auto-detected Torrentio add-on is listed too
  ("found automatically", removable). Cached-on-debrid detection also accepts ⚡ (Comet/MediaFusion/AIOStreams).
  Guus also named "SELection": not found; SEL is AIOStreams' stream filter language.
- 0.9.0 (first "stable", 2026-11-28): found while testing: app/.gitignore had `android/` and `ios/`, which also
  ignored app/modules/*/android and */ios, so modules/pasteboard-state/ios (Swift) and modules/intent-extras/android
  (Kotlin) were never in git or in any build (both JS wrappers fall back to null). Now `/android/` and `/ios/`; the
  Kotlin IntentExtrasModule was written anew (getInitialIntent + onIntent via OnNewIntent; extras → string / string[]).
  Live-tested from the container: relay /health, /vtt (CORS, offset, mergeOverlaps, line:0, italics), /upload,
  /tracks on a real MKV; Cinemeta next episode (incl. season change and last episode); IMDb lookup from file names;
  OpenSubtitles v3 search; expo prebuild for iOS/Android (Cast options, Info.plist, URL schemes, autolinking).
  v0.8.1/v0.8.2 releases were never created: `gh release create` got HTTP 403 "Resource not accessible by
  integration" (cause unknown; v0.8.0 minutes earlier worked).
- Icon (2026-11-29, Guus's own drawing, variant "purple"): white play triangle between two arcs with chevrons above and
  below, light-purple lines on a purple gradient (#8B6CFF → #4C2BD9). Source: app/assets/icon-source.svg; all PNGs
  (icon, Android adaptive fg/bg/monochrome, splash, favicon) are made by scripts/make-icons.cjs.
- 2026-11-29, Real-Debrid route measured with Guus's link (Stranger Things S02E01 UHD remux, DTS-HD default):
  /streaming/transcode returns apple/dash/liveMP4 with keys original, high (1080p_8mbps), high_low, medium… (no
  "full"); playlists are VOD (ENDLIST), CORS *, segments 5 s. "original" = H.264 Constrained Baseline 3840×2160 + AAC;
  "high" = H.264 1920×1080 + AAC. Sequential segments arrive in 1–2 s; a cold request far ahead (segment 20/200) took
  >60 s. mediaInfos details.audio (eng1 dts, eng2 ac3, spa1…; lang, lang_iso, codec, channels) matches parseRdAudio.
  The app now uses apple.high. The two failed casts (Blade Runner, Stranger Things) both went this route; big files
  with Dolby sound played directly. Video card warns (needsRd) and offers a Dolby-sound version.
- 0.9.5: `warmUpHls` (realDebrid.ts) fetches the RD playlist and the 2 segments at the start time from the phone before
  the TV gets the load (measured: from 0 ready in ~9 s cold; from 10 min in ~4 min, since RD converts sequentially
  from the start). Timeout 45 s, or 300 s when starting > 60 s in; the resume alert says it can take minutes via RD.
  Main header Cast icon removed: bottom "Cast to TV" connects/picks and casts; "Change TV" next to it when connected.
- 0.9.6 (Guus doubted the RD route; "build what seems best"): when the file's default audio is unplayable (from
  /tracks, or TrueHD/DTS in the name), the app runs findDolbyVersion(auto) once per stream and switches to the same
  quality with Dolby sound (`autoSwitchedFrom` note with "Use the original anyway"). RD conversion stays the fallback.
- Cleanup (2026-11-29, before 1.0.0): removed the Stremio add-on completely (worker/src/stremio.ts + /stremio and /open
  routes, app `pick` links, stream-picker sheet, StreamRow, lib/streamInfo.ts, rankStreams/listStreams, idFromStremio)
  and 44 unused i18n keys. Video card shows one `audioNote` (switched / rd / silent). Auto-reloads: the stuck watchdog
  skips while `loadWatch` (start-up supervisor) is active or a load is being prepared (`busyRef`); the start-up retry
  also waits while busy. Known, kept on purpose: next episode has two paths (TV queue for a locked phone + app
  countdown fallback). App.tsx is still ~2000 lines; splitting it into hooks/components is planned after 1.0.0.
- Not yet verified on real hardware: casting with subtitles end-to-end, the Android intent-extras bridge, and whether Stremio passes subtitles.

## Roadmap
- Planned features are in `ROADMAP.md` (Dutch, for Guus). Add new wishes there when he asks ("zet op de updatelijst").

## Conventions
- License (2026-11-29, Guus: no paid copies, but Stremio may adopt it): PolyForm Noncommercial 1.0.0 plus an
  additional permission for Stremio's developers (any use, commercial included). Versions before 2026-11-29 were MIT.
- Never put passwords or tokens in chat or code; Guus enters credentials himself.
- Commit trailers: Co-Authored-By: Claude.
- Releases (2026-11-28, Guus found the many versions messy): keep all releases and tags (the usual convention), but
  bundle changes and only release when Guus asks ("maak een build"). Every release gets a section in CHANGELOG.md
  (Keep a Changelog, user-facing English); android.yml uses that section as the GitHub release notes.
- Guus allows Claude to merge its own PRs into main without asking (said 2026-11-27), then release:
  run android.yml manually on main with `release_tag` = v<version> (creates the tag/release + APK); Guus starts the
  Codemagic "iOS release" build for that tag himself.
