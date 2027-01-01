// Setting the board up for a car, one question at a time; opened by app/app.js. `io` says
// where the answers come from and where they go:
//   car() info() layout() engines() -> what the board and engines.js give (Data.io in data.js)
//   saveCar(car) saveLayout(layout) -> to the board; join() -> links again when the link dropped
{
const { $, i, toast, sheet, closeSheet, ACCENTS, A } = window.UI, C = window.Cars, esc = window.Board.esc;
const FUELS = ["Benzină", "Diesel", "GPL"], ELECTRIC = "Mașinile electrice nu merg încă cu ecranul", MAX_PAGES = 12;

let io, opt, db, dbFailed, at, trail, car, read, vin, link, layout, found, pagesTouched, known, find, pick, ask, timer, saving, run = 0;
const blank = () => ({ brand: "", model: "", year: 0, cc: 0, kw: 0, fuel: 0, mass: 0, turbo: 0, nm: 0, rpm: 0, rpmHi: 0, kwRpm: 0, tank: 0, engine: "" });

// o: io, change (start over though a car is set), done, leave
async function open(o) {
  const me = ++run;
  opt = o; io = o.io; db = null; dbFailed = false; trail = []; car = blank(); read = {}; vin = C.readVin(""); link = {};
  layout = null; found = null; pagesTouched = false; known = false; find = ask = ""; pick = -1; saving = false; poll.since = 0; poll.told = false;
  clearTimeout(timer);
  $("setup").hidden = false;
  show("wait");
  const list = io.engines().then(d => { if (me === run) { db = d; if (at === "brand" || at === "model" || at === "engine" || at === "papers") show(at, true); } }, () => { if (me === run) { dbFailed = true; if (at === "model") { trail.pop(); at = "brand"; next.papers(); } else if (at === "brand") show(at, true); } });
  try { take(await io.car()); } catch { read = {}; }
  if (me !== run) return;
  try { layout = await io.layout(); if (!Array.isArray(layout.pages)) layout = null; } catch { layout = null; }
  if (me !== run) return;
  // another car on the plug than the one it was set up with: start over
  const other = read.vin && read.carVin && read.vin !== read.carVin;
  known = !!read.configured && !other;
  if (known) Object.assign(car, { brand: read.brand || "", model: read.model || "", year: read.year || 0, cc: read.cc || 0, kw: read.kw || 0, fuel: read.fuel || 0, mass: read.mass || 0, turbo: read.turbo ? 1 : 0,
    nm: read.peakNm || 0, rpm: read.peakRpm || 0, rpmHi: read.peakRpmHi || 0, kwRpm: read.powerRpm || 0, tank: read.tank || 0, engine: read.engine || "" });
  if (known && o.change) { known = false; car = blank(); }
  show(known ? "car" : "read");
  poll(me);
  return list;
}
function close() { run++; clearTimeout(timer); at = null; $("setup").hidden = true; $("setup").innerHTML = ""; }

function take(d) { read = d || {}; vin = C.readVin(read.vin); }
const fuelRead = () => typeof read.ecuFuel === "number" ? read.ecuFuel : -1;
const boost = () => (read.mapPeak || 0) > 115;                   // more than the air pressure: a turbo

// keeps asking while the setup is open: the ignition may be turned on halfway through
async function poll(me) {
  if (me !== run || at === "done") return;
  if (["read", "brand", "model", "year", "engine"].includes(at)) {
    try {
      const was = JSON.stringify([link.state, read.vin, fuelRead(), boost()]);
      link = await io.info(); if (me !== run) return;
      if (link.state === "connected") { link.since = poll.since = poll.since || Date.now(); take(await io.car()); } else poll.since = 0;
      if (me !== run) return;
      const waited = at === "read" && link.since && Date.now() - link.since > 8000 && !poll.told;
      if (waited) poll.told = true;
      if (was !== JSON.stringify([link.state, read.vin, fuelRead(), boost()]) || waited) {
        if (at === "read") { show("read", true); if (vin.brand && fuelRead() >= 0) setTimeout(() => { if (me === run && at === "read") next.read(); }, 1200); }
        else if (at !== "brand" || !find) show(at, true);
      }
    } catch { /* the link dropped: "save" says so */ }
  }
  timer = setTimeout(() => poll(me), 1500);
}

// ---------------------------------------------------------------- screens
const power = () => C.hp(car.kw, car.own ? "" : car.engine);   // own: the driver typed another power
const fuelText = () => (car.fuel === 2 ? "GPL" : FUELS[car.fuel].toLowerCase()) + (car.turbo ? " turbo" : "");
const lcd = most => { const w = Math.min(most, $("setup").clientWidth - 76); return `--w:${w}px;--k:${w / 480}`; };
const name = () => [car.brand, car.model].filter(Boolean).join(" ") || "Mașina ta";
const top = () => `<div class="top">${trail.length || opt.leave ? `<button class="back" data-act="su" data-do="${trail.length ? "back" : "leave"}" aria-label="Înapoi">${i("back")}</button>` : `<span></span>`}<small>${esc([["read", "brand", "car"].includes(at) ? "" : car.brand, ["year", "engine", "papers", "look"].includes(at) ? car.model : "", at === "engine" ? car.year || "" : ""].filter(Boolean).join(" · "))}</small></div>`;
const btn = (to, text, cls = "acc") => `<button class="btn ${cls}" data-act="su" data-do="${to}">${text}</button>`;
const tile = (to, v, text, sub = "", on = false) => `<button data-act="su" data-do="${to}" data-v="${esc(v)}"${on ? ` aria-pressed="true"` : ""}><span>${esc(text)}${sub ? `<small>${sub}</small>` : ""}</span></button>`;
const search = label => `<label class="find">${i("search")}<input id="suFind" type="search" autocomplete="off" autocapitalize="off" spellcheck="false" enterkeyhint="search" placeholder="${label}" aria-label="${label}" value="${esc(find)}"></label>`;
const plain = s => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9+]/g, "");
const loading = `<p class="wait">${i("again", "spin")}Încarc lista de mașini</p>`;
const model = () => db && C.models(db, car.brand).find(m => m.name === car.model);
const choices = () => C.engines(model(), { year: car.year, fuel: fuelRead() >= 0 ? fuelRead() : pick, boost: boost() });

