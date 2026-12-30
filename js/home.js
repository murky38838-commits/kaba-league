// Home: what the league is and how to join it, the next match, the latest
// results, how points work, and the table with the best players beside it.
(function () {
  "use strict";
  const { esc, href, app } = window.KabaUI;
  const P = window.KabaParts;
  const C = window.KabaCrest;
  const K = window.KabaCard;
  const cfg = window.KABA_CONFIG || {};
  const FACES = [["Reinhardt", "Tank"], ["Tracer", "DPS"], ["Mercy", "Support"]];
  const SHOW = 5; // results, and matches to come
  const TOP = 8; // teams in the table

  // What a visitor sees straight away, before the league has loaded
  function shell(root) {
    const link = app();
    root.innerHTML = `
      <section class="door">
        <div class="door-art" aria-hidden="true">${FACES.map(([hero, role]) => `<span data-role="${role}">${K.fullArt(hero, "door-img")}</span>`).join("")}</div>
        <div class="wrap">
          <p class="kicker">${esc([cfg.tagline, cfg.season].filter(Boolean).join(", "))}</p>
          <h1>Overwatch, with a team of your own</h1>
          <p class="lead">Play 5v5 matches with a table, stats and MVP votes. Every rank is welcome, as teams have to mix them. Or just follow along: call the winners and draft a fantasy squad.</p>
          <div class="door-go">
            ${link ? `<a class="btn big" href="${esc(link)}">Open the league app</a>` : ""}
            ${cfg.discordInvite ? `<a class="btn big btn-ghost" href="${esc(cfg.discordInvite)}" target="_blank" rel="noopener">Join the Discord</a>` : ""}
            <a class="btn big btn-ghost" href="#join">How to join</a>
          </div>
        </div>
      </section>
      <div class="wrap">
        <div id="next"><div class="fx-next waiting" aria-hidden="true"></div></div>
        <section class="part" id="join"><div class="part-h"><h2>How to join</h2><a href="${href("prerequisites.html")}">What you need</a></div><div id="steps">${P.steps()}</div></section>
        ${P.points()}
        <div id="league"></div>
        ${link ? `<section class="part"><h2>There's more in the app</h2><div class="perks">
          ${perk("predict", "Call the winners", "Pick who wins each match and climb the predictions table.", "Zenyatta", "Support")}
          ${perk("fantasy", "Draft a fantasy squad", "Choose five players on a budget. They score for you in every match.", "Genji", "DPS")}
          ${perk("next", "Be ready for match night", "Your next match, who can play in it, and what's left to do.", "Winston", "Tank")}
        </div></section>` : ""}
      </div>`;
  }
  const perk = (page, title, text, hero, role) => `<a class="perk" href="${esc(app(page))}" data-role="${role}">
    <span class="perk-art" aria-hidden="true">${K.fullArt(hero, "door-img")}</span><b>${title}</b><span>${text}</span></a>`;

  // Before the first match: when sign-ups start, and how things are shaping up
  function early(m) {
    const fact = (n, label) => `<span><b>${n}</b>${label}</span>`, [on, meanwhile] = P.early();
    const title = on ? `Sign-ups start on ${on}` : !m.players.length ? "Sign-ups are open"
      : m.fixtures.length || m.matches.length ? "No matches to come right now" : `${esc(cfg.season || "The season")} hasn't started yet`;
    const facts = m.players.length ? fact(m.players.length, m.players.length === 1 ? "player" : "players") + fact(m.teams.length, m.teams.length === 1 ? "team" : "teams")
      + fact(m.freeAgents.length, m.freeAgents.length === 1 ? "free agent" : "free agents")
      : on ? "" : "Nobody has joined yet, so you could be the first.";
    return `<section class="fx-next early"><p class="fx-next-top"><b>${title}</b></p>${on ? `<p>${meanwhile}</p>` : ""}${facts ? `<p class="early-facts">${facts}</p>` : ""}</section>`;
  }

  // The top of the table, and the best player in each role
  function table(m) {
    const best = ["Tank", "DPS", "Support"].map((role) => P.leaders(m, "", role)[0]).filter(Boolean);
    return `
      <div class="split part">
        <div>
          <div class="part-h"><h2>${esc(cfg.season || "The")} table</h2><a href="${href("leaderboards.html", { show: "standings" })}">${m.standings.length > TOP ? `All ${m.standings.length} teams` : "Full table"}</a></div>
          <table class="standings mini">
            <thead><tr><th><span class="sr-only">Place</span></th><th>Team</th><th class="num"><abbr title="Won">W</abbr></th><th class="num"><abbr title="Lost">L</abbr></th><th class="form">Last five</th></tr></thead>
            <tbody>${m.standings.slice(0, TOP).map((r, i) => `
              <tr ${P.tint(r.team)}><td class="rank${i || !r.played ? "" : " top"}">${r.played ? i + 1 : "–"}</td><td class="team-name">${P.teamLink(r.team)}</td>
                <td class="num" data-of="Won">${r.played ? r.wins : "–"}</td><td class="num" data-of="Lost">${r.played ? r.losses : "–"}</td><td class="form">${P.dots(m, r.team)}</td></tr>`).join("")}</tbody>
          </table>
        </div>
        <div>
          <div class="part-h"><h2>Best in each role</h2><a href="${href("leaderboards.html", { show: "players" })}">All top players</a></div>
          ${best.length ? `<div class="lb-cards trio">${best.map((r, i) => P.splash(r, { first: !i })).join("")}</div>`
            : '<p class="panel empty">The best player in each role shows here after the first few matches.</p>'}
        </div>
      </div>`;
  }

  function render(m, root) {
    C.assign(m.teams);
    K.addFilters();
    const to = P.ahead(m), next = to.find((f) => f.start), soon = to.filter((f) => f !== next).slice(0, SHOW);
    const results = m.matches.slice(0, SHOW);
    root.querySelector("#next").innerHTML = next ? P.nextMatch(next) : early(m);
    root.querySelector("#steps").innerHTML = P.steps(m);
    const list = (title, file, words, rows) => (rows.length ? `<section><div class="part-h"><h2>${title}</h2><a href="${href(file, words.q)}">${words.text}</a></div><ul class="rows">${rows.join("")}</ul></section>` : "");
    const league = root.querySelector("#league");
    league.innerHTML = `
      ${results.length || soon.length ? `<div class="part split">
        ${list("Latest results", "leaderboards.html", { text: "All results", q: { show: "matches" } }, results.map((x) => P.result(x)))}
        ${list("Coming up", "fixtures.html", { text: "All fixtures" }, soon.map((f) => P.coming(f, true)))}
      </div>` : ""}
      ${m.teams.length ? table(m) : ""}`;
    league.onclick = (e) => {
      const card = e.target.closest(".lb-card");
      if (card) P.openPlayer(m, [...league.querySelectorAll(".lb-card")].map((x) => x.dataset.player), card.dataset.player, card);
    };
  }

  window.KabaUI.page({ active: "home", shell, render });
})();
