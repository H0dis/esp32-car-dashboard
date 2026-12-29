// OBD Studio on the phone. Data: window.DEMO (sample) and the board's layout JSON; the board only
// sends numbers, everything here is drawn by the phone.
{
const $ = id => document.getElementById(id), D = window.DEMO, esc = Board.esc, car = D.car;
const n1 = v => v.toLocaleString("ro-RO", { minimumFractionDigits: 1, maximumFractionDigits: 1 }), n0 = v => Math.round(v).toLocaleString("ro-RO");
const I = {
  masina: "M4 16v-3.6l2-5A2 2 0 0 1 7.9 6h8.2A2 2 0 0 1 18 7.4l2 5V16M4 16h16M4 16v2.5M20 16v2.5M4.6 11.5h14.8M7.5 13.8h.01M16.5 13.8h.01",
  drumuri: "M8 18h7a3 3 0 0 0 0-6H9a3 3 0 0 1 0-6h7M4 18a2 2 0 1 0 4 0a2 2 0 1 0-4 0M16 6a2 2 0 1 0 4 0a2 2 0 1 0-4 0",
  erori: "M12 4l9 15.5H3zM12 10v4M12 16.8h.01", ecran: "M3 6.5h18v11H3zM7 14v-1.5M10.5 14v-3M14 14v-4.5M17.5 14V9.5",
  setari: "M4 7h9M17 7h3M4 17h3M11 17h9M13 7a2 2 0 1 0 4 0a2 2 0 1 0-4 0M7 17a2 2 0 1 0 4 0a2 2 0 1 0-4 0",
  next: "M9 6l6 6-6 6", back: "M15 5l-7 7 7 7", check: "M5 12.5l4.5 4.5L19 7.5", again: "M20 12a8 8 0 1 1-2.5-5.8M20 3.5v4h-4", search: "M4 10.5a6.5 6.5 0 1 0 13 0a6.5 6.5 0 1 0-13 0M15.5 15.5L20 20",
  grip: "M5 9h14M5 15h14", trash: "M5 7h14M10 7V4.5h4V7M7 7l1 12.5h8L17 7", photo: "M4 7h3.5L9 5h6l1.5 2H20v12H4zM8.8 12.7a3.2 3.2 0 1 0 6.4 0a3.2 3.2 0 1 0-6.4 0",
};
const i = (k, cls = "") => `<svg class="i ${cls}" viewBox="0 0 24 24" aria-hidden="true"><path d="${I[k]}"/></svg>`;
const TABS = [["masina", "Mașina"], ["drumuri", "Drumuri"], ["erori", "Erori"], ["ecran", "Ecran"], ["setari", "Setări"]];
const ACCENTS = [["#FFAA00", "Chihlimbar"], ["#FF453A", "Roșu"], ["#30D158", "Verde"], ["#32D2E6", "Turcoaz"], ["#F2F2F2", "Alb"]];
const LINKS = ["Automat", "Cablu CAN", "Cablu K-line", "Adaptor Bluetooth"];

const S = {
  tab: "masina", online: true, fault: false, reading: false, range: 7, day: null, layout: JSON.parse(JSON.stringify(window.DEFAULT_LAYOUT)),
  cur: 0, dirty: false, queued: false, bright: 80, link: 0, dash: true, photo: null, step: null, entered: false,
};
const th = () => S.layout.theme;
S.layout.pages.forEach(p => { if (p.widgets.some(w => /^dpf/.test(w.param || ""))) p.hidden = true; });  // petrol

// ---------------------------------------------------------------- helpers
const last = D.trips[0];
const endOf = t => { const [h, m] = t.time.split(":").map(Number), e = h * 60 + m + t.min; return String(Math.floor(e / 60) % 24).padStart(2, "0") + ":" + String(e % 60).padStart(2, "0"); };
const dayName = t => t.day === 0 ? "Azi" : t.day === 1 ? "Ieri" : t.date.toLocaleDateString("ro-RO", t.day < 7 ? { weekday: "long" } : { day: "numeric", month: "short" }).replace(/^./, c => c.toUpperCase());
const when = t => `${dayName(t)}, ${t.time}`;
const sum = list => { const km = list.reduce((a, t) => a + t.km, 0), min = list.reduce((a, t) => a + t.min, 0); return { km, min, l: km ? list.reduce((a, t) => a + t.km * t.l, 0) / km : 0 }; };
const hm = m => m < 60 ? m + " min" : Math.floor(m / 60) + " h " + String(m % 60).padStart(2, "0") + " min";
const google = c => `https://www.google.com/search?q=${encodeURIComponent(`${car.make} ${car.code} ${car.engine} ${c}`)}`;
const pill = () => S.online ? `<button class="pill" data-act="conn"><i></i>Conectată</button>` : `<button class="pill off" data-act="conn"><i></i>${dayName(last)}, ${endOf(last)}</button>`;
function toast(t) { const e = $("toast"); e.textContent = t; e.classList.add("on"); clearTimeout(toast.t); toast.t = setTimeout(() => e.classList.remove("on"), 2600); }

// ------------------------------------------------------------------ views
const V = {
  masina() {
    const m = sum(D.trips.filter(t => t.day < 30)), range = D.fuel / 100 * car.tank / m.l * 100;
    const own = S.photo ? ` style="background-image:linear-gradient(rgba(11,11,13,.78),rgba(11,11,13,.25) 55%,rgba(11,11,13,.7)),url(${S.photo})"` : "";
    return `<header class="night home ${S.photo ? "own" : "lit"}"${own}>
      <div class="top"><span><b>${car.make} ${car.name}</b><br><small>${car.code} · ${car.engine} · ${car.hp} CP</small></span>${pill()}</div>
      <h1>${S.fault ? "O eroare<br>la motor" : "Totul<br>e în regulă"}</h1>
      <p>Ultimul drum ${dayName(last).toLowerCase()}, până la ${endOf(last)}</p>
      ${S.photo ? "" : `<div class="shade"></div><img class="car${S.entered ? "" : " in"}" src="${car.photo}" alt="${car.make} ${car.name} ${car.code}">`}</header>
    <div class="body"><div class="two">
      <div class="card"><small>Autonomie</small><span class="fig">${n0(range / 10) * 10}<small>km</small></span><span class="meter"><i style="width:${D.fuel}%"></i></span></div>
      <button class="card" data-act="battery"><small>Baterie</small><span class="fig">Bună</span><small>${n1(D.volts)} V</small></button>
      <a class="card" href="#erori"><small>Erori motor</small><span class="fig"${S.fault ? ` style="color:var(--bad)"` : ""}>${S.fault ? 1 : 0}</span><small>${S.fault ? D.fault.code : `citite ${dayName(last).toLowerCase()}`}</small></a>
      <button class="card" data-act="trip" data-id="${last.id}"><small>Ultimul drum</small><span class="fig">${n1(last.km)}<small>km</small></span><small>${last.min} min · ${n1(last.l)} L/100</small></button></div>
      <button class="mapcard" data-act="map"><canvas id="mini"></canvas><span>Harta motorului<small>Maximum ${Math.max(...car.map.nm.flat())} Nm</small></span>${i("next")}</button>
      <button class="card row" style="flex-direction:row" data-act="month"><span><small>Ultimele 30 de zile</small>${n0(m.km)} km · ${n1(m.l)} L/100 km</span>${i("next")}</button>
    </div>`;
  },

  drumuri() {
    const days = [...Array(S.range)].map((_, k) => S.range - 1 - k), max = Math.max(...days.map(d => sum(D.trips.filter(t => t.day === d)).km));
    const list = D.trips.filter(t => S.day == null ? t.day < S.range : t.day === S.day), s = sum(list);
    const label = d => { const x = new Date(); x.setDate(x.getDate() - d); return x; };
    return `<header class="night low"><div class="top"><b>Drumuri</b><div class="seg">${[[7, "7 zile"], [30, "30 de zile"]].map(([v, t]) => `<button data-act="range" data-v="${v}" aria-pressed="${S.range === v}">${t}</button>`).join("")}</div></div>
      <div class="big sum">${n0(s.km)} km</div><p class="s">${list.length ? `${hm(s.min)} la volan · ${n1(s.l)} L/100 km` : "Niciun drum în ziua asta"}</p>
      <div class="bars${S.range > 7 ? " many" : ""}">${days.map(d => { const km = sum(D.trips.filter(t => t.day === d)).km; return `<button data-act="day" data-v="${d}" aria-pressed="${S.day === d}" aria-label="${label(d).toLocaleDateString("ro-RO", { weekday: "long", day: "numeric", month: "long" })}, ${n0(km)} km"><i style="height:${Math.max(2, km / max * 100)}%"></i>${S.range > 7 ? "" : label(d).toLocaleDateString("ro-RO", { weekday: "narrow" })}</button>`; }).join("")}</div></header>
    <div class="body"><div class="list">${list.map(t => `<button class="row trip" data-act="trip" data-id="${t.id}" style="min-height:66px"><span>${when(t)}<small>${t.min} min · ${n1(t.l)} L/100 km</small></span><span class="fig">${n1(t.km)}<small>km</small></span>${i("next")}</button>`).join("") || `<p class="s" style="padding:18px 0">Alege altă zi din grafic</p>`}</div></div>`;
  },

  erori() {
    const f = D.fault, card = (c, live) => `<div class="card"><div class="top"><span class="code">${c.code}</span>${live ? "" : `<small>Ștearsă ${c.cleared}</small>`}</div><b style="font-weight:600">${c.title}</b><span class="s" style="font-size:14px">${c.note}</span>
      ${live ? `<div class="frame"><small>Când a apărut</small>${c.frame.map(([a, b]) => `<span><span class="s">${a}</span>${b}</span>`).join("")}</div>` : ""}
      <div class="btns"><a class="btn soft" target="_blank" rel="noopener" href="${google(c.code)}">${i("search")}Caută pe Google</a>${live ? `<button class="btn soft" data-act="clear">${i("trash")}Șterge</button>` : ""}</div></div>`;
    return `<header class="night ${S.fault ? "alarm" : "good"}"><div class="top"><b>Erori motor</b><span class="tag">Pro</span></div>
      <div class="zero"><span class="fig">${S.reading ? "–" : S.fault ? 1 : 0}</span><span class="big">${S.reading ? "Citesc" : S.fault ? "eroare" : "erori"}</span></div>
      <p class="s" style="font-size:14px;margin-bottom:18px">${S.reading ? "Motor, cutie, noxe" : S.fault ? f.drive : `Citite ${dayName(last).toLowerCase()}, ${last.time}`}</p>
      <button class="btn w" data-act="read"${S.reading ? " disabled" : ""}>${i("again", S.reading ? "spin" : "")}Citește din nou</button></header>
    <div class="body">${S.fault ? card(f, true) : ""}
      <details class="list"><summary class="row"><span>Testele motorului<small>${D.tests.length} din ${D.tests.length} terminate, gata de verificarea noxelor</small></span>${i("next")}</summary><div class="tests" style="border:0">${D.tests.map(t => `<span>${i("check")}${t}</span>`).join("")}</div></details>
      <h2>Istoric</h2>${D.history.filter(c => !S.fault || c.code !== f.code).map(c => card(c)).join("")}</div>`;
  },

  ecran() {
    const w = Math.min(330, $("phone").clientWidth - 72);
    return `<header class="night low" style="--w:${w}px;--k:${w / 480}"><div class="top"><b>Ecranul din mașină</b>${pill()}</div>
      <div class="reel" id="reel" tabindex="0" aria-label="Paginile ecranului">${S.layout.pages.map((p, k) => `<div class="dev${p.hidden ? " off" : ""}" data-k="${k}"><div>${Board.page(p, th(), car, true)}</div></div>`).join("")}</div>
      <div class="under"><span id="cap"></span><small>Atinge o valoare ca s-o schimbi</small></div></header>
    <div class="body"><h2 style="padding-top:0">Culoare</h2><div class="sw" role="radiogroup" aria-label="Culoare">${ACCENTS.map(([c, n]) => `<button data-act="accent" data-v="${c}" role="radio" aria-checked="${th().accent.toUpperCase() === c}" aria-label="${n}"><i style="background:${c}"></i></button>`).join("")}</div>
      <h2>Pagini</h2><div class="list" id="pages">${S.layout.pages.map((p, k) => `<div class="row pg" data-k="${k}"><button class="grip" data-drag="${k}" aria-label="Mută ${esc(p.name)}, cu săgețile sus și jos">${i("grip")}</button><span>${esc(p.name)}</span><button class="tog" role="switch" aria-checked="${!p.hidden}" data-act="show" data-k="${k}" aria-label="${esc(p.name)}"></button></div>`).join("")}</div>
      ${S.dirty ? `<button class="btn acc send" data-act="send">Trimite pe ecran</button>` : ""}</div>`;
  },

  setari() {
    const go = (act, t, v, sub = "") => `<button class="row" data-act="${act}"><span>${t}${sub && `<small>${sub}</small>`}</span><small>${v}</small>${i("next")}</button>`;
    const tog = (act, t, on, sub = "") => `<div class="row"><span>${t}${sub && `<small>${sub}</small>`}</span><button class="tog" role="switch" aria-checked="${on}" aria-label="${t}" data-act="${act}"></button></div>`;
    return `<header class="night low"><div class="top"><b>Setări</b>${pill()}</div>
      <div class="mine" style="margin-top:18px"><img src="${S.photo || car.photo}" alt=""><span><b style="font:600 24px/1.1 'Barlow Condensed',sans-serif">${car.make} ${car.name}</b><br><small>${car.engine} · ${car.year} · ${car.nm} Nm</small></span></div></header>
    <div class="body"><h2 style="padding-top:0">Mașina</h2><div class="list">${go("photo", "Poza mașinii", S.photo ? "A ta" : "Din catalog")}${go("setup", "Schimbă mașina", "")}</div>
      <h2>Ecranul</h2><div class="list"><div class="row" style="display:block;padding-top:14px"><label for="bright" style="display:flex;justify-content:space-between">Luminozitate<small id="brightV">${S.bright}%</small></label><input id="bright" type="range" min="5" max="100" value="${S.bright}" style="--p:${(S.bright - 5) / .95}%"></div>
        ${tog("dash", "Viteza ca pe bord", S.dash, "Ecranul arată cât arată și bordul")}${go("link", "Legătura cu mașina", LINKS[S.link])}</div>
      <h2>Placa</h2><div class="list">${go("wifi", "WiFi", "OBD-Studio")}${go("update", "Versiune", "2.0.0")}${go("reset", "Resetare", "")}</div>
      <h2>Doar în machetă, cu date de exemplu</h2><div class="list">${go("linkTest", "Probă de legătură cu placa", "")}${tog("mFault", "Arată o eroare la motor", S.fault)}${tog("mOff", "Telefonul e departe de mașină", !S.online)}${go("setup", "Prima pornire", "")}</div></div>`;
  },
};

function render(keep) {
  const y = $("view").scrollTop, x = $("reel") ? $("reel").scrollLeft : null;
  $("view").innerHTML = V[S.tab]();
  $("view").scrollTop = keep ? y : 0;
  $("tabs").innerHTML = TABS.map(([k, t]) => `<a href="#${k}"${k === S.tab ? ` aria-current="page"` : ""}${k === "erori" && S.fault ? ` data-n="1"` : ""}>${i(k)}${t}</a>`).join("");
  if (S.tab === "masina") { mapView($("mini"), { yaw: 2.42, pitch: .5, mini: true }); S.entered = true; }
  if (S.tab === "ecran") {
    const r = $("reel"), step = r.children[0].offsetWidth + 14;
    r.scrollLeft = keep && x != null ? x : S.cur * step;
    const cap = () => { S.cur = Math.min(S.layout.pages.length - 1, Math.round(r.scrollLeft / step)); const p = S.layout.pages[S.cur]; $("cap").textContent = p.name + (p.hidden ? ", ascunsă" : ""); };
    r.onscroll = cap; cap();
  }
}

// --------------------------------------------------------- engine map, 3D
const RAMP = [[34, 26, 22], [92, 46, 20], [178, 82, 16], [246, 150, 28], [255, 214, 130]];
const heat = (t, k = 1) => { t = Math.min(.999, Math.max(0, t)) * 4; const a = RAMP[Math.floor(t)], b = RAMP[Math.floor(t) + 1], f = t % 1; return `rgb(${a.map((v, q) => Math.round((v + (b[q] - v) * f) * k)).join()})`; };
function mapView(cv, o) {
  if (!cv) return;
  const m = car.map, NX = m.x.length, NY = m.y.length, c = cv.getContext("2d"), top = car.nm * 1.05;
  let grow = matchMedia("(prefers-reduced-motion:reduce)").matches ? 1 : 0, pts = [], W, H;
  const st = { yaw: o.yaw, pitch: o.pitch, sel: o.sel || null };
  function draw() {
    const dpr = Math.min(3, devicePixelRatio || 1);
    W = cv.clientWidth; H = cv.clientHeight;
    if (!W) return;
    cv.width = W * dpr; cv.height = H * dpr; c.setTransform(dpr, 0, 0, dpr, 0, 0);
    const R = o.mini ? Math.min(W * .24, H * .48) : Math.min(W * .3, H * .4), cx = W * (o.mini ? .7 : .5), cy = H * (o.mini ? .68 : .6);
    const cs = Math.cos(st.yaw), sn = Math.sin(st.yaw), cp = Math.cos(st.pitch), sp = Math.sin(st.pitch);
    const P = (x, y, z) => { const a = x * cs - y * sn, b = x * sn + y * cs, d = b * cp + z * sp, k = 3.6 / (3.6 + b * cp * .55); return [cx + a * R * k, cy - (b * sp + z * cp) * R * k, b, d]; };
    const gx = q => q / (NX - 1) * 2 - 1, gy = q => q / (NY - 1) * 2 - 1, z = (a, b) => (m.nm[b][a] ?? 0) / top * (o.mini ? 1.2 : 1.75) * grow;
    c.lineJoin = "round"; c.strokeStyle = "#26262B"; c.lineWidth = 1;
    for (let q = 0; q < NX; q++) line(P(gx(q), -1, 0), P(gx(q), 1, 0));
    for (let q = 0; q < NY; q++) line(P(-1, gy(q), 0), P(1, gy(q), 0));
    pts = m.nm.map((r, b) => r.map((v, a) => [...P(gx(a), gy(b), z(a, b)), v]));
    const quads = [];
    for (let b = 0; b < NY - 1; b++) for (let a = 0; a < NX - 1; a++) {
      const q = [[a, b], [a + 1, b], [a + 1, b + 1], [a, b + 1]];
      if (q.some(([s, t]) => m.nm[t][s] == null)) continue;
      const slope = z(a + 1, b) - z(a, b);
      quads.push({ p: q.map(([s, t]) => pts[t][s]), t: q.reduce((s, [e, t]) => s + m.nm[t][e], 0) / 4 / top, k: 1 - Math.min(.32, slope * .8) });
    }
    quads.sort((a, b) => b.p.reduce((s, q) => s + q[2], 0) - a.p.reduce((s, q) => s + q[2], 0));
    c.strokeStyle = "rgba(11,11,13,.7)";
    for (const q of quads) { c.fillStyle = heat(q.t * grow, q.k); c.beginPath(); q.p.forEach((p, k) => k ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1])); c.closePath(); c.fill(); c.stroke(); }
    if (!o.mini) {
      c.fillStyle = "#BDB9B0"; c.font = "500 13px 'Barlow Condensed',sans-serif"; c.textAlign = "center"; c.textBaseline = "middle";
      const inside = x => Math.max(18, Math.min(W - 18, x));
      const sx = P(1, 0, 0)[2] < P(-1, 0, 0)[2] ? 1 : -1, sy = P(0, 1, 0)[2] < P(0, -1, 0)[2] ? 1 : -1;  // the edges near the eye
      for (const q of [0, 2, 4, 6, 9]) { const p = P(sx * 1.13, gy(q), 0); c.fillText(n0(m.y[q]), inside(p[0]), p[1] + 8); }
      for (const q of [2, 4, 6, 8, 10]) { const p = P(gx(q), sy * 1.13, 0); c.fillText(m.x[q] + "%", inside(p[0]), p[1] + 8); }
      if (st.sel) { const [a, b] = st.sel, p = pts[b][a], f = P(gx(a), gy(b), 0); c.strokeStyle = "#FFF"; c.lineWidth = 1.5; c.setLineDash([3, 3]); line(p, f); c.setLineDash([]); c.fillStyle = "#FFF"; c.beginPath(); c.arc(p[0], p[1], 6, 0, 7); c.fill(); c.strokeStyle = "#0B0B0D"; c.lineWidth = 2; c.stroke(); }
    }
  }
  function line(a, b) { c.beginPath(); c.moveTo(a[0], a[1]); c.lineTo(b[0], b[1]); c.stroke(); }
  const t0 = performance.now();
  (function rise(t) { if (!cv.isConnected) return; if (grow < 1) { const k = Math.min(1, Math.max(0, (t - t0) / 900)); grow = 1 - (1 - k) ** 3; } draw(); if (grow < 1) requestAnimationFrame(rise); })(t0);
  if (o.mini) return;
  const show = () => { const [a, b] = st.sel; $("mapNm").innerHTML = `${m.nm[b][a]}<small>Nm</small>`; $("mapAt").textContent = `${n0(m.y[b])} rpm, clapeta ${m.x[a]}%`; };
  show();
  let from = null, moved = false;
  cv.onpointerdown = e => { from = [e.clientX, e.clientY, st.yaw, st.pitch]; moved = false; cv.setPointerCapture(e.pointerId); };
  cv.onpointermove = e => {
    if (!from) return;
    const dx = e.clientX - from[0], dy = e.clientY - from[1];
    if (Math.abs(dx) + Math.abs(dy) > 6) moved = true;
    if (moved) { st.yaw = from[2] + dx * .009; st.pitch = Math.min(1.35, Math.max(.18, from[3] + dy * .006)); draw(); }
  };
  cv.onpointerup = e => {
    from = null;
    if (moved) return;
    const r = cv.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top;
    let best = 1e9;
    pts.forEach((row, b) => row.forEach((p, a) => { const d = (p[0] - x) ** 2 + (p[1] - y) ** 2 + p[2] * 60; if (p[4] != null && d < best) { best = d; st.sel = [a, b]; } }));
    show(); draw();
  };
  cv.onpointercancel = () => { from = null; };
}

