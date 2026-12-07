/* Anxiety topic page: United States only (CDC National Health Interview Survey, half-yearly).
   Reads data/site.json (us_anxiety block, built by build/site_data.py). Every number on the page comes from that file. */
(async function () {
  const { bars, lines, legend, table, fmt } = window.GMHI;
  const a = (await (await fetch("data/site.json")).json()).us_anxiety;
  const $ = id => document.getElementById(id);
  const half = p => p.replace(/(\d{4})-H(\d)/, (_, y, h) => `${h === "1" ? "Jan–Jun" : "Jul–Dec"} ${y}`);
  const at = (pts, p) => (pts.find(q => q[0] === p) || [])[1];
  const last = a.latest, first = a.total[0][0];
  const now = at(a.total, last), then = at(a.total, first);
  const group = (dim, label) => (a.breakdowns[dim].find(b => b.label === label) || {}).value;

  const tiles = [
    [`${fmt(now)}%`, `of US adults regularly felt worried, nervous or anxious (${half(last)})`],
    [`${fmt(group("sex", "Female"))}%`, `of women, against ${fmt(group("sex", "Male"))}% of men`],
    [`${fmt(group("age", "18–34"))}%`, `of adults aged 18–34, against ${fmt(group("age", "65 and over"))}% of those 65 and over`],
    [`${fmt(then)}%`, `was the figure in ${half(first)}, the first period in the series`],
  ];
  $("tiles").innerHTML = tiles.filter(t => !/undefined|NaN|–%/.test(t.join(""))).map(([v, l]) => `<div class="stat"><span class="v">${v}</span><span class="l">${l}</span></div>`).join("");

  const series = [
    { key: "t", label: "All adults", color: "--series-1", points: a.total },
    { key: "f", label: "Women", color: "--series-2", points: a.series.Female },
    { key: "m", label: "Men", color: "--series-3", points: a.series.Male },
  ];
  let view = false;
  function render() {
    $("line-title").textContent = `${a.title}, United States`;
    $("line-sub").textContent = `${a.unit} · half-yearly, ${half(first)} to ${half(last)}`;
    if (view) table($("line"), ["Period", ...series.map(s => s.label)], a.total.slice().reverse().map(([p]) => [half(p), ...series.map(s => fmt(at(s.points, p)))]));
    else lines($("line"), series, { digits: 1, xFmt: p => p.endsWith("H1") ? p.slice(0, 4) : p.replace("-", " ")   /* axis ticks fall on first halves */, aria: `${a.title}, United States, by half-year` });
    legend($("line-legend"), series);
    $("line-source").innerHTML = `Source: ${a.source}, <code>${a.dataset}</code> (${a.licence}). Fetched ${a.fetched.slice(0, 10)}. Early-release estimates; the CDC may revise them.`;

    const d = now - then;
    $("card").innerHTML = `<p class="eyebrow">United States, ${half(last)}</p><div class="big">${fmt(now)}%</div>
      <p class="intro">That is about <b>${Math.round(now)} in every 100</b> adults.</p>
      <p>In ${half(first)} it was ${fmt(then)}%, so it has ${Math.abs(d) < 0.05 ? "stayed about the same" : d < 0 ? "fallen" : "risen"} since.</p>
      <p class="muted small">One country, one survey question. It cannot be read as a ranking or compared with other countries' surveys.</p>`;

    $("who-period").textContent = half(last);
    $("who").innerHTML = "";
    const DIM = { sex: "By sex", age: "By age", education: "By education" }, SHORT = { Female: "Women", Male: "Men" }, charts = [];
    for (const [dim, items] of Object.entries(a.breakdowns)) {
      if (!items.length) continue;
      const panel = document.createElement("div");
      panel.className = "panel";
      panel.innerHTML = `<div class="panel-head"><div><h3>${DIM[dim]}</h3><div class="muted small">${half(last)}, ${a.unit}</div></div></div><div class="chart"></div>`;
      $("who").appendChild(panel);
      charts.push([panel.querySelector(".chart"), items.map(b => ({ key: b.label, label: SHORT[b.label] || b.label, value: b.value })), dim]);
    }
    charts.forEach(([c, rows, dim]) => bars(c, rows, { unit: a.unit, color: "--series-1", aria: `${a.title} ${DIM[dim].toLowerCase()}` }));
  }
  $("view").addEventListener("click", () => { view = !view; $("view").textContent = view ? "Chart" : "Table"; render(); });
  $("about-def").textContent = `The CDC's definition: ${a.definition}`;
  render();
  let w = innerWidth;
  addEventListener("resize", () => { if (Math.abs(innerWidth - w) > 40) { w = innerWidth; render(); } });
})();
