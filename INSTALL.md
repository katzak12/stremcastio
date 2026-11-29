# StremCastio installeren · Installing StremCastio

Gratis, voor iPhone en Android. · Free, for iPhone and Android.

**Je hebt nodig · You need:** Stremio (met je eigen add-ons/debrid · with your own add-ons/debrid) en een Chromecast.

**AltStore/SideStore-bron · source:**

```
https://github.com/katzak12/stremcastio/releases/latest/download/altstore-source.json
```

---

## 🇳🇱 Nederlands

> **Fanproject.** StremCastio is niet van Stremio en wordt niet door Stremio gemaakt of ondersteund. Ik heb het gemaakt
> omdat ik een cast-knop miste in Stremio, en casten via VLC niet genoeg was: de ondertiteling kwam niet mee naar de tv.
> Ondertitels gaan via een gratis Cloudflare-relay (standaard een gedeelde, of je eigen); de video gaat rechtstreeks
> van je debrid-dienst naar de tv.

### iPhone met AltStore Classic (aanrader als je een Mac of pc hebt)

1. Installeer **AltServer** op je Mac of Windows-pc en zet daarmee **AltStore Classic** op je iPhone (zie altstore.io, kies *AltStore Classic*, **niet** *AltStore PAL*).
2. Zet op je iPhone **Ontwikkelaarsmodus** aan: *Instellingen → Privacy en beveiliging → Ontwikkelaarsmodus*. Je iPhone herstart.
3. Open AltStore → tab **Sources** → **+** → plak de bron-link hierboven.
4. Tik bij StremCastio op **Free** / **Install**.
5. Klaar. AltStore vernieuwt de app elke 7 dagen vanzelf, zolang AltServer op je computer draait en je op hetzelfde wifi zit. Nieuwe versies verschijnen als update in AltStore.

### iPhone met SideStore (geen computer meer nodig na het instellen)

1. Installeer **SideStore** volgens sidestore.io (één keer een computer nodig).
2. Zet **Ontwikkelaarsmodus** aan (zie hierboven).
3. Open SideStore → **Sources** → **+** → plak de bron-link hierboven → installeer StremCastio.
4. SideStore vernieuwt de app zelf op je iPhone.

### iPhone met Sideloadly (zonder app-winkel)

1. Download **StremCastio.ipa** van de [nieuwste release](https://github.com/katzak12/stremcastio/releases/latest).
2. Open Sideloadly op je Mac/pc, sluit je iPhone aan, sleep de IPA erin, vul je Apple ID in en klik **Start**.
3. Op de iPhone: *Instellingen → Algemeen → VPN en apparaatbeheer* → je Apple ID → **Vertrouw**, en zet Ontwikkelaarsmodus aan.
4. Elke 7 dagen opnieuw doen.

**Let op bij een gratis Apple ID:** maximaal 3 van zulke apps tegelijk.

### Android

1. Open op je telefoon de [nieuwste release](https://github.com/katzak12/stremcastio/releases/latest) en download **StremCastio.apk**.
2. Open het bestand en sta "installeren uit onbekende bronnen" toe.

### Wat je nodig hebt

- **Stremio** met de **Torrentio**-add-on en een **debrid-dienst** (Real-Debrid aangeraden), ingesteld in Torrentio. Zonder debrid draait een stream op je telefoon en kan de tv er niet bij.
- Je telefoon op **hetzelfde wifi** als de Chromecast of Google TV.
- iPhone: tik **Sta toe** als StremCastio vraagt om apparaten op je lokale netwerk te zoeken. Per ongeluk geweigerd? *Instellingen → StremCastio → Lokaal netwerk* aanzetten.

### Gebruiken

- **iPhone:** houd in Stremio een stream ingedrukt → *Kopieer video download link* → open StremCastio → tik op **Plakken** → **Cast naar je tv**.
- **Android:** Stremio → *Instellingen → Speler → Externe speler* → "Laat Android kiezen", en kies StremCastio bij het starten van een stream.
- Andere gesproken taal of geluid in DTS/TrueHD: dat regelt de app via je Real-Debrid (met een Torrentio-link vanzelf). Zonder Real-Debrid: kies streams met **DD5.1** of **DDP5.1** in de naam.

---

## 🇬🇧 English

> **Fan project.** StremCastio is not made, endorsed or supported by Stremio. I made it because I missed a cast button in
> Stremio, and casting through VLC wasn't enough: the subtitles didn't reach the TV. Subtitles go through a free
> Cloudflare relay (a shared one by default, or your own); the video goes straight from your debrid service to the TV.

### iPhone with AltStore Classic (recommended if you have a Mac or PC)

1. Install **AltServer** on your Mac or Windows PC and use it to put **AltStore Classic** on your iPhone (see altstore.io, choose *AltStore Classic*, **not** *AltStore PAL*).
2. Turn on **Developer Mode**: *Settings → Privacy & Security → Developer Mode*. Your iPhone restarts.
3. Open AltStore → **Sources** tab → **+** → paste the source link above.
4. Tap **Free** / **Install** next to StremCastio.
5. Done. AltStore refreshes the app every 7 days while AltServer runs on your computer on the same Wi-Fi. New versions show up as updates in AltStore.

### iPhone with SideStore (no computer needed after setup)

1. Install **SideStore** following sidestore.io (needs a computer once).
2. Turn on **Developer Mode** (see above).
3. Open SideStore → **Sources** → **+** → paste the source link above → install StremCastio.
4. SideStore refreshes the app on the iPhone itself.

### iPhone with Sideloadly (no app store)

1. Download **StremCastio.ipa** from the [latest release](https://github.com/katzak12/stremcastio/releases/latest).
2. Open Sideloadly on your Mac/PC, connect your iPhone, drop in the IPA, enter your Apple ID and click **Start**.
3. On the iPhone: *Settings → General → VPN & Device Management* → your Apple ID → **Trust**, and turn on Developer Mode.
4. Repeat every 7 days.

**With a free Apple ID:** at most 3 such apps at a time.

### Android

1. On your phone, open the [latest release](https://github.com/katzak12/stremcastio/releases/latest) and download **StremCastio.apk**.
2. Open it and allow installing from unknown sources.

### What you need

- **Stremio** with the **Torrentio** add-on and a **debrid service** (Real-Debrid recommended) set up in Torrentio. Without debrid a stream runs on your phone and the TV can't reach it.
- Your phone on the **same Wi-Fi** as the Chromecast or Google TV.
- iPhone: tap **Allow** when StremCastio asks to find devices on your local network. Declined by accident? Turn on *Settings → StremCastio → Local Network*.

### Using it

- **iPhone:** in Stremio, long-press a stream → *Copy video download link* → open StremCastio → tap **Paste** → **Cast to TV**.
- **Android:** Stremio → *Settings → Player → External player* → "Let Android choose", then pick StremCastio when you start a stream.
- Another spoken language, or DTS/TrueHD sound: the app handles it through your Real-Debrid (automatic with a Torrentio link). Without Real-Debrid, pick streams with **DD5.1** or **DDP5.1** in the name.
