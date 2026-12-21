// Teams: one card per team with roster and eligibility.
(function () {
  "use strict";
  const { esc, badge } = window.KabaUI;
  const DEMO = new URLSearchParams(location.search).has("demo");
  const teamLink = (t) => `team.html?team=${encodeURIComponent(t.id)}${DEMO ? "&demo" : ""}`;

  function member(p, team) {
    const captain = p.id === team.captainId ? '<span class="captain">Captain</span>' : "";
    const missing = p.missingRequired.length
      ? `<ul class="missing-list">${p.missingRequired.map((x) => `<li>${esc(x.name)}</li>`).join("")}</ul>`
      : "";
    return `<li>
      <div class="row">
        <div class="who"><span class="name">${esc(p.name)}</span>${captain}
          <div class="tag">${esc(p.battletag)}${p.role ? ` · ${esc(p.role)}` : ""}</div></div>
        ${badge(p.eligible)}
      </div>${missing}</li>`;
  }

  function card(t) {
    const n = t.members.length;
    const status = t.fullyEligible
      ? '<span class="badge ok"><span aria-hidden="true">✓</span> Fully eligible</span>'
      : `<span class="badge no">${t.eligibleCount} of ${n} eligible</span>`;
    const captainName = t.captain ? esc(t.captain.name) : '<span class="muted">not set</span>';
    const pctDone = n ? Math.round((t.eligibleCount / n) * 100) : 0;
    return `<article class="panel team-card">
      <div class="team-head">${window.KabaCrest ? window.KabaCrest.svg(t, { cls: "team-crest", uid: "tc" }) : ""}<h2><a href="${teamLink(t)}">${esc(t.name)}</a>${t.tier ? ` <span class="team-tier">${esc(t.tier)}</span>` : ""}</h2>${status}</div>
      <p class="team-meta">Captain: ${captainName} · ${n} player${n === 1 ? "" : "s"}</p>
      <div class="progress" role="img" aria-label="${t.eligibleCount} of ${n} players eligible"><span style="width:${pctDone}%"></span></div>
      ${n ? `<ul class="roster">${t.members.map((p) => member(p, t)).join("")}</ul>`   : '<p class="empty">No players yet.</p>'}
      <a class="btn btn-ghost team-open" href="${teamLink(t)}">View team →</a>
    </article>`;
  }

  function render(m, root) {
    if (window.KabaCrest) window.KabaCrest.assign(m.teams);
    const full = m.teams.filter((t) => t.fullyEligible).length;
    root.innerHTML = `
      <h1 class="page-title">Teams</h1>
      <p class="page-sub">${m.teams.length} team${m.teams.length === 1 ? "" : "s"}, ${full} fully eligible.</p>
      ${m.teams.length ? `<div class="cards">${m.teams.map(card).join("")}</div>` : '<div class="panel empty">No teams have been created yet.</div>'}`;
  }

  window.KabaUI.page({ active: "teams", render });
})();
