// Player card pieces shared by the team view and Leaderboards: hero pictures,
// the flames for the best in each role at each rank, and the full stats card.
(function () {
  "use strict";
  const { esc, nm } = window.KabaUI;
  const H = window.KabaHeroes;
  const cfg = window.KABA_CONFIG || {};
  const REDUCED = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
  const ROLE_NAMES = { Tank: "Tank", DPS: "Damage", Support: "Support" };
  const FX = {
    inferno: { label: "Inferno", icon: "♛", place: "1st", text: "the best rated" },
    blaze: { label: "Blaze", icon: "🔥", place: "2nd", text: "the second best" },
    charged: { label: "Charged", icon: "⚡", place: "3rd", text: "the third best" },
  };
  const HEX = '<polygon points="50,3 93,27 93,73 50,97 7,73 7,27"/>';

  // SVG filter that tears the card effects into flames, added to the page once.
  function addFilters() {
    if (document.getElementById("kfx-defs")) return;
    const anim = (attr, values, dur) => (REDUCED ? "" : `<animate attributeName="${attr}" values="${values}" dur="${dur}" repeatCount="indefinite"/>`);
    document.body.insertAdjacentHTML("beforeend", `
      <svg id="kfx-defs" width="0" height="0" style="position:absolute" aria-hidden="true" focusable="false">
        <filter id="kfx-fire" x="-20%" y="-30%" width="140%" height="150%" color-interpolation-filters="sRGB">
          <feTurbulence type="fractalNoise" baseFrequency="0.035 0.11" numOctaves="3" seed="2" result="noise">
            ${anim("baseFrequency", "0.035 0.11;0.04 0.13;0.032 0.1;0.035 0.11", "2.6s")}
          </feTurbulence>
          <feDisplacementMap in="SourceGraphic" in2="noise" scale="26" xChannelSelector="R" yChannelSelector="G"/>
        </filter>
      </svg>`);
  }

  // The effect layers that sit behind a card with class fx-<name>.
  function fxLayer(fx) {
    if (!fx) return "";
    const embers = Array.from({ length: 7 }, (_, i) => `<i style="--i:${i}"></i>`).join("");
    return `<span class="fx fx-fire" aria-hidden="true"></span><span class="fx fx-embers" aria-hidden="true">${embers}</span>`;
  }

  function roleIcon(role) {
    return `<svg viewBox="0 0 64 64" aria-hidden="true">${H.ICONS[role] || '<circle cx="32" cy="32" r="12"/>'}</svg>`;
  }
  // "Lúcio" -> "lucio", "Soldier: 76" -> "soldier-76", "D.Va" -> "d-va"
  function slug(hero) {
    return hero.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  }
  // Hero portrait (heroArt in js/config.js). Missing files fall back to the role graphic.
  function heroArt(hero, cls) {
    const art = cfg.heroArt;
    const src = !hero || !art ? "" : typeof art === "string" ? art.replace("{hero}", slug(hero)) : art[hero];
    return src ? `<img class="${cls}" src="${esc(src)}" alt="" loading="lazy" onerror="this.remove()">` : "";
  }
  // Full-body art (heroFullArt in js/config.js), with the hero centred.
  function focusOf(hero) {
    return Number((cfg.heroFullFocus && cfg.heroFullFocus[slug(hero)]) || 68) || 68;
  }
  function fullArt(hero, cls = "tv-img-full") {
    const pattern = cfg.heroFullArt;
    if (!pattern || !hero) return "";
    return `<img class="${cls}" src="${esc(pattern.replace("{hero}", slug(hero)))}" alt="" style="--focus:${focusOf(hero)}" onerror="this.remove()">`;
  }

  // The hero on someone's card: the one they play most, or their favourite until they've played
  const heroOf = (c) => (c && (c.main ? c.main.hero : c.player.hero)) || "";

  // What a rank is worth: "Diamond, 5 points". Nothing without one
  const worth = (rank) => (H.POINTS[rank] ? `${rank}, ${H.POINTS[rank]} point${H.POINTS[rank] === 1 ? "" : "s"}` : "");
  // The roles they can play: "Tank and support". Just the one they signed up as until an admin has checked
  function roles(p) {
    const all = (p.plays.length ? p.plays : [p.role]).filter(Boolean).map((r) => (ROLE_NAMES[r] || r).toLowerCase());
    const text = all.length < 2 ? all.join("") : `${all.slice(0, -1).join(", ")} and ${all[all.length - 1]}`;
    return text.charAt(0).toUpperCase() + text.slice(1);
  }

  // Where their rating puts them in their role, at their own rank, and the stats they stand out for
  function honoursBlock(c) {
    const p = c.player, r = c.rated, f = FX[c.fx], tops = (c.honours || []).slice(0, 3), n = c.of || (r && r.n);
    return `${r ? `
      <div class="tv-standing${f ? ` fx-${c.fx}` : ""}">
        <b class="tv-rated">${r.rating}<small>Rating</small></b>
        <span><b>#${c.place || r.place} ${esc((ROLE_NAMES[p.role] || p.role).toLowerCase())}${c.place && p.rank ? ` in ${esc(p.rank)}` : ""}</b>
          <small>${f ? `<span aria-hidden="true">${f.icon}</span> ${f.label}: ${f.text} of ${n}` : `of ${n} rated`}</small></span>
      </div>` : ""}${tops.length ? `
      <ul class="tv-tops">${tops.map((h) => `
        <li title="${H.fmt(h.stat, h.value)} per 10 minutes, out of ${h.n}"><b${h.rank === 1 ? ' class="gold"' : ""}>#${h.rank}<i>of ${h.n}</i></b><small>${esc(h.stat.label)}</small></li>`).join("")}</ul>` : ""}`;
  }

  // The full stats card for one player.
  function statCard(c, captainId, opts = {}) {
    const p = c.player;
    const hero = heroOf(c), role = c.role || p.role;
    // opts.open: it's in the pop-up, which has their name at the top already
    const who = `
        ${opts.open ? "" : `<div class="tv-kicker">${esc(worth(p.rank) || "Rank not checked yet")}${p.id === captainId ? ' <span class="tv-cap">Captain</span>' : ""}</div>
        <h2 class="tv-name name" data-fit="26">${nm(p.name)}</h2>`}
        <div class="tv-plays"><span class="lb-role-icon">${roleIcon(role)}</span>${[ROLE_NAMES[role] || role, hero].filter(Boolean).map(esc).join(" · ")}${opts.open && p.id === captainId ? ' <span class="tv-cap">Captain</span>' : ""}</div>`;
    if (!c.main) {
      return `
        <div class="tv-card-in pop">${who}
          <p class="tv-desc">${esc(p.battletag)}</p>
          <p class="tv-desc">${hero ? `${esc(hero)} is their favourite hero. ` : ""}Their stats show here after their first match.</p>
        </div>`;
    }
    const share = c.totalSeconds ? Math.round((c.main.seconds / c.totalSeconds) * 100) : 0;
    const pool = c.heroes.slice(0, 4).map((h, i) => `
      <span class="tv-pool${i === 0 ? " main" : ""}" data-role="${esc(H.roleOf(h.hero, p))}" title="${esc(h.hero)}: ${H.duration(h.seconds)}">
        <svg viewBox="0 0 100 100" aria-hidden="true">${HEX}</svg><i>${roleIcon(H.roleOf(h.hero, p))}</i>${heroArt(h.hero, "tv-img-mini")}
        <small>${esc(h.hero)}</small>
      </span>`).join("");

    let bestHTML = "";
    if (c.best) {
      const r = c.best.rank;
      let rankText;
      if (!c.ranked) rankText = `Needs ${H.MIN_SECONDS / 60} min on ${esc(c.main.hero)} to be ranked`;
      else if (!r || r.pct == null) rankText = `The only ranked ${esc(c.main.hero)} player so far`;
      else rankText = `${r.rank === 1 ? '<span class="tv-crown" aria-hidden="true">♛</span> ' : ""}#${r.rank} of ${r.n} ${esc(H.poolName(c))}`;
      bestHTML = `
        <div class="tv-best">
          <div class="tv-best-label">Best stat on ${esc(c.main.hero)}</div>
          <div class="tv-best-row"><span class="tv-best-value">${H.fmt(c.best.stat, c.best.value)}</span>
            <span class="tv-best-unit">${esc(H.unit(c.best.stat))}</span></div>
          <div class="tv-best-rank">${rankText}</div>
        </div>`;
    }
    const lines = c.lines.map((l) => `
      <li${l === c.best ? ' class="is-best"' : ""}>
        <span class="tv-s-label">${esc(l.stat.label)}${l.stat.lower ? '<small> (lower is better)</small>' : ""}</span>
        <span class="tv-s-val">${H.fmt(l.stat, l.value)}</span>
        <span class="tv-s-rank">${l.rank ? `#${l.rank.rank}<small>/${l.rank.n}</small>` : "–"}</span>
        ${l.rank && l.rank.pct != null ? `<span class="tv-s-bar"><span style="width:${Math.round(l.rank.pct * 100)}%"></span></span>` : ""}
      </li>`).join("");

    return `
      <div class="tv-card-in pop">${who}
        ${honoursBlock(c)}
        <p class="tv-desc">${H.duration(c.main.seconds)} on ${esc(c.main.hero)}, ${share}% of their match time.</p>
        <div class="tv-pools">${pool}</div>
        ${bestHTML}
        <details class="tv-all"${opts.open ? " open" : ""}>
          <summary>All ${esc(c.main.hero)} stats</summary>
          <ul class="tv-stats">${lines}</ul>
          <p class="tv-note">Counts are per 10 minutes. Ranked against ${c.pool.length} ${esc(H.poolName(c))}.</p>
        </details>
      </div>`;
  }

  // How they got their rating: each stat against everyone in their role (from KabaHeroes.roleLeaders).
  function ratingBlock({ rated, player: { role } }) {
    if (!rated) return "";
    return `
      <div class="lb-break">
        <div class="tv-best-label">${esc(ROLE_NAMES[role] || role)} rating ${rated.rating} · #${rated.place} of ${rated.n}</div>
        <ul>${rated.parts.map((x) => `<li><span>${esc(x.stat.label)}${x.stat.lower ? " (fewest)" : ""}</span>
          <b>${H.fmt(x.stat, x.value)}</b><small>#${x.rank} of ${rated.n}</small>
          <span class="tv-s-bar"><span style="width:${Math.round(x.pct * 100)}%"></span></span></li>`).join("")}</ul>
      </div>`;
  }

  // Full stats pop-up: a centred window on PC, a sheet from the bottom on phones.
  // ids: players to step through with the arrows; get(id) -> { card, team, href }.
  function openDialog({ ids, id, get, opener }) {
    const Crest = window.KabaCrest;
    let dlg = document.getElementById("lb-dialog");
    if (!dlg) {
      document.body.insertAdjacentHTML("beforeend", '<dialog id="lb-dialog" class="lb-dialog" aria-labelledby="lb-dialog-name"></dialog>');
      dlg = document.getElementById("lb-dialog");
      dlg.addEventListener("click", (e) => {
        if (e.target === dlg || e.target.closest(".lb-dialog-close")) { dlg.close(); return; }
        const step = e.target.closest("[data-step]");
        if (step) dlg._step(Number(step.dataset.step));
      });
      dlg.addEventListener("keydown", (e) => {
        if (e.key === "ArrowRight") dlg._step(1);
        else if (e.key === "ArrowLeft") dlg._step(-1);
      });
      dlg.addEventListener("close", () => { if (dlg._opener) dlg._opener.focus({ preventScroll: true }); });
    }
    let at = Math.max(0, ids.indexOf(id));
    function draw() {
      const { card: c, team, href } = get(ids[at]);
      const p = c.player;
      const hero = heroOf(c);
      const colors = team && Crest ? Crest.colors(team) : null;
      dlg.dataset.role = c.role || p.role || "";
      dlg.style.cssText = colors ? `--team:${colors[0]};--team2:${colors[1]}` : "";
      dlg.innerHTML = `
        <div class="lb-dialog-in">
          <div class="lb-dialog-top"><button type="button" class="lb-dialog-close" aria-label="Close">✕</button></div>
          <div class="lb-dialog-art" aria-hidden="true">${fullArt(hero, "lb-dialog-full") || heroArt(hero, "lb-dialog-portrait")}</div>
          <div class="lb-dialog-head">
            ${team && Crest ? Crest.svg(team, { cls: "lb-dialog-crest", uid: "dl" }) : ""}
            <div class="lb-dialog-who"><div class="tv-kicker">${[team ? team.name : "No team", worth(p.rank)].filter(Boolean).map(esc).join(" · ")}</div>
              <div class="lb-dialog-name name" id="lb-dialog-name" data-fit="22">${nm(p.name)}</div></div>
            ${href ? `<a class="btn btn-ghost" href="${esc(href)}">View team →</a>` : ""}
          </div>
          <div class="lb-dialog-body">${statCard(c, team && team.captainId, { open: true })}${ratingBlock(c)}</div>
          ${ids.length > 1 ? `<div class="lb-dialog-nav">
            <button type="button" data-step="-1" aria-label="Previous player">←</button>
            <span aria-live="polite">${at + 1} of ${ids.length}</span>
            <button type="button" data-step="1" aria-label="Next player">→</button></div>` : ""}
        </div>`;
      dlg.scrollTop = 0;
    }
    dlg._opener = opener;
    dlg._step = (d) => {
      if (ids.length < 2) return;
      at = (at + d + ids.length) % ids.length;
      draw();
      dlg.querySelector(`[data-step="${d}"]`).focus({ preventScroll: true });
    };
    draw();
    dlg.showModal();
    dlg.querySelector(".lb-dialog-close").focus({ preventScroll: true });
  }

  // Keep in step with the phone breakpoint in css/style.css.
  const PHONE = matchMedia("(max-width: 760px)");

  window.KabaCard = {
    openDialog, worth, roles, isPhone: () => PHONE.matches, addFilters, fxLayer, FX, HEX, ROLE_NAMES, roleIcon, slug, heroOf, heroArt, fullArt, focusOf, statCard, REDUCED };
})();
