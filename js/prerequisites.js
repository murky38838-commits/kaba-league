// Prerequisites: what's needed and how to complete it, so players can self-serve.
(function () {
  "use strict";
  const { esc } = window.KabaUI;

  function item(p, m) {
    const done = m.players.filter((pl) => pl.completed.some((c) => c.id === p.id)).length;
    const tag = p.required
      ? '<span class="badge req">Required</span>'
      : '<span class="badge opt">Optional</span>';
    return `<article class="panel prereq">
      <div class="head"><h2>${esc(p.name)}</h2>${tag}</div>
      ${p.description ? `<p>${esc(p.description)}</p>` : ""}
      ${p.how ? `<div class="how"><strong>How to complete it</strong>${esc(p.how)}</div>` : ""}
      <div class="done">${done} of ${m.players.length} registered players have this confirmed.</div>
    </article>`;
  }

  function render(m, root) {
    const req = m.prereqs.filter((p) => p.required);
    const opt = m.prereqs.filter((p) => !p.required);
    root.innerHTML = `
      <h1 class="page-title">Prerequisites</h1>
      <p class="page-sub">Complete every <strong>required</strong> item to become eligible to play. An admin confirms each one.</p>
      ${m.prereqs.length ? `<div class="prereq-list">${[...req, ...opt].map((p) => item(p, m)).join("")}</div>`
        : '<div class="panel empty">No prerequisites have been set up yet.</div>'}
      <div class="panel help">
        <h2>Check your own status</h2>
        <p class="sub" style="margin:0">In the league Discord, use <code>/register</code> to sign up, <code>/eligible</code> to see your status and <code>/missing</code> to see what's left.</p>
      </div>`;
  }

  window.KabaUI.page({ active: "prerequisites", render });
})();
