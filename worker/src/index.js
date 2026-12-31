// Show desk: table holds and giveaway drawings for swccshows.com.
// Setup and organizer steps are in ../README.md.
import { rankEntries } from "./drawing.js";
import { deskPage } from "./desk.js";

const HOUR = 3600_000;
const DAY = 24 * HOUR;
const MAX_BODY = 4096;

class HttpError extends Error {
  constructor(status, code, extra = {}) {
    super(code);
    this.status = status;
    this.body = { error: code, ...extra };
  }
}

const json = (body, status = 200, headers = {}) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json", "cache-control": "no-store", "x-content-type-options": "nosniff", ...headers },
  });

const text = (value, max) => String(value ?? "").replace(/[\u0000-\u001f\u007f]+/g, " ").trim().slice(0, max);
const setting = (env, name, fallback) => {
  const n = Number(env[name]);
  return Number.isInteger(n) && n > 0 ? n : fallback;
};

function email(value) {
  const address = text(value, 254).toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(address)) throw new HttpError(400, "invalid_email");
  return address;
}

function name(value) {
  const n = text(value, 100);
  if (!n) throw new HttpError(400, "invalid_name");
  return n;
}

function showId(value) {
  const show = String(value ?? "");
  if (!/^[a-z0-9-]{3,120}$/.test(show)) throw new HttpError(400, "invalid_show");
  return show;
}

async function readBody(request) {
  const raw = await request.text();
  if (raw.length > MAX_BODY) throw new HttpError(413, "too_large");
  try {
    const body = JSON.parse(raw);
    if (body && typeof body === "object" && !Array.isArray(body)) return body;
  } catch { /* handled below */ }
  throw new HttpError(400, "invalid_json");
}

const encoder = new TextEncoder();
const hex = (buffer) => [...new Uint8Array(buffer)].map((b) => b.toString(16).padStart(2, "0")).join("");