const V = {
  wait: () => `<div class="mid">${i("again", "spin")}</div>`,

  read() {
    const on = link.state === "connected", late = on && Date.now() - link.since > 8000;
    const row = (t, v, none) => `<div><span>${t}</span>${v ? `<b>${esc(v)}</b>${i("check")}` : late ? `<b class="none">${none}</b>` : on ? i("again", "spin") : `<b class="none">–</b>`}</div>`;
    return `${top()}<h1>Citesc<br>mașina</h1><p>${on ? "Datele vin din calculatorul mașinii" : "Pornește contactul, ca ecranul să citească marca și combustibilul. Dacă nu ești la mașină, mergi mai departe și le alegi tu"}</p>
      <div class="mid"><div class="found">${row("Legătura cu mașina", on ? "Merge" : "")}${row("Marca", vin.brand, "o alegi tu")}${row("Combustibil", FUELS[fuelRead()], "îl alegi tu")}</div></div>${btn("read", "Continuă")}`;
  },
  brand() {
    const q = plain(find), all = db ? C.brands(db) : C.COMMON, hit = all.filter(b => plain(b).includes(q)).sort((a, b) => plain(b).startsWith(q) - plain(a).startsWith(q));
    const tiles = l => `<div class="pick">${l.map(b => tile("brand", b, b, b === vin.brand ? "din seria de șasiu" : "", b === car.brand)).join("")}</div>`;
    const common = [...new Set([vin.brand, ...C.COMMON])].filter(b => all.includes(b));
    return `${top()}<h1>Ce marcă<br>e mașina?</h1>${search("Caută marca")}<div id="suList">${q ? hit.length ? tiles(hit) : `<p>Nicio marcă cu numele ăsta. ${ELECTRIC}</p>` : tiles(common) + `<h2>Toate mărcile</h2>` + (db ? tiles(all.filter(b => !common.includes(b))) : dbFailed ? "" : loading)}</div>${btn("noBrand", "Nu găsesc marca", "soft")}`;
  },
  model() {
    if (!db) return `${top()}<h1>Ce model?</h1>${loading}`;
    const q = plain(find), all = C.models(db, car.brand), hint = vin.brand === car.brand ? vin.model : "";
    const hit = all.filter(m => plain(m.name).includes(q) || q.length > 1 && m.rows.some(r => plain(r[1]).includes(q)));
    if (hint) hit.sort((a, b) => (b.name === hint) - (a.name === hint));
    return `${top()}<h1>Ce model?</h1>${all.length > 12 ? search("Caută modelul") : ""}<div id="suList">${hit.length ? `<div class="pick">${hit.map(m => tile("model", m.name, m.name, m.name === hint ? "din seria de șasiu" : "", m.name === car.model)).join("")}</div>` : `<p>Niciun model cu numele ăsta. ${ELECTRIC}</p>`}</div>${btn("papers", "Nu găsesc modelul", "soft")}`;
  },
  year() {
    const y = vin.brand === car.brand ? vin.year : 0;
    return `${top()}<h1>Din ce an?</h1><p>${y ? `Seria de șasiu spune ${y}` : "Anul fabricației, din talon"}</p><div class="pick years">${C.years(model()).map(v => tile("year", v, v, "", v === (car.year || y))).join("")}</div>`;
  },
  engine() {
    if (!db) return `${top()}<h1>Ce motor?</h1>${loading}`;
    const ecu = fuelRead(), any = C.engines(model(), { year: car.year, fuel: -1 }), both = new Set(any.map(r => r[5])).size > 1, list = choices();
    return `${top()}<h1>Ce motor?</h1><p>În talon, cilindreea e la P.1 și puterea la P.2</p>${both && ecu < 0 ? `<div class="seg">${[[-1, "Toate"], [0, "Benzină"], [1, "Diesel"]].map(([v, t]) => `<button data-act="su" data-do="fuel" data-v="${v}" aria-pressed="${pick === v}">${t}</button>`).join("")}</div>` : ""}
      <div class="pick one">${list.map((r, k) => engineTile(r, k, both && ecu < 0 && pick < 0)).join("") || `<p>Niciun motor ${ecu === 1 ? "diesel" : "pe benzină"} în lista pentru ${esc(car.model)} ${car.year}</p>`}</div>${btn("papers", "Nu găsesc motorul", "soft")}`;
  },
  papers() {
    const f = (id, t, sub, v, unit, len) => `<label class="field"><span>${t}<small>${sub}</small></span><input id="${id}" inputmode="decimal" maxlength="${len}" value="${v || ""}" placeholder="0"><i>${unit}</i></label>`;
    return `${top()}<h1>Din talon</h1><p>Fiecare cifră are în talon codul de lângă ea</p>${ask ? `<label class="field wide"><span>${ask === "brand" ? "Mașina" : "Modelul"}</span><input id="suName" maxlength="${ask === "brand" ? 23 : 31}" autocomplete="off" value="${esc(car[ask])}" placeholder="${ask === "brand" ? "Marca și modelul" : "Cum scrie în talon"}"></label>` : ""}
      ${f("suCc", "Cilindree", "P.1", car.cc, "cm³", 8)}${f("suKw", "Putere", "P.2", car.kw, "kW", 7)}${f("suYear", "Anul", "B", car.year, "", 4)}
      <div class="seg" role="group" aria-label="Combustibil">${[0, 1].map(v => `<button data-act="su" data-do="paperFuel" data-v="${v}" aria-pressed="${(car.fuel === 1 ? 1 : 0) === v}">${FUELS[v]}</button>`).join("")}</div>
      <div class="seg" role="group" aria-label="Turbo">${[[0, "Fără turbo"], [1, "Cu turbo"]].map(([v, t]) => `<button data-act="su" data-do="turbo" data-v="${v}" aria-pressed="${car.turbo === v}">${t}</button>`).join("")}</div>
      <div id="suFit">${fit()}</div><p class="err" id="suErr"></p>${btn("papersOk", "Continuă")}`;
  },
  car() {
    const petrol = car.fuel !== 1, photo = io.photo && io.photo(car), out = (v, u) => v ? `<span class="fig">${v}<small>${u}</small></span>` : "";
    return `${top()}<h1>${known ? "Mașina ta" : "E mașina ta?"}</h1>${photo ? `<img class="shot" src="${photo}" alt="">` : ""}<div class="who"><b>${esc(car.brand || name())} <span>${esc(car.brand && car.model)}</span></b><small>${esc([C.label(car.engine || ""), car.cc ? car.cc + " cm³" : "", fuelText(), car.year || ""].filter(Boolean).join(" · "))}</small></div>
      <div class="stats">${out(car.kw && power(), "CP")}${out(car.nm, "Nm")}${out(car.mass, "kg")}</div><svg class="curve" id="suCurve" viewBox="0 0 340 150" role="img" aria-label="Cuplul motorului în funcție de turație"></svg>
      <div class="list">${petrol ? `<div class="row"><span>Are instalație GPL</span><button class="tog" role="switch" aria-checked="${car.fuel === 2}" aria-label="Are instalație GPL" data-act="su" data-do="lpg"></button></div>` : ""}<button class="row" data-act="su" data-do="figures"><span>Schimbă cifrele<small>Dacă motorul e modificat</small></span>${i("next")}</button></div>
      ${known ? btn("carOk", "Culoare și pagini") + btn("other", "Altă mașină", "soft") : btn("carOk", "Da, asta e") + btn("back", "Nu, alt motor", "soft")}`;
  },
  look() {
    if (!layout) return `${top()}<h1>Salvează<br>mașina</h1><div class="mid"></div><p class="err" id="suErr"></p>${btn("save", "Trimite pe ecran")}`;
    const on = layout.pages.filter(p => !p.hidden);
    return `${top()}<h1>Cum arată<br>ecranul</h1><div class="reel" id="suReel" tabindex="0" aria-label="Paginile ecranului" style="${lcd(300)}">${on.map(p => `<div class="dev"><div>${window.Board.page(p, layout.theme, sample(car))}</div></div>`).join("")}</div>
      <div class="sw" role="radiogroup" aria-label="Culoare">${ACCENTS.map(([c, n]) => `<button data-act="su" data-do="color" data-v="${c}" role="radio" aria-checked="${(layout.theme.accent || "").toUpperCase() === c}" aria-label="${n}"><i style="background:${c}"></i></button>`).join("")}</div>
      <div class="list">${layout.pages.map((p, k) => `<div class="row"><span>${esc(p.name || "Pagina " + (k + 1))}</span><button class="tog" role="switch" aria-checked="${!p.hidden}" aria-label="${esc(p.name || "Pagina " + (k + 1))}" data-act="su" data-do="page" data-v="${k}"></button></div>`).join("")}</div>
      <div class="send"><p class="err" id="suErr"></p>${btn("save", "Trimite pe ecran")}</div>`;
  },
  done: () => `<div class="top"><span></span></div><h1>Gata</h1><p>${esc(name())} e pe ecran. Se leagă singur de mașină când pornești contactul</p><div class="mid">${layout ? `<div class="dev" style="${lcd(300)}"><div>${window.Board.page(layout.pages.find(p => !p.hidden), layout.theme, sample(car))}</div></div>` : ""}</div>${btn("finish", "Deschide aplicația")}`,
};
const engineTile = (r, k, fuel) => `<button class="eng" data-act="su" data-do="engine" data-v="${k}"><span>${esc(C.label(r[4]))}<small>${r[6]} cm³ · ${r[7]} kW${r[9] ? ` · ${r[9]} Nm` : ""}${fuel ? " · " + FUELS[r[5]].toLowerCase() : ""}</small></span><b class="fig">${C.hp(r[7], r[4])}<small>CP</small></b></button>`;
const fits = () => db ? C.byCertificate(db, car) : [];
const fit = () => { const l = fits(); return l.length ? `<h2>Se potrivesc</h2><div class="pick one">${l.map((r, k) => engineTile(r, k).replace('data-do="engine"', 'data-do="paperEngine"')).join("")}</div>` : ""; };

