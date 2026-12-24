// Home: what the league is and how to join it, the next match, the latest
// results, and each tier's table and best players.
(function () {
  "use strict";
  const { esc, href, app } = window.KabaUI;
  const P = window.KabaParts;
  const C = window.KabaCrest;
  const K = window.KabaCard;
  const cfg = window.KABA_CONFIG || {};
  const FACES = [["Reinhardt", "Tank"], ["Tracer", "DPS"], ["Mercy", "Support"]];
  const SHOW = 5; // results, and matches to come

  // What a visitor sees straight away, before the league has loaded
  function shell(root) {
    const link = app();
    root.innerHTML = `
      <section class="door">
        <div class="door-art" aria-hidden="true">${FACES.map(([hero, role]) => `<span data-role="${role}">${K.fullArt(hero, "door-img")}</span>`).join("")}</div>
        <div class="wrap">
          <p class="kicker">${esc(cfg.tagline || "")}</p>
          <h1>Overwatch, with a team of your own</h1>
          <p class="lead">Join a team at your level and play 5v5 matches, with tables, stats and MVP votes. Or just follow along: call the winners and draft a fantasy squad.</p>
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

  // Before the first match: how things are shaping up
  function early(m) {
    const fact = (n, label) => `<span><b>${n}</b>${label}</span>`;
    if (!m.players.length) return '<section class="fx-next early"><p class="fx-next-top"><b>Sign-ups are open</b></p><p class="early-facts">Nobody has joined yet, so you could be the first.</p></section>';
    return `<section class="fx-next early"><p class="fx-next-top"><b>${m.fixtures.length || m.matches.length ? "No matches to come right now" : "The season hasn't started yet"}</b></p>
      <p class="early-facts">${fact(m.players.length, m.players.length === 1 ? "player" : "players")}${fact(m.teams.length, m.teams.length === 1 ? "team" : "teams")}${fact(m.freeAgents.length, m.freeAgents.length === 1 ? "free agent" : "free agents")}</p></section>`;
  }

  // One tier's table, and its best player in each role
  function tierBlock(m, tier) {
    const rows = P.table(m, tier);
    const best = ["Tank", "DPS", "Support"].map((role) => P.leaders(m, tier, role)[0]).filter(Boolean);
    return `
      <div class="split">
        <div>
          <table class="standings mini">
            <thead><tr><th><span class="sr-only">Place</span></th><th>Team</th><th class="num"><abbr title="Won">W</abbr></th><th class="num"><abbr title="Lost">L</abbr></th><th class="form">Last five</th></tr></thead>
            <tbody>${rows.map((r, i) => `
              <tr ${P.tint(r.team)}><td class="rank${i || !r.played ? "" : " top"}">${r.played ? i + 1 : "–"}</td><td class="team-name">${P.teamLink(r.team)}</td>
                <td class="num">${r.played ? r.wins : "–"}</td><td class="num">${r.played ? r.losses : "–"}</td><td class="form">${P.dots(m, r.team)}</td></tr>`).join("")}</tbody>
          </table>
          <p class="more-link"><a href="${href("leaderboards.html", { tier, show: "standings" })}">Full table</a></p>
        </div>
        <div>
          ${best.length ? `<div class="lb-cards trio">${best.map((r, i) => P.splash(r, { first: !i })).join("")}</div>
            <p class="more-link"><a href="${href("leaderboards.html", { tier, show: "players" })}">All top players</a></p>`
            : '<p class="panel empty">The best player in each role shows here after the first few matches.</p>'}
        </div>
      </div>`;
  }

  function render(m, root) {
    C.assign(m.teams);
    K.addFilters();
    const to = P.ahead(m), next = to.find((f) => f.start), soon = to.filter((f) => f !== next).slice(0, SHOW);
    const results = m.matches.slice(0, SHOW), tiers = P.tiersOf(m);
    let tier = P.startTier(tiers);
    root.querySelector("#next").innerHTML = next ? P.nextMatch(next) : early(m);
    root.querySelector("#steps").innerHTML = P.steps(m);
    const list = (title, file, words, rows) => (rows.length ? `<section><div class="part-h"><h2>${title}</h2><a href="${href(file, words.q)}">${words.text}</a></div><ul class="rows">${rows.join("")}</ul></section>` : "");
    const league = root.querySelector("#league");
    league.innerHTML = `
      ${results.length || soon.length ? `<div class="part split">
        ${list("Latest results", "leaderboards.html", { text: "All results", q: { tier: "", show: "matches" } }, results.map((x) => P.result(x)))}
        ${list("Coming up", "fixtures.html", { text: "All fixtures" }, soon.map((f) => P.coming(f, true)))}
      </div>` : ""}
      ${m.teams.length ? `<section class="part"><h2>${tiers.length > 1 ? "Find your tier" : "The table"}</h2>
        ${tiers.length > 1 ? '<p class="page-sub">Teams only play others in their own tier, so matches stay close.</p>' : ""}
        ${tiers.length > 1 ? P.tierTabs(tiers, tier) : ""}<div id="tier"></div></section>` : ""}`;
    const block = league.querySelector("#tier");
    if (block) block.innerHTML = tierBlock(m, tier);
    league.onclick = (e) => {
      const tab = e.target.closest(".tier-tab"), card = e.target.closest(".lb-card");
      if (tab) {
        tier = tab.dataset.tier;
        P.keepTier(tier);
        league.querySelectorAll(".tier-tab").forEach((b) => b.setAttribute("aria-pressed", String(b === tab)));
        block.innerHTML = tierBlock(m, tier);
      } else if (card) P.openPlayer(m, [...block.querySelectorAll(".lb-card")].map((x) => x.dataset.player), card.dataset.player, card, tier);
    };
  }

  window.KabaUI.page({ active: "home", shell, render });
})();
