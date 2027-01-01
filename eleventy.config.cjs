const { DateTime } = require("luxon");
const { createHash } = require("node:crypto");
const { readFileSync, existsSync } = require("node:fs");
const pluginRss = require("@11ty/eleventy-plugin-rss").default;
const pluginNavigation = require("@11ty/eleventy-navigation");
const markdownIt = require("markdown-it");
const markdownItAnchor = require("markdown-it-anchor");

const isProduction = process.env.ELEVENTY_ENV === "production";
const outputDirectory = isProduction ? "docs" : "dev";

// Content-address an asset so production caching can be immutable and
// far-future without ever serving a stale file after a deploy.
function contentHash(filePath) {
  if (!existsSync(filePath)) return "dev";
  return createHash("sha256").update(readFileSync(filePath)).digest("hex").slice(0, 12);
}

const assetFiles = {
  stylesheet: "src/_includes/css/index.css",
};
const assetPaths = {
  stylesheet: `/assets/css/index.${contentHash(assetFiles.stylesheet)}.css`,
};

module.exports = function (eleventyConfig) {
  eleventyConfig.addPlugin(pluginRss);
  eleventyConfig.addPlugin(pluginNavigation);

  eleventyConfig.setUseGitIgnore(false);
  eleventyConfig.ignores.add("**/.DS_Store");
  eleventyConfig.watchIgnores.add("**/.DS_Store");
  eleventyConfig.setDataDeepMerge(true);
  eleventyConfig.addGlobalData("assetPaths", assetPaths);

  eleventyConfig.addLayoutAlias("page", "layouts/page.njk");
  eleventyConfig.addLayoutAlias("post", "layouts/post.njk");

  eleventyConfig.addFilter("readableDate", (dateObj) =>
    DateTime.fromJSDate(dateObj, { zone: "utc" }).toFormat("dd LLL yyyy")
  );

  // https://html.spec.whatwg.org/multipage/common-microsyntaxes.html#valid-date-string
  eleventyConfig.addFilter("htmlDateString", (dateObj) =>
    DateTime.fromJSDate(dateObj, { zone: "utc" }).toFormat("yyyy-LL-dd")
  );

  eleventyConfig.addFilter("longDate", (dateObj) =>
    DateTime.fromJSDate(dateObj, { zone: "utc" }).toFormat("cccc, LLLL d, yyyy")
  );
  // First day of a same-year range: "Saturday, February 27 – Sunday, February 28, 2027"
  eleventyConfig.addFilter("longDateNoYear", (dateObj) =>
    DateTime.fromJSDate(dateObj, { zone: "utc" }).toFormat("cccc, LLLL d")
  );
  // Plain-text date range for meta descriptions: "Saturday–Sunday, February
  // 27–28, 2027" within one month, else two full dates.
  eleventyConfig.addFilter("dateRangeText", (dateObj, endObj) => {
    const a = DateTime.fromJSDate(dateObj, { zone: "utc" });
    if (!endObj) return a.toFormat("cccc, LLLL d, yyyy");
    const b = DateTime.fromJSDate(endObj, { zone: "utc" });
    return a.hasSame(b, "month")
      ? `${a.toFormat("cccc")}–${b.toFormat("cccc")}, ${a.toFormat("LLLL d")}–${b.toFormat("d, yyyy")}`
      : `${a.toFormat("cccc, LLLL d, yyyy")} – ${b.toFormat("cccc, LLLL d, yyyy")}`;
  });
  eleventyConfig.addFilter("usDate", (dateObj) =>
    DateTime.fromJSDate(dateObj, { zone: "utc" }).toFormat("LLL d, yyyy")
  );
  // Spanish page titles: "27–28 feb 2027", "27 feb – 1 mar 2027" or "3 abr 2027"
  eleventyConfig.addFilter("esDateRange", (dateObj, endObj) => {
    const es = (d) => DateTime.fromJSDate(d, { zone: "utc" }).setLocale("es");
    const a = es(dateObj);
    const b = endObj ? es(endObj) : a;
    if (a.hasSame(b, "day")) return a.toFormat("d LLL yyyy");
    if (a.hasSame(b, "month")) return `${a.toFormat("d")}–${b.toFormat("d LLL yyyy")}`;
    return `${a.toFormat(a.hasSame(b, "year") ? "d LLL" : "d LLL yyyy")} – ${b.toFormat("d LLL yyyy")}`;
  });
  eleventyConfig.addFilter("monthShort", (dateObj) =>
    DateTime.fromJSDate(dateObj, { zone: "utc" }).toFormat("LLL")
  );
  // "Sat" — labels each day's hours on a multi-day show.
  eleventyConfig.addFilter("weekdayShort", (date) =>
    (date instanceof Date ? DateTime.fromJSDate(date, { zone: "utc" }) : DateTime.fromISO(String(date))).toFormat("ccc")
  );
  // "Saturday": the same label in full, for screen readers.
  eleventyConfig.addFilter("weekdayLong", (date) =>
    (date instanceof Date ? DateTime.fromJSDate(date, { zone: "utc" }) : DateTime.fromISO(String(date))).toFormat("cccc")
  );
  eleventyConfig.addFilter("yearNum", (dateObj) =>
    DateTime.fromJSDate(dateObj, { zone: "utc" }).year
  );
  eleventyConfig.addFilter("dayNum", (dateObj) =>
    DateTime.fromJSDate(dateObj, { zone: "utc" }).toFormat("d")
  );

  // Shows and trade days, soonest first. "Upcoming" includes today (in Las
  // Cruces time) so a show stays featured through show day. Event dates are
  // UTC midnight, so compare against today's date in UTC terms.
  eleventyConfig.addCollection("events", (api) =>
    api.getFilteredByGlob("src/events/*.md").sort((a, b) => a.date - b.date)
  );
  const startOfToday = () =>
    DateTime.fromISO(DateTime.now().setZone("America/Denver").toISODate(), { zone: "utc" }).toJSDate();
  // A multi-day show (optional `endDate`) stays upcoming through its last day.
  const lastDay = (e) => e.data.endDate || e.date;
  eleventyConfig.addFilter("upcoming", (events) => events.filter((e) => lastDay(e) >= startOfToday()));
  eleventyConfig.addFilter("isUpcoming", (date) => date >= startOfToday());
  // Sponsors page: pair each sponsor group (CMS "Show" date) with its event,
  // upcoming shows first (soonest first), then past ones (latest first).
  // Groups whose date matches no event are skipped.
  eleventyConfig.addFilter("sponsorShows", (groups, events) => {
    const byDate = new Map(
      events.map((e) => [DateTime.fromJSDate(e.date, { zone: "utc" }).toISODate(), e])
    );
    const today = startOfToday();
    const paired = (groups || [])
      .map((g) => {
        const key = g.show instanceof Date
          ? DateTime.fromJSDate(g.show, { zone: "utc" }).toISODate()
          : String(g.show || "").slice(0, 10);
        const event = byDate.get(key);
        return event && { ...g, event, upcoming: lastDay(event) >= today };
      })
      .filter(Boolean);
    return [
      ...paired.filter((g) => g.upcoming).sort((a, b) => a.event.date - b.event.date),
      ...paired.filter((g) => !g.upcoming).sort((a, b) => b.event.date - a.event.date),
    ];
  });
  eleventyConfig.addFilter("past", (events) =>
    events.filter((e) => lastDay(e) < startOfToday()).reverse()
  );

  // "What's on the floor" on the home page: tables marked Taken in the CMS,
  // counted by their "What they sell" category, in the order of the
  // booking categories. Categories with no tables yet are left out.
  eleventyConfig.addFilter("floorTally", (tables, categories) => {
    const taken = (tables || []).filter((t) => String(t.status || "Taken") === "Taken");
    const counts = new Map();
    for (const t of taken) if (t.category) counts.set(t.category, (counts.get(t.category) || 0) + 1);
    return {
      total: taken.length,
      rows: (categories || [])
        .map((c) => ({ ...c, count: counts.get(c.label) || 0 }))
        .filter((c) => c.count > 0),
    };
  });

  // booking.json lists only tables that aren't open; key them by number so
  // the floor map can look each table up.
  eleventyConfig.addFilter("byTableNumber", (list) =>
    Object.fromEntries((list || []).map((t) => [String(t.number), t]))
  );

  // Structured data helpers for event pages. Hours come from the CMS as text
  // ("10 AM – 5 PM"); turn them into ISO times in Las Cruces time. A two-day
  // show passes its `endDate`: it opens on the first day and closes on the
  // last. `endHours` (optional "Last Day Hours") is the last day's hours when
  // they differ; any days in between use `hours`. `days` lists each day's own
  // start and end, for per-day calendar entries and the countdown. With no
  // hours yet (blank field) the times are plain dates and `allDay` is true,
  // so calendars get an all-day entry.
  eleventyConfig.addFilter("eventTimes", (dateObj, hours, endDateObj, endHours) => {
    const first = DateTime.fromJSDate(dateObj, { zone: "utc" });
    const last = endDateObj ? DateTime.fromJSDate(endDateObj, { zone: "utc" }) : first;
    if (last < first) {
      throw new Error(
        `Event "endDate" (${last.toISODate()}) is before its start date (${first.toISODate()}). ` +
          "Fix the dates in the show's CMS entry (src/events/)."
      );
    }
    const at = (day, t) =>
      DateTime.fromObject(
        { year: day.year, month: day.month, day: day.day, hour: t.hour, minute: t.minute },
        { zone: "America/Denver" }
      );
    // "10 AM", "10:30 a.m." and "Noon" → { hour, minute }
    const parse = (text) =>
      [...String(text || "").matchAll(/(\d{1,2})(?::(\d{2}))?\s*([AP])\.?M\b|\bnoon\b/gi)].map((m) =>
        m[1]
          ? { hour: (Number(m[1]) % 12) + (m[3].toUpperCase() === "P" ? 12 : 0), minute: Number(m[2] || 0) }
          : { hour: 12, minute: 0 }
      );
    const allDay = () => ({ start: first.toISODate(), end: last.toISODate(), allDay: true, days: [] });
    const found = parse(hours);
    if (!String(hours || "").trim()) return allDay();
    if (found.length < 2) {
      console.warn(`[eventTimes] Could not read two times from hours "${hours}"; treating ${first.toISODate()} as all-day.`);
      return allDay();
    }
    let lastFound = found;
    if (String(endHours || "").trim()) {
      const parsed = parse(endHours);
      if (parsed.length >= 2) lastFound = parsed;
      else console.warn(`[eventTimes] Could not read two times from last-day hours "${endHours}"; using "${hours}".`);
    }
    const days = [];
    for (let day = first; day <= last; day = day.plus({ days: 1 })) {
      const f = +day === +last && +last !== +first ? lastFound : found;
      const start = at(day, f[0]);
      const end = at(day, f[1]);
      if (!(end > start)) {
        console.warn(
          `[eventTimes] Hours "${hours}"${f === lastFound && endHours ? ` / "${endHours}"` : ""} end at or before they start; treating ${first.toISODate()} as all-day.`
        );
        return allDay();
      }
      const iso = (d) => d.toISO({ suppressMilliseconds: true });
      days.push({ date: day.toISODate(), start: iso(start), end: iso(end) });
    }
    return { start: days[0].start, end: days[days.length - 1].end, allDay: false, days };
  });

  // All-day calendar dates: "20270227". `icsEndDate` is the day after the last
  // day, since .ics and Google Calendar treat an all-day end as exclusive.
  eleventyConfig.addFilter("icsDate", (iso) => DateTime.fromISO(String(iso)).toFormat("yyyyLLdd"));
  eleventyConfig.addFilter("icsEndDate", (iso) =>
    DateTime.fromISO(String(iso)).plus({ days: 1 }).toFormat("yyyyLLdd")
  );

  // "680 E University Ave, Las Cruces, NM 88001" → schema.org PostalAddress parts
  eleventyConfig.addFilter("addressParts", (address) => {
    const parts = String(address || "").split(",").map((p) => p.trim());
    const [region, postalCode] = (parts[2] || "NM").split(/\s+/);
    return {
      "@type": "PostalAddress",
      streetAddress: parts[0] || "",
      addressLocality: parts[1] || "Las Cruces",
      addressRegion: region,
      ...(postalCode ? { postalCode } : {}),
      addressCountry: "US",
    };
  });

  // Search-result text for shows. The city comes from the address ("…, Las
  // Cruces, NM 88001"), so a Mesilla show says Mesilla; "Show" (or no kind)
  // reads "Card Show"; other kinds ("Trade Day", "TCG Show") are used as typed.
  const addressCity = (address) => String(address || "").split(",")[1]?.trim() || "Las Cruces";
  const addressRegion = (address) => String(address || "").split(",")[2]?.trim().split(/\s+/)[0] || "NM";
  eleventyConfig.addFilter("eventCity", addressCity);
  eleventyConfig.addFilter("eventPlace", (address) => `${addressCity(address)}, ${addressRegion(address)}`);
  const kindLabel = (kind) => (!kind || /^show$/i.test(String(kind).trim()) ? "Card Show" : String(kind).trim());
  eleventyConfig.addFilter("eventKindLabel", kindLabel);
  // "Feb 27–28, 2027", "Feb 27 – Mar 1, 2027" or "Oct 24, 2026"
  const shortRange = (dateObj, endObj) => {
    const a = DateTime.fromJSDate(dateObj, { zone: "utc" });
    if (!endObj) return a.toFormat("LLL d, yyyy");
    const b = DateTime.fromJSDate(endObj, { zone: "utc" });
    if (a.hasSame(b, "day")) return a.toFormat("LLL d, yyyy");
    if (a.hasSame(b, "month")) return `${a.toFormat("LLL d")}–${b.toFormat("d, yyyy")}`;
    if (a.hasSame(b, "year")) return `${a.toFormat("LLL d")} – ${b.toFormat("LLL d, yyyy")}`;
    return `${a.toFormat("LLL d, yyyy")} – ${b.toFormat("LLL d, yyyy")}`;
  };
  eleventyConfig.addFilter("dateRangeShort", shortRange);
  // Home page meta description: names the next upcoming show so it rolls over
  // by itself; falls back to the static text when nothing is scheduled.
  eleventyConfig.addFilter("homeDescription", (events, fallback) => {
    const next = events.filter((e) => lastDay(e) >= startOfToday())[0];
    if (!next) return fallback;
    const d = next.data;
    return `Card & collectible shows in Las Cruces, NM: sports cards, Pokémon, TCG and more. Next: ${shortRange(next.date, d.endDate)} at ${d.venue}${d.entryPrice ? "" : ", free entry"}.`;
  });

  // Links typed into the CMS (social, payment, maps, sponsors) only render if
  // they're http(s)/mailto/tel or a site path, so a pasted "javascript:" or
  // "data:" URL can never become a clickable script. Anything else → "#".
  eleventyConfig.addFilter("safeUrl", (url, { httpsOnly = false } = {}) => {
    const value = String(url || "").trim();
    if (!value) return "";
    if (/^\/(?![\/\\])/.test(value)) return httpsOnly ? "" : value;
    const allowed = httpsOnly ? /^https:\/\//i : /^(https?:\/\/|mailto:|tel:)/i;
    return allowed.test(value) ? value : httpsOnly ? "" : "#";
  });

  eleventyConfig.addFilter("urlOrigin", (url) => {
    try {
      return url ? new URL(url).origin : "";
    } catch {
      return "";
    }
  });

  // JSON for an inline <script> data block (JSON-LD, the i18n dictionary);
  // escaping "<" keeps CMS text from ever closing the script tag.
  eleventyConfig.addFilter("jsonld", (obj) => JSON.stringify(obj).replace(/</g, "\\u003c"));

  // .ics files need CRLF line endings and lines of at most 75 bytes (RFC 5545);
  // longer lines continue on the next one after a space.
  eleventyConfig.addTransform("ics-lines", function (content) {
    if (!(this.page.outputPath || "").endsWith(".ics")) return content;
    const fold = (line) => {
      const rows = [""];
      let bytes = 0;
      for (const ch of line) {
        const size = Buffer.byteLength(ch);
        if (bytes + size > 75) {
          rows.push(" ");
          bytes = 1;
        }
        rows[rows.length - 1] += ch;
        bytes += size;
      }
      return rows.join("\r\n");
    };
    return content.trim().split(/\r?\n/).map(fold).join("\r\n") + "\r\n";
  });

  // "2026-10-24T10:00:00-06:00" → "20261024T160000Z", the UTC form .ics files
  // and Google Calendar links expect.
  eleventyConfig.addFilter("utcStamp", (iso) => {
    const dt = DateTime.fromISO(String(iso), { setZone: true });
    if (!dt.isValid) return "";
    return dt.toUTC().toFormat("yyyyLLdd'T'HHmmss'Z'");
  });

  // Text for an .ics property: escape the characters RFC 5545 reserves.
  eleventyConfig.addFilter("icsText", (str) =>
    String(str || "").replace(/\\/g, "\\\\").replace(/([,;])/g, "\\$1").replace(/\r?\n/g, "\\n")
  );

  eleventyConfig.addFilter("isoDate", (dateObj) =>
    DateTime.fromJSDate(dateObj, { zone: "utc" }).toISODate()
  );

  // [{label: "Comics", labelEs: "Cómics"}] | toMap("label", "labelEs") → {Comics: "Cómics"}
  eleventyConfig.addFilter("toMap", (list, keyField, valueField) =>
    Object.fromEntries((list || []).map((item) => [item[keyField], item[valueField]]))
  );

  eleventyConfig.addFilter("head", (array, n) => {
    if (n < 0) return array.slice(n);
    return array.slice(0, n);
  });

  eleventyConfig.addFilter("slugify", (str) => {
    if (!str) return "";
    return str
      .toLowerCase()
      .replace(/['’]/g, "")
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "");
  });

  // During `npm start`, serve source images directly instead of copying
  // them into `dev/` on every rebuild. Production media is optimized by
  // the CI pipeline (scripts/optimize-media.mjs) after Eleventy runs.
  eleventyConfig.setServerPassthroughCopyBehavior("passthrough");
  // Gallery thumbnails: `"/img/recaps/a.jpg" | thumb` → "/thumbs/recaps/a.jpg",
  // generated after each build at THUMB_WIDTH from the source image, so CMS
  // uploads get thumbnails too. They live outside /img so the dev server
  // (which serves /img straight from src/) finds them in the output folder.
  const THUMB_WIDTH = 540;
  const thumbs = new Set();
  eleventyConfig.addFilter("thumb", (src) => {
    if (!src || !String(src).startsWith("/img/")) return src;
    thumbs.add(src);
    return "/thumbs/" + src.slice("/img/".length);
  });
  eleventyConfig.on("eleventy.after", async ({ dir }) => {
    const sharp = require("sharp");
    const { mkdirSync } = require("node:fs");
    const path = require("node:path");
    for (const src of thumbs) {
      const rel = src.slice("/img/".length);
      const input = path.join("src/_includes/img", rel);
      const output = path.join(dir.output, "thumbs", rel);
      if (!existsSync(input) || existsSync(output)) continue;
      mkdirSync(path.dirname(output), { recursive: true });
      await sharp(input).resize({ width: THUMB_WIDTH, withoutEnlargement: true }).jpeg({ quality: 78 }).toFile(output);
    }
  });

  // Give every local <img> that lacks them its real width and height, read
  // from the source file, so the browser reserves space before it loads (no
  // layout jump as flyers come in). CSS still sizes the image; the attributes
  // only set its aspect ratio. Covers CMS images, whose size isn't known in
  // the template.
  const imageSizes = new Map();
  eleventyConfig.addTransform("img-dimensions", async function (content) {
    if (!(this.page.outputPath || "").endsWith(".html")) return content;
    const sharp = require("sharp");
    const tags = [...content.matchAll(/<img\b[^>]*>/g)].filter(
      (m) => !/\swidth=/.test(m[0]) && /\ssrc="\/(?:img|thumbs)\/[^"]+"/.test(m[0])
    );
    for (const m of tags) {
      // Thumbnails (/thumbs/...) share their original's aspect ratio.
      const src = m[0].match(/\ssrc="\/(?:img|thumbs)\/([^"?#]+)"/)[1];
      if (!imageSizes.has(src)) {
        const file = "src/_includes/img/" + decodeURIComponent(src);
        imageSizes.set(src, existsSync(file) ? await sharp(file).metadata().catch(() => null) : null);
      }
    }
    return content.replace(/<img\b[^>]*>/g, (tag) => {
      if (/\swidth=/.test(tag)) return tag;
      const src = (tag.match(/\ssrc="\/(?:img|thumbs)\/([^"?#]+)"/) || [])[1];
      const meta = src && imageSizes.get(src);
      if (!meta || !meta.width) return tag;
      const wide = meta.width > meta.height * 1.2 ? " data-landscape" : "";
      return tag.replace(/^<img/, `<img width="${meta.width}" height="${meta.height}"${wide}`);
    });
  });

  eleventyConfig.addPassthroughCopy({ "src/_includes/img": "img" });
  eleventyConfig.addPassthroughCopy({
    [assetFiles.stylesheet]: assetPaths.stylesheet.slice(1),
  });
  eleventyConfig.addPassthroughCopy({ "src/_includes/favicons": "favicons" });
  eleventyConfig.addPassthroughCopy({ "src/_includes/js": "js" });
  eleventyConfig.addPassthroughCopy({ "src/_includes/fonts": "fonts" });
  
  eleventyConfig.addPassthroughCopy(".nojekyll");

  let markdownLibrary = markdownIt({
    html: true,
    breaks: true,
    linkify: true,
  }).use(markdownItAnchor, {
    permalink: markdownItAnchor.permalink.headerLink({ class: "direct-link", symbol: "#" }),
  });
  eleventyConfig.setLibrary("md", markdownLibrary);

  eleventyConfig.addShortcode("year", () => `${new Date().getFullYear()}`);

  return {
    templateFormats: ["md", "njk", "html", "liquid"],
    // Served from the root of swccshows.com (custom domain on GitHub Pages).
    pathPrefix: "/",
    markdownTemplateEngine: "njk",
    htmlTemplateEngine: "njk",
    dataTemplateEngine: "njk",
    dir: {
      input: "src",
      includes: "_includes",
      data: "_data",
      output: outputDirectory,
    },
  };
};