// ----------------------------------------------------------- pushed pages
function push(html) { $("page").innerHTML = html; $("page").hidden = false; $("page").scrollTop = 0; $("page").querySelector(".back").focus({ preventScroll: true }); }
const backBtn = `<button class="back" data-act="back" aria-label="Înapoi">${i("back")}</button>`;
function openMap() {
  push(`<div class="night full"><div class="top">${backBtn}<b>Harta motorului</b><span style="width:32px"></span></div>
    <p class="s" style="font-size:14px;margin-top:8px">Cât trage motorul tău la fiecare turație, învățat din mers. Rotește cu degetul</p><canvas id="big"></canvas>
    <div class="read"><span class="fig" id="mapNm"></span><span id="mapAt" style="padding-bottom:4px"></span></div></div>`);
  mapView($("big"), { yaw: 2.42, pitch: .5, sel: [9, 6] });
}
function openTrip(id) {
  const t = D.trips[id], avg = t.km / t.min * 60, fact = (a, v, u) => `<div class="card"><small>${a}</small><span class="fig">${v}<small>${u}</small></span></div>`;
  push(`<div class="night low"><div class="top">${backBtn}<b>${when(t)}</b><span style="width:32px"></span></div>
    <div class="big sum">${n1(t.km)} km</div><p class="s" id="scrub" style="font-size:14px">${t.time} – ${endOf(t)} · ${hm(t.min)}</p><svg class="speed" id="speed" role="img" aria-label="Viteza pe parcursul drumului"></svg></div>
    <div class="body"><div class="facts">${fact("Consum", n1(t.l), "L/100 km")}${fact("Benzină", n1(t.km * t.l / 100), "L")}${fact("Viteza medie", n0(avg), "km/h")}${fact("Viteza maximă", t.top, "km/h")}${fact("La ralanti", t.idle, "min")}${fact("Apă, maximum", t.water, "°C")}</div></div>`);
  const sv = $("speed"), text = $("scrub").textContent;
  const draw = at => {
    const W = sv.clientWidth, H = sv.clientHeight, y = v => H - 26 - v / t.top * (H - 52), x = k => k / 89 * W;
    const d = t.speed.map((v, k) => `${x(k).toFixed(1)},${y(v).toFixed(1)}`).join("L"), peak = t.speed.indexOf(Math.max(...t.speed)), k = at ?? peak;
    sv.innerHTML = `<defs><linearGradient id="sg" x1="0" y1="0" x2="0" y2="1"><stop stop-color="var(--acc)" stop-opacity=".38"/><stop offset="1" stop-color="var(--acc)" stop-opacity="0"/></linearGradient></defs>
      <path d="M0,${H}L${d}L${W},${H}Z" fill="url(#sg)"/><path d="M${d}" fill="none" stroke="var(--acc)" stroke-width="2.5" stroke-linejoin="round"/>
      <circle cx="${x(k)}" cy="${y(t.speed[k])}" r="5" fill="#fff"/><text x="${Math.min(W - 44, Math.max(44, x(k)))}" y="${Math.max(14, y(t.speed[k]) - 12)}" text-anchor="middle" fill="#fff" font-size="14" font-weight="500">${n0(t.speed[k])} km/h</text>`;
  };
  draw();
  const move = e => { const r = sv.getBoundingClientRect(), k = Math.min(89, Math.max(0, Math.round((e.clientX - r.left) / r.width * 89))); draw(k); $("scrub").textContent = `Minutul ${Math.round(k / 89 * t.min)} din ${t.min}`; };
  sv.onpointerdown = move; sv.onpointermove = e => { if (e.buttons || e.pointerType === "mouse") move(e); }; sv.onpointerleave = () => { draw(); $("scrub").textContent = text; };
}
function openBattery() {
  const lo = Math.min(...D.cranks);
  push(`<div class="night good"><div class="top">${backBtn}<b>Baterie</b><span style="width:32px"></span></div><div class="big sum">Bună</div><p class="s" style="font-size:14px">${n1(D.volts)} V cu motorul oprit</p>
    <div class="bars">${D.cranks.map((v, k) => `<button disabled aria-label="${n1(v)} V"><i style="height:${(v - 9) / 2 * 100}%;${k === D.cranks.length - 1 ? "background:var(--acc)" : ""}"></i></button>`).join("")}</div>
    <p class="s" style="margin-top:12px">Tensiunea la ultimele ${D.cranks.length} porniri</p></div>
    <div class="body"><div class="facts"><div class="card"><small>La ultima pornire</small><span class="fig">${n1(D.cranks.at(-1))}<small>V</small></span></div><div class="card"><small>Cea mai mică</small><span class="fig">${n1(lo)}<small>V</small></span></div></div><p class="s" style="padding:4px;font-size:14px">Sub 9,6 V la pornire, bateria e aproape de final. Ecranul te anunță înainte să ajungă acolo</p></div>`);
}

