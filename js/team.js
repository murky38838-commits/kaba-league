// Team view. Along the top, pick a tier and then a team by its crest. Below, the
// team's crest, record and best map, its most-played players, a roster strip
// with each player's most-played hero, and a stat card for the selected player
// with their hero art behind it. Players in their tier's top 10 for a key stat
// get an animated card: purple flames for #1, fire for #2-3, electric for #4-10.
(function () {
  "use strict";
  const { esc } = window.KabaUI;
  const H = window.KabaHeroes;
  const C = window.KabaCrest;
  const cfg = window.KABA_CONFIG || {};
  const DEMO = new URLSearchParams(location.search).has("demo");
  const REDUCED = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
  const ROLE_ORDER = { Tank: 0, DPS: 1, Support: 2 };
  const ROLE_NAMES = { Tank: "Tank", DPS: "Damage", Support: "Support" };
  const FX = {
    inferno: { label: "Inferno", icon: "♛", text: "#1 in tier" },
    blaze: { label: "Blaze", icon: "🔥", text: "Top 3 in tier" },
    charged: { label: "Charged", icon: "⚡", text: "Top 10 in tier" },
  };

  function link(params) {
    const q = new URLSearchParams();
    Object.entries(params).forEach(([k, v]) => { if (v) q.set(k, v); });
    let s = q.toString();
    if (DEMO) s += (s ? "&" : "") + "demo";
    return `team.html${s ? "?" + s : ""}`;
  }

  const tierSort = (a, b) => {
    const i = H.TIERS.indexOf(a), j = H.TIERS.indexOf(b);
    return (i < 0 ? 99 : i) - (j < 0 ? 99 : j) || a.localeCompare(b, undefined, { numeric: true });
  };

  // Best game mode: highest win rate (draws count half), preferring modes played more than once.
  function bestMode(standing) {
    if (!standing) return null;
    const modes = Object.entries(standing.byMode)
      .map(([mode, [w, d, l]]) => ({ mode, w, d, l, n: w + d + l, rate: (w + d / 2) / Math.max(1, w + d + l) }))
      .filter((m) => m.n > 0);
    if (!modes.length) return null;
    const pool = modes.some((m) => m.n > 1) ? modes.filter((m) => m.n > 1) : modes;
    return pool.sort((a, b) => b.rate - a.rate || b.n - a.n || a.mode.localeCompare(b.mode))[0];
  }

  // --- Card effects (SVG filters, added to the page once) -----------------------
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

  function fxLayer(fx) {
    if (!fx) return "";
    if (fx === "charged") return '<span class="fx fx-arc" aria-hidden="true"></span><span class="fx fx-arc-glow" aria-hidden="true"></span>';
    const embers = Array.from({ length: 7 }, (_, i) => `<i style="--i:${i}"></i>`).join("");
    return `<span class="fx fx-fire" aria-hidden="true"></span><span class="fx fx-embers" aria-hidden="true">${embers}</span>`;
  }

  // --- Hero graphics ------------------------------------------------------------
  const HEX = '<polygon points="50,3 93,27 93,73 50,97 7,73 7,27"/>';
  function roleIcon(role) {
    return `<svg viewBox="0 0 64 64" aria-hidden="true">${H.ICONS[role] || '<circle cx="32" cy="32" r="12"/>'}</svg>`;
  }
  // "Lúcio" -> "lucio", "Soldier: 76" -> "soldier-76", "D.Va" -> "d-va"
  function slug(hero) {
    return hero.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  }
  // Hero pictures (heroArt in js/config.js). Missing files fall back to the role graphic.
  function heroArt(hero, cls) {
    const art = cfg.heroArt;
    const src = !hero || !art ? "" : typeof art === "string" ? art.replace("{hero}", slug(hero)) : art[hero];
    return src ? `<img class="${cls}" src="${esc(src)}" alt="" loading="lazy" onerror="this.remove()">` : "";
  }
  // Full-body art (heroFullArt in js/config.js); replaces the hexagon portrait when present.
  function fullArt(hero) {
    const pattern = cfg.heroFullArt;
    if (!pattern || !hero) return "";
    const focus = (cfg.heroFullFocus && cfg.heroFullFocus[slug(hero)]) || 68;
    return `<img class="tv-img-full" src="${esc(pattern.replace("{hero}", slug(hero)))}" alt="" style="--focus:${Number(focus) || 68}" onerror="this.remove()">`;
  }

  function splash(card) {
    if (!card || !card.main) {
      return `<div class="tv-splash pop" data-role="${esc(card && card.player.role)}" aria-hidden="true">
        <div class="tv-stripes"></div><div class="tv-word">?</div></div>`;
    }
    const hero = card.main.hero;
    return `
      <div class="tv-splash pop" data-role="${esc(card.role)}" aria-hidden="true">
        ${heroArt(hero, "tv-img-bg")}
        ${fullArt(hero)}
        <div class="tv-stripes"></div>
        <div class="tv-word">${esc(hero)}</div>
        <div class="tv-emblem">
          <svg class="tv-ring" viewBox="0 0 100 100"><circle cx="50" cy="50" r="47"/></svg>
          <svg class="tv-hexbig" viewBox="0 0 100 100">${HEX}</svg>
          <div class="tv-emblem-icon">${roleIcon(card.role)}</div>
          <div class="tv-emblem-name${hero.length > 9 ? " long" : ""}">${esc(hero)}</div>
          ${heroArt(hero, "tv-img-hex")}
          <div class="tv-plate">${esc(hero)}</div>
        </div>
      </div>`;
  }

  // --- Team select (tier tabs + crest row) ----------------------------------------
  function teamButton(t, row, selectedId) {
    const rec = row && row.played ? `${row.wins}W ${row.losses}L` : "No matches";
    const [main, accent] = C.colors(t);
    return `
      <a class="ts-team" href="${link({ team: t.id })}" data-team="${esc(t.id)}" style="--team:${main};--team2:${accent}"
        ${t.id === selectedId ? 'aria-current="page"' : ""}>
        ${C.svg(t, { cls: "ts-crest", uid: "ts" })}
        <span class="ts-name">${esc(t.name)}</span>
        <span class="ts-rec">${row && row.place ? `#${row.place} · ` : ""}${rec}</span>
      </a>`;
  }

  function teamSelect(model, tiers, tier, selectedId, big) {
    const teams = model.teams.filter((t) => (t.tier || "") === tier);
    const rows = new Map();
    model.standings.filter((s) => (s.team.tier || "") === tier)
      .forEach((s, i) => rows.set(s.team.id, Object.assign({ place: s.played ? i + 1 : 0 }, s)));
    teams.sort((a, b) => ((rows.get(a.id) || {}).place || 99) - ((rows.get(b.id) || {}).place || 99) || a.name.localeCompare(b.name));
    const tabs = tiers.length > 1 || (tiers.length === 1 && tiers[0]) ? `
      <div class="tier-tabs" role="tablist" aria-label="Tier">
        ${tiers.map((t) => `<button type="button" class="tier-tab" role="tab" data-tier="${esc(t)}" aria-selected="${t === tier}" aria-pressed="${t === tier}">${esc(t || "No tier")}</button>`).join("")}
      </div>` : "";
    return `
      ${tabs}
      <nav class="ts-row${big ? " big" : ""}" aria-label="${esc(tier || "Teams")}">
        ${teams.map((t) => teamButton(t, rows.get(t.id), selectedId)).join("") || '<p class="empty">No teams in this tier.</p>'}
      </nav>`;
  }

  // --- Left column --------------------------------------------------------------
  function teamHeader(team, standing, place, form) {
    const record = standing && standing.played ? `${standing.wins}W ${standing.losses}L` : "No matches yet";
    const dots = form.map((f) => `<span class="tv-dot ${f.won ? "win" : "loss"}" title="${f.won ? "Won" : "Lost"} vs ${esc(f.vs)}">${f.won ? "✓" : "✕"}</span>`).join("");
    return `
      <header class="tv-team">
        ${C.svg(team, { cls: "tv-crest", uid: "tv" })}
        <div class="tv-team-text">
          <div class="tv-kicker">${team.tier ? esc(team.tier) : "Team"}${place ? ` · #${place}` : ""}</div>
          <h1 class="tv-team-name">${esc(team.name)}</h1>
          <div class="tv-team-meta">${record}${team.captain ? ` · Captain ${esc(team.captain.name)}` : ""}</div>
          ${dots ? `<div class="tv-form"><span class="tv-form-label">Last ${form.length}</span>${dots}</div>` : ""}
        </div>
      </header>`;
  }

  function mapTile(best) {
    if (!best) {
      return `<div class="tv-map"><div class="tv-map-body"><div class="tv-kicker">Best map</div>
        <div class="tv-map-name">No maps yet</div><div class="tv-map-rec">Shows once results are recorded by map</div></div></div>`;
    }
    const pct = Math.round(best.rate * 100);
    return `
      <div class="tv-map" data-mode="${esc(best.mode)}">
        <div class="tv-map-body">
          <div class="tv-kicker">Best map</div>
          <div class="tv-map-name">${esc(best.mode)}</div>
          <div class="tv-map-rec">${best.w}W ${best.d}D ${best.l}L · ${best.n} map${best.n === 1 ? "" : "s"}</div>
        </div>
        <div class="tv-map-ring" style="--p:${pct}" role="img" aria-label="${pct}% win rate"><span>${pct}<small>%</small></span></div>
      </div>`;
  }

  function mostPlayed(cards, selectedId) {
    const top = cards.filter((c) => c.main).sort((a, b) => b.totalSeconds - a.totalSeconds).slice(0, 5);
    if (!top.length) return '<p class="tv-none">No match stats yet.</p>';
    const most = top[0].totalSeconds;
    return `<ol class="tv-most">${top.map((c) => `
      <li><button type="button" class="tv-most-row" data-player="${esc(c.player.id)}" data-role="${esc(c.role)}" aria-pressed="${c.player.id === selectedId}">
        <span class="tv-mini-hex"><svg viewBox="0 0 100 100">${HEX}</svg><i>${roleIcon(c.role)}</i>${heroArt(c.main.hero, "tv-img-mini")}</span>
        <span class="tv-most-who"><span class="tv-most-name">${esc(c.player.name)}${c.fx ? ` <span class="tv-fx-dot fx-${c.fx}" title="${FX[c.fx].text}">${FX[c.fx].icon}</span>` : ""}</span>
          <span class="tv-most-hero">${esc(c.main.hero)} · ${H.duration(c.totalSeconds)} total</span>
          <span class="tv-most-bar"><span style="width:${Math.round((c.totalSeconds / most) * 100)}%"></span></span></span>
      </button></li>`).join("")}</ol>`;
  }

  // --- Roster strip ---------------------------------------------------------------
  function honourText(h) {
    return `#${h.rank} ${h.stat.label}`;
  }

  function rosterCard(c, selectedId, captainId) {
    const role = c.role || c.player.role;
    const hero = c.main ? c.main.hero : "No stats";
    const sel = c.player.id === selectedId;
    const top = c.honours && c.honours[0];
    return `
      <button type="button" class="tv-rc${c.fx ? ` fx-${c.fx}` : ""}" data-player="${esc(c.player.id)}" data-role="${esc(role)}" aria-pressed="${sel}"
        aria-label="${esc(c.player.name)}, ${esc(hero)}${top ? `, ${honourText(top)} in ${esc(top.scope || "the league")}` : ""}">
        ${fxLayer(c.fx)}
        <span class="tv-rc-inner">
          <span class="tv-rc-art">
            <span class="tv-rc-icon">${roleIcon(role)}</span>
            <span class="tv-rc-big">${roleIcon(role)}</span>
            ${c.main ? heroArt(c.main.hero, "tv-img-rc") : ""}
            ${top ? `<span class="tv-rc-badge">${FX[c.fx].icon} ${esc(honourText(top))}</span>` : ""}
          </span>
          <span class="tv-rc-hero">${esc(hero)}</span>
          <span class="tv-rc-name">${esc(c.player.name)}${c.player.id === captainId ? ' <span class="tv-c" title="Captain">C</span>' : ""}</span>
          <span class="tv-rc-sel">${sel ? "Selected" : ""}</span>
        </span>
      </button>`;
  }

  // --- Stat card ------------------------------------------------------------------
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

  function statCard(c, captainId) {
    const p = c.player;
    const tier = p.tier ? `<span class="tv-tier">${esc(p.tier)}</span>` : "";
    const captain = p.id === captainId ? '<span class="tv-cap">Captain</span>' : "";
    if (!c.main) {
      return `
        <div class="tv-card-in pop">
          <div class="tv-kicker">${esc(ROLE_NAMES[p.role] || p.role || "Player")} ${tier}</div>
          <h2 class="tv-hero">${esc(p.name)}</h2>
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
        <h2 class="tv-hero">${esc(c.main.hero)}</h2>
        <div class="tv-player">${esc(p.name)} ${captain}</div>
        <p class="tv-desc">${esc(p.name)} has played ${H.duration(c.main.seconds)} on ${esc(c.main.hero)}, ${share}% of their match time.</p>
        <div class="tv-pools">${pool}</div>
        ${honoursBlock(c)}
        ${bestHTML}
        ${meter}
        <details class="tv-all">
          <summary>All ${esc(c.main.hero)} stats</summary>
          <ul class="tv-stats">${lines}</ul>
          <p class="tv-note">Counts are per 10 minutes. Ranked against ${c.pool.length} ${esc(H.poolName(c))}.</p>
        </details>
      </div>`;
  }

  function teamView(model, all, team, playerId) {
    const cards = team.members.map((p) => all.get(p.id)).filter(Boolean);
    const strip = cards.slice().sort((a, b) =>
      (ROLE_ORDER[a.role || a.player.role] ?? 3) - (ROLE_ORDER[b.role || b.player.role] ?? 3)
      || b.totalSeconds - a.totalSeconds || a.player.name.localeCompare(b.player.name));
    // Rank within the team's own tier (teams only play their tier).
    const tierTable = model.standings.filter((s) => (s.team.tier || "") === (team.tier || ""));
    const standingIdx = tierTable.findIndex((s) => s.team.id === team.id);
    const standing = tierTable[standingIdx];
    const form = model.matches
      .filter((m) => m.team1.id === team.id || m.team2.id === team.id)
      .slice(0, 5)
      .map((m) => ({ won: m.winnerId === team.id, vs: m.team1.id === team.id ? m.team2.name : m.team1.name }));
    const byTime = cards.slice().sort((a, b) => b.totalSeconds - a.totalSeconds);
    const selected = cards.find((c) => c.player.id === playerId) || byTime[0] || null;
    const [main, accent] = C.colors(team);
    return {
      cards, strip, selected,
      html: `
        <section class="tv" aria-label="${esc(team.name)}" style="--team:${main};--team2:${accent}">
          <div class="tv-stage" id="tv-stage"></div>
          <div class="tv-left">
            ${teamHeader(team, standing, standing && standing.played ? standingIdx + 1 : 0, form)}
            ${mapTile(bestMode(standing))}
            <h2 class="tv-h">Most played</h2>
            <div id="tv-most"></div>
          </div>
          <aside class="tv-card" id="tv-card" aria-live="polite"></aside>
          <div class="tv-roster" id="tv-roster" aria-label="Roster"></div>
        </section>
        ${cards.length ? "" : '<p class="empty">This team has no players yet.</p>'}
        <p class="tv-key"><span class="tv-fx-dot fx-inferno">♛</span> #1 in tier · <span class="tv-fx-dot fx-blaze">🔥</span> top 3 · <span class="tv-fx-dot fx-charged">⚡</span> top 10,
          for eliminations, final blows, hero damage, healing (supports) or damage blocked (tanks), per 10 minutes, after ${H.MIN_TOTAL / 60} minutes played.</p>`,
    };
  }

  // --- Page -------------------------------------------------------------------------
  function render(model, el) {
    addFilters();
    C.assign(model.teams);
    const all = new Map(H.buildCards(model).map((c) => [c.player.id, c]));
    const tiers = [...new Set(model.teams.map((t) => t.tier || ""))].sort(tierSort);
    const params = new URLSearchParams(location.search);
    let team = model.teams.find((t) => t.id === params.get("team")) || null;
    let tier = team ? team.tier || "" : (tiers.includes(params.get("tier") || "") ? params.get("tier") || "" : tiers[0] || "");
    let state = null;

    el.innerHTML = `<div id="ts"></div><div id="tv-body"></div>`;
    const ts = el.querySelector("#ts");
    const body = el.querySelector("#tv-body");

    function drawSelect() {
      ts.innerHTML = (team ? "" : `<h1 class="page-title">Teams</h1>
        <p class="page-sub">Pick a tier, then a team, to see its roster, best map and player stats.</p>`)
        + teamSelect(model, tiers, tier, team && team.id, !team);
    }

    function drawPlayer() {
      const id = state.selected ? state.selected.player.id : "";
      body.querySelector("#tv-most").innerHTML = mostPlayed(state.cards, id);
      body.querySelector("#tv-roster").innerHTML = state.strip.map((c) => rosterCard(c, id, team.captainId)).join("");
      body.querySelector("#tv-stage").innerHTML = state.selected ? splash(state.selected) : "";
      body.querySelector("#tv-card").innerHTML = state.selected ? statCard(state.selected, team.captainId) : "";
      body.querySelector(".tv").dataset.role = state.selected ? (state.selected.role || state.selected.player.role || "") : "";
    }

    function drawTeam(playerId) {
      if (!team) {
        body.innerHTML = "";
        document.title = `Teams · ${cfg.leagueName || "League"}`;
        return;
      }
      state = teamView(model, all, team, playerId);
      body.innerHTML = state.html;
      document.title = `${team.name} · ${cfg.leagueName || "League"}`;
      drawPlayer();
    }

    ts.addEventListener("click", (e) => {
      const tab = e.target.closest(".tier-tab");
      if (tab) {
        tier = tab.dataset.tier;
        drawSelect();
        if (!team) history.replaceState(null, "", link({ tier }));
        const first = ts.querySelector(`.tier-tab[data-tier="${CSS.escape(tier)}"]`);
        if (first) first.focus();
        return;
      }
      const a = e.target.closest(".ts-team");
      if (a && !e.ctrlKey && !e.metaKey && !e.shiftKey && e.button === 0) {
        e.preventDefault();
        team = model.teams.find((t) => t.id === a.dataset.team);
        tier = team.tier || "";
        history.pushState(null, "", link({ team: team.id }));
        drawSelect();
        drawTeam();
        body.scrollIntoView({ block: "nearest", behavior: REDUCED ? "auto" : "smooth" });
      }
    });

    body.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-player]");
      if (!btn || !state) return;
      const next = state.cards.find((c) => c.player.id === btn.dataset.player);
      if (!next || next === state.selected) return;
      state.selected = next;
      drawPlayer();
      history.replaceState(null, "", link({ team: team.id, player: next.player.id }));
      const sel = btn.classList.contains("tv-rc") ? ".tv-rc" : ".tv-most-row";
      const again = body.querySelector(`${sel}[data-player="${CSS.escape(next.player.id)}"]`);
      if (again) again.focus({ preventScroll: true });
    });

    window.onpopstate = () => {
      const q = new URLSearchParams(location.search);
      team = model.teams.find((t) => t.id === q.get("team")) || null;
      if (team) tier = team.tier || "";
      drawSelect();
      drawTeam(q.get("player"));
    };

    drawSelect();
    drawTeam(params.get("player"));
  }

  window.KabaUI.page({ active: "teams", render });
})();
