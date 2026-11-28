# Athan — Prayer Times & Quran

A single-page Islamic companion app: prayer times, adhan audio, full Quran recitation and a qibla compass. Plain HTML/CSS/JS bundled with Vite, no framework.

## Features

- **Prayer times** — daily times for any city via [aladhan.com](https://aladhan.com/prayer-times-api), with Hijri date and a live countdown to the next prayer. The countdown is computed in the *selected city's* timezone (from the API `meta.timezone`), so it stays correct when you look up a city abroad.
- **Calculation methods** — ISNA, MWL, Umm al-Qura, Egyptian, Diyanet, Karachi, Gulf, Moscow.
- **Athan** — four adhan styles, with a synthesized tone as a last-resort fallback if every stream host is unreachable.
- **Quran** — all 114 surahs, Mishary Al-Afasy recitation, searchable, with auto-advance to the next surah.
- **Qibla** — bearing to the Kaaba from your coordinates (Geolocation API, falls back to a default location if permission is denied).

## Development

```bash
npm install
npm run dev      # http://localhost:4000
npm run build    # → dist/
npm run preview  # serve dist/
```

## Project layout

```
index.html               markup for all five panels
src/main.js              app controller: state, rendering, countdown, navigation
src/data/surahs.js       surah metadata, prayer names, athan sources
src/modules/prayers.js   aladhan API client + next-prayer logic
src/modules/audio.js     FallbackAudio / AthanManager / QuranManager
src/modules/qibla.js     qibla bearing + geolocation
src/utils/helpers.js     time formatting, progress bar, toast
src/style.css            all styling (CSS variables in :root)
```

## Deployment

Vercel is the deployment target: `vercel.json` builds to `dist/` and serves from the domain root (`base: '/'`).

`vite.config.js` reads `VITE_BASE`, so the same code also works under a subpath. GitHub Pages is currently **not enabled** on this repository, which made the old Pages workflows fail (and the two of them cancelled each other on every push), so they were removed. To publish on Pages later: enable it under *Settings → Pages → Source: GitHub Actions*, then build with `VITE_BASE=/athan-app/` before uploading `dist/`.

## Data sources

| Data | Source |
| --- | --- |
| Prayer times, Hijri date | `api.aladhan.com` |
| Quran recitation | `cdn.islamic.network` |
| Adhan audio | `islamcan.com` |
