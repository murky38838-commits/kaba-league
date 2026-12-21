// Team view: best map, most-played players, a roster strip along the bottom
// with each player's most-played hero, and a stat card for the selected player
// whose hero graphic fills the background.
(function () {
  "use strict";
  const { esc } = window.KabaUI;
  const H = window.KabaHeroes;
  const cfg = window.KABA_CONFIG || {};
  const DEMO = new URLSearchParams(location.search).has("demo");
  const ROLE_ORDER = { Tank: 0, DPS: 1, Support: 2 };
  const ROLE_NAMES = { Tank: "Tank", DPS: "Damage", Support: "Support" };

  function link(params) {
    const q = new URLSearchParams(params);
    if (DEMO) q.set("demo", "");
    return `team.html?${q.toString().replace(/demo=(&|$)/, "demo$1")}`;
  }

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

  // --- Graphics (generated: no game artwork) ----------------------------------
  const HEX = '<polygon points="50,3 93,27 93,73 50,97 7,73 7,27"/>';
  function roleIcon(role) {
    return `<svg viewBox="0 0 64 64" aria-hidden="true">${H.ICONS[role] || '<circle cx="32" cy="32" r="12"/>'}</svg>`;
  }
  // "Lúcio" -> "lucio", "Soldier: 76" -> "soldier-76", "D.Va" -> "d-va"
  function slug(hero) {
    return hero.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  }
  // Optional pictures you supply (see heroArt in js/config.js). Missing files fall back to the generated graphic.
  function heroArt(hero, cls = "tv-art-img") {
    const art = cfg.heroArt;
    const src = !hero || !art ? "" : typeof art === "string" ? art.replace("{hero}", slug(hero)) : art[hero];
    return src ? `<img class="${cls}" src="${esc(src)}" alt="" loading="lazy" onerror="this.remove()">` : "";
  }

  // Optional full-body art (see heroFullArt in js/config.js). It replaces the
  // hexagon portrait; if a hero has no file, the portrait shows instead.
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

  // --- Left column ----------------------------------------------------------------
  function teamHeader(team, standing, place, form) {
    const record = standing && standing.played ? `${standing.wins}W ${standing.losses}L` : "No matches yet";
    const dots = form.map((f) => `<span class="tv-dot ${f.won ? "win" : "loss"}" title="${f.won ? "Won" : "Lost"} vs ${esc(f.vs)}">${f.won ? "✓" : "✕"}</span>`).join("");
    return `
      <header class="tv-team">
        <div class="tv-kicker">${team.tier ? esc(team.tier) : "Team"}${place ? ` · #${place}${team.tier ? "" : " in standings"}` : ""}</div>
        <h1 class="tv-team-name">${esc(team.name)}</h1>
        <div class="tv-team-meta">${record}${team.captain ? ` · Captain ${esc(team.captain.name)}` : ""}</div>
        ${dots ? `<div class="tv-form"><span class="tv-form-label">Last ${form.length}</span>${dots}</div>` : ""}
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
        <span class="tv-most-who"><span class="tv-most-name">${esc(c.player.name)}</span>
          <span class="tv-most-hero">${esc(c.main.hero)} · ${H.duration(c.totalSeconds)} total</span>
          <span class="tv-most-bar"><span style="width:${Math.round((c.totalSeconds / most) * 100)}%"></span></span></span>
      </button></li>`).join("")}</ol>`;
  }

  // --- Roster strip ------------------------------------------------------------------
  function rosterCard(c, selectedId, captainId) {
    const role = c.role || c.player.role;
    const hero = c.main ? c.main.hero : "No stats";
    const fx = c.rarity ? ` fx-${c.rarity}` : "";
    const sel = c.player.id === selectedId;
    return `
      <button type="button" class="tv-rc${fx}" data-player="${esc(c.player.id)}" data-role="${esc(role)}" aria-pressed="${sel}"
        aria-label="${esc(c.player.name)}, ${esc(hero)}${c.rarity ? `, ${c.rarity} performer` : ""}">
        <span class="tv-rc-inner">
          <span class="tv-rc-art">
            <span class="tv-rc-icon">${roleIcon(role)}</span>
            <span class="tv-rc-big">${roleIcon(role)}</span>
            ${c.main ? heroArt(c.main.hero, "tv-img-rc") : ""}
          </span>
          <span class="tv-rc-hero">${esc(hero)}</span>
          <span class="tv-rc-name">${esc(c.player.name)}${c.player.id === captainId ? ' <span class="tv-c" title="Captain">C</span>' : ""}</span>
          <span class="tv-rc-sel">${sel ? "Selected" : c.rarity === "legendary" ? "★ Legendary" : c.rarity === "epic" ? "◆ Epic" : ""}</span>
        </span>
      </button>`;
  }

  // --- Stat card ----------------------------------------------------------------------
  function statCard(c, captainId) {
    const p = c.player;
    const tier = p.tier ? `<span class="tv-tier">${esc(p.tier)}</span>` : '<span class="tv-tier">Unranked</span>';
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
          <div class="tv-best-label">${c.score != null ? "Best stat" : "Headline stat"}</div>
          <div class="tv-best-row"><span class="tv-best-value">${H.fmt(c.best.stat, c.best.value)}</span>
            <span class="tv-best-unit">${esc(H.unit(c.best.stat))}</span></div>
          <div class="tv-best-rank">${rankText}</div>
        </div>`;
    }
    const rarity = c.rarity === "legendary"
      ? '<div class="tv-rarity legendary"><span aria-hidden="true">★</span> Legendary performer</div>'
      : c.rarity === "epic" ? '<div class="tv-rarity epic"><span aria-hidden="true">◆</span> Epic performer</div>' : "";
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
        ${rarity}
        ${bestHTML}
        ${meter}
        <details class="tv-all">
          <summary>All ${esc(c.main.hero)} stats</summary>
          <ul class="tv-stats">${lines}</ul>
          <p class="tv-note">Counts are per 10 minutes. Ranked against ${c.pool.length} ${esc(H.poolName(c))}.</p>
        </details>
      </div>`;
  }

  // --- Page -------------------------------------------------------------------------------
  function teamPicker(model) {
    return `
      <h1 class="page-title">Teams</h1>
      <p class="page-sub">Pick a team to see its roster, best map and player stats.</p>
      ${[...new Set(model.teams.map((t) => t.tier || ""))].sort((a, b) => a.localeCompare(b, undefined, { numeric: true })).map((tier) => `
        ${tier ? `<h2 class="tv-pick-tier">${esc(tier)}</h2>` : ""}
        <div class="tv-pick">${model.teams.filter((t) => (t.tier || "") === tier).map((t) => `<a class="panel" href="${link({ team: t.id })}">${esc(t.name)} <span aria-hidden="true">→</span></a>`).join("")}</div>`).join("")}`;
  }

  function render(model, el) {
    const params = new URLSearchParams(location.search);
    const team = model.teams.find((t) => t.id === params.get("team"));
    if (!team) { el.innerHTML = teamPicker(model); return; }

    const all = new Map(H.buildCards(model).map((c) => [c.player.id, c]));
    const cards = team.members.map((p) => all.get(p.id));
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
    let selected = cards.find((c) => c.player.id === params.get("player")) || byTime[0] || null;

    document.title = `${team.name} · ${cfg.leagueName || "League"}`;
    el.innerHTML = `
      <div class="tv-bar-top">
        <a href="teams.html${DEMO ? "?demo" : ""}" class="tv-back">← All teams</a>
        <label class="tv-switch"><span>Team</span>
          <select id="tv-team">${model.teams.map((t) => `<option value="${esc(t.id)}"${t.id === team.id ? " selected" : ""}>${esc(t.name)}${t.tier ? ` (${esc(t.tier)})` : ""}</option>`).join("")}</select>
        </label>
      </div>
      <section class="tv" aria-label="${esc(team.name)}">
        <div class="tv-stage" id="tv-stage"></div>
        <div class="tv-left">
          ${teamHeader(team, standing, standingIdx + 1, form)}
          ${mapTile(bestMode(standing))}
          <h2 class="tv-h">Most played</h2>
          <div id="tv-most"></div>
        </div>
        <aside class="tv-card" id="tv-card" aria-live="polite"></aside>
        <div class="tv-roster" id="tv-roster" aria-label="Roster"></div>
      </section>
      ${cards.length ? "" : '<p class="empty">This team has no players yet.</p>'}`;

    const stage = el.querySelector("#tv-stage");
    const cardEl = el.querySelector("#tv-card");
    const most = el.querySelector("#tv-most");
    const roster = el.querySelector("#tv-roster");

    function draw(changed) {
      const id = selected ? selected.player.id : "";
      most.innerHTML = mostPlayed(cards, id);
      roster.innerHTML = strip.map((c) => rosterCard(c, id, team.captainId)).join("");
      if (changed !== false) {
        stage.innerHTML = selected ? splash(selected) : "";
        cardEl.innerHTML = selected ? statCard(selected, team.captainId) : "";
        el.querySelector(".tv").dataset.role = selected ? (selected.role || selected.player.role || "") : "";
      }
    }
    function choose(id, focusSel) {
      const next = cards.find((c) => c.player.id === id);
      if (!next || next === selected) return;
      selected = next;
      draw();
      history.replaceState(null, "", link({ team: team.id, player: id }));
      if (focusSel) {
        const btn = el.querySelector(`${focusSel}[data-player="${CSS.escape(id)}"]`);
        if (btn) btn.focus({ preventScroll: true });
      }
    }
    el.querySelector(".tv").addEventListener("click", (e) => {
      const btn = e.target.closest("[data-player]");
      if (btn) choose(btn.dataset.player, btn.classList.contains("tv-rc") ? ".tv-rc" : ".tv-most-row");
    });
    el.querySelector("#tv-team").addEventListener("change", (e) => { location.href = link({ team: e.target.value }); });
    draw();
  }

  window.KabaUI.page({ active: "teams", render });
})();
