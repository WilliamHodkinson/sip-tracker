# SIP Tracker

Personal points-based habit tracker PWA. All data stays on-device (localStorage). No backend, no accounts.

## Files

- `index.html` / `styles.css` / `app.js` — the app (3 screens: Tracker, History, Pillars)
- `config.js` — **all tuning lives here**: pillars, habits, point values, caps, tier thresholds. Edit this file to change the scoring system; no other code changes needed. After editing, bump `CACHE_VERSION` in `sw.js` so installed devices pick up the change.
- `manifest.json` + `sw.js` + `icons/` — PWA installability and offline support

## Running locally (on this PC)

No Node/Python needed — a PowerShell static server is included:

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File C:\Projects\.claude\serve.ps1
```

Then open http://localhost:8321/

## Getting it onto the Pixel 8

PWA install ("Add to Home Screen" with offline support) requires the page to be served over **HTTPS** (localhost is exempt, but your phone can't see your PC's localhost). Easiest free options — note the *code* is hosted, but your data never leaves the phone:

1. **GitHub Pages** (recommended): push this folder to a GitHub repo (can be private with Pages enabled via Actions, or public), enable Pages, then open the URL in Chrome on the Pixel → menu → *Add to Home screen* → *Install*.
2. **Netlify / Cloudflare Pages**: drag-and-drop the folder in their dashboard, open the generated URL on the phone, install.

After install it works fully offline; the hosted copy is only needed again when you ship an update (bump `CACHE_VERSION` in `sw.js` when you do).

## Data

Stored under the `sip-tracker-v1` key in localStorage, keyed by date (`YYYY-MM-DD`), e.g.:

```json
{ "days": { "2026-07-07": { "habits": ["health-run", "sleep-bed10"], "notes": "..." } } }
```

To back up: Chrome DevTools → Application → Local Storage → copy the value (an export button is a good v2 candidate).