// the preview shows this car's own figures, at about 60% of its peak torque
function sample(car) {
  const P = window.Board.params, nm = car.nm || 150, x = [0, 2, 4, 6, 9, 13, 18, 25, 35, 50, 70], red = C.redline(car), y = x.slice(0, 10).map((_, j) => Math.round((800 + (red - 1000) * j / 9) / 100) * 100);
  P.torque_nm[7] = Math.round(nm * .6); P.rpm[7] = car.fuel === 1 ? 2100 : 2900; P.power[7] = Math.round(P.torque_nm[7] * P.rpm[7] / 7023.5);
  // times and g of a car with this power, from the sample ones of a 160 kW car
  const k = car.kw ? Math.min(3, Math.max(.5, Math.pow(160 / car.kw, .6))) : 1.6;
  for (const [id, v, e] of [["sprint", 6.7, 1], ["t_100", 6.7, 1], ["t_100_best", 6.5, 1], ["t_50", 2.6, .8], ["t_80_120", 4.7, 1.1], ["t_100_200", 18.9, 1.1], ["t_400", 14.8, .6], ["v_400", 154, -.7], ["g", .31, -.6], ["g_max", .54, -.5]]) P[id][7] = v * Math.pow(k, e);
  const full = { ...car, nm };
  return { nm, fig: car, map: { x, y, nm: y.map(r => x.map(t => Math.round(nm * C.shape(full, r) * (1 - Math.exp(-Math.pow(t / (4.5 + r / 330), 1.35)))))) } };
}
function curve() {
  const svg = $("suCurve"); if (!svg) return;
  const nm = car.nm, red = C.redline(car);
  if (!nm) return svg.remove();
  const W = 340, B = 122, L = 30, step = [10, 20, 50, 100, 200].find(v => v * 3.5 >= nm * .65) || 500, hi = Math.ceil(nm * 1.1 / step) * step, lo = Math.max(0, Math.floor(nm * .45 / step) * step);
  const x = r => L + (r - 1000) / (red - 1000) * (W - L - 6), y = n => B - (n - lo) / (hi - lo) * (B - 12);
  let s = "", d = "", pr = 1000, pv = 0;
  for (let g = lo + step; g < hi; g += step) s += `<path d="M${L} ${y(g)}H${W}" stroke="#26262B"/><text x="${L - 6}" y="${y(g) + 4}" text-anchor="end">${g}</text>`;
  for (let r = 1000; r <= red; r += 50) { const v = nm * C.shape(car, r); if (v > pv + .01) { pv = v; pr = r; } d += (d ? "L" : "M") + x(r).toFixed(1) + " " + y(v).toFixed(1); }
  const px = x(car.rpm || pr);
  s += `<path d="${d}L${x(red)} ${B}L${L} ${B}Z" fill="var(--acc)" opacity=".12"/><path d="${d}" fill="none" stroke="var(--acc)" stroke-width="2.5" stroke-linejoin="round"/><circle cx="${px}" cy="${y(nm)}" r="5" fill="#FFF"/>`;
  for (let r = 1000; r <= red; r += red > 5000 ? 2000 : 1000) if (x(r) < W - 48) s += `<text x="${x(r)}" y="${B + 20}" text-anchor="${r === 1000 ? "start" : "middle"}">${r}</text>`;
  svg.innerHTML = s + `<text x="${W}" y="${B + 20}" text-anchor="end">rpm</text>`;
}

