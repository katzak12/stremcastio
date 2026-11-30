# Changelog

What's new in each version of StremCastio. Newest first.
The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/); versions follow [Semantic Versioning](https://semver.org/).

## [0.9.7] - 2026-11-30
### Added
- "Next episode in 20 s" card at the end of an episode, like Netflix: "Play now" skips the credits, "Cancel" stops after this episode. Also in the remote.
### Changed
- The remote has no Cast icon any more (it only repeated "Stop casting").
- The start screen explains in one place how to get a link from Stremio (no separate "How to use" card); the extra link field shows only on Android.
- After the "next episode" countdown, the next episode starts at once instead of a second countdown.
- One note about sound the TV can't play, instead of up to three.
- Automatic reloads no longer overlap: right after casting only the start-up check reloads, and nothing reloads while the app is still preparing a video.
- New installs also get the phone's language as a subtitle language (next to English).
- The main screen code is split into smaller parts (no visible change).
### Removed
- The relay's video pass-through (picking another audio track through your own relay). The app now switches to a version with Dolby sound or uses Real-Debrid; no video ever passes through any relay.
- Unused build setups (GitHub iOS build that never ran, a duplicate Codemagic workflow that used build minutes on every change).
- The old "Cast to TV" entry inside Stremio (add-on on the relay, stream list in the app); it was already gone from the app's screens.
- About 400 lines of unused texts.

## [0.9.6] - 2026-11-29
### Changed
- A film or episode whose sound your TV can't play (TrueHD/DTS) is switched by itself to the same quality with Dolby sound, so it plays directly (4K stays 4K) and starts at once. "Use the original anyway" goes back. Real-Debrid's conversion is only used when no such version exists.

## [0.9.5] - 2026-11-29
### Fixed
- Real-Debrid conversion: the app first fetches the start of the converted video itself (Real-Debrid's first answer is slow), then casts, so the TV no longer gives up on "Default Media Receiver".
- Continuing halfway through Real-Debrid's conversion warns that it can take a few minutes (it converts from the start).
- Real-Debrid conversion (other audio track, TrueHD/DTS): the app now asks for Real-Debrid's 1080p H.264 stream, which every Chromecast plays. The "original" stream it used before is 4K H.264 Baseline, which TVs didn't start.
### Added
- Screenshots in AltStore/SideStore and in the README.
- When the sound has to be converted by Real-Debrid (TrueHD/DTS, or another audio track picked), the app says it plays in 1080p and offers a version with Dolby sound in full quality. "Find a version that plays" also shows when the TV can't play a video.
### Changed
- One place to cast: the Cast icon at the top is gone. "Cast to TV" connects to your TV (or lets you pick one) and casts right away; "Change TV" picks another one.
- Subtitle choices in the remote are numbered when several have the same language ("English 1", "English 2").

## [0.9.4] - 2026-11-29
### Fixed
- When the TV only shows "Default Media Receiver" and nothing starts, the app loads the video again by itself.
- After casting, the TV is put back at the right spot if it jumps far ahead (seen with Real-Debrid streams).
- "Continue watching" no longer offers a spot you never reached: the position is only saved while the TV really plays.

## [0.9.3] - 2026-11-29
### Changed
- License: PolyForm Noncommercial 1.0.0 (free to use and change, not to sell), with permission for Stremio to adopt it. Earlier versions stay MIT.
- Introduction: the Stremio example shows a 4K stream, so nobody thinks the app is limited to 1080p.

## [0.9.2] - 2026-11-29
### Added
- "Report a problem" (Settings → More settings → Info, and on the error screen): opens a GitHub issue with the app version and diagnostics filled in; links and keys are left out.
### Changed
- New app icon: a white play button between cast waves, on purple (designed by Guus).
- Introduction: the Stremio picture now looks like Stremio's long-press menu, with "Copy video download link" lit up.

## [0.9.1] - 2026-11-29
### Changed
- Settings → Info, README and the AltStore description say StremCastio is a fan project, not affiliated with Stremio.
- A newly copied link no longer shows a second Paste card; a small "Link copied" label appears next to Paste instead.

## [0.9.0] - 2026-11-28
First stable version: everything from 0.8.0 to 0.8.2, tested where possible, plus:
### Fixed
- Android: opening a stream from Stremio as external player now passes the title and subtitles to the app.
- iPhone: the "copied link" card only appears for a newly copied link (the code for this was missing from the builds).

## [0.8.2] - 2026-11-28
### Added
- Stream add-ons: pick Torrentio, AIOStreams, Comet or MediaFusion from a list, open its setup page and paste your link.
- Streams marked as cached (⚡) by Comet, MediaFusion and AIOStreams are shown as ready to play.

## [0.8.1] - 2026-11-28
### Changed
- The app starts in your phone's language; you can change it on the first page of the introduction.

## [0.8.0] - 2026-11-28
### Changed
- New introduction: four pictures that show what to tap.
- Settings show only languages, subtitle style and the subtitle relay; the rest is under "More settings".
### Removed
- The "Cast button in Stremio" add-on card.
### Added
- When the shared subtitle relay is full for the day, the app offers to set up your own.

## [0.7.3] - 2026-11-28
### Fixed
- Reconnects to the TV much faster after you come back to the app.

## [0.7.2] - 2026-11-28
### Added
- Play the next episode from the remote, and a 10-second countdown to it when an episode ends.
### Fixed
- The next episode is recognised for streams picked through Stremio.

## [0.7.1] - 2026-11-28
### Fixed
- "Reconnecting…" now reconnects by itself instead of waiting for you to tap the Cast icon.

## [0.7.0] - 2026-11-28
### Added
- Subtitles made for exactly your file are found first ("Best match").
- Your subtitle choice is remembered per series; the next episode uses it, and your spoken language.
- "Copy diagnostics" in Settings.
### Fixed
- The "copied link" card only shows for a newly copied link.

## [0.6.4] - 2026-11-28
### Fixed
- Playing after a long pause reloads the video instead of loading forever.
- An error screen with "Try again" instead of the app closing.

## [0.6.3] - 2026-11-28
### Fixed
- Audio tracks without a language are no longer called English.

## [0.6.2] - 2026-11-28
### Changed
- The stream list shows quality, audio, languages and size clearly.

## [0.6.1] - 2026-11-28
### Fixed
- The Cast button in Stremio opens a list of streams in the app.

## [0.6.0] - 2026-11-27
### Added
- Cast button inside Stremio, card for a copied link, update notice.

## [0.5.2] - 2026-11-27
### Added
- "What you need" step in the introduction.

## [0.5.1] - 2026-11-27
### Changed
- The shared subtitle relay is the default again (subtitles only); your own relay is optional.

## [0.5.0] - 2026-11-27
### Changed
- Own subtitle relay by default (reverted in 0.5.1).

## [0.4.0] - 2026-11-27
### Added
- Real-Debrid: other spoken languages and DTS/TrueHD sound through Real-Debrid streaming.

## [0.3.3] - 2026-11-26
### Added
- First-run introduction.

## [0.3.2] - 2026-11-26
### Added
- Set up your own subtitle relay with one button.

## [0.3.1] - 2026-11-26
### Changed
- "Stop casting" at the bottom of the remote.

## [0.3.0] - 2026-11-26
### Changed
- Less clutter: audio and subtitles each open their own menu.

## [0.2.9] - 2026-11-26
### Changed
- Only the app's own remote; subtitles can be switched while playing.

## [0.2.8] - 2026-11-26
### Fixed
- The now-playing bar shows reliably.

## [0.2.7] - 2026-11-26
### Fixed
- The now-playing bar with a chosen audio track.

## [0.2.6] - 2026-11-26
### Fixed
- Casting works with one tap; automatic retry when the TV fails to start.

## [0.2.5] - 2026-11-26
### Added
- Full-screen remote.

## [0.2.2] - 2026-11-25
### Added
- Choose the spoken language (audio track) of the file.

## [0.2.1] - 2026-11-25
### Fixed
- Subtitle style is applied on the TV; casting connects to the last TV.

## [0.2.0] - 2026-11-25
### Added
- First release: cast from Stremio to a Chromecast with subtitles.
