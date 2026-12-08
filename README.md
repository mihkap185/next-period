# Next Period

A free planner for students, built around the school day. Tasks are laid out in three parts (before school, in school, after school) using your own bell schedule, with the rest of the week underneath.

**Live:** https://next-period.pages.dev

- **No account, no server copy.** Everything is stored in your browser (IndexedDB). Export a JSON backup from Customize at any time.
- **Your hours, day by day.** Set school hours for each weekday, plus one-off special days (late starts, finals, days off).
- **Canvas.** Assignments, due dates and missing work sync in automatically (access token, or the calendar feed if your school turns tokens off). Handing something in on Canvas ticks it off here.
- **Repeating events.** Practices, lessons, clubs: weekly, every other week, daily or monthly, with one-day skips.
- **Themes.** Six presets, or build your own from three colors. Lines and greys are mixed from them automatically. Choice of font and density.
- **Small.** React, Vite and Tailwind, with no other runtime dependencies.

## Run it locally

```sh
git clone https://github.com/mihkap185/next-period
cd next-period
npm install
npm run dev
```

`npm run build` writes a static site to `dist/`.

## How it's put together

| Path | What it is |
|---|---|
| `index.html`, `src/site/` | Landing page, with the real Today screen running on sample data |
| `app/index.html`, `src/app/` | The planner (`/app/`): shell, router, Customize page |
| `src/components/Today.tsx` | Today screen: timeline, the three columns, this week / coming up |
| `src/lib/store.ts` | State, IndexedDB persistence, cross-tab sync |
| `src/lib/dates.ts` | Local-date helpers, school-day resolution, day blocks |
| `src/lib/themes.ts` | Theme presets and the three-color theme engine |
| `src/lib/demo.ts` | Made-up sample data (dates relative to today) |
| `src/lib/canvas.ts` | Canvas API + calendar-feed client, and the merge into tasks |
| `src/lib/events.ts` | Repeating-event rules |
| `server/relay.ts`, `functions/api/relay.ts` | The Canvas relay (Pages Function; also mounted by `vite dev`) |
| `public/_redirects` | Cloudflare Pages routing for `/app/*` |

## The Canvas relay

Canvas doesn't send CORS headers, so a browser can't call it directly. `/api/relay` is a stateless Cloudflare Pages Function that forwards a single GET and returns the answer. It only allows `https://*.instructure.com`, only `/api/v1/*` (with a Bearer token) or `/feeds/calendars/*.ics`, and only same-origin callers. Nothing is logged or stored; the token stays in your browser and is left out of exported backups.

## Deploying

Built for Cloudflare Pages: build command `npm run build`, output directory `dist`. Node version comes from `.node-version`.

## Roadmap

- [x] Today, school hours, special days, themes
- [x] Canvas assignments, due dates and missing work
- [x] Repeating events
- [ ] Diary, ideas, opportunities and goals pages
- [ ] ⌘K search
