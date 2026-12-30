// Shared page shell: header, footer, links, "last updated", refresh, errors.
(function () {
  "use strict";
  const cfg = window.KABA_CONFIG || {};
  const esc = window.Kaba.escapeHTML;

  const { DEMO, MODE, DEMO_FIRST, SAMPLED } = window.Kaba;

  // [key, file, label, short label for phones]
  const NAV = [
    ["home", "index.html", "Home", "Home"],
    ["fixtures", "fixtures.html", "Fixtures", "Fixtures"],
    ["leaderboards", "leaderboards.html", "Leaderboards", "Tables"],
    ["teams", "teams.html", "Teams", "Teams"],
    ["players", "players.html", "Players", "Players"],
    ["recruitment", "recruitment.html", "Recruitment", "Recruit"],
    ["prerequisites", "prerequisites.html", "How to join", "Join"],
  ];

  // A link to one of the site's pages that stays in the same league, demo or real.
  function href(file, settings = {}) {
    const q = new URLSearchParams(Object.entries(settings).filter(([, v]) => v !== undefined && v !== null)).toString();
    const s = [q, MODE].filter(Boolean).join("&");
    return `${file}${s ? `?${s}` : ""}`;
  }

  // A link into the league app, or "" without one. page: a screen it opens at
  // (predict, fantasy, tables, checks, next, how, newteam, or match with an id).
  function app(page, id) {
    if (!cfg.appUrl) return "";
    return `${cfg.appUrl.replace(/\/+$/, "")}/${page ? `?page=${page}${id ? `&id=${encodeURIComponent(id)}` : ""}` : ""}`;
  }

  function header(active) {
    const links = NAV.map(([key, file, label, short]) =>
      `<a href="${href(file)}"${key === active ? ' aria-current="page"' : ""} aria-label="${label}">`
      + `<span class="full">${label}</span><span class="short" aria-hidden="true">${short}</span></a>`).join("");
    const go = app() ? `<a class="btn" href="${esc(app())}">Open the app</a>`
      : cfg.discordInvite ? `<a class="btn" href="${esc(cfg.discordInvite)}" target="_blank" rel="noopener">Join the Discord</a>` : "";
    return `
      <a class="brand" href="${href("index.html")}"><img src="${esc(cfg.logo || "assets/logo.svg")}" alt="" width="36" height="36"><span>${esc(cfg.leagueName || "League")}</span></a>
      <nav class="nav" aria-label="Pages">${links}</nav>${go}`;
  }

  function footer(active) {
    const link = (url, text, more = "") => (url ? `<a href="${url}"${more}>${text}</a>` : "");
    return `<nav class="foot-links" aria-label="More">
      ${link(esc(app()), "League app")}
      ${link(esc(cfg.discordInvite || ""), "Discord", ' target="_blank" rel="noopener"')}
      ${link(href("prerequisites.html"), "How to join")}
      ${link(href("numbers.html"), "League numbers", active === "numbers" ? ' aria-current="page"' : "")}
      ${link(href("privacy.html"), "Privacy", active === "privacy" ? ' aria-current="page"' : "")}
      ${link(href("terms.html"), "Terms", active === "terms" ? ' aria-current="page"' : "")}</nav>`;
  }

  // Says so when the league on show is made up.
  function notice() {
    if (SAMPLED && !DEMO) return "Showing <strong>sample data</strong>. Link the league's database in <code>js/config.js</code> to show the real league.";
    if (SAMPLED) return `These teams and players are <strong>made up</strong>, to show how the site works. <a href="?${DEMO_FIRST ? "real" : ""}">See the real league</a>`;
    return DEMO_FIRST ? 'This is the <strong>real league</strong>. <a href="?">Back to the demo</a>' : "";
  }

  function badge(eligible) {
    return eligible
      ? '<span class="badge ok"><span aria-hidden="true">✓</span> Can play</span>'
      : '<span class="badge no"><span aria-hidden="true">✗</span> Can\'t play yet</span>';
  }

  // active: this page's key in NAV. title: for a page that isn't there.
  // shell(content): draws what can be shown before the data arrives.
  // render(model, content): draws the page, again after each refresh. Without it
  // the page is as it's written in its file, and doesn't wait for the league.
  function page({ active, title, shell, render }) {
    const league = cfg.leagueName || "League", name = title || (NAV.find((n) => n[0] === active) || [])[2];
    document.title = active === "home" ? league : `${name} · ${league}`;
    const head = document.getElementById("site-header");
    head.querySelector(".wrap").innerHTML = header(active);
    if (render) head.insertAdjacentHTML("afterend", `<div id="notice">${notice()}</div>`);
    const foot = document.querySelector("footer");
    if (foot) foot.insertAdjacentHTML("afterbegin", footer(active));
    // On small phones the menu scrolls sideways: make sure this page's tab is in view.
    const nav = head.querySelector(".nav"), here = nav.querySelector('[aria-current="page"]');
    if (here) nav.scrollLeft = here.offsetLeft - nav.offsetLeft - (nav.clientWidth - here.offsetWidth) / 2;
    // Phones keep only the menu on screen when scrolling; sticky bars sit under it.
    const measure = () => {
      const set = (k, v) => document.documentElement.style.setProperty(k, `${v}px`);
      set("--head-h", head.offsetHeight);
      set("--nav-h", nav.offsetHeight);
    };
    measure();
    window.addEventListener("resize", measure);
    if (document.fonts) document.fonts.ready.then(measure);
    if (!render) return;

    const main = document.getElementById("main");
    const content = document.getElementById("content");
    content.insertAdjacentHTML("afterend", `
      <div class="statusbar wrap"><span id="updated" aria-live="polite"></span><button type="button" id="refresh">Refresh</button></div>`);
    if (shell) shell(content); else content.innerHTML = '<p class="empty loading">Loading the league…</p>';
    const updated = document.getElementById("updated");
    const button = document.getElementById("refresh");
    let drawn = false;

    async function run() {
      button.disabled = true;
      updated.textContent = "Loading…";
      main.setAttribute("aria-busy", "true");
      const old = document.getElementById("trouble");
      if (old) old.remove();
      try {
        const model = await window.Kaba.load();
        render(model, content);
        drawn = true;
        const time = model.loadedAt.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
        const note = { copy: " The live league isn't answering, so this is last night's copy of it.", sheet: " The league sheet can take a few minutes to publish changes." }[model.from] || "";
        updated.innerHTML = `Last updated <strong>${time}</strong>.${note}`;
      } catch (err) {
        console.error(err);
        updated.textContent = "";
        const box = `<div id="trouble" class="wrap"><div class="panel error"><h2>The league didn't load</h2><p>${esc(err.message)}</p><button type="button" class="btn">Try again</button></div></div>`;
        if (drawn || shell) content.insertAdjacentHTML("beforebegin", box); else content.innerHTML = box;
        document.querySelector("#trouble .btn").addEventListener("click", run);
      } finally {
        button.disabled = false;
        main.removeAttribute("aria-busy");
      }
    }

    button.addEventListener("click", run);
    run();
  }

  // ---- Names ------------------------------------------------------------------------
  // A player's name is never cut off. It's as big as fits on one line, and a long one breaks once,
  // at the best place for it. data-fit says how small it can get before that.
  function nm(name) {
    const text = String(name == null ? "" : name), n = text.length;
    if (n < 8) return esc(text);
    let best = 0, low = Infinity;
    for (let i = 3; i <= n - 2; i += 1) {
      const cost = Math.abs(i - n / 2) + (/[._\s-]/.test(text[i - 1]) ? 0 : /[a-z]/.test(text[i - 1]) && /[A-Z0-9]/.test(text[i]) ? 1 : n * 0.25);
      if (cost < low) { low = cost; best = i; }
    }
    return `${esc(text.slice(0, best))}<wbr>${esc(text.slice(best))}`;
  }
  const wide = (node) => { const r = document.createRange(); r.selectNodeContents(node); return r.getBoundingClientRect().width || 1; };
  function fit(el) {
    el.style.fontSize = "";
    el.classList.remove("one"); // measured while it can still wrap, or a long name would push its own box wider
    const room = el.getBoundingClientRect().width * 0.985;
    el.classList.add("one");
    if (!room) return; // it's on a part of the page that isn't showing
    const most = parseFloat(getComputedStyle(el).fontSize), one = Math.min(most, (most * room) / wide(el));
    let size = one;
    if (one < Math.min(most, +el.dataset.fit)) {
      const parts = [...el.childNodes].filter((x) => x.nodeType === 3).map(wide);
      size = Math.min(most * 0.8, (most * room) / Math.max(1, ...parts));
      el.classList.remove("one");
      if (size < 16) { size = 16; el.textContent = el.textContent; } // so it runs over as many lines as it needs
    }
    if (size < most) el.style.fontSize = `${Math.floor(size * 4) / 4}px`;
  }
  if (window.ResizeObserver) {
    const seen = new WeakMap();
    const sizes = new ResizeObserver((list) => list.forEach(({ target, contentRect: { width } }) => {
      if (seen.get(target) !== width) { seen.set(target, width); fit(target); }
    }));
    const find = (node) => { if (node.nodeType === 1) [node, ...node.querySelectorAll("[data-fit]")].forEach((el) => { if (el.dataset.fit) sizes.observe(el); }); };
    new MutationObserver((list) => list.forEach((x) => x.addedNodes.forEach(find))).observe(document.documentElement, { childList: true, subtree: true });
    if (document.fonts) document.fonts.addEventListener("loadingdone", () => document.querySelectorAll("[data-fit]").forEach(fit));
  }

  window.KabaUI = { page, badge, esc, href, app, nm };
})();
