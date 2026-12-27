// Fixtures: upcoming matches by week and day, for everyone or one team, with the next
// one up top and an "Add to calendar" file. Times show in the visitor's zone.
(function () {
  "use strict";
  const { esc } = window.KabaUI;
  const P = window.KabaParts;
  const cfg = window.KABA_CONFIG || {};
  const { MODE } = window.Kaba;

  function group(games, name) {
    const groups = new Map();
    games.forEach((f) => groups.set(name(f), [...(groups.get(name(f)) || []), f]));
    return [...groups];
  }
  const monday = (d) => new Date(d.getFullYear(), d.getMonth(), d.getDate() - ((d.getDay() + 6) % 7));
  // Side by side on a computer, and one after another on a phone
  function byWeek(games) {
    return `<div class="fx-weeks">${group(games, (f) => f.week || (f.start ? `Week of ${P.date(monday(f.start))}` : "Time to be agreed")).map(([week, list]) => `
      <section class="fx-week"><h2>${esc(week)}</h2>${group(list, (f) => (f.start ? P.day(f.start) : "Time to be agreed")).map(([day, some]) => `
        ${day === week ? "" : `<h3>${esc(day)}</h3>`}<ul class="rows">${some.map((f) => P.coming(f, false, true)).join("")}</ul>`).join("")}</section>`).join("")}</div>`;
  }

  // A calendar file for the matches on screen (an hour and a half each).
  function calendar(games) {
    const stamp = (d) => d.toISOString().replace(/[-:]|\.\d{3}/g, "");
    const text = (s) => String(s).replace(/([\\;,])/g, "\\$1").replace(/\n/g, "\\n");
    const league = cfg.leagueName || "League";
    const events = games.filter((f) => f.start).map((f) => [
      "BEGIN:VEVENT", `UID:${f.id}@kaba-league`, `DTSTAMP:${stamp(new Date())}`, `DTSTART:${stamp(f.start)}`,
      `DTEND:${stamp(new Date(+f.start + 1.5 * P.HOUR))}`, `SUMMARY:${text(`${f.team1.name} vs ${f.team2.name}`)}`,
      `DESCRIPTION:${text([league, cfg.season, f.week, f.note].filter(Boolean).join(" - "))}`, "END:VEVENT"].join("\r\n"));
    return ["BEGIN:VCALENDAR", "VERSION:2.0", `PRODID:-//${text(league)}//Fixtures//EN`, ...events, "END:VCALENDAR", ""].join("\r\n");
  }

  function render(m, root) {
    window.KabaCrest.assign(m.teams);
    let team = m.teams.find((t) => t.id === new URLSearchParams(location.search).get("team")) || null;

    function draw() {
      const s = [team && new URLSearchParams({ team: team.id }).toString(), MODE].filter(Boolean).join("&");
      history.replaceState(null, "", `fixtures.html${s ? `?${s}` : ""}`);

      const games = P.ahead(m).filter((f) => !team || f.team1.id === team.id || f.team2.id === team.id);
      const next = games.find((f) => f.start);
      root.innerHTML = `
        <h1 class="page-title">Fixtures</h1>
        <p class="page-sub">${games.length ? `${P.plural(games.length, "match", "matches")} to come${cfg.season ? ` in ${esc(cfg.season)}` : ""}. Times are in your own time zone.` : "Matches show here as soon as they're scheduled."}</p>
        <div class="fx-bar">
          <label class="fx-pick"><span class="sr-only">Team</span><select id="fx-team"><option value="">All teams</option>
            ${m.teams.slice().sort((a, b) => a.name.localeCompare(b.name)).map((t) => `<option value="${esc(t.id)}"${team === t ? " selected" : ""}>${esc(t.name)}</option>`).join("")}</select></label>
          ${next ? '<button type="button" class="btn btn-ghost" id="fx-ics">Add to calendar</button>' : ""}
        </div>
        ${next ? P.nextMatch(next) : ""}
        ${games.length ? byWeek(games) : `<p class="panel empty">${m.fixtures.length ? "No matches to come here." : `${esc(cfg.season || "The season")} hasn't been scheduled yet.`}</p>`}`;


      root.querySelector("#fx-team").addEventListener("change", (e) => {
        team = m.teams.find((t) => t.id === e.target.value) || null;
        draw();
        root.querySelector("#fx-team").focus();
      });
      const ics = root.querySelector("#fx-ics");
      if (ics) ics.addEventListener("click", () => {
        const a = document.createElement("a");
        a.href = URL.createObjectURL(new Blob([calendar(games)], { type: "text/calendar" }));
        a.download = `${team ? team.id : "league"}-fixtures.ics`;
        a.click();
        setTimeout(() => URL.revokeObjectURL(a.href), 1000);
      });
    }
    draw();
  }

  window.KabaUI.page({ active: "fixtures", render });
})();
