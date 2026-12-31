# Product Roadmap — James Winfield

The site has real content — blog posts, a projects page backed by `projects.json`, and a career
timeline — but they don't reference each other, so a visitor reading one post has no path to the
rest. Everything below is scored against four jobs:

- **Acquisition** — brings new visitors in
- **Engagement** — deepens a single visit
- **Retention** — earns a repeat visit
- **Fun** — no metric, just delight

Every feature is broken into a **PR sequence** — each step small enough for a human to review in
about 15 minutes. Genuinely atomic changes are left as one PR. Tick a step off once its PR merges.

## Now (ship in weeks — reuses existing infra)

### 1. Related posts — *Engagement, Retention*
"You might also like" links at the bottom of a blog post, so a visit doesn't dead-end after one
article.

- [x] Pure function matching posts by shared tags/topic (reads whatever metadata the posts already
  carry) + tests.
- [x] Component rendering the related-posts list on the post page.

### 2. Post → project cross-links — *Engagement*
Where a blog post discusses a project also listed in `projects.json`, link between them —
improving existing pages rather than building new ones.

- [x] A matching function keying posts to `projects.json` entries by name/slug — pure function +
  tests.
- [x] A "related project" callout on the post page, and a "posts about this" link on `projects.tsx`.

### 3. Article structured data — *Acquisition, SEO*
Article/Person structured data on blog posts and the homepage so search engines understand
authorship and content type.

- [x] **One PR.** A single JSON-LD block added to the post template and homepage from fields that
  already exist.

## Next (this quarter — moderate new build)

### 4. Tags/topics — *Acquisition, Engagement*
A simple tag taxonomy across posts, with a tag listing page — the foundation the related-posts
matcher (feature 1) can use instead of ad-hoc heuristics.

- [x] Add a `tags` field to post frontmatter/metadata — schema-only change, no UI.
- [x] A tag listing page and per-tag filtered view.
- [x] Tag chips shown on each post, linking to the tag page.

### 4b. Expand the projects — *Acquisition, Engagement*
More projects, more about each one, and a page of its own for each. **Do this before feature 5's
line config step**, so the Projects Line is planned around the real number of projects. Every new
project needs a `zone` (feature 5).

- [x] Add optional `url`, `repo` and `status` (`live` | `in progress` | `retired`) fields to
  `ProjectProps`, fill them in for the existing projects, and show them on `/projects`. Includes tests.
- [x] Add the projects missing from `projects.json`, one PR per project or small batch. **Needs James:**
  he picks the projects and writes each one's why, learn and different text; don't invent it.
- [x] `/projects/[slug]` pages, built ahead of time from `projects.json`: slug helper, page with
  title, description and structured data, and sitemap entries in `scripts/generate-feeds.js`.
  Includes tests.
- [x] Link to the new pages from `/projects` and from the related-project callout on posts.

### The Railway (features 5–9)
The site's content as a model railway that becomes the homepage: **Central** in the middle, with
**Lines** running out through City, Suburbs and Countryside **Zones**, **Stations** for projects,
**Halts** for featured posts, and **Trains** run by a real **Timetable**. Terms are defined in
`GLOSSARY.md`, and the key decisions are recorded in `docs/adr/0001`–`0003`. Nothing changes for
visitors until feature 9: everything before it lives at `/railway`, behind a cookie flag.
Everything is built ahead of time or runs in the browser, so it all works on the static site; only
the cookie flag needs a few lines of Worker code.

### 5. Railway foundations — *Fun*
A hidden `/railway` page, plus the data the Railway is built from. No visible change for visitors.

