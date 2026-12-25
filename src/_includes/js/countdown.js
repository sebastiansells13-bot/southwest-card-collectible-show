// Home hero countdown to the next show's doors (components/countdown in
// index.njk). Counts in the visitor's clock against the ISO start time with
// its Mountain Time offset, and re-renders on a language switch.
document.addEventListener("DOMContentLoaded", () => {
  const el = document.querySelector("[data-countdown]");
  if (!el) return;
  // A multi-day show lists each day's [start, end] in data-countdown-days, so
  // overnight between days counts down to the next day's doors instead of
  // saying the show is open.
  let windows = [];
  try {
    windows = JSON.parse(el.dataset.countdownDays || "[]").map((d) => [new Date(d.start), new Date(d.end)]);
  } catch (err) {
    windows = [];
  }
  if (!windows.length) {
    windows = [[new Date(el.dataset.countdown), new Date(el.dataset.countdownEnd || el.dataset.countdown)]];
  }
  if (windows.some(([s, e]) => isNaN(s) || isNaN(e))) return;
  const t = window.t || ((key) => key);
  // "63 days", "1 hour": whole words, in the right singular or plural.
  const amount = (value, unit) =>
    new Intl.NumberFormat(window.i18nLang && window.i18nLang() === "es" ? "es-MX" : "en-US", { style: "unit", unit, unitDisplay: "long" }).format(value);
  const out = el.querySelector("[data-countdown-text]");

  function render() {
    const now = new Date();
    const current = windows.find(([, e]) => now < e);
    if (!current) {
      el.hidden = true;
      return;
    }
    const start = current[0];
    el.hidden = false;
    if (now >= start) {
      out.textContent = t("countdown.open");
      return;
    }
    const mins = Math.floor((start - now) / 60000);
    const days = Math.floor(mins / 1440);
    const hours = Math.floor((mins % 1440) / 60);
    out.textContent = days > 0
      ? t("countdown.days", { days: amount(days, "day"), hours: amount(hours, "hour") })
      : t("countdown.hours", { hours: amount(hours, "hour"), mins: amount(mins % 60, "minute") });
  }

  render();
  setInterval(render, 60000);
  window.addEventListener("lang:changed", render);
});
