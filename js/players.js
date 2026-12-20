// Players: searchable, filterable table.
(function () {
  "use strict";
  const { esc, badge } = window.KabaUI;
  const state = { q: "", team: "", role: "", status: "" };

  function missingCell(p) {
    if (!p.missingRequired.length) return '<span class="muted">Nothing required</span>';
    return `<ul class="missing-list">${p.missingRequired.map((x) => `<li>${esc(x.name)}</li>`).join("")}</ul>`;
  }

  function matches(p) {
    const q = state.q.trim().toLowerCase();
    if (q && !(`${p.name} ${p.battletag} ${p.team ? p.team.name : ""}`.toLowerCase().includes(q))) return false;
    if (state.team === "__none" && p.teamId) return false;
    if (state.team && state.team !== "__none" && p.teamId !== state.team) return false;
    if (state.role && p.role !== state.role) return false;
    if (state.status === "yes" && !p.eligible) return false;
    if (state.status === "no" && p.eligible) return false;
    return true;
  }

  function rows(players) {
    if (!players.length) return '<tr><td colspan="6" class="empty">No players match these filters.</td></tr>';
    return players.map((p) => `
      <tr>
        <td data-label="Player"><strong>${esc(p.name)}</strong></td>
        <td data-label="BattleTag">${esc(p.battletag)}</td>
        <td data-label="Team">${p.team ? esc(p.team.name) : '<span class="muted">No team</span>'}</td>
        <td data-label="Role"><span class="role">${esc(p.role || "-")}</span></td>
        <td data-label="Status">${badge(p.eligible)}</td>
        <td data-label="Missing" class="missing-cell">${missingCell(p)}</td>
      </tr>`).join("");
  }

  function render(m, root) {
    const roles = [...new Set(m.players.map((p) => p.role).filter(Boolean))].sort();
    const opt = (value, label, current) => `<option value="${esc(value)}"${value === current ? " selected" : ""}>${esc(label)}</option>`;

    root.innerHTML = `
      <h1 class="page-title">Players</h1>
      <p class="page-sub">Everyone registered in the league and what each player still needs.</p>
      <div class="panel">
        <div class="filters" role="search">
          <input id="f-q" type="search" placeholder="Search name, BattleTag or team" value="${esc(state.q)}" aria-label="Search players">
          <select id="f-team" aria-label="Filter by team">
            ${opt("", "All teams", state.team)}${opt("__none", "No team", state.team)}
            ${m.teams.map((t) => opt(t.id, t.name, state.team)).join("")}
          </select>
          <select id="f-role" aria-label="Filter by role">
            ${opt("", "All roles", state.role)}${roles.map((r) => opt(r, r, state.role)).join("")}
          </select>
          <select id="f-status" aria-label="Filter by eligibility">
            ${opt("", "Any status", state.status)}${opt("yes", "Eligible", state.status)}${opt("no", "Not eligible", state.status)}
          </select>
        </div>
        <p class="count" id="count" aria-live="polite"></p>
        <table class="players">
          <thead><tr><th>Player</th><th>BattleTag</th><th>Team</th><th>Role</th><th>Status</th><th>Missing</th></tr></thead>
          <tbody id="rows"></tbody>
        </table>
      </div>`;

    const update = () => {
      const shown = m.players.filter(matches);
      root.querySelector("#rows").innerHTML = rows(shown);
      root.querySelector("#count").textContent = `Showing ${shown.length} of ${m.players.length} players`;
    };
    root.querySelector("#f-q").addEventListener("input", (e) => { state.q = e.target.value; update(); });
    [["#f-team", "team"], ["#f-role", "role"], ["#f-status", "status"]].forEach(([sel, key]) =>
      root.querySelector(sel).addEventListener("change", (e) => { state[key] = e.target.value; update(); }));
    update();
  }

  window.KabaUI.page({ active: "players", render });
})();
