// How to join: the three steps, how points work, then everything an admin has to
// confirm before someone can play, and how to do it.
(function () {
  "use strict";
  const { esc, app } = window.KabaUI;
  const P = window.KabaParts;
  const cfg = window.KABA_CONFIG || {};

  function item(p, m) {
    const done = m.players.filter((pl) => pl.completed.some((c) => c.id === p.id)).length;
    const shots = p.proof === "picture" || p.proof === "rank";
    return `<li class="panel prereq">
      <div class="head"><h3>${esc(p.name)}</h3>${p.required ? '<span class="badge req">Required</span>' : '<span class="badge opt">Optional</span>'}</div>
      ${p.description ? `<p>${esc(p.description)}</p>` : ""}
      ${p.how ? `<p class="how"><b>${shots ? "Send screenshots" : "How to do it"}</b>${esc(p.how)}</p>` : ""}
      <p class="done">${done} of ${P.plural(m.players.length, "player")} ${done === 1 ? "has" : "have"} done this.</p>
    </li>`;
  }

  function render(m, root) {
    const need = m.prereqs.filter((p) => p.required), nice = m.prereqs.filter((p) => !p.required), link = app("checks");
    root.innerHTML = `
      <h1 class="page-title">How to join</h1>
      <p class="page-sub">Anyone can sign up${cfg.season ? ` for ${esc(cfg.season)}` : ""}. You don't need a team first.</p>
      ${P.steps(m)}
      <section class="part"><h2>What you need before you can play</h2>
        <p class="page-sub">An admin confirms each one. Until every <strong>required</strong> one is done, you can be on a team but you can't play.</p>
        ${m.prereqs.length ? `<ul class="prereq-list">${[...need, ...nice].map((p) => item(p, m)).join("")}</ul>` : '<p class="panel empty">The list isn\'t out yet.</p>'}
        <div class="panel help"><h3>See what you've got left</h3>
          <p>${link ? `Open <a href="${esc(link)}">My checks</a> in the league app. That's also where you send screenshots.` : "Your checks are in the league app."} In Discord, <code>/eligible</code> shows the same list.</p></div>
      </section>
      ${P.points()}`;
  }

  window.KabaUI.page({ active: "prerequisites", render });
})();
