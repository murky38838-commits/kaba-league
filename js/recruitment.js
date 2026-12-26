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
  const show = { role: "", tier: "" };

  function card(a, c, rated) {
    const p = a.player;
    const hero = K.heroOf(c);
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
              <span class="lb-card-hero">${[K.ROLE_NAMES[p.role] || p.role, hero, p.tier].filter(Boolean).map(esc).join(" · ")}</span>
            </span>
            ${rated ? `<span class="lb-rating"><b>${rated.rating}</b><small>Rating</small></span>` : ""}
          </span>
        </button>
        <div class="ra-body">
          ${a.about ? `<p>${esc(a.about)}</p>` : ""}
          ${a.rank || K.ROLE_NAMES[a.second] ? `<p class="ra-tags">${[a.rank, K.ROLE_NAMES[a.second] && `Also plays ${K.ROLE_NAMES[a.second].toLowerCase()}`].filter(Boolean).map((x) => `<span>${esc(x)}</span>`).join("")}</p>` : ""}
          ${a.when ? `<p class="ra-when"><span class="sr-only">Available: </span>${esc(a.when)}</p>` : ""}
          ${c.overall ? `<ul class="ra-stats">${stats.join("")}</ul>` : `<p class="ra-none">${c.main ? "Not enough match time for stats yet." : "No match stats yet."}</p>`}
          <a class="btn btn-ghost" href="https://discord.com/users/${encodeURIComponent(p.id)}" target="_blank" rel="noopener">Message on Discord</a>
        </div>
      </li>`;
  }

  function render(m, root) {
    K.addFilters();
    if (window.KabaCrest) window.KabaCrest.assign(m.teams);
    const cards = H.buildCards(m);
    const byId = new Map(cards.map((c) => [c.player.id, c]));
    const tiers = [...new Set(m.freeAgents.map((a) => a.player.tier).filter(Boolean))].sort();
    const leaders = new Map();
    const rate = (c) => {
      const key = `${c.player.tier}|${c.player.role}`;
      if (!leaders.has(key)) leaders.set(key, H.roleLeaders(cards.filter((x) => x.player.tier === c.player.tier), c.player.role));
      return leaders.get(key).find((r) => r.card === c);
    };

    function draw() {
      if (!tiers.includes(show.tier)) show.tier = "";
      const list = m.freeAgents.filter((a) => (!show.role || a.player.role === show.role || a.second === show.role) && (!show.tier || a.player.tier === show.tier));
      const tab = (attr, value, label, on) => `<button type="button" class="tier-tab" data-${attr}="${esc(value)}" aria-pressed="${on}">${esc(label)}</button>`;
      root.innerHTML = `
        <h1 class="page-title">Recruitment</h1>
        <p class="page-sub">Players looking for a team. Choose a card for their full stats.</p>
        <div class="fx-bar"><div class="tier-tabs" role="group" aria-label="Role">${ROLES.map(([v, l]) => tab("role-pick", v, l, show.role === v)).join("")}</div>
        ${tiers.length > 1 ? `<div class="tier-tabs" role="group" aria-label="Tier">${["", ...tiers].map((t) => tab("tier-pick", t, t || "All tiers", show.tier === t)).join("")}</div>` : ""}
          <a class="btn btn-ghost" href="#add">Add yourself</a></div>
        ${list.length ? `<ul class="ra-grid">${list.map((a) => { const c = byId.get(a.player.id); return card(a, c, rate(c)); }).join("")}</ul>`
          : `<section class="panel"><p class="empty">${m.freeAgents.length ? "Nobody matches that right now." : "Nobody is looking for a team right now."}</p></section>`}
        <section class="panel ra-join" id="add"><h2>Looking for a team?</h2>
          <p>Add yourself in the league app, or with <code>/free-agent</code> in Discord. Your name, roles, rank, tier, stats and what you write will be public. Captains can invite you to their team, and joining one takes you off the list.${app() ? ` Got friends to play with? <a href="${esc(app("newteam"))}">Set up your own team</a>.` : ""}</p>
          ${app() ? `<a class="btn" href="${esc(app())}">Open the league app</a>` : cfg.discordInvite ? `<a class="btn" href="${esc(cfg.discordInvite)}" target="_blank" rel="noopener">Join the Discord</a>` : ""}</section>`;
      const pick = (attr, key) => root.querySelectorAll(`[data-${attr}]`).forEach((b) => b.addEventListener("click", () => {
        show[key] = b.getAttribute(`data-${attr}`);
        draw();
        root.querySelector(`[data-${attr}="${CSS.escape(show[key])}"]`).focus();
      }));
      pick("role-pick", "role");
      pick("tier-pick", "tier");
      root.querySelectorAll(".ra-card").forEach((b) => b.addEventListener("click", () => K.openDialog({
        ids: list.map((a) => a.player.id), id: b.dataset.player, opener: b,
        get: (id) => {
          const c = byId.get(id);
          return { card: c, team: null, tier: c.player.tier, rating: K.ratingBlock(rate(c), c.player.role, c.player.tier), href: "" };
        },
      })));
    }
    draw();
  }

  window.KabaUI.page({ active: "recruitment", render });
})();
