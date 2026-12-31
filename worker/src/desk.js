// The organizer's page, served at /desk. All data loads after the access key is
// entered; the page itself holds nothing private.
const SCRIPT = `
const $ = (id) => document.getElementById(id);
const el = (tag, text, props) => Object.assign(document.createElement(tag), { textContent: text ?? "" }, props);
let token = sessionStorage.getItem("desk") || "";
const messages = {
  unauthorized: "That access key didn't work.", giveaway_already_open: "Draw the open giveaway before starting another.",
  no_entries: "Nobody has entered yet.", already_drawn: "This giveaway was already drawn.",
  hold_not_found: "That hold has already expired or been released.", not_configured: "The access key isn't set up yet. See worker/README.md.",
};
async function api(path, body) {
  const res = await fetch("/admin" + path, { method: body ? "POST" : "GET",
    headers: { authorization: "Bearer " + token, "content-type": "application/json" }, body: body && JSON.stringify(body) });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(messages[data.error] || "Something went wrong. Try again.");
  return data;
}
const run = (fn) => async (event) => {
  event?.preventDefault();
  $("status").textContent = "";
  const button = event?.submitter || event?.currentTarget;
  if (button) button.disabled = true;
  try { await fn(event); } catch (error) { $("status").textContent = error.message; }
  finally { if (button) button.disabled = false; }
};
const button = (label, name, fn) => el("button", label, { type: "button", ariaLabel: name, onclick: run(fn) });
const when = (ms) => new Date(ms).toLocaleString([], { dateStyle: "medium", timeStyle: "short" });
async function load() {
  const { holds, giveaways } = await api("/overview");
  $("login").hidden = true; $("desk").hidden = false;
  $("holds").replaceChildren(...holds.map((h) => {
    const li = el("li"), names = "tables " + h.tables.join(", ");
    li.append(el("strong", "Tables " + h.tables.join(", ")), el("p", [h.name, h.business, h.email].filter(Boolean).join(" · ")),
      el("p", h.show + " · " + (h.expiresAt ? "held until " + when(h.expiresAt) : "confirmed")));
    if (h.expiresAt) li.append(button("Confirm", "Confirm " + names, async () => { await api("/holds/" + h.id + "/confirm", {}); await load(); }));
    li.append(button("Release", "Release " + names, async () => {
      if (!confirm("Release " + names + " held by " + h.name + "?")) return;
      await api("/holds/" + h.id + "/release", {}); await load();
    }));
    return li;
  }));
  $("no-holds").hidden = holds.length > 0;
  $("giveaways").replaceChildren(...giveaways.map((g) => {
    const li = el("li"), list = el("ol");
    const show = ({ results }) => list.replaceChildren(...results.map((r) => el("li", r.name + " · " + r.email + (r.winner ? " · WINNER" : " · alternate"))));
    li.append(el("strong", g.title), el("p", g.entries + (g.entries === 1 ? " entry · " : " entries · ") + g.status));
    if (g.status === "drawn") li.append(button("Show results", "Show results for " + g.title, async () => show(await api("/giveaways/" + g.id + "/results"))));
    else {
      const count = el("input", "", { type: "number", min: 1, max: 100, value: 1 });
      const label = el("label", "Number of winners "); label.append(count);
      li.append(label, button("Close and draw", "Close and draw " + g.title, async () => {
        if (!confirm("Close entries and draw now? This can't be redone.")) return;
        await api("/giveaways/" + g.id + "/draw", { winners: Number(count.value) }); await load();
      }));
    }
    li.append(list);
    return li;
  }));
}
$("login").onsubmit = run(async () => { token = $("key").value.trim(); await load(); sessionStorage.setItem("desk", token); $("key").value = ""; });
$("new").onsubmit = run(async () => { await api("/giveaways", { title: $("title").value, titleEs: $("title-es").value }); $("new").reset(); await load(); });
$("refresh").onclick = run(load);
$("out").onclick = () => { sessionStorage.removeItem("desk"); location.reload(); };
if (token) run(load)();
`;

const STYLE = `
:root { color-scheme: dark } body { font: 16px/1.5 system-ui, sans-serif; background: #0b090a; color: #fcf0d7; max-width: 44rem; margin: auto; padding: 1rem }
h1, h2 { line-height: 1.2 } ul { list-style: none; padding: 0 } ul > li { background: #1a1317; border: 1px solid #8c7680; border-radius: 8px; padding: 1rem; margin: .75rem 0 }
p { margin: .25rem 0; overflow-wrap: anywhere } button, input { font: inherit; min-height: 44px; border-radius: 6px; padding: .4rem .9rem; margin: .35rem .35rem .35rem 0; box-sizing: border-box }
button { background: #fa6599; color: #160a10; border: 0; font-weight: 700; cursor: pointer } button:disabled { opacity: .6 }
input { background: #0b090a; color: inherit; border: 1px solid #8c7680; max-width: 100% } label { display: block } :focus-visible { outline: 3px solid #ff9fc2; outline-offset: 2px }
#status { color: #ff9a8f; min-height: 1.5em } [hidden] { display: none !important }
`;

const HTML = (nonce) => `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex"><title>SWCCS show desk</title><style nonce="${nonce}">${STYLE}</style></head><body><main>
<h1>Show desk</h1><p id="status" role="status"></p>
<form id="login"><label for="key">Access key</label><input id="key" type="password" autocomplete="current-password" required> <button>Open</button></form>
<div id="desk" hidden>
<p><button type="button" id="refresh">Refresh</button><button type="button" id="out">Sign out</button></p>
<h2>Table holds</h2><p>After you confirm a hold, add the table under Reserved Tables in the CMS so it shows as Taken.</p>
<p id="no-holds">No tables are on hold.</p><ul id="holds"></ul>
<h2>Giveaways</h2><form id="new"><label for="title">New giveaway name</label><input id="title" maxlength="120" required>
<label for="title-es">Name in Spanish (optional)</label><input id="title-es" maxlength="120"> <button>Start giveaway</button></form><ul id="giveaways"></ul>
</div></main><script nonce="${nonce}">${SCRIPT}</script></body></html>`;

export function deskPage() {
  const nonce = crypto.randomUUID();
  return new Response(HTML(nonce), {
    headers: {
      "content-type": "text/html; charset=utf-8",
      "cache-control": "no-store",
      "content-security-policy": `default-src 'none'; script-src 'nonce-${nonce}'; style-src 'nonce-${nonce}'; connect-src 'self'; form-action 'self'; base-uri 'none'; frame-ancestors 'none'`,
      "referrer-policy": "no-referrer",
      "x-content-type-options": "nosniff",
    },
  });
}
