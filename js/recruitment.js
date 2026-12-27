// Recruitment: players looking for a team, with their stats. They list
// themselves in Discord with /free-agent. Click a card for the full stats.
(function () {
  "use strict";
  const { esc, app, nm } = window.KabaUI;
  const H = window.KabaHeroes;
  const K = window.KabaCard;
  const cfg = window.KABA_CONFIG || {};
  const ROLES = [["", "All roles"], ["Tank", "Tank"], ["DPS", "Damage"], ["Support", "Support"]];
  const KEY = { Tank: ["eliminations", "damage_blocked", "deaths"], DPS: ["eliminations", "hero_damage", "deaths"], Support: ["healing", "assists", "deaths"] };
  const show = { role: "", rank: "" };
  const rankOf = (a) => a.player.rank || a.rank; // the one an admin has confirmed or, until then, what they say it is

  function card(a, c) {
    const p = a.player, rated = c.rated;
    const hero = K.heroOf(c), others = (p.plays.length ? p.plays : [a.second]).filter((r) => K.ROLE_NAMES[r] && r !== p.role).map((r) => K.ROLE_NAMES[r].toLowerCase());
    const tags = [!p.rank && a.rank && `Says ${a.rank}, not checked yet`, others.length && `Also plays ${others.join(" and ")}`].filter(Boolean);
    const stats = !c.overall ? [] : (KEY[p.role] || KEY.DPS).map((k) => {
      const s = H.STATS.find((x) => x.key === k);
      const part = rated && rated.parts.find((x) => x.stat.key === k);
      return `<li><span>${esc(s.label)}</span><b>${H.fmt(s, c.overall[k])}</b>${part ? `<small>#${part.rank}</small>` : "<small></small>"}</li>`;
    });
    return `
      <li class="ra" data-role="${esc(p.role)}">
        <button type="button" class="lb-card ra-card${c.fx ? ` fx-${c.fx}` : ""}" data-player="${esc(p.id)}" aria-haspopup="dialog"
          aria-label="${esc(p.name)}, ${esc(K.ROLE_NAMES[p.role] || p.role)}${rated ? `, rating ${rated.rating}` : ""}. Open full stats">
          ${K.fxLayer(c.fx)}
          <span class="lb-card-in">
            <span class="lb-art" style="--focus:${K.focusOf(hero)}">${hero ? K.fullArt(hero, "lb-art-full") || K.heroArt(hero, "lb-art-portrait") : `<span class="ra-blank">${K.roleIcon(p.role)}</span>`}</span>
            <span class="lb-card-text">
              <span class="lb-card-name name" data-fit="22">${nm(p.name)}</span>
              <span class="lb-card-hero">${[K.ROLE_NAMES[p.role] || p.role, hero, K.worth(p.rank)].filter(Boolean).map(esc).join(" · ")}</span>
            </span>
            ${rated ? `<span class="lb-rating"><b>${rated.rating}</b><small>Rating</small></span>` : ""}
          </span>
        </button>
        <div class="ra-body">
          ${a.about ? `<p>${esc(a.about)}</p>` : ""}
          ${tags.length ? `<p class="ra-tags">${tags.map((x) => `<span>${esc(x)}</span>`).join("")}</p>` : ""}
          ${a.when ? `<p class="ra-when"><span class="sr-only">Available: </span>${esc(a.when)}</p>` : ""}
          ${c.overall ? `<ul class="ra-stats">${stats.join("")}</ul>` : `<p class="ra-none">${c.main ? "Not enough match time for stats yet." : "No match stats yet."}</p>`}
          <a class="btn btn-ghost" href="https://discord.com/users/${encodeURIComponent(p.id)}" target="_blank" rel="noopener">Message on Discord</a>
        </div>
      </li>`;
  }

  function render(m, root) {
    K.addFilters();
    if (window.KabaCrest) window.KabaCrest.assign(m.teams);
    const byId = new Map(H.buildCards(m).map((c) => [c.player.id, c]));
    const ranks = H.RANKS.filter((r) => m.freeAgents.some((a) => rankOf(a) === r));

    function draw() {
      if (!ranks.includes(show.rank)) show.rank = "";
      const list = m.freeAgents.filter((a) => (!show.role || [a.player.role, a.second, ...a.player.plays].includes(show.role)) && (!show.rank || rankOf(a) === show.rank));
      root.innerHTML = `
        <h1 class="page-title">Recruitment</h1>
        <p class="page-sub">Players looking for a team. Choose a card for their full stats.</p>
        <div class="fx-bar"><div class="tabs" role="group" aria-label="Role">${ROLES.map(([v, l]) => `<button type="button" class="tab" data-role-pick="${v}" aria-pressed="${show.role === v}">${l}</button>`).join("")}</div>
          ${ranks.length > 1 ? `<label class="fx-pick"><span class="sr-only">Rank</span><select id="ra-rank"><option value="">Any rank</option>${ranks.map((r) => `<option value="${esc(r)}"${show.rank === r ? " selected" : ""}>${esc(K.worth(r))}</option>`).join("")}</select></label>` : ""}
          <a class="btn btn-ghost" href="#add">Add yourself</a></div>
        ${list.length ? `<ul class="ra-grid">${list.map((a) => card(a, byId.get(a.player.id))).join("")}</ul>`
          : `<section class="panel"><p class="empty">${m.freeAgents.length ? "Nobody matches that right now." : "Nobody is looking for a team right now."}</p></section>`}
        <section class="panel ra-join" id="add"><h2>Looking for a team?</h2>
          <p>Add yourself in the league app, or with <code>/free-agent</code> in Discord. Your name, roles, rank, stats and what you write will be public. Captains can invite you to their team, and joining one takes you off the list.${app() ? ` Got friends to play with? <a href="${esc(app("newteam"))}">Set up your own team</a>.` : ""}</p>
          ${app() ? `<a class="btn" href="${esc(app())}">Open the league app</a>` : cfg.discordInvite ? `<a class="btn" href="${esc(cfg.discordInvite)}" target="_blank" rel="noopener">Join the Discord</a>` : ""}</section>`;
      root.querySelectorAll("[data-role-pick]").forEach((b) => b.addEventListener("click", () => {
        show.role = b.dataset.rolePick;
        draw();
        root.querySelector(`[data-role-pick="${show.role}"]`).focus();
      }));
      const rank = root.querySelector("#ra-rank");
      if (rank) rank.addEventListener("change", () => { show.rank = rank.value; draw(); root.querySelector("#ra-rank").focus(); });
      root.querySelectorAll(".ra-card").forEach((b) => b.addEventListener("click", () => K.openDialog({
        ids: list.map((a) => a.player.id), id: b.dataset.player, opener: b, get: (id) => ({ card: byId.get(id), team: null }),
      })));
    }
    draw();
  }

  window.KabaUI.page({ active: "recruitment", render });
})();
