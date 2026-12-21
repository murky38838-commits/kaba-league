// Player card pieces shared by the team view and Leaderboards: hero pictures,
// the animated top-10 effects, and the full stats card.
(function () {
  "use strict";
  const { esc } = window.KabaUI;
  const H = window.KabaHeroes;
  const cfg = window.KABA_CONFIG || {};
  const REDUCED = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
  const ROLE_NAMES = { Tank: "Tank", DPS: "Damage", Support: "Support" };
  const FX = {
    inferno: { label: "Inferno", icon: "♛", text: "#1 in tier" },
    blaze: { label: "Blaze", icon: "🔥", text: "Top 3 in tier" },
    charged: { label: "Charged", icon: "⚡", text: "Top 10 in tier" },
  };
  const HEX = '<polygon points="50,3 93,27 93,73 50,97 7,73 7,27"/>';

  // SVG filters for the flame and electric effects, added to the page once.
  function addFilters() {
    if (document.getElementById("kfx-defs")) return;
    const anim = (attr, values, dur) => (REDUCED ? "" : `<animate attributeName="${attr}" values="${values}" dur="${dur}" repeatCount="indefinite"/>`);
    const seeds = Array.from({ length: 12 }, (_, i) => i * 7 + 1).join(";");
    document.body.insertAdjacentHTML("beforeend", `
      <svg id="kfx-defs" width="0" height="0" style="position:absolute" aria-hidden="true" focusable="false">
        <filter id="kfx-fire" x="-20%" y="-30%" width="140%" height="150%" color-interpolation-filters="sRGB">
          <feTurbulence type="fractalNoise" baseFrequency="0.035 0.11" numOctaves="3" seed="2" result="noise">
            ${anim("baseFrequency", "0.035 0.11;0.04 0.13;0.032 0.1;0.035 0.11", "2.6s")}
          </feTurbulence>
          <feDisplacementMap in="SourceGraphic" in2="noise" scale="26" xChannelSelector="R" yChannelSelector="G"/>
        </filter>
        <filter id="kfx-arc" x="-10%" y="-10%" width="120%" height="120%">
          <feTurbulence type="turbulence" baseFrequency="0.06" numOctaves="2" seed="1" result="noise">
            ${REDUCED ? "" : `<animate attributeName="seed" values="${seeds}" dur="1.2s" calcMode="discrete" repeatCount="indefinite"/>`}
          </feTurbulence>
          <feDisplacementMap in="SourceGraphic" in2="noise" scale="7" xChannelSelector="R" yChannelSelector="G"/>
        </filter>
      </svg>`);
  }

  // The effect layers that sit behind a card with class fx-<name>.
  function fxLayer(fx) {
    if (!fx) return "";
    if (fx === "charged") return '<span class="fx fx-arc" aria-hidden="true"></span><span class="fx fx-arc-glow" aria-hidden="true"></span>';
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
    return `<img class="${cls}" src="${esc(pattern.replace("{hero}", slug(hero)))}" alt="" loading="lazy" style="--focus:${focusOf(hero)}" onerror="this.remove()">`;
  }

  function honoursBlock(c) {
    if (!c.honours || !c.honours.length) return "";
    const f = FX[c.fx];
    return `
      <div class="tv-honours fx-${c.fx}">
        <div class="tv-honours-head"><span aria-hidden="true">${f.icon}</span> ${f.label} · ${f.text}</div>
        <ul>${c.honours.slice(0, 3).map((h) => `
          <li><b>#${h.rank}</b><span>${esc(h.stat.label)}</span><small>${H.fmt(h.stat, h.value)} per 10 min · of ${h.n}</small></li>`).join("")}</ul>
      </div>`;
  }

  // The full stats card for one player.
  function statCard(c, captainId, opts = {}) {
    const p = c.player;
    const tier = p.tier ? `<span class="tv-tier">${esc(p.tier)}</span>` : "";
    const captain = p.id === captainId ? '<span class="tv-cap">Captain</span>' : "";
    const titleTag = opts.titleId ? ` id="${opts.titleId}"` : "";
    if (!c.main) {
      return `
        <div class="tv-card-in pop">
          <div class="tv-kicker">${esc(ROLE_NAMES[p.role] || p.role || "Player")} ${tier}</div>
          <h2 class="tv-hero"${titleTag}>${esc(p.name)}</h2>
          <div class="tv-player">${esc(p.battletag)} ${captain}</div>
          <p class="tv-desc">No match stats yet. This card fills in once ${esc(p.name)}'s matches have been logged.</p>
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
      else if (!r || r.pct == null) rankText = `Only ranked ${esc(c.main.hero)} player${c.scope ? ` in ${esc(c.scope)}` : ""} so far`;
      else rankText = `${r.rank === 1 ? '<span class="tv-crown" aria-hidden="true">♛</span> ' : ""}#${r.rank} of ${r.n} ${esc(H.poolName(c))}`;
      bestHTML = `
        <div class="tv-best">
          <div class="tv-best-label">Best stat on ${esc(c.main.hero)}</div>
          <div class="tv-best-row"><span class="tv-best-value">${H.fmt(c.best.stat, c.best.value)}</span>
            <span class="tv-best-unit">${esc(H.unit(c.best.stat))}</span></div>
          <div class="tv-best-rank">${rankText}</div>
        </div>`;
    }
    const meter = c.score == null ? "" : `
      <div class="tv-meter"><span>Performance</span><b>${c.score}</b>
        <div class="tv-bar" role="img" aria-label="Performance ${c.score} out of 100"><span style="width:${c.score}%"></span></div></div>`;
    const lines = c.lines.map((l) => `
      <li${l === c.best ? ' class="is-best"' : ""}>
        <span class="tv-s-label">${esc(l.stat.label)}${l.stat.lower ? '<small> (lower is better)</small>' : ""}</span>
        <span class="tv-s-val">${H.fmt(l.stat, l.value)}</span>
        <span class="tv-s-rank">${l.rank ? `#${l.rank.rank}<small>/${l.rank.n}</small>` : "–"}</span>
        ${l.rank && l.rank.pct != null ? `<span class="tv-s-bar"><span style="width:${Math.round(l.rank.pct * 100)}%"></span></span>` : ""}
      </li>`).join("");

    return `
      <div class="tv-card-in pop">
        <div class="tv-kicker">${esc(ROLE_NAMES[c.role] || c.role || "Hero")} ${tier}</div>
        <h2 class="tv-hero"${titleTag}>${esc(c.main.hero)}</h2>
        <div class="tv-player">${esc(p.name)} ${captain}</div>
        <p class="tv-desc">${esc(p.name)} has played ${H.duration(c.main.seconds)} on ${esc(c.main.hero)}, ${share}% of their match time.</p>
        <div class="tv-pools">${pool}</div>
        ${honoursBlock(c)}
        ${bestHTML}
        ${meter}
        <details class="tv-all"${opts.open ? " open" : ""}>
          <summary>All ${esc(c.main.hero)} stats</summary>
          <ul class="tv-stats">${lines}</ul>
          <p class="tv-note">Counts are per 10 minutes. Ranked against ${c.pool.length} ${esc(H.poolName(c))}.</p>
        </details>
      </div>`;
  }

  window.KabaCard = { addFilters, fxLayer, FX, HEX, ROLE_NAMES, roleIcon, slug, heroArt, fullArt, focusOf, honoursBlock, statCard, REDUCED };
})();