// Visitor addresses are only ever stored keyed-hashed, to cap requests per connection.
async function ipHash(request, env) {
  const key = await crypto.subtle.importKey("raw", encoder.encode(env.ADMIN_TOKEN), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  return hex(await crypto.subtle.sign("HMAC", key, encoder.encode(request.headers.get("cf-connecting-ip") || "unknown")));
}

// Comparing digests keeps the comparison time independent of the token.
async function isAdmin(request, env) {
  const given = (request.headers.get("authorization") || "").replace(/^Bearer /, "");
  const [a, b] = await Promise.all([given, env.ADMIN_TOKEN].map((v) => crypto.subtle.digest("SHA-256", encoder.encode(v))));
  const x = new Uint8Array(a), y = new Uint8Array(b);
  let diff = 0;
  for (let i = 0; i < x.length; i += 1) diff |= x[i] ^ y[i];
  return diff === 0;
}

// --- Public: table holds ---

async function heldTables(env, show, now) {
  const { results } = await env.DB.prepare(
    `SELECT t.number, h.expires_at FROM hold_tables t JOIN holds h ON h.id = t.hold_id
     WHERE t.show = ? AND (h.expires_at IS NULL OR h.expires_at > ?) ORDER BY t.number`
  ).bind(show, now).all();
  return results;
}

async function createHold(request, env, now) {
  const body = await readBody(request);
  const show = showId(body.show);
  const max = setting(env, "MAX_TABLES", 6);
  const floor = setting(env, "TABLE_COUNT", 155);
  const tables = Array.isArray(body.tables) ? [...new Set(body.tables.map(Number))] : [];
  if (!tables.length || tables.length > max || tables.some((n) => !Number.isInteger(n) || n < 1 || n > floor)) {
    throw new HttpError(400, "invalid_tables");
  }
  const who = { name: name(body.name), business: text(body.business, 120), email: email(body.email) };
  const ip = await ipHash(request, env);

  // One vendor (or script) can't hold the whole floor. Confirmed tables don't count.
  const { held } = await env.DB.prepare(
    `SELECT COUNT(*) AS held FROM hold_tables t JOIN holds h ON h.id = t.hold_id
     WHERE h.expires_at > ? AND (h.email = ? OR h.ip_hash = ?)`
  ).bind(now, who.email, ip).first();
  if (held + tables.length > max) throw new HttpError(429, "hold_limit", { max });

  const id = crypto.randomUUID();
  const expiresAt = now + setting(env, "HOLD_HOURS", 48) * HOUR;
  try {
    // A D1 batch is one transaction: every table is held, or none are.
    await env.DB.batch([
      env.DB.prepare("DELETE FROM hold_tables WHERE hold_id IN (SELECT id FROM holds WHERE show = ? AND expires_at <= ?)").bind(show, now),
      env.DB.prepare("INSERT INTO holds (id, show, name, business, email, ip_hash, created_at, expires_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)")
        .bind(id, show, who.name, who.business, who.email, ip, now, expiresAt),
      ...tables.map((n) => env.DB.prepare("INSERT INTO hold_tables (show, number, hold_id) VALUES (?, ?, ?)").bind(show, n, id)),
    ]);
  } catch (error) {
    const taken = (await heldTables(env, show, now)).map((t) => t.number).filter((n) => tables.includes(n));
    if (taken.length) throw new HttpError(409, "tables_held", { tables: taken });
    throw error;
  }
  return json({ id, tables, expiresAt }, 201);
}

// --- Public: giveaways ---

const openGiveaway = (env) =>
  env.DB.prepare("SELECT id, title, title_es AS titleEs FROM giveaways WHERE status = 'open' ORDER BY created_at DESC LIMIT 1").first();

async function enter(request, env, giveawayId, now) {
  const body = await readBody(request);
  const who = { name: name(body.name), email: email(body.email) };
  const ip = await ipHash(request, env);
  const { count } = await env.DB.prepare("SELECT COUNT(*) AS count FROM entries WHERE giveaway_id = ? AND ip_hash = ?").bind(giveawayId, ip).first();
  // Generous, because phones at the show can share one address.
  if (count >= setting(env, "MAX_ENTRIES_PER_IP", 200)) throw new HttpError(429, "entry_limit");
  // The status check is inside the insert, so an entry can't slip in after the drawing.
  await env.DB.prepare(
    `INSERT INTO entries (id, giveaway_id, name, email, ip_hash, created_at)
     SELECT ?, id, ?, ?, ?, ? FROM giveaways WHERE id = ? AND status = 'open'
     ON CONFLICT (giveaway_id, email) DO NOTHING`
  ).bind(crypto.randomUUID(), who.name, who.email, ip, now, giveawayId).run();
  const open = await env.DB.prepare("SELECT 1 FROM giveaways WHERE id = ? AND status = 'open'").bind(giveawayId).first();
  if (!open) throw new HttpError(409, "giveaway_closed");
  // Same answer for a repeat entry, so the form can't reveal who has entered.
  return json({ ok: true }, 201);
}

// --- Organizer ---

async function listHolds(env, now) {
  const { results } = await env.DB.prepare(
    `SELECT h.id, h.show, h.name, h.business, h.email, h.created_at AS createdAt, h.expires_at AS expiresAt,
            GROUP_CONCAT(t.number) AS tables
     FROM holds h JOIN hold_tables t ON t.hold_id = h.id
     WHERE h.expires_at IS NULL OR h.expires_at > ? GROUP BY h.id ORDER BY h.created_at DESC`
  ).bind(now).all();
  return results.map((h) => ({ ...h, tables: h.tables.split(",").map(Number).sort((a, b) => a - b) }));
}

async function listGiveaways(env) {
  const { results } = await env.DB.prepare(
    `SELECT g.id, g.title, g.title_es AS titleEs, g.status, g.drawn_at AS drawnAt,
            (SELECT COUNT(*) FROM entries e WHERE e.giveaway_id = g.id) AS entries
     FROM giveaways g ORDER BY g.created_at DESC`
  ).all();
  return results;
}

const ranked = async (env, id) =>
  (await env.DB.prepare("SELECT name, email, rank, winner FROM entries WHERE giveaway_id = ? AND rank IS NOT NULL ORDER BY rank LIMIT 50").bind(id).all()).results;

async function draw(request, env, id, now) {
  const { winners } = await readBody(request);
  if (!Number.isInteger(winners) || winners < 1 || winners > 100) throw new HttpError(400, "invalid_winners");
  // Closing first freezes the entry list. Only one request can move closed → drawn.
  await env.DB.prepare("UPDATE giveaways SET status = 'closed' WHERE id = ? AND status = 'open'").bind(id).run();
  const { results } = await env.DB.prepare("SELECT id FROM entries WHERE giveaway_id = ? ORDER BY id").bind(id).all();
  if (!results.length) throw new HttpError(409, "no_entries");
  const claimed = await env.DB.prepare("UPDATE giveaways SET status = 'drawn', drawn_at = ? WHERE id = ? AND status = 'closed'").bind(now, id).run();
  if (!claimed.meta.changes) throw new HttpError(409, "already_drawn");
  const ranks = rankEntries(results.map((r) => r.id), winners);
  try {
    // One statement, so a large drawing is saved whole or not at all.
    await env.DB.prepare(
      `UPDATE entries SET rank = r.value ->> 'rank', winner = r.value ->> 'winner'
       FROM json_each(?) AS r WHERE entries.id = r.value ->> 'id'`
    ).bind(JSON.stringify(ranks.map((r) => ({ ...r, winner: Number(r.winner) })))).run();
  } catch (error) {
    await env.DB.prepare("UPDATE giveaways SET status = 'closed', drawn_at = NULL WHERE id = ?").bind(id).run();
    throw error;
  }
  return json({ results: await ranked(env, id) });
}

async function admin(request, env, path, now) {
  if (!(await isAdmin(request, env))) throw new HttpError(401, "unauthorized");
  const { method } = request;
  let m;
  if (method === "GET" && path === "/admin/overview") {
    return json({ holds: await listHolds(env, now), giveaways: await listGiveaways(env) });
  }
  if (method === "POST" && (m = path.match(/^\/admin\/holds\/([\w-]+)\/(confirm|release)$/))) {
    const result = m[2] === "confirm"
      // An expired hold can't be confirmed: someone else may already have the table.
      ? await env.DB.prepare("UPDATE holds SET expires_at = NULL WHERE id = ? AND (expires_at IS NULL OR expires_at > ?)").bind(m[1], now).run()
      : await env.DB.prepare("DELETE FROM holds WHERE id = ?").bind(m[1]).run();
    if (!result.meta.changes) throw new HttpError(404, "hold_not_found");
    return json({ ok: true });
  }
  if (method === "POST" && path === "/admin/giveaways") {
    const body = await readBody(request);
    const title = text(body.title, 120);
    if (!title) throw new HttpError(400, "invalid_title");
    if (await openGiveaway(env)) throw new HttpError(409, "giveaway_already_open");
    const id = crypto.randomUUID();
    await env.DB.prepare("INSERT INTO giveaways (id, title, title_es, created_at) VALUES (?, ?, ?, ?)").bind(id, title, text(body.titleEs, 120), now).run();
    return json({ id }, 201);
  }
  if (method === "POST" && (m = path.match(/^\/admin\/giveaways\/([\w-]+)\/draw$/))) return draw(request, env, m[1], now);
  if (method === "GET" && (m = path.match(/^\/admin\/giveaways\/([\w-]+)\/results$/))) return json({ results: await ranked(env, m[1]) });
  throw new HttpError(404, "not_found");
}

async function route(request, env, now) {
  const { pathname: path, searchParams } = new URL(request.url);
  const { method } = request;
  if (method === "GET" && path === "/desk") return deskPage();
  // Without a token nobody could confirm or release a hold, so refuse to run.
  if (!env.ADMIN_TOKEN || env.ADMIN_TOKEN.length < 24) throw new HttpError(503, "not_configured");
  if (path.startsWith("/admin/")) return admin(request, env, path, now);
  if (method === "GET" && path === "/holds") {
    return json({ tables: (await heldTables(env, showId(searchParams.get("show")), now)).map((t) => t.number) });
  }
  if (method === "POST" && path === "/holds") return createHold(request, env, now);
  if (method === "GET" && path === "/giveaway") return json({ giveaway: await openGiveaway(env) });
  const entry = path.match(/^\/giveaways\/([\w-]+)\/enter$/);
  if (method === "POST" && entry) return enter(request, env, entry[1], now);
  throw new HttpError(404, "not_found");
}

export default {
  async fetch(request, env) {
    const origin = request.headers.get("origin");
    const own = new URL(request.url).origin;
    const allowed = String(env.ALLOWED_ORIGINS || "").split(",").map((o) => o.trim()).filter(Boolean);
    const isPublic = !new URL(request.url).pathname.startsWith("/admin/");
    const cors = origin && isPublic && allowed.includes(origin)
      ? { "access-control-allow-origin": origin, "access-control-allow-headers": "content-type", "access-control-allow-methods": "GET, POST", vary: "Origin" }
      : { vary: "Origin" };
    if (request.method === "OPTIONS") return new Response(null, { status: 204, headers: cors });
    if (request.method === "POST" && origin !== own && !cors["access-control-allow-origin"]) return json({ error: "forbidden_origin" }, 403, cors);

    let response;
    try {
      response = await route(request, env, Date.now());
    } catch (error) {
      if (!(error instanceof HttpError)) console.error(error);
      response = error instanceof HttpError ? json(error.body, error.status) : json({ error: "server_error" }, 500);
    }
    for (const [key, value] of Object.entries(cors)) response.headers.set(key, value);
    return response;
  },

  // Daily: personal details don't outlive their use.
  async scheduled(_event, env) {
    const cutoff = Date.now() - setting(env, "KEEP_DAYS", 60) * DAY;
    await env.DB.batch([
      env.DB.prepare("DELETE FROM holds WHERE expires_at IS NOT NULL AND expires_at < ?").bind(Date.now()),
      env.DB.prepare("DELETE FROM giveaways WHERE status = 'drawn' AND drawn_at < ?").bind(cutoff),
    ]);
  },
};
