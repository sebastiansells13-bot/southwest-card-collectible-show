// Loaded in <head> without defer: hides the page until i18n.js has swapped
// in Spanish, so a returning Spanish visitor never sees an English flash.
// i18n.js removes the class; the timeout is a safety net if it fails to load.
// A file rather than an inline script so the CSP can stay script-src 'self'.
//
// Language order: ?lang=es|en in the URL (remembered), then the visitor's
// saved choice (the toggle), then the browser's first preferred language.
// i18n-runtime.js reads the result from window.i18nInitialLang.
(function () {
  var lang = "";
  try {
    var param = new URLSearchParams(location.search).get("lang");
    if (param === "es" || param === "en") {
      lang = param;
      try {
        localStorage.setItem("lang", param);
      } catch (e) {}
    }
  } catch (e) {}
  if (!lang) {
    try {
      var stored = localStorage.getItem("lang");
      if (stored === "es" || stored === "en") lang = stored;
    } catch (e) {}
  }
  if (!lang) {
    var prefs = (navigator.languages && navigator.languages[0]) || navigator.language || "";
    lang = /^es\b/i.test(prefs) ? "es" : "en";
  }
  window.i18nInitialLang = lang;
  if (lang === "es") {
    document.documentElement.classList.add("i18n-pending");
    setTimeout(function () {
      document.documentElement.classList.remove("i18n-pending");
    }, 1500);
  }
})();