// ----------------------------------------------------------------- sheets
let opener = null;
function sheet(html) { if ($("sheet").hidden) opener = document.activeElement; $("sheet").innerHTML = html; $("sheet").hidden = $("veil").hidden = false; $("sheet").scrollTop = 0; $("sheet").querySelector("button,a,input")?.focus({ preventScroll: true }); }
function closeSheet() { $("sheet").hidden = $("veil").hidden = true; if (opener && opener.isConnected) opener.focus({ preventScroll: true }); }
const slotW = k => S.layout.pages[S.cur].widgets[k];
function slotSheet(k) {
  const w = slotW(k);
  if (w.type === "enginemap") return sheet(`<h3>Harta motorului</h3><div class="seg onlight">${[["grid", "Tabel"], ["surface", "3D"]].map(([v, t]) => `<button data-act="mapmode" data-w="${k}" data-v="${v}" aria-pressed="${(w.view || "grid") === v}">${t}</button>`).join("")}</div><button class="btn" data-act="close">Gata</button>`);
  const groups = [...new Set(Object.values(Board.params).map(p => p[6]))].filter(g => car.fuel === "Diesel" || g !== "Filtru particule");
  sheet(`<h3>Ce arată aici</h3>${groups.map(g => `<h2 style="padding-top:2px">${g}</h2><div class="pick">${Object.entries(Board.params).filter(([, p]) => p[6] === g).map(([id, p]) => `<button data-act="param" data-w="${k}" data-v="${id}" aria-pressed="${w.param === id}">${Board.icon(p[5], "currentColor", 24)}${esc(p[0])}</button>`).join("")}</div>`).join("")}`);
}
const changed = () => { S.dirty = true; render(true); };

