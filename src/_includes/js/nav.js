// Mobile menu toggle (header.njk).
(function () {
  const toggle = document.querySelector(".nav-toggle");
  const nav = document.getElementById("site-nav");
  if (!toggle || !nav) return;
  const isOpen = () => document.body.classList.contains("nav-open");
  function setOpen(open) {
    document.body.classList.toggle("nav-open", open);
    toggle.setAttribute("aria-expanded", String(open));
  }
  toggle.addEventListener("click", () => setOpen(!isOpen()));
  document.addEventListener("keydown", (e) => {
    if (e.key !== "Escape" || !isOpen()) return;
    setOpen(false);
    toggle.focus();
  });
  // Tabbing out of the menu closes it, so it never covers the focused link.
  nav.addEventListener("focusout", (e) => {
    if (e.relatedTarget && e.relatedTarget !== toggle && !nav.contains(e.relatedTarget)) setOpen(false);
  });
})();
