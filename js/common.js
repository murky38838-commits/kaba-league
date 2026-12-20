// Shared page shell: header, navigation, "last updated", refresh, errors.
(function () {
  "use strict";
  const cfg = window.KABA_CONFIG || {};
  const esc = window.Kaba.escapeHTML;

  const DEMO = new URLSearchParams(location.search).has("demo");

  // [key, file, label, short label for phones]
  const NAV = [
    ["dashboard", "index.html", "Dashboard", "Home"],
    ["players", "players.html", "Players", "Players"],
    ["teams", "teams.html", "Teams", "Teams"],
    ["leaderboards", "leaderboards.html", "Leaderboards", "Ranks"],
    ["prerequisites", "prerequisites.html", "Prerequisites", "Prereqs"],
  ];

  function header(active) {
    const links = NAV.map(([key, href, label, short]) =>
      `<a href="${href}${DEMO ? "?demo" : ""}"${key === active ? ' aria-current="page"' : ""} aria-label="${label}">`
      + `<span class="full">${label}</span><span class="short" aria-hidden="true">${short}</span></a>`).join("");
    const invite = cfg.discordInvite
      ? `<a class="btn btn-ghost" href="${esc(cfg.discordInvite)}" target="_blank" rel="noopener">Join the Discord</a>`
      : "";
    return `
      <div class="brand">
        <img src="${esc(cfg.logo || "assets/logo.svg")}" alt="" width="44" height="44">
        <div>
          <div class="brand-name">${esc(cfg.leagueName || "League")}</div>
          <div class="brand-tag">${esc(cfg.tagline || "")}</div>
        </div>
        ${invite}
      </div>
      <nav class="nav" aria-label="Pages">${links}</nav>`;
  }

  function statusBar() {
    return `
      <div class="statusbar">
        <span id="updated" aria-live="polite">Loading…</span>
        <button type="button" id="refresh" class="btn">↻ Refresh</button>
      </div>
      <div id="notice"></div>`;
  }

  function time(d) {
    return d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
  }

  function badge(eligible) {
    return eligible
      ? '<span class="badge ok"><span aria-hidden="true">✓</span> Eligible</span>'
      : '<span class="badge no"><span aria-hidden="true">✗</span> Not eligible</span>';
  }

  function page({ active, render }) {
    document.title = `${NAV.find((n) => n[0] === active)[2]} · ${cfg.leagueName || "League"}`;
    document.querySelector("#site-header .wrap").innerHTML = header(active);
    const main = document.getElementById("main");
    main.insertAdjacentHTML("afterbegin", statusBar());
    const content = document.getElementById("content");
    const updated = document.getElementById("updated");
    const notice = document.getElementById("notice");
    const button = document.getElementById("refresh");

    async function run() {
      button.disabled = true;
      updated.textContent = "Loading…";
      main.setAttribute("aria-busy", "true");
      try {
        const model = await window.Kaba.load();
        notice.innerHTML = model.sample
          ? (DEMO
            ? '<p class="notice">Showing made-up <strong>demo data</strong>. <a href="?">See the real league</a>.</p>'
            : '<p class="notice">Showing <strong>sample data</strong>. Add your published CSV links to <code>js/config.js</code> to show the real league.</p>')
          : "";
        render(model, content);
        updated.innerHTML = `Last updated <strong>${time(model.loadedAt)}</strong> <span class="muted">· the sheet can take a few minutes to publish changes</span>`;
      } catch (err) {
        console.error(err);
        updated.textContent = "Couldn't load the league data.";
        content.innerHTML = `<div class="panel error"><h2>Something went wrong</h2><p>${esc(err.message)}</p><p>Press Refresh to try again.</p></div>`;
      } finally {
        button.disabled = false;
        main.removeAttribute("aria-busy");
      }
    }

    button.addEventListener("click", run);
    run();
  }

  window.KabaUI = { page, badge, esc };
})();