// ------------------------------------------------------------ first start
const QR = (() => { let s = 7, r = ""; const rnd = () => (s = s * 16807 % 2147483647) / 2147483647, eye = (x, y) => { r += `<path d="M${x} ${y}h7v7h-7zM${x + 1} ${y + 1}v5h5v-5z" fill-rule="evenodd"/><path d="M${x + 2} ${y + 2}h3v3h-3z"/>`; };
  for (let y = 0; y < 25; y++) for (let x = 0; x < 25; x++) if (!((x < 8 || x > 16) && y < 8 || x < 8 && y > 16) && rnd() < .48) r += `<path d="M${x} ${y}h1v1h-1z"/>`;
  eye(0, 0); eye(18, 0); eye(0, 18); return `<svg class="qr" viewBox="0 0 25 25" shape-rendering="crispEdges" role="img" aria-label="Exemplu de cod QR"><g>${r}</g></svg>`; })();
function setup(step, extra) {
  S.step = step; const el = $("setup"); el.hidden = step == null;
  if (step == null) return;
  const found = [["Marca și anul", `${car.make}, ${car.year}`], ["Combustibil", car.fuel], ["Motor", `${car.engine}, ${car.hp} CP`], ["Cuplu maxim", `${car.nm} Nm`]];
  el.innerHTML = `<div class="st">` + [
    () => `<h1>Conectează<br>ecranul</h1><p>Pornește contactul, apoi scanează codul de pe ecran cu camera telefonului</p><div class="mid">${QR}</div><button class="btn acc" data-act="step" data-v="1">Am scanat codul</button><button class="btn soft" data-act="step">Mai târziu</button>`,
    () => `<h1>Citesc<br>mașina</h1><p>Datele vin din calculatorul mașinii, nu trebuie să scrii nimic</p><div class="mid"><div class="found">${found.map(([a, b], k) => `<div><span>${a}</span>${k < extra ? `<b style="font-weight:500">${b}</b>` : i("again", "spin")}</div>`).join("")}</div></div>`,
    () => `<h1>E mașina ta?</h1><div class="mid"><img src="${car.photo}" alt="${car.make} ${car.name}" style="width:100%;filter:drop-shadow(0 0 30px rgba(255,190,110,.25))"><div style="width:100%"><b style="font:600 30px/1.1 'Barlow Condensed',sans-serif">${car.make} ${car.name} ${car.code}</b><br><span style="color:#BDB9B0">${car.engine} · ${car.year} · ${car.fuel}</span></div><div class="stats" style="width:100%"><span class="fig">${car.hp}<small>CP</small></span><span class="fig">${car.nm}<small>Nm</small></span></div></div><button class="btn acc" data-act="step" data-v="4">Da, asta e</button><button class="btn soft" data-act="step" data-v="3">Altă variantă</button>`,
    () => `<h1>Care e?</h1><p>Variantele care se potrivesc cu ce am citit</p><div class="pick one">${[[`${car.make} ${car.name} ${car.code}`, `${car.engine} · ${car.hp} CP`], ...D.others].map(([a, b]) => `<button data-act="step" data-v="4">${a}<small style="color:#BDB9B0">${b}</small></button>`).join("")}</div><span style="flex:1"></span><button class="btn soft" data-act="step" data-v="2">Înapoi</button>`,
    () => { const w = Math.min(320, $("phone").clientWidth - 60); return `<h1>Alege<br>culoarea</h1><p>O poți schimba oricând, la fel și paginile</p><div class="mid" style="--w:${w}px;--k:${w / 480}"><div class="dev"><div>${Board.page(S.layout.pages[0], th(), car)}</div></div><div class="sw" role="radiogroup" aria-label="Culoare" style="width:100%;--ink:#FFF">${ACCENTS.map(([c, n]) => `<button data-act="accent" data-v="${c}" role="radio" aria-checked="${th().accent.toUpperCase() === c}" aria-label="${n}"><i style="background:${c}"></i></button>`).join("")}</div></div><button class="btn acc" data-act="finish">Gata</button>`; },
  ][step]() + "</div>";
  if (step === 1) setTimeout(() => { if (S.step === 1) extra < 4 ? setup(1, extra + 1) : setup(2); }, 650);
}

