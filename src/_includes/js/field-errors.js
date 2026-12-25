// Per-field error messages for the request forms (table-picker.js and
// inquiry-form.js). Each checked field has its own message in the markup:
// <p class="booking-form__error" data-error-for="<field name>" hidden>, so
// people see and hear what's wrong next to the field it's about.
window.fieldErrors = (form) => {
  const t = window.t || ((key) => key);
  const shown = new Map(); // field → [key, vars], re-rendered on a language switch
  const box = (field) => form.querySelector(`[data-error-for="${field.name}"]`);

  function show(field, key, vars) {
    const el = box(field);
    shown.set(field, [key, vars]);
    el.textContent = t(key, vars);
    el.hidden = false;
    field.setAttribute("aria-invalid", "true");
    field.setAttribute("aria-describedby", el.id);
  }

  function clear(field) {
    if (!shown.delete(field)) return;
    const el = box(field);
    el.hidden = true;
    el.textContent = "";
    field.removeAttribute("aria-invalid");
    field.removeAttribute("aria-describedby");
  }

  window.addEventListener("lang:changed", () => shown.forEach(([key, vars], field) => show(field, key, vars)));
  // A message goes away as soon as its field is edited.
  form.querySelectorAll("[required]").forEach((field) => {
    field.addEventListener("input", () => clear(field));
    field.addEventListener("change", () => clear(field));
  });

  return { show, clear, clearAll: () => [...shown.keys()].forEach(clear) };
};