- [x] Cookie gate in a small Cloudflare Worker (`cloudflare/worker.js`, routed with
  `run_worker_first: ["/railway*"]`): `/railway` returns 404 unless the `railway=on` cookie is set,
  and `/railway?unlock=<word>` sets it. The word is the `RAILWAY_UNLOCK_WORD` Worker secret, compared
  in constant time. Every other path is served straight from the static files. Placeholder page,
  `noindex`, left out of the sitemap. Includes tests. *(The site is a static export, so Next's
  `proxy.ts` can't run; this replaces it.)*
- [x] Add a `zone` field (`city` | `suburbs` | `countryside`) to every `projects.json` entry and to
  `ProjectProps`. Tests fail if a project has none. No UI change.
- [x] Line config: types for Line, Stop and Zone, plus a config listing the Projects Line (from
  `projects.json`) and the first Blog Line (from one WordPress category). Validation tests.
- [x] Featured posts query: posts tagged `featured` for each Blog Line's category, newest first,
  at most 8 per Line. Tests use the mocked API.
- [x] `buildRailway()`: a pure function that turns the config and content into Stops placed in
  Slots by Zone, and warns when a Line is full. Includes tests.

### 6. 2D network map — *Fun, Engagement*
The Railway as a server-rendered SVG map in which every Stop is a real link. This is also the
permanent fallback for phones, reduced motion and browsers without WebGL.

- [x] Track geometry as data: hand-drawn routes for the Loop, the Projects Line and the first Blog
  Line, with Slot coordinates. A test checks every Slot lies on its Line.
- [x] Static SVG map on `/railway`: Zones, Loop, Lines, Central, and Stations and Halts as links.
  No animation yet.
- [ ] Stop cards: clicking or focusing a Stop opens its summary (a project's screenshot and why; a
  post's excerpt) with a link through. Keyboard and screen-reader pass.
- [ ] Junctions and Signals drawn (static), plus Interchange styling for Stops on two Lines (uses
  the matcher from feature 2).
- [ ] Phone layout for the map, plus e2e tests: 404 without the cookie, works with it, and every
  Stop link resolves.

### 7. Timetable and moving trains — *Fun*
Trains that share track, wait at Signals and switch at Junctions, all from a Timetable worked out
in advance (ADR 0003).

- [x] Track graph: Lines, Loop, Junctions and Signal sections built from the geometry. Includes
  tests.
- [x] Timetable module: a collision-free schedule for one Train per Line over a repeating cycle.
  Tests prove no two Trains are ever on the same section of track, and the module fails loudly if
  that can't be done.
- [ ] Playback: a pure function from a time to every Train's position and heading and every
  Signal's state. Tests cover pausing and resuming at the same point.
- [ ] Trains on the 2D map: each Line's own decorative Train moving by playback, with Stop/Start,
  respecting reduced motion.
- [ ] Tours: ride a Line's Train, where each Stop's card opens on arrival, with a keyboard-operable
  "Next stop" control.

### 8. 3D layout — *Fun*
The same Railway as a 3D model railway, loaded on top of the 2D map (ADR 0001).

- [ ] Add react-three-fiber, loaded only on `/railway` after the 2D map renders. A capability
  check (WebGL, wide screen, no reduced-motion preference) decides whether 3D loads at all. Check
  that other pages' bundle sizes don't change.
- [ ] Baseboard and terrain from the shared geometry: city blocks in the middle, then suburbs, then
  countryside, with the Loop, the Lines, and tunnels and bridges.
- [ ] Stations and Halts as clickable 3D buildings with labels, opening the same Stop cards.
- [ ] Project-themed station buildings (a pub for PubDB, a weather station for the weather site, a
  carvery for Roast Dinners).
- [ ] Trains, Signals and Junctions in 3D, driven by the same playback, with steam and lamps.
- [ ] Camera: orbit and zoom, following a Train for a Tour, plus a day/night switch.
- [ ] Performance pass: a frame-time budget on a mid-range laptop, pausing when the tab is hidden
  or the Railway is off screen.

### 9. Homepage switchover — *Acquisition, Engagement*
The Railway becomes `/`, and only once the 3D layout is finished. Each step can be reverted on its
own.

- [ ] Move today's homepage (intro, hire CTA, about sections) unchanged to a new `/about` page, add
  it to the nav, and move feature 3's structured data with it.
- [ ] Central: links to `/about`, the hire CTA as Central's ticket office, and "All posts" linking
  to `/blog`.
- [ ] Railway "Menu" button: a real button, styled as a station sign and first in tab order, that
  opens the existing nav over the layout. Includes tests.
- [ ] Railway SEO: title, description and social-sharing tags; remove `noindex`; add to the sitemap.
- [ ] The switch: `/` serves the Railway, `/railway` redirects to `/`, the cookie flag is removed,
  and the e2e navigation tests are updated. Reverting this one PR rolls the homepage back.

## Later (bigger bets)

### 10. Timeline Line — *Fun, Engagement*
- 👤 **Needs James:** write the real list of career/life milestones for `timeline.json` — each
  one's date, title and summary, in his own words, plus which zone (`city` | `suburbs` |
  `countryside`) it belongs to. This is personal history only James can supply accurately; don't
  invent it. Blocks the step below.
- [ ] `timeline.json` with milestones (date, title, summary, zone). Data only; the WordPress
  Timeline page is unchanged.
- [ ] Timeline Line config, with a heritage Train.
- [ ] Route and Slots drawn for the Timeline Line, with the Timetable recomputed.

### 11. More Lines — *Fun, Engagement*
- [ ] One PR per new Line: a config entry for a WordPress category, its route and Slots drawn by
  hand (ADR 0002), and the Timetable recomputed.

### Ideas, not scheduled
- A departures board at Central listing the latest posts.
- A tech-stack freight Line carrying technologies between the projects that used them.

## Yarn 4 migration — *Tech debt*

Yarn 1 is frozen (security fixes only), and Cloudflare Workers Builds defaults to Yarn 4. Until this
is done, a Cloudflare build needs `"packageManager": "yarn@1.22.22"` to stay on Yarn 1. Migrate the repo.
**Wait until the trial run in croydon-chicken-mile has landed cleanly**, then follow the same steps.

- [ ] Switch to Yarn 4 in one PR: `corepack enable` + `yarn set version stable`; add `.yarnrc.yml` with
  `nodeLinker: node-modules` (not Plug'n'Play); set `packageManager` to the exact Yarn 4 version; replace
  glob `resolutions` keys (`**/pkg` → `pkg`); regenerate `yarn.lock`; in CI run `corepack enable`
  before install and change `--frozen-lockfile` to `--immutable`. The lockfile diff is big but mechanical,
  so keep everything else out of this PR. Check that install, build, lint and tests pass locally and on the
  hosting build.
- [ ] Update docs and scripts for Yarn 4 commands (`yarn upgrade` → `yarn up`, README setup steps).

---
*James Winfield — product roadmap, updated 22 December 2026*
