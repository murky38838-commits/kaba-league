// Recruitment: players looking for a team, with their stats. They list
// themselves in Discord with /free-agent. Click a card for the full stats.
(function () {
  "use strict";
  const { esc } = window.KabaUI;
  const H = window.KabaHeroes;
  const K = window.KabaCard;
  const cfg = window.KABA_CONFIG || {};
  const ROLES = [["", "All roles"], ["Tank", "Tank"], ["DPS", "Damage"], ["Support", "Support"]];
  const KEY = { Tank: ["eliminations", "damage_blocked", "deaths"], DPS: ["eliminations", "hero_damage", "deaths"], Support: ["healing", "assists", "deaths"] };
  const show = { role: "", tier: "" };

  function card(a, c, rated) {
    const p = a.player;
    const hero = c.main ? c.main.hero : "";
    const top = c.honours && c.honours[0];
    const stats = !c.overall ? [] : (KEY[p.role] || KEY.DPS).map((k) => {
      const s = H.STATS.find((x) => x.key === k);
      const part = rated && rated.parts.find((x) => x.stat.key === k);
      return `<li><span>${esc(s.label)}</span><b>${H.fmt(s, c.overall[k])}</b>${part ? `<small>#${part.rank}</small>` : "<small></small>"}</li>`;
    });
    return `
      <li class="ra" data-role="${esc(p.role)}">
        <button type="button" class="lb-card ra-card${c.fx ? ` fx-${c.fx}` : ""}" data-player="${esc(p.id)}" aria-haspopup="dialog"
          aria-label="${esc(p.name)}, ${esc(K.ROLE_NAMES[p.role] || p.role)}. Open full stats">
          ${K.fxLayer(c.fx)}
          <span class="lb-card-in">
            <span class="lb-art">${hero ? K.fullArt(hero, "lb-art-full") || K.heroArt(hero, "lb-art-portrait") : `<span class="ra-blank">${K.roleIcon(p.role)}</span>`}</span>
            <span class="lb-card-text">
              ${top ? `<span class="lb-card-badge">${K.FX[c.fx].icon} #${top.rank} ${esc(top.stat.label)}</span>` : ""}
              <span class="lb-card-hero">${[K.ROLE_NAMES[p.role] || p.role, p.tier, hero].filter(Boolean).map(esc).join(" · ")}</span>
              <span class="lb-card-name">${esc(p.name)}</span>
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
    document.body.classList.add("wide");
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
        <p class="page-sub">Players looking for a team. Click a card for their full stats.</p>
        <div class="tier-tabs" role="group" aria-label="Role">${ROLES.map(([v, l]) => tab("role-pick", v, l, show.role === v)).join("")}</div>
        ${tiers.length > 1 ? `<div class="tier-tabs" role="group" aria-label="Tier">${["", ...tiers].map((t) => tab("tier-pick", t, t || "All tiers", show.tier === t)).join("")}</div>` : ""}
        ${list.length ? `<ul class="ra-grid">${list.map((a) => { const c = byId.get(a.player.id); return card(a, c, rate(c)); }).join("")}</ul>`
          : `<section class="panel"><p class="empty">${m.freeAgents.length ? "Nobody matches that right now." : "Nobody is looking for a team right now."}</p></section>`}
        <section class="panel ra-join"><h2>Looking for a team?</h2>
          <p>Use <code>/free-agent</code> in the league's Discord to add yourself here. Your name, roles, rank, tier, stats and what you write will be public. Captains can invite you to their team, and joining one takes you off the list.</p>
          ${cfg.discordInvite ? `<a class="btn" href="${esc(cfg.discordInvite)}" target="_blank" rel="noopener">Join the Discord</a>` : ""}</section>`;
      root.querySelectorAll("[data-role-pick]").forEach((b) => b.addEventListener("click", () => { show.role = b.dataset.rolePick; draw(); }));
      root.querySelectorAll("[data-tier-pick]").forEach((b) => b.addEventListener("click", () => { show.tier = b.dataset.tierPick; draw(); }));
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
