// Teams: every tier's teams by their crests, in the order of its table.
(function () {
  "use strict";
  const { esc, app } = window.KabaUI;
  const P = window.KabaParts;
  const C = window.KabaCrest;

  function card(t, row, place) {
    const n = t.members.length, [main, accent] = C.colors(t);
    const record = row && row.played ? `#${place} · ${row.wins}W ${row.losses}L` : "No matches yet";
    return `
      <a class="ts-team" href="${P.teamHref(t)}" style="--team:${main};--team2:${accent}">
        <span class="ts-badge" aria-hidden="true">${C.svg(t, { cls: "ts-crest" })}</span>
        <span class="ts-name">${esc(t.name)}</span>
        <span class="ts-rec">${record}</span>
        <span class="ts-ready"><span class="progress" aria-hidden="true"><span style="width:${n ? Math.round((t.eligibleCount / n) * 100) : 0}%"></span></span>${n ? `${t.eligibleCount} of ${n} can play` : "No players yet"}</span>
      </a>`;
  }

  function render(m, root) {
    C.assign(m.teams);
    const tiers = P.tiersOf(m), groups = m.teams.some((t) => !t.tier) ? tiers.concat("") : tiers;
    root.innerHTML = `
      <h1 class="page-title">Teams</h1>
      <p class="page-sub">${m.teams.length ? `${P.plural(m.teams.length, "team")}${tiers.length > 1 ? ` in ${tiers.length} tiers` : ""}. Pick one for its players, best map and stats.` : "Nobody has set up a team yet, so yours could be the first."}</p>
      ${app() ? `<p class="page-go"><a class="btn btn-ghost" href="${esc(app("newteam"))}">Set up a team</a></p>` : ""}
      ${groups.map((tier) => {
        const table = m.standings.filter((r) => (r.team.tier || "") === tier);
        return `<section class="part">${groups.length > 1 || tier ? `<h2>${esc(tier || "Not in a tier yet")}</h2>` : ""}
          <div class="ts-row big">${table.map((r, i) => card(r.team, r, i + 1)).join("")}</div></section>`;
      }).join("")}`;
  }

  window.KabaUI.page({ active: "teams", render });
})();
