// Team view. Along the top, pick a tier and then a team by its crest. Below, the
// team's crest, record and best map, its most-played players, a roster strip
// with each player's most-played hero, and a stat card for the selected player
// with their hero art behind it. The best three in each role and tier are on
// fire: purple flames for 1st, orange for 2nd and neon green for 3rd.
(function () {
  "use strict";
  const { esc, href, nm } = window.KabaUI;
  const H = window.KabaHeroes;
  const C = window.KabaCrest;
  const { addFilters, fxLayer, FX, HEX, roleIcon, heroOf, heroArt, fullArt, statCard, REDUCED, openDialog, ratingBlock, isPhone } = window.KabaCard;
  const cfg = window.KABA_CONFIG || {};
  const { MODE } = window.Kaba;
  const ROLE_ORDER = { Tank: 0, DPS: 1, Support: 2 };
  function link(params) {
    const q = new URLSearchParams();
    Object.entries(params).forEach(([k, v]) => { if (v) q.set(k, v); });
    let s = q.toString();
    if (MODE) s += (s ? "&" : "") + MODE;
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

  // --- Hero graphics ------------------------------------------------------------
  function splash(card) {
    const hero = heroOf(card);
    if (!hero) {
      return `<div class="tv-splash pop" data-role="${esc(card && card.player.role)}" aria-hidden="true">
        <div class="tv-stripes"></div><div class="tv-word">?</div></div>`;
    }
    return `
      <div class="tv-splash pop" data-role="${esc(card.role || card.player.role)}" aria-hidden="true">
        ${heroArt(hero, "tv-img-bg")}
        ${fullArt(hero)}
        <div class="tv-stripes"></div>
        <div class="tv-word">${esc(hero)}</div>
        <div class="tv-emblem">
          <svg class="tv-ring" viewBox="0 0 100 100"><circle cx="50" cy="50" r="47"/></svg>
          <svg class="tv-hexbig" viewBox="0 0 100 100">${HEX}</svg>
          <div class="tv-emblem-icon">${roleIcon(card.role || card.player.role)}</div>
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
  function teamHeader(team, standing, place, form, next) {
    const n = team.members.length;
    const record = standing && standing.played ? `${standing.wins}W ${standing.losses}L` : "No matches yet";
    const dots = form.map((f) => `<span class="tv-dot ${f.won ? "win" : "loss"}" title="${f.won ? "Won" : "Lost"} vs ${esc(f.vs)}">${f.won ? "✓" : "✕"}</span>`).join("");
    return `
      <header class="tv-team">
        ${C.svg(team, { cls: "tv-crest", uid: "tv" })}
        <div class="tv-team-text">
          <div class="tv-kicker">${team.tier ? esc(team.tier) : "Team"}${place ? ` · #${place}` : ""}</div>
          <h1 class="tv-team-name">${esc(team.name)}</h1>
          <div class="tv-team-meta">${record}${team.captain ? ` · Captain ${esc(team.captain.name)}` : ""}</div>
          ${n ? `<a class="tv-next" href="${href("players.html", { team: team.id })}">${team.eligibleCount} of ${n} can play</a>` : ""}
          ${next ? `<a class="tv-next" href="${href("fixtures.html", { team: team.id })}">Next: <b>${esc((next.team1.id === team.id ? next.team2 : next.team1).name)}</b>, ${esc(next.start.toLocaleDateString([], { weekday: "short", day: "numeric", month: "short" }))} ${esc(next.start.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }))}</a>` : ""}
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
        <span class="tv-most-who"><span class="tv-most-name name">${nm(c.player.name)}${c.fx ? ` <span class="tv-fx-dot fx-${c.fx}" title="${FX[c.fx].place} in their role and tier">${FX[c.fx].icon}</span>` : ""}</span>
          <span class="tv-most-hero">${esc(c.main.hero)} · ${H.duration(c.totalSeconds)} total</span>
          <span class="tv-most-bar"><span style="width:${Math.round((c.totalSeconds / most) * 100)}%"></span></span></span>
      </button></li>`).join("")}</ol>`;
  }

  // --- Roster strip ---------------------------------------------------------------
  function rosterCard(c, selectedId, captainId) {
    const role = c.role || c.player.role;
    const hero = heroOf(c), sel = c.player.id === selectedId, fire = FX[c.fx];
    return `
      <button type="button" class="tv-rc${c.fx ? ` fx-${c.fx}` : ""}" data-player="${esc(c.player.id)}" data-role="${esc(role)}" aria-pressed="${sel}"
        aria-label="${esc(c.player.name)}, ${esc(hero || "no stats yet")}${fire ? `, ${fire.place} in their role and tier` : ""}">
        ${fxLayer(c.fx)}
        <span class="tv-rc-inner">
          <span class="tv-rc-art">
            <span class="tv-rc-icon">${roleIcon(role)}</span>
            <span class="tv-rc-big">${roleIcon(role)}</span>
            ${hero ? heroArt(hero, "tv-img-rc") : ""}
            ${fire ? `<span class="tv-rc-badge"><span aria-hidden="true">${fire.icon}</span> ${fire.place}</span>` : ""}
          </span>
          <span class="tv-rc-name name" data-fit="16">${nm(c.player.name)}</span>
          <span class="tv-rc-hero">${esc(hero || "No stats yet")}${c.player.id === captainId ? ' <span class="tv-c" title="Captain">C</span>' : ""}</span>
          <span class="tv-rc-sel">${sel ? "Selected" : ""}</span>
        </span>
      </button>`;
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
        <section class="tv" data-show="roster" aria-label="${esc(team.name)}" style="--team:${main};--team2:${accent}">
          <div class="tv-stage" id="tv-stage"></div>
          <div class="tv-left">
            ${teamHeader(team, standing, standing && standing.played ? standingIdx + 1 : 0, form,
              model.fixtures.find((f) => f.open && f.start && +f.start > Date.now() && (f.team1.id === team.id || f.team2.id === team.id)))}
            ${mapTile(bestMode(standing))}
            <h2 class="tv-h">Most played</h2>
            <div class="seg tv-tabs" role="group" aria-label="Show">
              <button type="button" data-show="roster" aria-pressed="true">Roster</button>
              <button type="button" data-show="most" aria-pressed="false">Most played</button>
            </div>
            <div id="tv-most"></div>
          </div>
          <aside class="tv-card" id="tv-card" aria-live="polite"></aside>
          <div class="tv-roster" id="tv-roster" aria-label="Roster"></div>
        </section>
        ${cards.length ? "" : '<p class="empty">This team has no players yet.</p>'}
        <p class="tv-key">On fire: the best rated in their role and tier. <span class="tv-fx-dot fx-inferno">♛</span> 1st · <span class="tv-fx-dot fx-blaze">🔥</span> 2nd · <span class="tv-fx-dot fx-charged">⚡</span> 3rd.
          Players are rated after ${H.MIN_TOTAL / 60} minutes played.</p>`,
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
      ts.className = team ? "picked" : "";
      ts.innerHTML = (team ? "" : `<h1 class="page-title">Teams</h1>
        <p class="page-sub">Pick a tier, then a team, to see its roster, best map and player stats.</p>`)
        + teamSelect(model, tiers, tier, team && team.id, !team);
      const row = ts.querySelector(".ts-row"), cur = ts.querySelector('.ts-team[aria-current]');
      if (cur) row.scrollLeft = cur.offsetLeft - row.offsetLeft - (row.clientWidth - cur.offsetWidth) / 2;
    }

    function drawPlayer() {
      const id = state.selected ? state.selected.player.id : "";
      body.querySelector("#tv-most").innerHTML = mostPlayed(state.cards, id);
      const roster = body.querySelector("#tv-roster"), left = roster.scrollLeft;
      roster.innerHTML = state.strip.map((c) => rosterCard(c, id, team.captainId)).join("");
      roster.scrollLeft = left;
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

    // Phones: a tapped player opens as a sheet, as there's no room for the stat card beside the roster.
    function openSheet(id, btn) {
      const tierCards = [...all.values()].filter((c) => (c.player.tier || "") === (team.tier || ""));
      const t = team;
      openDialog({
        ids: state.strip.map((c) => c.player.id), id, opener: btn,
        get: (pid) => {
          const c = all.get(pid);
          const rated = H.roleLeaders(tierCards, c.player.role).find((r) => r.card === c);
          return { card: c, team: t, tier: t.tier, rating: ratingBlock(rated, c.player.role, t.tier) };
        },
      });
    }

    function pick(next, sel) {
      state.selected = next;
      drawPlayer();
      history.replaceState(null, "", link({ team: team.id, player: next.player.id }));
      const again = body.querySelector(`${sel}[data-player="${CSS.escape(next.player.id)}"]`);
      if (again) { again.focus({ preventScroll: true }); again.scrollIntoView({ block: "nearest", inline: "nearest" }); }
    }

    body.addEventListener("click", (e) => {
      const show = e.target.closest(".tv-tabs [data-show]");
      if (show) {
        body.querySelector(".tv").dataset.show = show.dataset.show;
        body.querySelectorAll(".tv-tabs button").forEach((b) => b.setAttribute("aria-pressed", String(b === show)));
        return;
      }
      const btn = e.target.closest("[data-player]");
      if (!btn || !state) return;
      if (isPhone()) { openSheet(btn.dataset.player, btn); return; }
      const next = state.cards.find((c) => c.player.id === btn.dataset.player);
      if (next && next !== state.selected) pick(next, btn.classList.contains("tv-rc") ? ".tv-rc" : ".tv-most-row");
    });

    // PC: left and right arrows step through the roster.
    body.addEventListener("keydown", (e) => {
      const d = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
      if (!d || !state || isPhone() || !e.target.closest(".tv-rc")) return;
      e.preventDefault();
      const n = state.strip.length;
      pick(state.strip[(state.strip.indexOf(state.selected) + d + n) % n], ".tv-rc");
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