// ---------------------------------------------------------------- actions
const A = {
  back: () => { $("page").hidden = true; $("page").innerHTML = ""; }, close: closeSheet, map: openMap, battery: openBattery, trip: e => openTrip(+e.id),
  month: () => { S.range = 30; S.day = null; if (S.tab === "drumuri") render(); else location.hash = "drumuri"; }, range: e => { S.range = +e.v; S.day = null; render(true); }, day: e => { S.day = S.day === +e.v ? null : +e.v; render(true); },
  conn: () => sheet(S.online ? `<h3>Ecranul e conectat</h3><p>Prin rețeaua OBD-Studio. WiFi-ul ecranului se oprește singur după ce închizi aplicația</p><button class="btn" data-act="close">Gata</button>`
    : `<h3>Vezi datele de la ultimul drum</h3><p>Ca să citești erori sau să schimbi ecranul, mergi lângă mașină, pornește contactul și conectează-te</p><button class="btn" data-act="connect">Conectează</button>`),
  connect: () => { S.online = true; closeSheet(); if (S.queued) { S.queued = false; toast("Conectat. Modificările sunt pe ecran"); } else toast("Conectat la ecran"); render(true); },
  read: () => { if (!S.online) return A.conn(); S.reading = true; render(true); setTimeout(() => { S.reading = false; if (S.tab === "erori") render(true); toast(S.fault ? "Eroarea e încă prezentă" : "Nicio eroare"); }, 1800); },
  clear: () => S.online ? sheet(`<h3>Ștergi ${D.fault.code}?</h3><p>Dacă problema nu e reparată, eroarea apare din nou după câteva drumuri. Testele motorului pornesc de la zero</p><div class="btns"><button class="btn soft" data-act="close">Renunță</button><button class="btn red" data-act="clearYes">Șterge</button></div>`) : A.conn(),
  clearYes: () => { S.fault = false; closeSheet(); render(); toast("Eroarea a fost ștearsă"); },
  slot: (e, b) => { const d = b.closest(".dev[data-k]"), r = $("reel"); if (d) { S.cur = +d.dataset.k; r.scrollLeft = S.cur * (d.offsetWidth + 14); } slotSheet(+e.w); },  // the neighbour page can be tapped too
  mapmode: e => { slotW(+e.w).view = e.v; changed(); slotSheet(+e.w); },
  param: e => { const w = slotW(+e.w), p = Board.param(e.v); w.param = e.v; for (const k of ["min", "max", "dec", "warn", "crit", "low", "unit"]) delete w[k]; if (w.icon) w.icon = p.icon; if (w.label != null) w.label = p.name; closeSheet(); changed(); },
  accent: e => { th().accent = e.v; S.dirty = true; if (S.step === 4) setup(4); else render(true); },
  show: e => { const p = S.layout.pages[+e.k]; if (!p.hidden && S.layout.pages.filter(q => !q.hidden).length === 1) return toast("Rămâne cel puțin o pagină"); p.hidden = !p.hidden; changed(); },
  send: () => { S.dirty = false; S.queued = !S.online; render(true); toast(S.online ? "Ecranul e actualizat" : "Se trimite când te conectezi la ecran"); },
  dash: () => { S.dash = !S.dash; render(true); },
  link: () => sheet(`<h3>Legătura cu mașina</h3><div class="list">${LINKS.map((t, k) => `<button class="row" data-act="linkSet" data-v="${k}"><span>${t}</span>${k === S.link ? i("check") : ""}</button>`).join("")}</div>`),
  linkSet: e => { S.link = +e.v; closeSheet(); render(true); },
  photo: () => sheet(`<h3>Poza mașinii</h3><p>Poza rămâne doar pe telefonul tău</p><label class="btn" for="file">${i("photo")}Alege o poză</label><input id="file" type="file" accept="image/*" style="position:absolute;opacity:0;width:1px;height:1px">${S.photo ? `<button class="btn soft" data-act="photoBack">Pune-o pe cea din catalog</button>` : ""}`),
  photoBack: () => { S.photo = null; closeSheet(); render(true); },
  wifi: () => sheet(`<h3>WiFi</h3><div class="list"><div class="row"><span>Rețea</span><small>OBD-Studio</small></div><div class="row"><span>Parolă</span><small>pe ecran, lângă cod</small></div><div class="row"><span>Se oprește singur</span><small>după 5 minute</small></div></div><button class="btn" data-act="close">Gata</button>`),
  update: () => sheet(`<h3>Versiunea 2.0.0</h3><p>E cea mai nouă. Versiunile noi se descarcă pe telefon și se pun pe placă la următoarea conectare</p><button class="btn" data-act="close">Gata</button>`),
  reset: () => sheet(`<h3>Resetezi placa?</h3><p>Se șterg mașina, paginile și harta învățată. Drumurile salvate pe telefon rămân</p><div class="btns"><button class="btn soft" data-act="close">Renunță</button><button class="btn red" data-act="resetYes">Resetează</button></div>`),
  resetYes: () => { closeSheet(); setup(0); }, setup: () => setup(0),
  step: e => setup(e.v == null ? null : +e.v, 0), finish: () => { S.dirty = false; S.entered = false; setup(null); S.tab = "masina"; location.hash = "masina"; render(); },
  mFault: () => { S.fault = !S.fault; render(true); }, mOff: () => { S.online = !S.online; render(true); },
};
document.addEventListener("click", e => { const b = e.target.closest("[data-act]"); if (b && A[b.dataset.act]) A[b.dataset.act](b.dataset, b); });
$("veil").onclick = closeSheet;
document.addEventListener("keydown", e => {
  if (e.key === "Escape") { if (!$("sheet").hidden) closeSheet(); else if (!$("page").hidden) A.back(); }
  const g = e.target.closest?.("[data-drag]"), d = { ArrowUp: -1, ArrowDown: 1 }[e.key];
  if (g && d) { e.preventDefault(); const k = +g.dataset.drag; moveTo(k, k + d); document.querySelector(`[data-drag="${Math.min(S.layout.pages.length - 1, Math.max(0, k + d))}"]`).focus(); }
});
document.addEventListener("input", e => { if (e.target.id === "bright") { S.bright = +e.target.value; e.target.style.setProperty("--p", (S.bright - 5) / .95 + "%"); $("brightV").textContent = S.bright + "%"; } });
document.addEventListener("change", e => { if (e.target.id !== "file" || !e.target.files[0]) return; const r = new FileReader(); r.onload = () => { S.photo = r.result; closeSheet(); render(true); }; r.readAsDataURL(e.target.files[0]); });

