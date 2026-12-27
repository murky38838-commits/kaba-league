// What we keep about people. The words are in privacy.html, so they're there even
// if nothing else loads. This adds the menu, and points its links at the league app.
(function () {
  "use strict";
  const { app, page } = window.KabaUI;
  document.querySelectorAll("a[data-app]").forEach((a) => { if (app()) a.href = app(a.dataset.app); });
  page({ active: "privacy", title: "What we keep about you" });
})();
