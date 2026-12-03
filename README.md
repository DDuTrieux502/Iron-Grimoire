# Iron Grimoire

A gamified workout, habit, and meditation tracker with Solo Leveling-inspired progression.

## Features
- **Password-protected profiles** — SHA-256 hashed, per-profile auth
- **Iron** — Weightlifting tracker with exercise demos, PR tracking, rest timer
- **Discipline** — Habit tracker with dot calendar, streaks, custom + preset habits
- **Mind** — Meditation timer with journal, breathing animation
- **3 separate XP pools** with 90 levels each (E-Rank → Monarch)
- **75 achievements** across Iron, Discipline, Mind, and Cross-Pillar
- **Daily & weekly quests** with live progress tracking
- **Prestige system** — Ascend at max rank for permanent XP multiplier
- **Multi-profile** — Separate password-protected accounts per device

## Free data sources (no API keys, no accounts)
The app calls three free public APIs straight from the browser, so there's nothing to configure. They need a connection. Offline, the app works as before and you fill things in by hand.

| Where | API | What it does | Terms |
|---|---|---|---|
| Lore → Add / Edit Book | [Open Library](https://openlibrary.org/developers/api) | Search by title, author, or ISBN; fills title, author, page count, and cover | Free; covers fetched by cover ID (not rate-limited) |
| Stride → Log Run | [Open-Meteo](https://open-meteo.com) | "Read the Sky" fills the weather chip and saves °F, feels-like, humidity, and wind with the run. GPS runs read it automatically | Free for non-commercial use (<10k calls/day); CC BY 4.0, credited in-app |
| Iron → exercise ⓘ | [wger](https://wger.de) | Lifts without a built-in form guide can be bound to a wger entry (muscles, equipment, steps, demo image) | Free and open source; content CC-BY-SA, credited in-app |

Privacy: weather lookups send coordinates rounded to ~1 km, and coordinates are never stored with a run. Bound exercises are cached on the device so they open offline.

## Deploy to Vercel (Easiest — Free)

1. Push this folder to a GitHub repo
2. Go to [vercel.com](https://vercel.com) and sign in with GitHub
3. Click "New Project" → Import your repo
4. Vercel auto-detects Vite — just click **Deploy**
5. Done. You get a URL like `iron-grimoire.vercel.app`

## Run Locally

```bash
npm install
npm run dev
```

Opens at `http://localhost:5173`

## Build for Production

```bash
npm run build
```

Output goes to `dist/` folder — can be hosted anywhere static.
