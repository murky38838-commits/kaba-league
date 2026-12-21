// Leaderboards: team standings, map record by game mode, MVP votes, recent matches.
(function () {
  "use strict";
  const { esc } = window.KabaUI;

  const pct = (x) => `${Math.round(x * 100)}%`;
  const signed = (n) => (n > 0 ? `+${n}` : `${n}`);
  const { MODE } = window.Kaba;
  const teamHref = (t, pid) => `team.html?team=${encodeURIComponent(t.id)}${pid ? `&player=${encodeURIComponent(pid)}` : ""}${MODE ? `&${MODE}` : ""}`;
  const teamCell = (t) => `<a class="lb-team" href="${teamHref(t)}">${crest(t)}<span>${esc(t.name)}</span></a>`;
  const day = (d) => (d ? d.toLocaleDateString([], { day: "numeric", month: "short" }) : "");

  function standingsTable(m) {
    if (!m.standings.length) return '<p class="empty">No teams yet.</p>';
    if (!m.matches.length) return '<p class="empty">No matches have been reported yet.</p>';
    const rows = m.standings.map((r, i) => `
      <tr>
        <td class="rank${i < 3 && r.played ? " top" : ""}">${i + 1}</td>
        <td class="team-name">${teamCell(r.team)}</td>
        <td class="num pc">${r.played}</td>
        <td class="num">${r.wins}</td>
        <td class="num">${r.losses}</td>
        <td class="num">${r.played ? pct(r.winPct) : "–"}<span class="winbar" aria-hidden="true"><span style="width:${Math.round(r.winPct * 100)}%"></span></span></td>
        <td class="num pc">${r.mapWins}-${r.mapDraws}-${r.mapLosses}</td>
        <td class="num ${r.mapDiff > 0 ? "diff-pos" : r.mapDiff < 0 ? "diff-neg" : ""}">${signed(r.mapDiff)}</td>
      </tr>`).join("");
    return `<div class="table-scroll"><table class="standings">
      <thead><tr><th>#</th><th>Team</th><th class="num pc" title="Matches played">P</th><th class="num">W</th><th class="num">L</th>
        <th class="num">Win %</th><th class="num pc" title="Map wins, draws, losses">Maps W-D-L</th><th class="num" title="Map wins minus map losses">Diff</th></tr></thead>
      <tbody>${rows}</tbody></table></div>
      <p class="sub" style="margin:10px 0 0">Ranked by match wins, then win %, then map difference. Matches are always a win or loss; single maps can be drawn.</p>`;
  }

  function modeTable(m) {
    const teams = m.standings.filter((r) => r.played);
    if (!teams.length) return '<p class="empty">No maps played yet.</p>';
    const head = m.modes.map((mode) => `<th class="mode">${esc(mode)}</th>`).join("");
    const rows = teams.map((r) => {
      const cells = m.modes.map((mode) => {
        const [w, d, l] = r.byMode[mode] || [0, 0, 0];
        const n = w + d + l;
        if (!n) return '<td class="cell none" aria-label="No maps">–</td>';
        const rate = w / n;
        const alpha = (0.10 + 0.85 * rate).toFixed(2);
        return `<td class="cell" style="background:rgba(51,140,237,${alpha})"
          title="${esc(r.team.name)} on ${esc(mode)}: ${w} won, ${d} drawn, ${l} lost">
          <span class="wdl">${w}-${d}-${l}</span><span class="pct">${pct(rate)} won</span></td>`;
      }).join("");
      return `<tr><td class="team-name">${teamCell(r.team)}</td>${cells}</tr>`;
    }).join("");
    // Phones get one block per team instead of a table that scrolls sideways.
    const blocks = teams.map((r) => `
      <div class="mode-team">${teamCell(r.team)}
        <div class="mode-cells">${m.modes.map((mode) => {
          const [w, d, l] = r.byMode[mode] || [0, 0, 0];
          const n = w + d + l;
          return `<div class="mode-cell"${n ? ` style="background:rgba(51,140,237,${(0.10 + 0.85 * (w / n)).toFixed(2)})"` : ""}>
            <small>${esc(mode)}</small><b>${n ? pct(w / n) : "–"}</b><small>${n ? `${w}-${d}-${l}` : "no maps"}</small></div>`;
        }).join("")}</div></div>`).join("");
    return `<div class="phone">${blocks}</div><div class="table-scroll pc"><table class="heat">
      <thead><tr><th>Team</th>${head}</tr></thead><tbody>${rows}</tbody></table></div>
      <div class="heat-key"><span>0% maps won</span><span class="ramp" aria-hidden="true"></span><span>100%</span><span>· cells show W-D-L</span></div>`;
  }

  function mvpList(m) {
    if (!m.mvps.length) return '<p class="empty">No MVP votes yet.</p>';
    const top = m.mvps.slice(0, 10);
    const max = top[0].votes;
    const row = (r, i) => `
      <li>
        <div class="who"><span class="rank${i < 3 ? " top" : ""}">${i + 1}.</span>
          <button type="button" class="lb-link" data-mvp="${esc(r.player.id)}">${esc(r.player.name)}</button>
          <span class="role">${r.player.team ? esc(r.player.team.name) : "No team"}${r.player.role ? ` · ${esc(r.player.role)}` : ""}</span>
        </div>
        <div class="votes">${r.votes}<span class="winbar" aria-hidden="true"><span style="width:${Math.round((r.votes / max) * 100)}%;background:var(--series-1)"></span></span></div>
      </li>`;
    const rows = top.map(row);
    return `<ol class="mvp-list">${rows.slice(0, 5).join("")}</ol>
      ${rows.length > 5 ? `<details class="more"><summary>Show ${rows.length - 5} more</summary><ol class="mvp-list">${rows.slice(5).join("")}</ol></details>` : ""}
      <p class="sub" style="margin:10px 0 0">After each match, each captain votes for one player on the other team.</p>`;
  }

  function recentMatches(m) {
    if (!m.matches.length) return '<p class="empty">No matches yet.</p>';
    const rows = m.matches.slice(0, 10).map((x) => {
      const won1 = x.winnerId === x.team1.id;
      const chips = x.maps.map((mp) => {
        const who = !mp.winnerId ? "Draw" : mp.winnerId === x.team1.id ? x.team1.name : x.team2.name;
        return `<span class="chip"><b>${esc(mp.mode)}</b>${esc(who)}</span>`;
      }).join("") || '<span class="chip">Final score only</span>';
      const tb = x.tiebreak ? " · won on tiebreak" : "";
      return `<div class="match">
        <div class="match-head">
          <div class="match-teams">
            <span class="${won1 ? "won" : ""}">${won1 ? "🏆 " : ""}${esc(x.team1.name)}</span>
            <span class="score">${x.score1}–${x.score2}</span>
            <span class="${!won1 ? "won" : ""}">${esc(x.team2.name)}${!won1 ? " 🏆" : ""}</span>
          </div>
          <div class="match-meta">${esc(x.id)} · ${day(x.playedAt)}${tb}${x.note ? ` · ${esc(x.note)}` : ""}</div>
        </div>
        <div class="chips">${chips}</div>
      </div>`;
    });
    return rows.slice(0, 4).join("")
      + (rows.length > 4 ? `<details class="more"><summary>Show ${rows.length - 4} more</summary>${rows.slice(4).join("")}</details>` : "");
  }

  function panel(sec, title, sub, body) {
    return `<section class="panel" data-sec="${sec}"><h2>${title}</h2>${sub ? `<p class="sub">${sub}</p>` : ""}${body}</section>`;
  }

  // Tiers in the order teams are listed (Tier 1 first); "" means no tiers set.
  function tiersOf(m) {
    const order = (window.KabaHeroes && window.KabaHeroes.TIERS) || [];
    const rank = (t) => (order.includes(t) ? order.indexOf(t) : 99);
    return [...new Set(m.teams.map((t) => t.tier).filter(Boolean))]
      .sort((a, b) => rank(a) - rank(b) || a.localeCompare(b, undefined, { numeric: true }));
  }

  // The league with only one tier's teams, matches and votes.
  function forTier(m, tier) {
    if (!tier) return m;
    const ids = new Set(m.teams.filter((t) => t.tier === tier).map((t) => t.id));
    const players = new Set(m.players.filter((p) => ids.has(p.teamId)).map((p) => p.id));
    return Object.assign({}, m, {
      standings: m.standings.filter((r) => ids.has(r.team.id)),
      matches: m.matches.filter((x) => ids.has(x.team1.id) || ids.has(x.team2.id)),
      mvps: m.mvps.filter((r) => players.has(r.player.id)),
    });
  }

  let chosenTier = null;

  // --- Top players: splash cards per role, with a pop-up full stats view ---------
  const ROLES = [["Tank", "Tank"], ["DPS", "Damage"], ["Support", "Support"]];
  const SHOW = 3; // cards per role
  let cardCache = null;
  // What phones show: one section, and one role within Top players.
  const SECTIONS = [["players", "Players"], ["standings", "Table"], ["mvp", "MVP"], ["matches", "Matches"], ["maps", "Maps"]];
  let shownSec = "players";
  let shownRole = "Tank";

  function allCards(full) {
    if (!cardCache || cardCache.model !== full) {
      cardCache = { model: full, list: window.KabaHeroes.buildCards(full) };
      cardCache.byId = new Map(cardCache.list.map((c) => [c.player.id, c]));
    }
    return cardCache;
  }

  function tierOfPlayer(full, p) {
    if (p.tier) return p.tier;
    const t = full.teams.find((x) => x.id === p.teamId);
    return t ? t.tier || "" : "";
  }

  function splashCard(full, r, place) {
    const K = window.KabaCard;
    const c = r.card;
    const p = c.player;
    const team = full.teams.find((t) => t.id === p.teamId);
    const hero = c.main ? c.main.hero : "";
    const top = c.honours && c.honours[0];
    return `
      <button type="button" class="lb-card${c.fx ? ` fx-${c.fx}` : ""}${place === 1 ? " first" : ""}" data-player="${esc(p.id)}" data-role="${esc(p.role)}"
        aria-haspopup="dialog" aria-label="#${place} ${esc(p.name)}, ${esc(hero)}, rating ${r.rating}. Open full stats">
        ${K.fxLayer(c.fx)}
        <span class="lb-card-in">
          <span class="lb-art" style="--focus:${K.focusOf(hero)}">
            ${K.fullArt(hero, "lb-art-full") || K.heroArt(hero, "lb-art-portrait")}
          </span>
          <span class="lb-place">#${place}</span>
          ${team ? `<span class="lb-card-crest">${window.KabaCrest ? window.KabaCrest.svg(team, { cls: "lb-card-crest-svg", uid: "lc" }) : ""}</span>` : ""}
          <span class="lb-card-text">
            ${top ? `<span class="lb-card-badge">${K.FX[c.fx].icon} #${top.rank} ${esc(top.stat.label)}</span>` : ""}
            <span class="lb-card-hero">${esc(hero)}</span>
            <span class="lb-card-name">${esc(p.name)}</span>
            <span class="lb-card-team">${team ? esc(team.name) : ""}</span>
          </span>
          <span class="lb-rating"><b>${r.rating}</b><small>Rating</small></span>
        </span>
      </button>`;
  }

  function topPlayers(full, tier) {
    const { list } = allCards(full);
    const pool = list.filter((c) => !tier || tierOfPlayer(full, c.player) === tier);
    const rows = ROLES.map(([role, name]) => {
      const ranked = window.KabaHeroes.roleLeaders(pool, role).slice(0, SHOW);
      return `
        <div class="lb-role" data-role="${role}">
          <h3 class="lb-role-h"><span class="lb-role-icon">${window.KabaCard.roleIcon(role)}</span>${name}</h3>
          <div class="lb-cards">${ranked.length ? ranked.map((r, i) => splashCard(full, r, i + 1)).join("")
            : '<p class="empty">No ranked players yet.</p>'}</div>
        </div>`;
    }).join("");
    const any = pool.some((c) => c.overall);
    if (!any) return '<p class="empty">No player stats yet. Top players appear once match logs are added to the PlayerStats tab.</p>';
    return `
      <div class="seg lb-role-tabs phone" role="group" aria-label="Role">
        ${ROLES.map(([role, name]) => `<button type="button" data-role-tab="${role}" data-role="${role}" aria-pressed="${role === shownRole}">${name}</button>`).join("")}
      </div>
      <div class="lb-tops" data-show="${shownRole}">${rows}</div>
      <p class="sub" style="margin:10px 0 0">Rating is the average ranking${tier ? ` within ${esc(tier)}` : " across the league"} on each role's key stats, per 10 minutes over all heroes, after ${window.KabaHeroes.MIN_TOTAL / 60} minutes played. Tap a card for full stats.</p>`;
  }

  // The pop-up with a player's full stats; its arrows step through ids.
  function openPlayer(full, ids, id, opener) {
    const { list, byId } = allCards(full);
    const pool = list.filter((c) => !chosenTier || tierOfPlayer(full, c.player) === chosenTier);
    window.KabaCard.openDialog({
      ids: ids.filter((x) => byId.has(x)), id, opener,
      get: (pid) => {
        const c = byId.get(pid);
        const team = full.teams.find((t) => t.id === c.player.teamId);
        const rated = window.KabaHeroes.roleLeaders(pool, c.player.role).find((r) => r.card === c);
        return {
          card: c, team, tier: tierOfPlayer(full, c.player),
          rating: window.KabaCard.ratingBlock(rated, c.player.role, chosenTier),
          href: team ? teamHref(team, pid) : "",
        };
      },
    });
  }

  const crest = (t) => (window.KabaCrest ? window.KabaCrest.svg(t, { cls: "lb-crest", uid: "lb" }) : "");

  function render(full, root) {
    if (window.KabaCrest) window.KabaCrest.assign(full.teams);
    if (window.KabaCard) window.KabaCard.addFilters();
    document.body.classList.add("wide");
    const tiers = tiersOf(full);
    if (chosenTier === null || (chosenTier && !tiers.includes(chosenTier))) chosenTier = tiers[0] || "";
    const m = forTier(full, chosenTier);
    const maps = m.matches.reduce((n, x) => n + x.maps.length, 0);
    const picker = tiers.length ? `
      <div class="tier-tabs" role="group" aria-label="Tier">
        ${tiers.map((t) => `<button type="button" class="tier-tab" data-tier="${esc(t)}" aria-pressed="${t === chosenTier}">${esc(t)}</button>`).join("")}
        <button type="button" class="tier-tab" data-tier="" aria-pressed="${chosenTier === ""}">All tiers</button>
      </div>` : "";
    root.innerHTML = `
      <h1 class="page-title">Leaderboards</h1>
      ${picker}
      <p class="page-sub">${chosenTier ? `${esc(chosenTier)}: ` : ""}${m.matches.length} match${m.matches.length === 1 ? "" : "es"} and ${maps} map${maps === 1 ? "" : "s"} played.</p>
      <div class="seg lb-sections phone" role="group" aria-label="Section">
        ${SECTIONS.map(([key, name]) => `<button type="button" data-sec-tab="${key}" aria-pressed="${key === shownSec}">${name}</button>`).join("")}
      </div>
      <div class="lb-grid" data-show="${shownSec}">
        ${panel("players", chosenTier ? `${esc(chosenTier)} top players` : "Top players", "The top 3 in each role. Animated cards are top 10 in a key stat for their tier", topPlayers(full, chosenTier))}
        <div class="lb-cols">
          <div class="lb-col">
            ${panel("standings", chosenTier ? `${esc(chosenTier)} standings` : "Team standings", chosenTier ? "" : "All tiers together. Pick a tier to see its own table.", standingsTable(m))}
            ${panel("maps", "Map record by game mode", "How each team does on each type of map", modeTable(m))}
          </div>
          <div class="lb-col">
            ${panel("mvp", "MVP leaderboard", "Most MVP votes from opposing captains", mvpList(m))}
            ${panel("matches", "Recent matches", "Newest first, with each map's game mode and result", recentMatches(m))}
          </div>
        </div>
      </div>`;
    const press = (btns, on) => btns.forEach((b) => b.setAttribute("aria-pressed", String(b === on)));
    root.querySelectorAll(".lb-card").forEach((b) => b.addEventListener("click", () =>
      openPlayer(full, [...b.closest(".lb-cards").querySelectorAll(".lb-card")].map((x) => x.dataset.player), b.dataset.player, b)));
    root.querySelectorAll("[data-mvp]").forEach((b) => b.addEventListener("click", () =>
      openPlayer(full, [...root.querySelectorAll("[data-mvp]")].map((x) => x.dataset.mvp), b.dataset.mvp, b)));
    const secTabs = root.querySelectorAll("[data-sec-tab]");
    secTabs.forEach((b) => b.addEventListener("click", () => {
      shownSec = b.dataset.secTab;
      const grid = root.querySelector(".lb-grid");
      grid.dataset.show = shownSec;
      press(secTabs, b);
      // Start each section at its top if the bar is already stuck under the menu.
      const top = grid.getBoundingClientRect().top - b.parentElement.getBoundingClientRect().bottom;
      if (top < 0) window.scrollBy(0, top - 10);
    }));
    const roleTabs = root.querySelectorAll("[data-role-tab]");
    roleTabs.forEach((b) => b.addEventListener("click", () => {
      shownRole = b.dataset.roleTab;
      root.querySelector(".lb-tops").dataset.show = shownRole;
      press(roleTabs, b);
    }));
    root.querySelectorAll(".tier-tab").forEach((b) => b.addEventListener("click", () => {
      chosenTier = b.dataset.tier;
      render(full, root);
    }));
  }

  window.KabaUI.page({ active: "leaderboards", render });
})();
