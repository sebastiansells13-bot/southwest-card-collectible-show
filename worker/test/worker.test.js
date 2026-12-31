import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";
import { test } from "node:test";
import worker from "../src/index.js";
import { randomBelow, rankEntries } from "../src/drawing.js";

const SITE = "https://swccshows.com";
const DESK = "https://desk.example";
const TOKEN = "test-token-that-is-long-enough";
const SHOW = "winter-show-2027";

// The parts of the D1 API the Worker uses, over Node's own SQLite.
function d1() {
  const db = new DatabaseSync(":memory:");
  db.exec("PRAGMA foreign_keys = ON");
  db.exec(readFileSync(new URL("../migrations/0001_show_desk.sql", import.meta.url), "utf8"));
  const statement = (sql, args = []) => ({
    bind: (...next) => statement(sql, next),
    first: async () => db.prepare(sql).get(...args) ?? null,
    all: async () => ({ results: db.prepare(sql).all(...args) }),
    run: async () => ({ meta: { changes: Number(db.prepare(sql).run(...args).changes) } }),
  });
  return {
    raw: db,
    prepare: (sql) => statement(sql),
    async batch(list) {
      db.exec("BEGIN");
      try { for (const s of list) await s.run(); db.exec("COMMIT"); } catch (e) { db.exec("ROLLBACK"); throw e; }
    },
  };
}

function setup() {
  const env = { DB: d1(), ADMIN_TOKEN: TOKEN, ALLOWED_ORIGINS: SITE };
  const call = async (method, path, body, { ip = "1.1.1.1", origin = SITE, token } = {}) => {
    const headers = { origin, "cf-connecting-ip": ip, ...(token && { authorization: `Bearer ${token}` }) };
    const res = await worker.fetch(new Request(DESK + path, { method, headers, body: body && JSON.stringify(body) }), env);
    return { status: res.status, headers: res.headers, body: await res.json().catch(() => null) };
  };
  const admin = (method, path, body) => call(method, "/admin" + path, body, { origin: DESK, token: TOKEN });
  const hold = (tables, n = 1) => call("POST", "/holds", { show: SHOW, tables, name: `V${n}`, email: `v${n}@example.com` }, { ip: `1.1.1.${n}` });
  const held = async () => (await call("GET", `/holds?show=${SHOW}`)).body.tables;
  return { env, call, admin, hold, held };
}

test("a held table can't be held by someone else, and a refused request holds nothing", async () => {
  const { hold, held } = setup();
  assert.equal((await hold([10, 11], 1)).status, 201);
  const second = await hold([11, 12], 2);
  assert.equal(second.status, 409);
  assert.deepEqual(second.body, { error: "tables_held", tables: [11] });
  assert.deepEqual(await held(), [10, 11]);
  assert.equal((await hold([12], 2)).status, 201);
});

test("holds expire, and an expired hold can't be confirmed", async () => {
  const { env, admin, hold, held } = setup();
  const { body } = await hold([10], 1);
  env.DB.raw.prepare("UPDATE holds SET expires_at = 1").run();
  assert.deepEqual(await held(), []);
  assert.equal((await admin("POST", `/holds/${body.id}/confirm`, {})).status, 404);
  assert.equal((await hold([10], 2)).status, 201);
});

test("the organizer can confirm and release", async () => {
  const { env, admin, hold, held } = setup();
  const { body } = await hold([10], 1);
  assert.equal((await admin("POST", `/holds/${body.id}/confirm`, {})).status, 200);
  await worker.scheduled({}, env);
  assert.deepEqual(await held(), [10], "a confirmed hold outlives cleanup");
  assert.equal((await admin("POST", `/holds/${body.id}/release`, {})).status, 200);
  assert.deepEqual(await held(), []);
});

test("one vendor can't hold more than the limit across requests", async () => {
  const { call, hold } = setup();
  assert.equal((await hold([1, 2, 3, 4], 1)).status, 201);
  assert.equal((await hold([5, 6, 7], 1)).status, 429);
  const sameConnection = await call("POST", "/holds", { show: SHOW, tables: [5, 6, 7], name: "X", email: "x@example.com" });
  assert.equal(sameConnection.status, 429);
});

