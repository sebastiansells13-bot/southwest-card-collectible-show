// Floor-map table picker on /vendors/ (markup: components/table-picker.njk).
// Vendors tap open tables or type numbers, then send a request. The
// organizer confirms it and marks tables in the CMS. With a show desk connected
// (data-desk, see worker/README.md) a request also holds its tables, so two
// vendors can't ask for the same one; without it, nothing is reserved here.
// Runs after DOMContentLoaded so i18n-runtime.js (window.t) is loaded even
// though this script tag comes first in the page.
document.addEventListener("DOMContentLoaded", () => {
  const form = document.getElementById("booking-form");
  if (!form) return;
  const t = window.t || ((key) => key);
  const input = document.getElementById("tables-input");
  const msg = document.getElementById("tables-msg");
  const max = Number(form.dataset.max) || 4;
  const buttons = new Map([...document.querySelectorAll(".floor__table")].map((b) => [b.dataset.table, b]));
  let picked = [];
  let note = null; // last status message as [key, vars], re-rendered on a language switch

  const isOpen = (n) => buttons.has(n) && !buttons.get(n).disabled;
  const tablesText = () => t(picked.length > 1 ? "done.tablesN" : "done.tables1", { list: picked.join(", ") });

  function say(key, vars) {
    note = key ? [key, vars] : null;
    msg.textContent = key ? t(key, vars) : "";
  }

  function render() {
    buttons.forEach((b, n) => {
      if (b.disabled) return;
      const on = picked.includes(n);
      b.classList.toggle("is-selected", on);
      b.setAttribute("aria-pressed", on);
    });
    input.value = picked.join(", ");
    if (picked.length) say(picked.length > 1 ? "picker.selectedN" : "picker.selected1", { count: picked.length });
    else say(null);
    if (picked.length) errors.clear(input);
  }

  buttons.forEach((b, n) => {
    if (b.disabled) return;
    b.addEventListener("click", () => {
      if (picked.includes(n)) picked = picked.filter((p) => p !== n);
      else if (picked.length >= max) return say("picker.max", { max });
      else picked.push(n);
      picked.sort((a, b) => a - b);
      render();
    });
  });

  // --- Show desk: tables other vendors have on hold show as "requested". ---
  const desk = (form.dataset.desk || "").replace(/\/+$/, "");
  const show = form.dataset.show;
  let heldUntil = null;

  function markHeld(numbers) {
    numbers.map(String).filter(isOpen).forEach((n) => {
      const b = buttons.get(n);
      b.disabled = true;
      b.classList.remove("is-open", "is-selected");
      b.classList.add("is-pending");
      b.removeAttribute("aria-pressed");
      // Same markup contract as the server-rendered labels (see i18n.js).
      b.dataset.i18nVars = JSON.stringify({ n, status: "solicitada", vendor: "" });
      b.dataset.i18nAttrEn_arialabel = `Table ${n}, requested`;
      b.setAttribute("aria-label", window.i18nLang() === "es" ? `Mesa ${n}, solicitada` : `Table ${n}, requested`);
    });
    const lost = picked.filter((n) => !isOpen(n));
    if (!lost.length) return;
    picked = picked.filter(isOpen);
    render();
    say("picker.notAvailable", { list: lost.join(", ") });
  }

  // Returns false only when the desk says no. If it can't be reached, the
  // request still goes out by email, the way it works without a desk.
  async function holdTables(data) {
    let res, body;
    try {
      res = await fetch(`${desk}/holds`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ show, tables: picked.map(Number), name: data.get("name"), business: data.get("business"), email: data.get("email") }),
        signal: AbortSignal.timeout(8000),
      });
      body = await res.json();
    } catch {
      return true;
    }
    if (res.status === 409 && body.error === "tables_held") {
      markHeld(body.tables);
      input.focus();
      return false;
    }
    if (res.status === 429) {
      errors.show(input, "picker.holdLimit", { max: body.max });
      input.focus();
      return false;
    }
    if (res.ok) {
      heldUntil = new Date(body.expiresAt);
      data.set("held_until", heldUntil.toLocaleString("en-US", { timeZone: "America/Denver", dateStyle: "medium", timeStyle: "short" }));
    }
    return true;
  }

  function renderHeld() {
    const el = document.getElementById("done-held");
    if (!el || !heldUntil) return;
    const when = heldUntil.toLocaleString(window.i18nLang() === "es" ? "es-MX" : "en-US", { timeZone: "America/Denver", weekday: "long", month: "long", day: "numeric", hour: "numeric", minute: "2-digit" });
    el.textContent = t("done.held", { when });
    el.hidden = false;
  }

  if (desk) {
    fetch(`${desk}/holds?show=${encodeURIComponent(show)}`)
      .then((res) => (res.ok ? res.json() : { tables: [] }))
      .then((body) => markHeld(body.tables))
      .catch(() => {}); // the map still works; the hold itself is checked on submit
  }

  let tooMany = false; // typed more open tables than the max allows
  input.addEventListener("change", () => {
    // "07" counts as table 7.
    const typed = [...new Set((input.value.match(/\d+/g) || []).map((n) => String(Number(n))))];
    const bad = typed.filter((n) => !isOpen(n));
    const open = typed.filter(isOpen).sort((a, b) => a - b);
    tooMany = open.length > max;
    picked = open.slice(0, max);
    render();
    if (tooMany) say("picker.tooMany", { max });
    else if (bad.length) say("picker.notAvailable", { list: bad.join(", ") });
  });

  // The summary is for the organizer, so it stays in English whatever
  // language the vendor is browsing in (it notes their language instead).
  function summary(data) {
    const line = (k, label) => (data.get(k) ? `${label}: ${data.get(k)}\n` : "");
    return `TABLE REQUEST — ${data.get("show")}\nTables: ${picked.join(", ")}\n` +
      line("name", "Name") + line("business", "Business") + line("email", "Email") +
      line("phone", "Phone") + line("instagram", "Instagram") + line("directory_link", "Directory link") +
      (data.getAll("selling").length ? `Selling: ${data.getAll("selling").join(", ")}\n` : "") +
      line("notes", "Notes") + (data.get("language") === "es" ? "Language: Spanish\n" : "");
  }

  // Fallback: a mailto link carrying the same details as the summary.
  function mailtoHref(address, data) {
    const subject = `Table request \u2013 ${picked.length > 1 ? "tables" : "table"} ${picked.join(", ")}`;
    return `mailto:${address}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(summary(data))}`;
  }

  function done(sent, data) {
    form.hidden = true;
    renderHeld();
    const box = document.getElementById("booking-done");
    box.hidden = false;
    box.querySelectorAll("[data-done-tables]").forEach((el) => (el.textContent = tablesText()));
    document.getElementById(sent ? "done-sent" : "done-manual").hidden = false;
    if (!sent) {
      document.getElementById("done-summary").value = summary(data);
      const mail = document.getElementById("email-request");
      if (mail && mail.dataset.email) mail.href = mailtoHref(mail.dataset.email, data);
    }
    box.focus();
  }

  document.getElementById("copy-summary").addEventListener("click", async (e) => {
    const area = document.getElementById("done-summary");
    try { await navigator.clipboard.writeText(area.value); } catch { area.select(); document.execCommand("copy"); }
    e.target.textContent = t("done.copied");
    document.getElementById("copy-status").textContent = t("done.copied");
  });

  const errors = window.fieldErrors(form);

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    input.dispatchEvent(new Event("change"));
    const missing = [...form.querySelectorAll("[required]")].filter((f) => !f.value.trim() || !f.checkValidity());
    if (!picked.length || tooMany || missing.length) {
      const bad = !picked.length || tooMany ? [input, ...missing.filter((f) => f !== input)] : missing;
      errors.clearAll();
      bad.forEach((f) => {
        if (f !== input) errors.show(f, `form.err.${f.name}`);
        else errors.show(f, tooMany ? "picker.tooMany" : "picker.pickOne", { max });
      });
      if (bad[0] === input) say(null); // the field's own message covers it
      bad[0].focus();
      return;
    }
    errors.clearAll();
    form.elements.language.value = window.i18nLang ? window.i18nLang() : "en";
    const data = new FormData(form);
    data.set("tables", picked.join(", "));
    // One request per click: block double submits while it's in flight.
    const submit = form.querySelector('[type="submit"]');
    if (submit.disabled) return;
    submit.disabled = true;
    if (desk && !data.get("_honey") && !(await holdTables(data))) {
      submit.disabled = false;
      return;
    }
    if (!form.dataset.endpoint) return done(false, data);
    try {
      const res = await fetch(form.dataset.endpoint, { method: "POST", body: data, headers: { Accept: "application/json" } });
      // FormSubmit answers 200 with {"success": "false"} while the inbox
      // hasn't activated the form yet, so check the body, not just the status.
      const body = await res.json().catch(() => ({}));
      if (!res.ok || String(body.success) !== "true") throw new Error(body.message || res.status);
      done(true, data);
    } catch {
      done(false, data);
    } finally {
      submit.disabled = false;
    }
  });

  window.addEventListener("lang:changed", () => {
    if (note) say(note[0], note[1]);
    renderHeld();
    document.querySelectorAll("[data-done-tables]").forEach((el) => { if (el.textContent) el.textContent = tablesText(); });
  });
});
