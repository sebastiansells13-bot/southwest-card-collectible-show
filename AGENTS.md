# AGENTS.md

Instructions for AI coding assistants (Claude Code, Copilot, etc.) working in this repo.
This file describes **this specific client site** — the Southwest Card & Collectible
Show (SWCCS), Las Cruces NM — cloned from `client-site-starter`. Keep it up to date as
the site diverges from the template.

## This site

- **Brand**: matches the client's pink sticker logo (`img/brand/logo-pink.png`,
  1200px, plus `-600` and `-small`; transparent, used in the hero, header, footer,
  About page and the floor-map corner art): a flat, sticker-style look, not neon.
  Near-black background (the floor maps and flyers are pink on black too), the
  logo's hot pink (`$color-accent` #fa6599) and cream (`$color-text` #fcf0d7),
  pink-tinted charcoal panels, and dark text on pink buttons (cream on pink fails
  AA). Shadows are flat: big pink type and buttons get a hard deep-pink offset
  (`$glow`, `$color-accent-shade`), panels a pink outline (`$glow-box`), and the
  home hero, About logo panel and CTA panel the logo's layered pink / black / cream
  outline (`$sticker-box`). Snow caps with icicles (`img/brand/snow-cap.svg`, white
  with pale blue-grey shading and a black outline like the logo's; the `snow-caps`
  mixin in `components.scss`) sit on ribbon banners, the CTA panel and the featured
  sponsor tier. The rounded-top "arch" panels and ribbon banners come from the
  original flyers. Fonts are Anton (headings), Bangers (the "Free Entry!" script)
  and Inter (body), self-hosted. Every colour lives in
  `src/_includes/css/variables.scss`, and the picker colours there keep open
  (cream outline), your pick (pink), requested (gold stripes) and taken (grey with
  a red-orange X) apart. The winter-neon blue palette and blue logo, and the older
  neon-orange palette, are in git history if the client goes back.
  Icons are cut from the logo: `favicon-32.png` (the mountain mark on near-black)
  and `apple-touch-icon.png` (the full logo on dark charcoal). Pages without their own flyer or
  image share `img/brand/social-preview.jpg` (1200×630, `metadata.defaultImage`);
  show pages and news posts keep their flyer as the link preview.