test("bad input is refused", async () => {
  const { call } = setup();
  const good = { show: SHOW, tables: [1], name: "A", email: "a@example.com" };
  for (const bad of [{ tables: [] }, { tables: [0] }, { tables: [156] }, { tables: [1, 2, 3, 4, 5, 6, 7] }, { tables: "1" }, { name: " " }, { email: "nope" }, { show: "Bad Show!" }]) {
    assert.equal((await call("POST", "/holds", { ...good, ...bad })).status, 400, JSON.stringify(bad));
  }
  assert.equal((await call("POST", "/holds", { ...good, business: "x".repeat(5000) })).status, 413);
});

test("only the site's own origin can post, and organizer routes need the key", async () => {
  const { call, env, held } = setup();
  const evil = await call("POST", "/holds", {}, { origin: "https://evil.example" });
  assert.equal(evil.status, 403);
  assert.equal(evil.headers.get("access-control-allow-origin"), null);
  assert.equal((await call("GET", "/admin/overview", undefined, { origin: DESK })).status, 401);
  assert.equal((await call("GET", "/admin/overview", undefined, { origin: DESK, token: "wrong" })).status, 401);
  assert.deepEqual(await held(), []);
  env.ADMIN_TOKEN = "";
  assert.equal((await call("GET", `/holds?show=${SHOW}`)).status, 503);
});

test("public answers never include vendor details", async () => {
  const { call, hold } = setup();
  await hold([10], 1);
  assert.deepEqual((await call("GET", `/holds?show=${SHOW}`)).body, { tables: [10] });
});

test("only one giveaway is open at a time, and an empty one can't be drawn", async () => {
  const { admin } = setup();
  const { body: { id } } = await admin("POST", "/giveaways", { title: "Booster box", titleEs: "Caja" });
  assert.equal((await admin("POST", "/giveaways", { title: "Second" })).status, 409);
  assert.equal((await admin("POST", `/giveaways/${id}/draw`, { winners: 1 })).status, 409);
});

test("drawing ranks every entry and can't be repeated", async () => {
  const { call, admin } = setup();
  const { body: { id } } = await admin("POST", "/giveaways", { title: "Booster box" });
  for (const n of [1, 2, 3, 3]) assert.equal((await call("POST", `/giveaways/${id}/enter`, { name: `P${n}`, email: `P${n}@Example.com` })).status, 201);
  const { status, body } = await admin("POST", `/giveaways/${id}/draw`, { winners: 2 });
  assert.equal(status, 200);
  assert.deepEqual(body.results.map((r) => [r.rank, r.winner]), [[1, 1], [2, 1], [3, 0]]);
  assert.equal((await admin("POST", `/giveaways/${id}/draw`, { winners: 1 })).status, 409);
  assert.deepEqual((await admin("GET", `/giveaways/${id}/results`)).body, body);
  assert.equal((await call("POST", `/giveaways/${id}/enter`, { name: "Late", email: "late@example.com" })).status, 409);
  assert.deepEqual((await call("GET", "/giveaway")).body, { giveaway: null });
});

test("cleanup removes expired holds and old drawings", async () => {
  const { env, admin, call, hold } = setup();
  await hold([10], 1);
  const { body: { id } } = await admin("POST", "/giveaways", { title: "Old" });
  await call("POST", `/giveaways/${id}/enter`, { name: "P", email: "p@example.com" });
  await admin("POST", `/giveaways/${id}/draw`, { winners: 1 });
  env.DB.raw.exec("UPDATE holds SET expires_at = 1; UPDATE giveaways SET drawn_at = 1");
  await worker.scheduled({}, env);
  for (const table of ["holds", "hold_tables", "giveaways", "entries"]) {
    assert.equal(env.DB.raw.prepare(`SELECT COUNT(*) AS n FROM ${table}`).get().n, 0, table);
  }
});

test("the shuffle is a fair permutation", () => {
  const wins = { a: 0, b: 0, c: 0, d: 0 };
  for (let i = 0; i < 8000; i += 1) wins[rankEntries(["a", "b", "c", "d"], 1)[0].id] += 1;
  for (const [id, n] of Object.entries(wins)) assert.ok(Math.abs(n - 2000) < 250, `${id} won ${n}`);
  // A draw past the last whole multiple is thrown away, not folded back.
  const values = [0xffffffff, 4];
  assert.equal(randomBelow(3, (b) => (b[0] = values.shift())), 1);
});