function show(to, keep) {
  const el = $("setup"), y = keep ? el.scrollTop : 0, r = $("suReel") && keep ? $("suReel").scrollLeft : 0, typing = document.activeElement && document.activeElement.id === "suFind";
  if (keep && at === "papers") papersIn();
  at = to;
  el.innerHTML = `<div class="st" data-at="${to}">${V[to]()}</div>`;
  el.scrollTop = y;
  if ($("suReel")) $("suReel").scrollLeft = r;
  if (to === "car") curve();
  if (to === "year" && !keep) { const on = el.querySelector("[aria-pressed]"); if (on) on.scrollIntoView({ block: "center" }); }
  if (typing && $("suFind")) { const f = $("suFind"); f.focus(); f.setSelectionRange(f.value.length, f.value.length); }
}
const go = to => { trail.push(at); find = ""; show(to); };

// Pages for this car, until the driver switches one: the filter page only on a diesel whose soot
// the board can read and, on a new board, no page made only of charts. Recognised by what they show.
function autoPages() {
  if (!layout || found === car.fuel) return;
  const was = found; found = car.fuel;
  for (const p of layout.pages) {
    const w = p.widgets || [], dpf = w.some(q => /^dpf/.test(q.param || "")), chart = w.length && w.every(q => q.type === "chart" || q.type === "label");
    if (dpf && (!known || was != null)) p.hidden = car.fuel !== 1 || !(link.extra || []).includes("dpf_soot");
    else if (chart && !read.configured && was == null) p.hidden = true;
    else continue;
    if (!p.hidden) delete p.hidden;
    pagesTouched = true;
  }
  if (layout.pages.every(p => p.hidden)) delete layout.pages[0].hidden;
}