- **Hosting**: GitHub Pages at the custom domain https://swccshows.com, behind the
  Cloudflare proxy (registered and DNS on Cloudflare: apex A/AAAA records to GitHub
  Pages and a `www` CNAME to `sebastiansells13-bot.github.io`, all proxied).
  - SSL/TLS is **Full, not Full (strict)**, so the site keeps working even if GitHub's
    own certificate fails to renew behind the proxy (GitHub's cert expires
    2027-01-24; check Settings → Pages around then).
  - Always Use HTTPS is on, and the "Add security headers" Managed Transform adds
    X-Frame-Options, X-Content-Type-Options and a referrer policy. HSTS is off on
    purpose (it's sticky); turn it on only if the site will stay HTTPS-only.
  - To roll back, set the records to DNS only.
  - Cloudflare Email Obfuscation is on for the zone; mailto links are wrapped in
    `<!--email_off-->` so they stay plain links.
  - The site deploys with GitHub Actions, so the custom domain is set in repo
    Settings → Pages, not by a `CNAME` file.
  `pathPrefix` is `/`; `metadata.json` `url` is the one place the domain lives in code
  (canonicals, sitemap, feed, JSON-LD, robots.txt, llms.txt all read it).
- **Events**: `src/events/*.md` (CMS "Shows & Trade Days"). The `upcoming` / `past`
  filters split them by build date (the deploy workflow also rebuilds at 07:10, 13:10 and 19:10 UTC so
  past shows roll off on their own); the soonest upcoming event is featured in the home
  hero, with its title shown under the logo when it isn't the flagship show. Each event gets a page at `/shows/<file-slug>/`. Optional `entryPrice` (number)
  and `entryNote`/`entryNoteEs` make an event paid; blank means free, and the event
  page, home hero, calendar text, computed description and JSON-LD
  (`isAccessibleForFree`, offer price) all follow it. Optional `endDate` makes a
  multi-day show (it stays upcoming through its last day; dates render via
  `macros/event-when.njk`). A blank `time` shows "Hours coming soon", skips the countdown and
  makes the .ics/Google entries all-day. `time` is general-entry hours; optional
  `endTime` is the last day's hours when they differ. VIP early entry was removed in
  Dec 2026; see VIP-EARLY-ENTRY.md to restore. `eventTimes(date, time, endDate, endTime)` returns `days`
  (each day's start/end), which gives a multi-day show one .ics VEVENT and one Google
  link per day, and lets the countdown skip the night between days.
- **Flyers & maps**: events take `promos` (`image`, `alt`, `altEs`) for giveaway flyers,
  vendor maps and other pre-show graphics, shown in a "Flyers & maps" section with the
  same gallery component and lightbox.
- **Show recaps**: events take `gallery` (`image`, `alt`, `altEs`) and `galleryCredit`;
  `components/gallery.njk` renders them and `js/gallery.js` adds the lightbox. The
  `thumb` filter maps `/img/...` to `/thumbs/...` and an `eleventy.after` hook builds
  540px thumbnails with sharp (outside `/img` so the dev server finds them).
- **Calendar + countdown**: `shows-ics.njk` paginates events into
  `/shows/<slug>.ics`; `components/calendar-buttons.njk` adds Google Calendar and .ics
  links on upcoming shows (`isUpcoming` filter). The `ics-lines` transform folds the
  files' long lines and writes CRLF endings. "Get a table" shows only on the next show's
  page, since the table map covers one show. `js/countdown.js` runs on the home hero.
- **Other pages**: `/visit/` (`visit.json`), `/vendors/directory/`
  (`vendorDirectory.json`, `js/directory.js` search/filter; specialties reuse
  `booking.categories` for Spanish labels via `toMap`), `/sponsors/packages/`
  (`sponsors.packages`, plus the sponsor inquiry form in
  `components/sponsor-form.njk` → `js/inquiry-form.js`, posting to
  `sponsors.packages.formEndpoint` or else `booking.formEndpoint`). The table request
  form asks for a `directory_link` and the sponsor form for a `sponsor_link`; the
  organizer copies those into the CMS by hand.
- **Sponsors**: `/sponsors/` has one section per show from `sponsors.shows` (CMS
  "Sponsors by Show": `show` date, `sponsors`, `flyers`). The `sponsorShows` filter
  pairs each group with the event of that date (upcoming first, then past; unmatched
  dates are skipped). A sponsor with a `link` renders as a single `<a>` box. There's
  no "presenting sponsor" banner any more.
- **News**: `src/posts/*.md`, served at `/news/<file-slug>/`, shown as an
  Instagram-style grid.
- **Share button**: `components/share.njk` on show and news pages. The bar in
  `js/vendor/` and `css/_share-bar.scss` is vendored unmodified (see
  `js/vendor/NOTICE.md`); `js/share-init.js` mounts it and remounts on a language switch.
  Its Instagram option draws a Story or Post image in the browser from the page's
  `og:image`. The bar brings its own English and Spanish labels, so they aren't in `i18n.json`.
- **Table picker**: `/vendors/#pick-a-table`. Floor geometry is in
  `src/_data/floorLayout.js` (traced from the February 27–28, 2027 show map, 155
  tables, in the map image's own 2000×893 pixel units; the October 2026 layout is in
  git history). `flow` in the same file lists SVG paths (floor units) drawn as cream traffic-flow arrows in the walkway and into the Entrance, in a click-through overlay; keep them off table numbers. A landmark with `image` draws decorative art (the logo) in the empty
  corner, and `minWidth` keeps the map wide enough to read on phones (it scrolls).
  Taken tables get a red X (`$red-x` in `variables.scss`). Each reserved table can
  carry a `category` (one of `booking.categories`); the home page's "What's on the
  floor" tally is built from Taken tables by category with the `floorTally` filter
  (no hand-entered counts). Which tables are taken lives in `booking.json` (CMS "Table Booking"), which lists only
  non-open tables. The form posts to `booking.formEndpoint`: FormSubmit's AJAX endpoint for
  tables@swccshows.com (forwarded by Cloudflare Email Routing to swccshow@gmail.com).
  A response counts as sent only when its JSON says `success: "true"`, since FormSubmit
  returns 200 before the inbox has activated the form. `_honey` is FormSubmit's honeypot
  and `_template=table` formats the email. With no endpoint it falls back to a
  prefilled email or a copyable summary. Spots are confirmed by the organizer, never auto-booked.
- **Show desk (optional, off by default)**: `worker/` is a separate Cloudflare Worker with
  D1 that holds requested tables for 48 hours and runs free giveaway drawings. The site
  uses it only when `booking.deskEndpoint` is set; blank means no requests to it, no
  `/giveaway/` page and no CSP change. If it can't be reached, table requests still go
  out by email, so keep that path working on its own. Holds are grouped by a slug of
  `booking.showDate`, so rewording that date mid-show drops current holds from the map.
  `MAX_TABLES` and `TABLE_COUNT` in `worker/wrangler.toml` must match `booking.maxTables`
  and the floor plan. It isn't deployed by CI; setup is in `worker/README.md`, tests are
  `npm run test:worker`.
- **Accessibility** (WCAG 2.2 AA; audited December 2026):
  - Each checked form field has its own `data-error-for` message, filled by
    `js/field-errors.js` from `form.err.<field name>` in `i18n.json`. A new required
    field needs both.
  - `zones` in `floorLayout.js` describes the table layout in words above the map;
    update it whenever the floor plan changes, along with `vendors.mapAlt`.
  - Posts take `imageAlt`/`imageAltEs` (blank uses the title). Names and details that
    are only on a flyer or map go in the post's text, in both languages.
  - Event cards have one link, in the title, stretched over the whole card; don't link the
    flyer separately. Links that repeat (directory, calendar) name the shop or day, and a
    link that opens a new tab says so (`link.newTab`).
- **Spanish toggle**: same contract as julia-ketsaa-remax. `src/_includes/js/i18n.js`
  + `i18n-runtime.js` (passthrough-copied to `/js/`) swap `data-i18n` keys from
  `src/_data/i18n.json` (inlined as `#i18n-data`), plus `data-i18n-attr`,
  `data-i18n-placeholder`, `data-i18n-date` and `data-i18n-title-es`. CMS content uses
  optional `…Es` fields rendered with `macros/bilingual.njk` (`data-i18n-lang`). Any new
  visitor-facing string needs a key in `i18n.json` or an `Es` field. English visitors
  see the text in the template, not the key's `en` value, so change both. The choice is
  stored in localStorage; `base.njk` hides the page (`i18n-pending`) until Spanish is
  applied so there's no English flash. Client-side only, so no Spanish SEO.
- **Booking on/off**: `booking.open` (CMS "Taking Vendor Requests") decides whether
  `vendors.njk` includes the picker at all; when off it shows `closedMessage` instead.
- **SEO**: `base.njk` builds the title (`seoTitle` or `title` + " · SWCCS"; the home page
  uses `metadata.homeTitle`), description, canonical, Open Graph/Twitter tags and
  includes `components/structured-data.njk` (Organization on every page, WebSite on
  home, Event on show pages, BlogPosting on news). Event titles and descriptions come
  from `eleventyComputed` in `src/events/events.json`; event hours are parsed into ISO
  times in America/Denver by the `eventTimes` filter, so keep the CMS "Hours" field in
  the "10 AM – 5 PM" shape. `sitemap.xml.njk` is hand-rolled so URLs keep the path
  prefix; pages with `noindex: true` are left out. `optimize-media.mjs` only rewrites
  `src`/`href` to WebP, so og:image and JSON-LD keep the JPG for link previews.
  `robots.txt` and `llms.txt` only take effect at a domain root.
- **Security**:
  - CSP is a `<meta>` in `base.njk` (GitHub Pages can't send headers):
    `script-src 'self'`, so never add inline `<script>` code; put it in
    `src/_includes/js/`. JSON data blocks (`application/json`, `ld+json`) are fine and
    go through the `jsonld` filter, which escapes `<`.
  - The form endpoints' origins are added to `connect-src`/`form-action` automatically.
  - Every href that comes from the CMS goes through `safeUrl`, which allows only
    http(s), mailto, tel or a site path; the form endpoint must be https.
  - Rich-text CMS fields render as HTML: editors are repo collaborators, so they're
    trusted, and the CSP blocks any script that slips into that HTML.
  - Actions are pinned to commit SHAs and Dependabot updates them weekly.
  - Fonts are self-hosted in `src/_includes/fonts/` (Latin subset), so `font-src` is
    `'self'`. The only third parties in the CSP are Cloudflare Web Analytics and the
    form endpoint.
- **Analytics**: Cloudflare Web Analytics beacon in `base.njk`, token in
  `metadata.json` `analyticsToken` (public by design). The Web Analytics site is set to
  manual ("JS Snippet installation") so Cloudflare's proxy doesn't inject a second
  beacon; keep it that way.
- **Page copy**: `src/_data/{home,vendors,sponsors,about,business}.json`, all editable
  in the CMS.
- **Images**: flyers from Instagram live in `src/_includes/img/posts/`; sponsor logos go
  in `src/_includes/img/sponsors/`. The logo is `img/brand/logo-pink.png` (1200px, trimmed
  from the client's file).

## Commands

- **Dev**: `npm start` (runs Sass + Eleventy with hot reload at http://localhost:8080/;
  writes generated pages to `dev/`, serves images/CSS/fonts straight from `src/`, and
  cleans `dev/` and `docs/` on startup and shutdown)
- **Build**: `npm run build` (cleans output, compiles Sass, builds the Eleventy site with
  original, unoptimized media into `docs/`)
- **CI build**: `npm run build:ci` (GitHub Actions only — runs `npm run build`, then
  optimizes referenced images with `scripts/optimize-media.mjs`)

## Architecture

- **SSG**: Eleventy (11ty) v3, static output, no server runtime
- **Input**: `src/` — Markdown and Nunjucks (`.njk`) templates
- **Dev output**: `dev/` (generated pages only; removed when `npm start` stops)
- **Production output**: `docs/` (generated, not committed; built in CI, deployed via
  GitHub Actions to GitHub Pages)
- **Templates**: Nunjucks for layouts and pages; Markdown for blog posts
- **Styling**: Sass, compiled from `src/_includes/css/index.scss` to a content-hashed,
  cache-busted `index.<hash>.css` (see `assetPaths` in `eleventy.config.cjs`)
- **Content editing**: Pages CMS (`.pages.yml`) — the client edits structured content
  (shows, news, sponsors, page copy) through a GitHub-authenticated web UI with no
  code exposure. See `CMS-GUIDE.md` for the client-facing walkthrough.
- **Data**: `src/_data/business.json` holds the client's name, tagline, contact info,
  and social links — pulled from the intake worksheet. Reference it in templates rather
  than hardcoding business details.
- **Deployment**: pushes to `main` build the site and deploy to GitHub Pages;
  pull requests run the build to catch errors but do not deploy.

## Code style

- 2-space indentation, LF line endings, trim trailing whitespace, UTF-8 (per `.editorconfig`)
- Template formats: `.md`, `.njk`, `.html`
- Dates: UTC, Luxon filters `readableDate` (display) / `htmlDateString` (machine-readable)
- Passthrough assets live under `src/_includes/{img,favicons}`; don't reference images
  from anywhere else or the build won't copy them
- Don't hardcode content that a non-technical client might want to change — put it in
  `src/_data/` or a Pages CMS collection instead

## Adding a new page

1. Create `src/<page-name>.njk` with front matter `layout: layouts/page.njk`
2. Add it to `src/_data/navigation.json` if it belongs in the nav
3. If the client should be able to edit its content, add a matching entry to `.pages.yml`

## Adding a new content type to the CMS

1. Add a `collection` block to `.pages.yml` (see the `posts` entry as a template)
2. Create the corresponding Nunjucks layout under `src/_includes/layouts/`
3. Add a listing/index template if the content type needs its own index page
4. Document the new field set in `CMS-GUIDE.md` in plain language for the client

## What NOT to do

- Don't commit `dev/` or `docs/` — both are build output
- Don't make the site depend on a backend: it's static by design, and the show desk in
  `worker/` is an optional extra
- Don't remove the `assetPaths` content-hashing — it's what makes the CDN cache safe
  to set far-future/immutable
