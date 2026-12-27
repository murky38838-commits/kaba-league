// Players: a searchable, filterable list of everyone, and what they still need.
(function () {
  "use strict";
  const { esc, badge, nm } = window.KabaUI;
  const P = window.KabaParts;
  const K = window.KabaCard;
  const STEP = 40; // how many to show at a time
  const asked = new URLSearchParams(location.search);
  const state = { q: "", team: asked.get("team") || "", role: "", rank: "", status: "", shown: STEP };

  function matches(p) {
    const q = state.q.trim().toLowerCase();
    if (q && !(`${p.name} ${p.battletag} ${p.team ? p.team.name : ""}`.toLowerCase().includes(q))) return false;
    if (state.team === "__none" && p.teamId) return false;
    if (state.team && state.team !== "__none" && p.teamId !== state.team) return false;
    if (state.role && !(p.plays.length ? p.plays : [p.role]).includes(state.role)) return false;
    if (state.rank && p.rank !== state.rank) return false;
    if (state.status === "yes" && !p.eligible) return false;
    if (state.status === "no" && p.eligible) return false;
    return true;
  }

  const row = (p) => `
    <tr>
      <td class="p-who"><span class="p-role" data-role="${esc(p.role)}" title="${esc(K.ROLE_NAMES[p.role] || "")}">${K.roleIcon(p.role)}</span>
        <span><b class="name">${p.team ? `<a href="${P.teamHref(p.team, p.id)}">${nm(p.name)}</a>` : nm(p.name)}</b><small>${esc([p.battletag, K.roles(p)].filter(Boolean).join(" · "))}</small></span></td>
      <td class="p-team">${p.team ? P.teamLink(p.team) : '<span class="muted">No team</span>'}</td>
      <td class="p-rank">${esc(K.worth(p.rank))}</td>
      <td class="p-state">${badge(p.eligible)}</td>
      <td class="p-needs">${p.missingRequired.length ? `<ul class="missing-list">${p.missingRequired.map((x) => `<li>${esc(x.name)}</li>`).join("")}</ul>` : ""}</td>
    </tr>`;

  function render(m, root) {
    window.KabaCrest.assign(m.teams);
    const ranks = window.KabaHeroes.RANKS.filter((r) => m.players.some((p) => p.rank === r));
    const opt = (value, label, current) => `<option value="${esc(value)}"${value === current ? " selected" : ""}>${esc(label)}</option>`;
    if (state.team !== "__none" && !m.teams.some((t) => t.id === state.team)) state.team = "";

    root.innerHTML = `
      <h1 class="page-title">Players</h1>
      <p class="page-sub">Everyone in the league, and what they still need before they can play.</p>
      <div class="filters" role="search">
        <input id="f-q" type="search" placeholder="Search name, BattleTag or team" value="${esc(state.q)}" aria-label="Search players">
        <select id="f-team" aria-label="Filter by team">
          ${opt("", "All teams", state.team)}${opt("__none", "No team", state.team)}
          ${m.teams.map((t) => opt(t.id, t.name, state.team)).join("")}
        </select>
        <select id="f-role" aria-label="Filter by role">
          ${opt("", "All roles", state.role)}${Object.keys(K.ROLE_NAMES).map((r) => opt(r, K.ROLE_NAMES[r], state.role)).join("")}
        </select>
        ${ranks.length ? `<select id="f-rank" aria-label="Filter by rank">
          ${opt("", "All ranks", state.rank)}${ranks.map((r) => opt(r, K.worth(r), state.rank)).join("")}
        </select>` : ""}
        <select id="f-status" aria-label="Filter by who can play">
          ${opt("", "Everyone", state.status)}${opt("yes", "Can play", state.status)}${opt("no", "Can't play yet", state.status)}
        </select>
      </div>
      <p class="count" id="count" aria-live="polite"></p>
      <table class="players">
        <thead><tr><th>Player</th><th>Team</th><th>Highest rank</th><th>Status</th><th>Still needs</th></tr></thead>
        <tbody id="rows"></tbody>
      </table>
      <button type="button" class="btn btn-ghost" id="more"></button>`;

    const body = root.querySelector("#rows"), more = root.querySelector("#more");
    const update = () => {
      const found = m.players.filter(matches);
      body.innerHTML = found.length ? found.slice(0, state.shown).map(row).join("") : '<tr><td colspan="5" class="empty">No players match these filters.</td></tr>';
      root.querySelector("#count").textContent = found.length === m.players.length ? P.plural(found.length, "player") : `${found.length} of ${P.plural(m.players.length, "player")}`;
      more.hidden = found.length <= state.shown;
      more.textContent = `Show ${Math.min(STEP, found.length - state.shown)} more`;
    };
    const change = (key, value) => { state[key] = value; state.shown = STEP; update(); };
    root.querySelector("#f-q").addEventListener("input", (e) => change("q", e.target.value));
    root.querySelectorAll(".filters select").forEach((x) => x.addEventListener("change", () => change(x.id.slice(2), x.value)));
    more.addEventListener("click", () => {
      const from = state.shown;
      state.shown += STEP;
      update();
      const first = body.children[from] && body.children[from].querySelector("a"); // carry on from where they were
      if (first) first.focus({ preventScroll: true });
    });
    update();
  }

  window.KabaUI.page({ active: "players", render });
})();
