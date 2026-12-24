// Leaderboards: top players, team standings, MVP votes, recent matches, and
// each team's map record by game mode.
(function () {
  "use strict";
  const { esc, nm } = window.KabaUI;
  const P = window.KabaParts;
  const C = window.KabaCrest;
  const K = window.KabaCard;
  const H = window.KabaHeroes;

  const pct = (x) => `${Math.round(x * 100)}%`;
  const signed = (n) => (n > 0 ? `+${n}` : `${n}`);

  function standingsTable(m) {
    if (!m.standings.length) return '<p class="empty">No teams yet.</p>';
    const rows = m.standings.map((r, i) => { const n = (x) => (r.played ? x : "–"); return `
      <tr ${P.tint(r.team)}>
        <td class="rank${!i && r.played ? " top" : ""}">${n(i + 1)}</td>
        <td class="team-name">${P.teamLink(r.team)}</td>
        <td class="num pc">${n(r.played)}</td>
        <td class="num">${n(r.wins)}</td>
        <td class="num">${n(r.losses)}</td>
        <td class="num">${n(pct(r.winPct))}</td>
        <td class="num pc">${n(`${r.mapWins}-${r.mapDraws}-${r.mapLosses}`)}</td>
        <td class="num ${r.mapDiff > 0 ? "diff-pos" : r.mapDiff < 0 ? "diff-neg" : ""}">${n(signed(r.mapDiff))}</td>
        <td class="form pc">${P.dots(m, r.team)}</td>
      </tr>`; }).join("");
    return `<div class="table-scroll"><table class="standings">
      <thead><tr><th><span class="sr-only">Place</span></th><th>Team</th><th class="num pc"><abbr title="Matches played">P</abbr></th><th class="num"><abbr title="Won">W</abbr></th><th class="num"><abbr title="Lost">L</abbr></th>
        <th class="num">Win %</th><th class="num pc" title="Maps won, drawn, lost">Maps W-D-L</th><th class="num" title="Maps won minus maps lost">Diff</th><th class="form pc">Last five</th></tr></thead>
      <tbody>${rows}</tbody></table></div>
      <p class="sub after">${m.matches.length ? "Ranked by matches won, then win %, then map difference. Every match has a winner, but a single map can be drawn." : "This fills in as soon as the first results are in."}</p>`;
  }

  function modeTable(m) {
    const teams = m.standings.filter((r) => r.played);
    if (!teams.length) return '<p class="empty">No maps played yet.</p>';
    const shade = (rate) => `background:rgba(36,104,194,${(0.10 + 0.85 * rate).toFixed(2)})`; // dark enough at 100% for white writing
    const head = m.modes.map((mode) => `<th class="mode">${esc(mode)}</th>`).join("");
    const rows = teams.map((r) => {
      const cells = m.modes.map((mode) => {
        const [w, d, l] = r.byMode[mode] || [0, 0, 0];
        const n = w + d + l;
        if (!n) return '<td class="cell none" aria-label="No maps">–</td>';
        return `<td class="cell" style="${shade(w / n)}"
          title="${esc(r.team.name)} on ${esc(mode)}: ${w} won, ${d} drawn, ${l} lost">
          <span class="wdl">${w}-${d}-${l}</span><span class="pct">${pct(w / n)} won</span></td>`;
      }).join("");
      return `<tr><td class="team-name">${P.teamLink(r.team)}</td>${cells}</tr>`;
    }).join("");
    // Phones get one block per team instead of a table that scrolls sideways.
    const blocks = teams.map((r) => `
      <div class="mode-team">${P.teamLink(r.team)}
        <div class="mode-cells">${m.modes.map((mode) => {
          const [w, d, l] = r.byMode[mode] || [0, 0, 0];
          const n = w + d + l;
          return `<div class="mode-cell"${n ? ` style="${shade(w / n)}"` : ""}>
            <small>${esc(mode)}</small><b>${n ? pct(w / n) : "–"}</b><small>${n ? `${w}-${d}-${l}` : "no maps"}</small></div>`;
        }).join("")}</div></div>`).join("");
    return `<div class="phone">${blocks}</div><div class="table-scroll pc"><table class="heat">
      <thead><tr><th>Team</th>${head}</tr></thead><tbody>${rows}</tbody></table></div>
      <div class="heat-key"><span>0% maps won</span><span class="ramp" aria-hidden="true"></span><span>100%</span><span>· cells show W-D-L</span></div>`;
  }

  function mvpList(m) {
    if (!m.mvps.length) return '<p class="empty">No MVP votes yet.</p>';
    const top = m.mvps.slice(0, 10);
    const rows = top.map((r) => {
      const p = r.player, at = P.place(m.mvps, r, (x) => x.votes);
      return `
      <li><span class="medal m${at}">${at}</span>
        <span class="who"><button type="button" class="lb-link name" data-mvp="${esc(p.id)}">${nm(p.name)}</button>
          <small>${esc([p.team ? p.team.name : "No team", K.ROLE_NAMES[p.role] || p.role].filter(Boolean).join(" · "))}</small></span>
        <span class="votes">${r.votes}<span class="winbar" aria-hidden="true"><span style="width:${Math.round((r.votes / top[0].votes) * 100)}%"></span></span></span></li>`;
    });
    return `<ol class="mvp-list">${rows.slice(0, 5).join("")}</ol>
      ${rows.length > 5 ? `<details class="more"><summary>Show ${rows.length - 5} more</summary><ol class="mvp-list">${rows.slice(5).join("")}</ol></details>` : ""}
      <p class="sub after">After each match, each captain votes for one player on the other team.</p>`;
  }

  // Which team took each map
  function mapsOf(x) {
    if (!x.maps.length) return "";
    return `<span class="maps">${x.maps.map((mp) => {
      const won = mp.winnerId === x.team1.id ? x.team1 : mp.winnerId === x.team2.id ? x.team2 : null;
      return `<span title="${esc(mp.mode)}: ${won ? `${esc(won.name)} won` : "a draw"}">${won ? `<span aria-hidden="true">${C.svg(won, { cls: "map-crest" })}</span>` : '<i aria-hidden="true">=</i>'}${esc(mp.mode)}<span class="sr-only">: ${won ? `${esc(won.name)} won` : "a draw"}</span></span>`;
    }).join("")}</span>`;
  }

  function recentMatches(m) {
    if (!m.matches.length) return '<p class="empty">No matches yet.</p>';
    const rows = m.matches.slice(0, 20).map((x) => P.result(x, mapsOf(x)));
    return `<ul class="rows">${rows.slice(0, 5).join("")}</ul>
      ${rows.length > 5 ? `<details class="more"><summary>Show ${rows.length - 5} more</summary><ul class="rows">${rows.slice(5).join("")}</ul></details>` : ""}`;
  }

  function panel(sec, title, sub, body) {
    return `<section class="panel" data-sec="${sec}"><h2>${title}</h2>${sub ? `<p class="sub">${sub}</p>` : ""}${body}</section>`;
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

  // --- Top players: splash cards per role, with a pop-up full stats view ---------
  const ROLES = ["Tank", "DPS", "Support"];
  const SHOW = 3; // cards per role
  // What phones show: one section, and one role within Top players.
  const SECTIONS = [["players", "Players"], ["standings", "Table"], ["mvp", "MVP"], ["matches", "Matches"], ["maps", "Maps"]];
  const asked = new URLSearchParams(location.search).get("show");
  let shownSec = SECTIONS.some(([key]) => key === asked) ? asked : "players";
  let shownRole = "Tank";
  let chosenTier = null;

  function topPlayers(full, tier) {
    if (!P.cards(full).list.some((c) => c.overall && (!tier || c.player.tier === tier))) {
      return '<p class="empty">No player stats yet. Top players show here once match logs have been added.</p>';
    }
    const rows = ROLES.map((role) => {
      const ranked = P.leaders(full, tier, role).slice(0, SHOW);
      return `
        <div class="lb-role" data-role="${role}">
          <h3 class="lb-role-h"><span class="lb-role-icon">${K.roleIcon(role)}</span>${K.ROLE_NAMES[role]}</h3>
          <div class="lb-cards">${ranked.length ? ranked.map((r, i) => P.splash(r, { place: i + 1, first: !i })).join("")
            : '<p class="empty">No ranked players yet.</p>'}</div>
        </div>`;
    }).join("");
    return `
      <div class="seg lb-role-tabs phone" role="group" aria-label="Role">
        ${ROLES.map((role) => `<button type="button" data-role-tab="${role}" data-role="${role}" aria-pressed="${role === shownRole}">${K.ROLE_NAMES[role]}</button>`).join("")}
      </div>
      <div class="lb-tops" data-show="${shownRole}">${rows}</div>
      <p class="sub after">Ratings run from 50 to 100. They compare players in the same role${tier ? ` in ${esc(tier)}` : " across the league"} on that role's key stats, per 10 minutes over all their heroes. You're rated after ${H.MIN_TOTAL / 60} minutes played. Choose a card for full stats.</p>`;
  }

  function render(full, root) {
    C.assign(full.teams);
    K.addFilters();
    const tiers = P.tiersOf(full);
    if (chosenTier === null || (chosenTier && !tiers.includes(chosenTier))) chosenTier = P.startTier(tiers, true);
    const m = forTier(full, chosenTier);
    const maps = m.matches.reduce((n, x) => n + x.maps.length, 0);
    root.innerHTML = `
      <h1 class="page-title">Leaderboards</h1>
      <p class="page-sub">${chosenTier ? `${esc(chosenTier)}: ` : ""}${P.plural(m.matches.length, "match", "matches")} and ${P.plural(maps, "map")} played.</p>
      ${P.tierTabs(tiers, chosenTier, true)}
      <div class="seg lb-sections phone" role="group" aria-label="Section">
        ${SECTIONS.map(([key, name]) => `<button type="button" data-sec-tab="${key}" aria-pressed="${key === shownSec}">${name}</button>`).join("")}
      </div>
      <div class="lb-grid" data-show="${shownSec}">
        ${panel("players", chosenTier ? `${esc(chosenTier)} top players` : "Top players", `The best three in each role. ${chosenTier ? "Purple fire is 1st, orange is 2nd and green is 3rd." : "Fire shows who's 1st (purple), 2nd (orange) and 3rd (green) in their own tier."}`, topPlayers(full, chosenTier))}
        <div class="lb-cols">
          <div class="lb-col">
            ${panel("standings", chosenTier ? `${esc(chosenTier)} table` : "Team table", chosenTier || tiers.length < 2 ? "" : "All tiers together. Pick a tier to see its own table.", standingsTable(m))}
            ${panel("maps", "Map record by game mode", "How each team does on each type of map.", modeTable(m))}
          </div>
          <div class="lb-col">
            ${panel("matches", "Recent matches", "Newest first, with who took each map. = means a draw.", recentMatches(m))}
            ${panel("mvp", "MVP votes", "From the other team's captain.", mvpList(m))}
          </div>
        </div>
      </div>`;
    const press = (btns, on) => btns.forEach((b) => b.setAttribute("aria-pressed", String(b === on)));
    root.querySelectorAll(".lb-card").forEach((b) => b.addEventListener("click", () =>
      P.openPlayer(full, [...b.closest(".lb-cards").querySelectorAll(".lb-card")].map((x) => x.dataset.player), b.dataset.player, b, chosenTier)));
    root.querySelectorAll("[data-mvp]").forEach((b) => b.addEventListener("click", () =>
      P.openPlayer(full, [...root.querySelectorAll("[data-mvp]")].map((x) => x.dataset.mvp), b.dataset.mvp, b, chosenTier)));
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
      P.keepTier(chosenTier);
      render(full, root);
      root.querySelector(`.tier-tab[data-tier="${CSS.escape(chosenTier)}"]`).focus();
    }));
    // A link here can ask for one section: on a PC, where they're all on screen, go down to it.
    if (asked && !root.dataset.arrived && !K.isPhone()) root.querySelector(`[data-sec="${shownSec}"]`).scrollIntoView({ block: "start" });
    root.dataset.arrived = "yes";
  }

  window.KabaUI.page({ active: "leaderboards", render });
})();