// order of the pages: drag by the handle
function moveTo(from, to) { to = Math.min(S.layout.pages.length - 1, Math.max(0, to)); if (from !== to) { const [p] = S.layout.pages.splice(from, 1); S.layout.pages.splice(to, 0, p); S.cur = to; S.dirty = true; } render(true); }
document.addEventListener("pointerdown", e => {
  const g = e.target.closest("[data-drag]"); if (!g) return;
  const row = g.closest(".pg"), rows = [...$("pages").children], h = row.offsetHeight, from = +g.dataset.drag, y0 = e.clientY; let to = from;
  g.setPointerCapture(e.pointerId); row.classList.add("drag");
  g.onpointermove = m => { const dy = m.clientY - y0; to = Math.min(rows.length - 1, Math.max(0, from + Math.round(dy / h))); rows.forEach((r, k) => r.style.transform = r === row ? `translateY(${dy}px)` : k > from && k <= to ? `translateY(${-h}px)` : k < from && k >= to ? `translateY(${h}px)` : ""); };
  g.onpointerup = g.onpointercancel = () => { g.onpointermove = null; moveTo(from, to); };
});

function route() { const t = location.hash.slice(1); S.tab = V[t] ? t : "masina"; A.back(); render(); }
addEventListener("hashchange", route);
let rz; addEventListener("resize", () => { clearTimeout(rz); rz = setTimeout(() => render(true), 150); });
route();
document.fonts?.ready.then(() => { if (S.tab === "masina") mapView($("mini"), { yaw: 2.42, pitch: .5, mini: true }); });
window.App = { S, A, setup, openTrip, openMap, slotSheet, render, push, backBtn };  // tests and screenshots
}