function takeEngine(r) {
  Object.assign(car, { cc: r[6], kw: r[7], fuel: r[5] === 1 ? 1 : car.fuel === 2 || fuelRead() === 2 ? 2 : 0, turbo: r[8], nm: r[9], rpm: r[10], rpmHi: r[11], kwRpm: r[12], mass: r[13], tank: r[14], engine: r[4], own: false });
  if (!car.nm) { car.nm = C.typicalNm(car); car.rpm = C.typicalRpm(car); }
}
// "1.242" and "1 242" are thousands, "77,5" and "1.05" are not
function number(t) {
  t = t.replace(/\s/g, "");
  if (/^\d{1,2}([.,]\d{3})+$/.test(t)) t = t.replace(/[.,]/g, "");
  const v = parseFloat(t.replace(",", "."));
  return v > 0 ? Math.round(v) : 0;
}
const num = id => number($(id) ? $(id).value : "");
const thisYear = new Date().getFullYear();
function papersIn() {
  if (!$("suCc")) return;
  car.cc = num("suCc"); car.kw = num("suKw"); car.year = num("suYear");
  if ($("suName")) car[ask] = $("suName").value.trim();
}
const petrolOr = v => v === 1 ? 1 : car.fuel === 2 ? 2 : 0;

// ----------------------------------------------------------------- answers
const next = {
  back: () => { if (at === "papers") papersIn(); find = ""; show(trail.pop() || "read"); },
  leave: () => { close(); if (opt.leave) opt.leave(); },
  read: () => { if (!vin.brand || (db && !C.brands(db).includes(vin.brand))) return go("brand"); car.brand = vin.brand; go("brand"); go("model"); },
  brand: v => { if (car.brand !== v) car = { ...blank(), brand: v }; if (dbFailed) next.papers(); else go("model"); },
  noBrand: () => { car = blank(); if (fuelRead() >= 0) car.fuel = fuelRead(); ask = "brand"; go("papers"); },
  model: v => { if (car.model !== v) car = { ...blank(), brand: car.brand, model: v }; pick = -1; go("year"); },
  year: v => { car.year = +v; go("engine"); },
  fuel: v => { pick = +v; show("engine", true); },
  engine: v => { takeEngine(choices()[+v]); go("car"); },
  papers: () => { if (fuelRead() >= 0) car.fuel = fuelRead(); if (boost() || car.fuel === 1) car.turbo = 1; ask = car.model ? "" : "model"; go("papers"); },
  paperFuel: v => { papersIn(); car.fuel = petrolOr(+v); if (car.fuel === 1) car.turbo = 1; show("papers", true); },
  turbo: v => { papersIn(); car.turbo = +v; show("papers", true); },
  paperEngine: v => { papersIn(); const r = fits()[+v], cc = car.cc, kw = car.kw; if (!r) return; takeEngine(r); car.cc = cc; car.kw = kw; if (!car.model && db.makes[r[0]] === car.brand) car.model = C.family(car.brand, r[1]); go("car"); },
  papersOk: () => {
    papersIn();
    const wrong = !car.cc ? `Scrie cilindreea, e în talon la P.1. ${ELECTRIC}` : car.cc < 400 || car.cc > 9000 ? "Cilindreea se scrie în cm³, de exemplu 1598" : !car.kw ? "Scrie puterea, e în talon la P.2"
      : car.kw < 15 || car.kw > 900 ? "Puterea se scrie în kW, de exemplu 77" : car.year && (car.year < 1980 || car.year > thisYear + 1) ? "Verifică anul, are patru cifre" : "";
    if (wrong) return $("suErr").textContent = wrong;
    Object.assign(car, { nm: C.typicalNm(car), rpm: C.typicalRpm(car), rpmHi: 0, kwRpm: 0, engine: "" });
    go("car");
  },
  lpg: () => { car.fuel = car.fuel === 2 ? 0 : 2; show("car", true); },
  figures: () => {
    const f = (id, t, v, unit) => `<label class="field"><span>${t}</span><input id="${id}" inputmode="decimal" maxlength="7" value="${v || ""}" placeholder="${v || 0}"><i>${unit}</i></label>`;
    sheet(`<h3>Cifrele motorului</h3><p>Pune valorile de după modificare. Masa o folosește testul de putere</p>${f("suNm", "Cuplu maxim", car.nm, "Nm")}${f("suRpm", "La turația", car.rpm, "rpm")}${f("suHp", "Putere", power(), "CP")}${f("suKg", "Masa proprie", car.mass, "kg")}<p class="err" id="suWrong"></p><button class="btn acc" data-act="su" data-do="figuresOk">Folosește-le</button>`);
  },
  figuresOk: () => {
    // an empty field keeps what was there; a figure no car has is not taken
    let wrong = "";
    const get = (id, was, lo, hi, what) => { if (!$(id).value.trim()) return was; const v = num(id); if (v < lo || v > hi) wrong = wrong || `${what} e între ${lo} și ${hi}`; return v; };
    const nm = get("suNm", car.nm, 30, 2500, "Cuplul în Nm"), rpm = get("suRpm", car.rpm, 800, 9000, "Turația"), hp = get("suHp", power(), 20, 1200, "Puterea în CP"), kg = get("suKg", car.mass, 500, 4500, "Masa în kg");
    if (wrong) return $("suWrong").textContent = wrong;
    // the maker's rpm figures no longer belong to other torque or power
    if (nm !== car.nm || rpm !== car.rpm || hp !== power()) { car.rpmHi = 0; car.kwRpm = 0; }
    if (hp !== power()) { car.kw = Math.min(999, Math.round(hp / 1.35962)); car.own = true; }
    car.nm = nm; car.rpm = rpm; car.mass = kg;
    closeSheet(); show("car", true);
  },
  other: () => { car = blank(); known = false; go("read"); },
  carOk: () => { autoPages(); go("look"); },
  color: v => { layout.theme = { ...layout.theme, accent: v }; pagesTouched = true; show("look", true); },
  page: v => {
    const p = layout.pages[+v];
    if (!p.hidden && layout.pages.filter(q => !q.hidden).length === 1) return toast("Rămâne cel puțin o pagină");
    if (p.hidden && layout.pages.filter(q => !q.hidden).length >= MAX_PAGES) return toast(`Ecranul ține cel mult ${MAX_PAGES} pagini`);
    if (p.hidden) delete p.hidden; else p.hidden = true;
    pagesTouched = true; show("look", true);
  },
  save: async (_, b) => {
    if (saving) return;
    saving = b.disabled = true; b.textContent = "Trimit"; $("suErr").textContent = "";
    const me = run;
    try {
      if (io.join && !await io.join()) throw new Error("link");
      await io.saveCar({ brand: car.brand, model: car.model, year: car.year, cc: car.cc, kw: car.kw, fuel: car.fuel, mass: car.mass, turbo: !!car.turbo, peakNm: car.nm, peakRpm: car.rpm || C.typicalRpm(car),
        peakRpmHi: car.rpmHi, powerRpm: car.kwRpm, tank: car.tank, engine: car.engine });
      if (layout && pagesTouched) await io.saveLayout(layout);
      if (me === run) { trail = []; show("done"); }
    } catch {
      if (me !== run) return;
      b.disabled = false; b.textContent = "Trimite pe ecran";
      $("suErr").textContent = "N-a ajuns pe ecran. Stai lângă el și încearcă din nou";
    } finally { saving = false; }
  },
  finish: () => { const c = car, l = layout; close(); opt.done(c, l); },
};
// the phone's Back button: one step back, or out; false when there is nowhere to go
const back = () => { if (saving) return true; if (trail.length) return next.back(), true; if (opt.leave && at !== "done") return next.leave(), true; return false; };
A.su = (e, b) => next[e.do](e.v, b);
document.addEventListener("input", e => {
  if (e.target.id === "suFind") { find = e.target.value; const t = document.createElement("div"); t.innerHTML = V[at](); $("suList").replaceWith(t.querySelector("#suList")); }
  if (["suCc", "suKw", "suYear", "suName"].includes(e.target.id)) { papersIn(); $("suFit").innerHTML = fit(); $("suErr").textContent = ""; }
});
window.Setup = { open, close, back, next, show, sample, state: () => ({ at, trail, car, layout, known, read }) };
}
