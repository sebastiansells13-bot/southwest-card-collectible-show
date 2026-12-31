// Giveaway entry form on /giveaway/, talking to the show desk Worker (worker/).
// The page is only built when booking.deskEndpoint is set.
document.addEventListener("DOMContentLoaded", async () => {
  const form = document.getElementById("giveaway-form");
  if (!form) return;
  const t = window.t;
  const status = document.getElementById("giveaway-status");
  const errors = window.fieldErrors(form);
  const base = form.dataset.endpoint.replace(/\/+$/, "");
  let giveaway = null;
  let key = "giveaway.loading";

  function render() {
    const title = giveaway && ((window.i18nLang() === "es" && giveaway.titleEs) || giveaway.title);
    status.textContent = t(key, { title });
  }
  // The status line is written here from now on, not by the language toggle.
  delete status.dataset.i18n;
  window.addEventListener("lang:changed", render);
  const say = (next) => { key = next; render(); };

  try {
    const res = await fetch(`${base}/giveaway`);
    if (!res.ok) throw new Error(res.status);
    giveaway = (await res.json()).giveaway;
    form.hidden = !giveaway;
    say(giveaway ? "giveaway.open" : "giveaway.none");
  } catch {
    say("giveaway.error");
  }

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    errors.clearAll();
    const bad = [...form.querySelectorAll("[required]")].filter((f) => !f.value.trim() || !f.checkValidity());
    if (bad.length) {
      bad.forEach((f) => errors.show(f, `form.err.${f.name}`));
      bad[0].focus();
      return;
    }
    const submit = form.querySelector('[type="submit"]');
    if (submit.disabled) return;
    submit.disabled = true;
    try {
      const res = await fetch(`${base}/giveaways/${giveaway.id}/enter`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: form.elements.name.value, email: form.elements.email.value }),
      });
      if (res.ok || res.status === 409) form.hidden = true;
      say(res.ok ? "giveaway.done" : res.status === 409 ? "giveaway.closed" : "giveaway.error");
    } catch {
      say("giveaway.error");
    } finally {
      submit.disabled = false;
      status.tabIndex = -1;
      status.focus();
    }
  });
});
