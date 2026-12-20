// Leaderboards: team standings, map record by game mode, MVP votes, recent matches.
(function () {
  "use strict";
  const { esc } = window.KabaUI;

  const pct = (x) => `${Math.round(x * 100)}%`;
  const signed = (n) => (n > 0 ? `+${n}` : `${n}`);
  const day = (d) => (d ? d.toLocaleDateString([], { day: "numeric", month: "short" }) : "");

  function standingsTable(m) {
    if (!m.standings.length) return '<p class="empty">No teams yet.</p>';
    if (!m.matches.length) return '<p class="empty">No matches have been reported yet.</p>';
    const rows = m.standings.map((r, i) => `
      <tr>
        <td class="rank${i < 3 && r.played ? " top" : ""}">${i + 1}</td>
        <td class="team-name">${esc(r.team.name)}</td>
        <td class="num">${r.played}</td>
        <td class="num">${r.wins}</td>
        <td class="num">${r.losses}</td>
        <td class="num">${r.played ? pct(r.winPct) : "–"}<span class="winbar" aria-hidden="true"><span style="width:${Math.round(r.winPct * 100)}%"></span></span></td>
        <td class="num">${r.mapWins}-${r.mapDraws}-${r.mapLosses}</td>
        <td class="num ${r.mapDiff > 0 ? "diff-pos" : r.mapDiff < 0 ? "diff-neg" : ""}">${signed(r.mapDiff)}</td>
      </tr>`).join("");
    return `<div class="table-scroll"><table>
      <thead><tr><th>#</th><th>Team</th><th class="num" title="Matches played">P</th><th class="num">W</th><th class="num">L</th>
        <th class="num">Win %</th><th class="num" title="Map wins, draws, losses">Maps W-D-L</th><th class="num" title="Map wins minus map losses">Diff</th></tr></thead>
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
      return `<tr><td class="team-name">${esc(r.team.name)}</td>${cells}</tr>`;
    }).join("");
    return `<div class="table-scroll"><table class="heat">
      <thead><tr><th>Team</th>${head}</tr></thead><tbody>${rows}</tbody></table></div>
      <div class="heat-key"><span>0% maps won</span><span class="ramp" aria-hidden="true"></span><span>100%</span><span>· cells show W-D-L</span></div>`;
  }

  function mvpList(m) {
    if (!m.mvps.length) return '<p class="empty">No MVP votes yet.</p>';
    const top = m.mvps.slice(0, 10);
    const max = top[0].votes;
    return `<ol class="mvp-list">${top.map((r, i) => `
      <li>
        <div class="who"><span class="rank${i < 3 ? " top" : ""}">${i + 1}.</span>
          <strong>${esc(r.player.name)}</strong>
          <span class="role">${r.player.team ? esc(r.player.team.name) : "No team"}${r.player.role ? ` · ${esc(r.player.role)}` : ""}</span>
        </div>
        <div class="votes">${r.votes}<span class="winbar" aria-hidden="true"><span style="width:${Math.round((r.votes / max) * 100)}%;background:var(--series-1)"></span></span></div>
      </li>`).join("")}</ol>
      <p class="sub" style="margin:10px 0 0">After each match, each captain votes for one player on the other team.</p>`;
  }

  function recentMatches(m) {
    if (!m.matches.length) return '<p class="empty">No matches yet.</p>';
    return m.matches.slice(0, 8).map((x) => {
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
    }).join("");
  }

  function panel(title, sub, body) {
    return `<section class="panel"><h2>${title}</h2>${sub ? `<p class="sub">${sub}</p>` : ""}${body}</section>`;
  }

  function render(m, root) {
    const maps = m.matches.reduce((n, x) => n + x.maps.length, 0);
    root.innerHTML = `
      <h1 class="page-title">Leaderboards</h1>
      <p class="page-sub">${m.matches.length} match${m.matches.length === 1 ? "" : "es"} and ${maps} map${maps === 1 ? "" : "s"} played.</p>
      <div class="lb-grid">
        ${panel("Team standings", "", standingsTable(m))}
        <div class="lb-two">
          ${panel("MVP leaderboard", "Most MVP votes from opposing captains", mvpList(m))}
          ${panel("Recent matches", "Newest first, with each map's game mode and result", recentMatches(m))}
        </div>
        ${panel("Map record by game mode", "How each team does on each type of map", modeTable(m))}
      </div>`;
  }

  window.KabaUI.page({ active: "leaderboards", render });
})();
