# Next Period

A free planner for students, built around the school day. Tasks and Canvas assignments are laid out in three parts (before school, in school, after school) using your own bell schedule, with grades, a diary, activity hours, ideas, opportunities and goals alongside.

No account and no server copy: everything lives in your browser.

![Today: the day split around school hours, with Canvas tasks, repeating events and missing work](docs/screenshots/today.png)

## Features

- **Today.** A greeting, your day as a row of 15-minute squares, and Morning / In school / Evening columns. Overdue work moves to a Missing list; the rest of the week sits underneath.
- **Your hours, day by day.** School hours per weekday, plus one-off special days (late starts, finals, days off).
- **Canvas.** Assignments, due dates, missing work and course grades sync in (access token, or the calendar feed if your school turns tokens off). Handing something in on Canvas ticks it off here.
- **Repeating events.** Practices, lessons, clubs: weekly, every other week, daily or monthly, with one-day skips.
- **Grades.** Enter scores as you get them back, with optional category weights and a target per class. Canvas grades show alongside.
- **Diary, Activity, Ideas, Opportunities, Goals.** A daily journal with mood and streaks; hours per activity with CSV export; an idea board with tags; deadlines for competitions, programs and scholarships; goals and a college list.
- **Search and create from anywhere.** <kbd>⌘K</kbd> searches everything; <kbd>C</kbd> creates anything.
- **Themes.** Six presets, or build your own from three colors. Lines and greys are mixed from them automatically. Choice of font and density.
- **Works offline.** Installs to your Dock or home screen and keeps working without a connection; Canvas catches up when you're back online.
- **Accessible.** Keyboard-first, screen-reader labels throughout, and every theme's text meets WCAG AA contrast (checked with axe-core).
- **Yours.** Data is stored in IndexedDB in your browser, syncs across tabs, and exports to a JSON file (without your Canvas token).

| | |
|---|---|
| ![Grades with weighted categories](docs/screenshots/grades.png) | ![Search across everything](docs/screenshots/search.png) |
| ![Idea board](docs/screenshots/ideas.png) | ![Opportunities by deadline](docs/screenshots/opportunities.png) |

<p align="center"><img src="docs/screenshots/mobile.png" alt="Today on a phone" width="300"></p>

Screenshots use the built-in sample data (Customize → Load sample data).

## Run it locally

```sh
git clone https://github.com/mihkap185/next-period
cd next-period
npm install
npm run dev
```

`npm run build` writes a static site to `dist/`.

## How it's put together

React, Vite, Tailwind and TypeScript, with no other runtime dependencies.

| Path | What it is |
|---|---|
| `index.html`, `src/site/` | Landing page, with the real Today screen running on sample data |
| `app/index.html`, `src/app/` | The planner (`/app/…`): shell, router, search palette, pages |
| `src/components/Today.tsx` | Today: timeline, columns, events, Missing, this week / coming up |
| `src/lib/store.ts` | State, IndexedDB persistence, cross-tab sync |
| `src/lib/canvas.ts` | Canvas API + calendar-feed client, and the merge into tasks |
| `src/lib/grades.ts` | Weighted and points-based class grades |
| `src/lib/events.ts` | Repeating-event rules |
| `src/lib/themes.ts` | Theme presets and the three-color theme engine |
| `src/lib/demo.ts` | Made-up sample data (dates relative to today) |
| `server/relay.ts`, `functions/api/relay.ts` | The Canvas relay (Pages Function; also mounted by `vite dev`) |
| `server/sw.js` | Service worker; the build fills in the exact files to keep offline |
| `public/_redirects` | Cloudflare Pages routing for `/app/*` |

## The Canvas relay

Canvas doesn't send CORS headers, so a browser can't call it directly. `/api/relay` is a stateless Cloudflare Pages Function that forwards a single GET and returns the answer. It only allows `https://*.instructure.com`, only `/api/v1/*` (with a Bearer token) or `/feeds/calendars/*.ics`, and only same-origin callers. Nothing is logged or stored; the token stays in your browser and is left out of exported backups.

## Deploying

Built for Cloudflare Pages: build command `npm run build`, output directory `dist`. Node version comes from `.node-version`.

## License

MIT. See [LICENSE](LICENSE).
