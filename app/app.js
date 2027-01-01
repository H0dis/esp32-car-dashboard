// Codriver on the phone. Everything is drawn here; the board only gives numbers and takes changes,
// over Bluetooth (link.js, data.js). Without a link the app shows what the last one brought.
{
const { $, i, n0, n1, toast, sheet, closeSheet, ACCENTS, A } = window.UI, Data = window.Data, Link = window.Link, keep = Data.keep, esc = Board.esc;
const TABS = [["masina", "Mașina"], ["drumuri", "Drumuri"], ["erori", "Erori"], ["ecran", "Ecran"], ["setari", "Setări"]];
const LINKS = ["Automat", "Cablu CAN", "Cablu K-line", "Adaptor Bluetooth"];

let D = null, car = null, last = null;                            // filled by use()
let joining = "", problem = "";                                  // what the link is doing now, why it did not work
const S = {
  tab: "masina", fault: false, reading: false, sending: false, range: 7, day: null, layout: null,
  cur: 0, dirty: false, bright: 80, link: 0, dash: true, photo: keep.get("photo", null), entered: false,
};
const th = () => S.layout.theme;

// ---------------------------------------------------------------- helpers
const clock = d => String(d.getHours()).padStart(2, "0") + ":" + String(d.getMinutes()).padStart(2, "0");
const endOf = t => { const [h, m] = t.time.split(":").map(Number), e = h * 60 + m + t.min; return String(Math.floor(e / 60) % 24).padStart(2, "0") + ":" + String(e % 60).padStart(2, "0"); };
const dayName = t => t.day == null ? "Fără dată" : t.day === 0 ? "Azi" : t.day === 1 ? "Ieri" : t.date.toLocaleDateString("ro-RO", t.day < 7 ? { weekday: "long" } : { day: "numeric", month: "short" }).replace(/^./, c => c.toUpperCase());
const when = t => t.day == null ? "Fără dată" : `${dayName(t)}, ${t.time}`;
// the moment the data was read from the board, said like a drive's day
const read = () => { const d = new Date(D.at), m = x => new Date(x.getFullYear(), x.getMonth(), x.getDate()); return `${dayName({ date: d, day: Math.max(0, Math.round((m(new Date()) - m(d)) / 864e5)) })}, ${clock(d)}`; };
const sum = list => { const add = f => list.reduce((a, t) => a + f(t), 0), fed = list.filter(t => t.l != null), km = fed.reduce((a, t) => a + t.km, 0); return { km: add(t => t.km), min: add(t => t.min), l: km ? fed.reduce((a, t) => a + t.litres, 0) / km * 100 : null }; };
const hm = m => m < 60 ? m + " min" : Math.floor(m / 60) + " h " + String(m % 60).padStart(2, "0") + " min";
const dot = l => l.filter(Boolean).join(" · ");
const per100 = l => l == null ? "" : `${n1(l)} L/100 km`;
const drives = n => n === 1 ? "un drum" : `${n} ${n % 100 === 0 && n || n % 100 > 19 ? "de " : ""}drumuri`;
const google = c => `https://www.google.com/search?q=${encodeURIComponent([car.make, car.code || car.name, car.engine, c].filter(Boolean).join(" "))}`;
const title = () => [car.make, car.name].filter(Boolean).join(" ") || "Mașina ta";
const pill = () => `<button class="pill${D.mode === "board" ? "" : " off"}" data-act="conn"><i></i>${D.mode === "board" ? "Conectată" : joining ? "Mă conectez" : D.mode === "saved" ? read() : "Exemplu"}</button>`;
const screenCar = () => ({ ...car, nm: car.nm || 150, link: D.info.protocol });
const locked = () => D.mode === "saved" && (needLink(), true);   // without a link nothing can be changed on the board
// how the battery is, from the voltage at rest and the lowest one while cranking
function battery() {
  const lo = D.cranks.length ? Math.min(...D.cranks.slice(-3)) : null, rest = D.running ? null : D.volts;
  if (lo != null && lo < 9.6) return "Slabă";
  if (rest != null && rest < 12.1) return "Descărcată";
  return lo != null || rest != null ? "Bună" : D.volts != null ? `${n1(D.volts)}<small>V</small>` : "–";
}

// ------------------------------------------------------------------ views
const V = {
  masina() {
    const live = D.codes.live.length, m = sum(D.trips.filter(t => t.day != null && t.day < 30)), avg = m.l ?? sum(D.trips).l;
    const range = D.fuel != null && car.tank && avg && car.fuel !== "GPL" ? D.fuel / 100 * car.tank / avg * 100 : null, top = Math.max(0, ...car.map.nm.flat().map(v => v || 0));
    const own = S.photo ? ` style="background-image:linear-gradient(rgba(11,11,13,.78),rgba(11,11,13,.25) 55%,rgba(11,11,13,.7)),url(${S.photo})"` : "";
    return `<header class="night home ${S.photo ? "own" : car.photo ? "lit" : "bare low"}"${own}>
      <div class="top"><span><b>${esc(title())}</b><br><small>${esc(dot([car.code, car.engine, car.hp && car.hp + " CP"]))}</small></span>${pill()}</div>
      <h1>${live > 1 ? `${live} erori<br>la motor` : live ? "O eroare<br>la motor" : D.codes.read ? "Totul<br>e în regulă" : last ? `${n1(last.km)} km<br>la ultimul drum` : "Ecranul<br>e pregătit"}</h1>
      <p>${!last ? "Primul drum apare aici după ce oprești motorul" : last.day == null ? `Ultimul drum, ${hm(last.min)}` : `Ultimul drum ${dayName(last).toLowerCase()}, până la ${endOf(last)}`}</p>
      ${S.photo ? "" : car.photo ? `<div class="shade"></div><img class="car${S.entered ? "" : " in"}" src="${car.photo}" alt="${esc(title())}">` : `<button class="btn ghost" data-act="photo">${i("photo")}Pune poza mașinii</button>`}</header>
    <div class="body">${D.other ? `<div class="card"><b style="font-weight:600">Ecranul e în altă mașină</b><span class="s" style="font-size:14px">Cifrele de acum sunt pentru ${esc(title())}. Alege mașina în care e pus ca să fie corecte</span><button class="btn soft" data-act="change">Alege mașina</button></div>` : ""}<div class="two">
      ${range != null ? `<div class="card"><small>Autonomie</small><span class="fig">${n0(range / 10) * 10}<small>km</small></span><span class="meter"><i style="width:${D.fuel}%"></i></span></div>`
        : D.fuel != null ? `<div class="card"><small>${car.fuel === "Diesel" ? "Motorină" : "Benzină"}</small><span class="fig">${n0(D.fuel)}<small>%</small></span><span class="meter"><i style="width:${D.fuel}%"></i></span></div>`
        : `<div class="card"><small>Consum mediu</small><span class="fig">${avg == null ? "–" : `${n1(avg)}<small>L/100</small>`}</span><small>${D.trips.length ? "ultimele 30 de zile" : "după primul drum"}</small></div>`}
      <button class="card" data-act="battery"><small>Baterie</small><span class="fig">${battery()}</span><small>${D.volts == null ? "cu contactul pornit" : D.running ? "cu motorul pornit" : `${n1(D.volts)} V`}</small></button>
      <a class="card" href="#erori"><small>Erori motor</small><span class="fig"${live ? ` style="color:var(--bad)"` : ""}>${D.codes.read ? live : "–"}</span><small>${live === 1 ? D.codes.live[0].code : live ? "vezi care sunt" : D.codes.read ? "nimic de reparat" : "necitite"}</small></a>
      ${last ? `<button class="card" data-act="trip" data-id="${last.id}"><small>Ultimul drum</small><span class="fig">${n1(last.km)}<small>km</small></span><small>${dot([last.min + " min", last.l != null && `${n1(last.l)} L/100`])}</small></button>` : `<a class="card" href="#drumuri"><small>Drumuri</small><span class="fig">0</span><small>niciunul încă</small></a>`}</div>
      ${car.map.known ? `<button class="mapcard" data-act="map"><canvas id="mini"></canvas><span>Harta motorului<small>Maximum ${top} Nm</small></span>${i("next")}</button>` : `<div class="card row" style="flex-direction:row"><span>Harta motorului<small>Ecranul o învață din primele drumuri</small></span></div>`}
      ${m.km ? `<button class="card row" style="flex-direction:row" data-act="month"><span><small>Ultimele 30 de zile</small>${dot([n0(m.km) + " km", per100(m.l)])}</span>${i("next")}</button>` : ""}
    </div>`;
  },

  drumuri() {
    const days = [...Array(S.range)].map((_, k) => S.range - 1 - k), on = d => sum(D.trips.filter(t => t.day === d)).km, max = Math.max(1, ...days.map(on));
    const list = D.trips.filter(t => S.day == null ? t.day == null || t.day < S.range : t.day === S.day), dated = list.filter(t => t.day != null), s = sum(dated);
    const label = d => { const x = new Date(); x.setDate(x.getDate() - d); return x; };
    return `<header class="night low"><div class="top"><b>Drumuri</b><div class="seg">${[[7, "7 zile"], [30, "30 de zile"]].map(([v, t]) => `<button data-act="range" data-v="${v}" aria-pressed="${S.range === v}">${t}</button>`).join("")}</div></div>
      <div class="big sum">${n0(s.km)} km</div><p class="s">${dated.length ? dot([`${hm(s.min)} la volan`, per100(s.l)]) : list.length ? "Drumurile fără dată nu intră în total" : S.day == null ? `Niciun drum în ultimele ${S.range === 7 ? "7 zile" : "30 de zile"}` : "Niciun drum în ziua asta"}</p>
      <div class="bars${S.range > 7 ? " many" : ""}">${days.map(d => { const km = on(d); return `<button data-act="day" data-v="${d}" aria-pressed="${S.day === d}" aria-label="${label(d).toLocaleDateString("ro-RO", { weekday: "long", day: "numeric", month: "long" })}, ${n0(km)} km"><i style="height:${Math.max(2, km / max * 100)}%"></i>${S.range > 7 ? "" : label(d).toLocaleDateString("ro-RO", { weekday: "narrow" })}</button>`; }).join("")}</div></header>
    <div class="body"><div class="list">${list.map(t => `<button class="row trip" data-act="trip" data-id="${t.id}" style="min-height:66px"><span>${when(t)}<small>${dot([hm(t.min), per100(t.l)])}</small></span><span class="fig">${n1(t.km)}<small>km</small></span>${i("next")}</button>`).join("") || `<p class="s" style="padding:18px 0">${!D.trips.length ? "Primul drum apare aici după ce oprești motorul" : S.day != null ? "Alege altă zi din grafic" : S.range === 7 ? "Drumurile mai vechi sunt la 30 de zile" : "Drumurile apar aici după ce oprești motorul"}</p>`}</div></div>`;
  },

  erori() {
    const { live, old } = D.codes, n = live.length;
    const card = (c, on) => `<div class="card"><div class="top"><span class="code">${esc(c.code)}</span><small>${on ? c.since && "Din " + c.since : c.gone}</small></div><b style="font-weight:600">${esc(c.title)}</b>${c.note ? `<span class="s" style="font-size:14px">${esc(c.note)}</span>` : ""}
      ${on && c.frame.length ? `<div class="frame"><small>Când a apărut</small>${c.frame.map(([a, b]) => `<span><span class="s">${a}</span>${b}</span>`).join("")}</div>` : ""}
      <div class="btns"><a class="btn soft" target="_blank" rel="noopener" href="${google(c.code)}">${i("search")}Caută pe Google</a>${on && n === 1 ? `<button class="btn soft" data-act="clear">${i("trash")}Șterge</button>` : ""}</div></div>`;
    return `<header class="night ${n ? "alarm" : D.codes.read ? "good" : "low"}"><div class="top"><b>Erori motor</b><span class="tag">Pro</span></div>
      <div class="zero">${S.reading || !D.codes.read ? "" : `<span class="fig">${n}</span>`}<span class="big">${S.reading ? "Citesc" : !D.codes.read ? "necitite" : n === 1 ? "eroare" : "erori"}</span></div>
      <p class="s" style="font-size:14px;margin-bottom:18px">${S.reading ? "Durează câteva secunde" : D.mode === "sample" && last ? `Citite ${dayName(last).toLowerCase()}, ${last.time}` : D.mode === "saved" ? `Date din ${read().toLowerCase()}` : D.codes.read ? "Citite din calculatorul motorului" : "Pune contactul și citește-le"}</p>
      <button class="btn w" data-act="read"${S.reading ? " disabled" : ""}>${i("again", S.reading ? "spin" : "")}${D.codes.read ? "Citește din nou" : "Citește erorile"}</button></header>
    <div class="body">${live.map(c => card(c, true)).join("")}${n > 1 ? `<button class="btn soft" data-act="clear">${i("trash")}Șterge toate erorile</button>` : ""}
      ${D.tests ? `<details class="list"><summary class="row"><span>Testele motorului<small>${D.tests.length} din ${D.tests.length} terminate, gata de verificarea noxelor</small></span>${i("next")}</summary><div class="tests" style="border:0">${D.tests.map(t => `<span>${i("check")}${t}</span>`).join("")}</div></details>` : ""}
      ${old.length ? `<h2>Istoric</h2>${old.map(c => card(c)).join("")}` : n || D.tests || !D.codes.read ? "" : `<div class="card"><small>Istoric</small><span>Nicio eroare de când e ecranul în mașină</span></div>`}</div>`;
  },

  ecran() {
    const w = Math.min(330, $("phone").clientWidth - 72);
    return `<header class="night low" style="--w:${w}px;--k:${w / 480}"><div class="top"><b>Ecranul din mașină</b>${pill()}</div>
      <div class="reel" id="reel" tabindex="0" aria-label="Paginile ecranului">${S.layout.pages.map((p, k) => `<div class="dev${p.hidden ? " off" : ""}" data-k="${k}"><div>${Board.page(p, th(), screenCar(), true)}</div></div>`).join("")}</div>
      <div class="under"><span id="cap"></span><small>${D.mode === "saved" ? "Așa arată acum" : "Atinge o valoare ca s-o schimbi"}</small></div></header>
    <div class="body"><h2 style="padding-top:0">Culoare</h2><div class="sw" role="radiogroup" aria-label="Culoare">${ACCENTS.map(([c, n]) => `<button data-act="accent" data-v="${c}" role="radio" aria-checked="${th().accent.toUpperCase() === c}" aria-label="${n}"><i style="background:${c}"></i></button>`).join("")}</div>
      <h2>Pagini</h2><div class="list" id="pages">${S.layout.pages.map((p, k) => `<div class="row pg" data-k="${k}"><button class="grip" data-drag="${k}" aria-label="Mută ${esc(p.name)}, cu săgețile sus și jos">${i("grip")}</button><span>${esc(p.name)}</span>${p.hidden ? `<button class="bin" data-act="drop" data-k="${k}" aria-label="Scoate ${esc(p.name)}">${i("trash")}</button>` : ""}<button class="tog" role="switch" aria-checked="${!p.hidden}" data-act="show" data-k="${k}" aria-label="${esc(p.name)}"></button></div>`).join("")}<button class="row" data-act="gallery">${i("plus")}<span>Adaugă o pagină</span>${i("next")}</button></div>
      ${S.dirty ? `<button class="btn acc send" data-act="send"${S.sending ? " disabled" : ""}>${S.sending ? "Trimit" : "Trimite pe ecran"}</button>` : ""}</div>`;
  },

  setari() {
    const go = (act, t, v, sub = "") => `<button class="row" data-act="${act}"><span>${t}${sub && `<small>${sub}</small>`}</span><small>${v}</small>${i("next")}</button>`;
    const tog = (act, t, on, sub = "") => `<div class="row"><span>${t}${sub && `<small>${sub}</small>`}</span><button class="tog" role="switch" aria-checked="${on}" aria-label="${t}" data-act="${act}"></button></div>`;
    const say = (t, v, sub = "") => `<div class="row"><span>${t}${sub && `<small>${sub}</small>`}</span><small>${esc(v)}</small></div>`;
    const pic = S.photo || car.photo, away = D.mode === "saved";
    return `<header class="night low"><div class="top"><b>Setări</b>${pill()}</div>
      <div class="mine" style="margin-top:18px">${pic ? `<img src="${pic}" alt="">` : ""}<span><b style="font:600 24px/1.1 'Barlow Condensed',sans-serif">${esc(title())}</b><br><small>${esc(dot([car.engine, car.year, car.nm && car.nm + " Nm"]))}</small></span></div></header>
    <div class="body"><h2 style="padding-top:0">Mașina</h2><div class="list">${go("photo", "Poza mașinii", S.photo ? "A ta" : car.photo ? "Din catalog" : "Adaugă")}${away ? "" : go("change", "Schimbă mașina", "")}</div>
      ${away ? "" : `<h2>Ecranul</h2><div class="list"><div class="row" style="display:block;padding-top:14px"><label for="bright" style="display:flex;justify-content:space-between">Luminozitate<small id="brightV">${S.bright}%</small></label><input id="bright" type="range" min="5" max="100" value="${S.bright}" style="--p:${(S.bright - 5) / .95}%"></div>
        ${S.night == null ? "" : tog("night", "Lumină mai slabă noaptea", S.night, "De la apus până la răsărit")}${S.night ? `<div class="row" style="display:block;padding-top:14px"><label for="nightB" style="display:flex;justify-content:space-between">Luminozitate noaptea<small id="nightBV">${S.nightLevel}%</small></label><input id="nightB" type="range" min="1" max="100" value="${S.nightLevel}" style="--p:${(S.nightLevel - 1) / .99}%"></div>` : ""}
        ${tog("dash", "Viteza ca pe bord", S.dash, "Ecranul arată cât arată și bordul")}${go("link", "Legătura cu mașina", LINKS[S.link])}</div>`}
      <h2>Despre ecran</h2><div class="list">${D.mode === "board" ? say("Ecranul", D.info.name || "") : go("join", "Conectează", "", away ? `Date din ${read().toLowerCase()}` : "Acum vezi o mașină de exemplu")}${say("Versiune", D.info.fw || "–")}${away ? "" : go("reset", "Resetare", "")}</div>
      ${D.mode === "sample" ? `<h2>Pentru prezentare</h2><div class="list">${tog("mFault", "Arată o eroare la motor", S.fault)}</div>` : ""}</div>`;
  },
};
// no data yet: the first opening, or a link being made
const iPhone = /iPhone|iPad/.test(navigator.userAgent);
const waiting = () => {
  const page = (h, p, rest) => `<header class="night low blank"><img class="mark" src="codriver.svg" alt="Codriver"><h1>${h}</h1><p>${p}</p>${rest}</header>`;
  if (joining) return page(joining, joining === PERMIT ? "Ecranul te întreabă o singură dată pentru telefonul ăsta" : "Stai lângă ecran", i("again", "spin"));
  const sample = `<button class="btn ghost" data-act="sample">Vezi un exemplu</button>`;
  if (!Link.has() && !iPhone) return page("Fără<br>Bluetooth", "Deschide pagina în Chrome, pe telefon", sample);
  return page("Conectează<br>ecranul", problem || "Pornește ecranul din mașină și stai lângă el", `<button class="btn w" data-act="join">${problem ? "Încearcă din nou" : "Conectează"}</button>${sample}`);
};

function render(keep) {
  const y = $("view").scrollTop, x = $("reel") ? $("reel").scrollLeft : null;
  if (!D) { $("view").innerHTML = waiting(); $("tabs").hidden = true; return; }
  $("tabs").hidden = false;
  $("view").innerHTML = V[S.tab]();
  $("view").scrollTop = keep ? y : 0;
  $("tabs").innerHTML = TABS.map(([k, t]) => `<a href="#${k}"${k === S.tab ? ` aria-current="page"` : ""}${k === "erori" && D.codes.live.length ? ` data-n="${D.codes.live.length}"` : ""}>${i(k)}${t}</a>`).join("");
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
  const m = car.map, NX = m.x.length, NY = m.y.length, c = cv.getContext("2d"), top = Math.max(car.nm, ...m.nm.flat().map(v => v || 0), 50) * 1.05;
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
    <p class="s" style="font-size:14px;margin-top:8px">Cât trage motorul tău la fiecare turație, învățat din mers. ${car.map.known < 100 ? `${car.map.known} din 110 puncte până acum` : "Rotește cu degetul"}</p><canvas id="big"></canvas>
    <div class="read"><span class="fig" id="mapNm"></span><span id="mapAt" style="padding-bottom:4px"></span></div></div>`);
  let sel = null;                                                 // opens on the strongest point known
  car.map.nm.forEach((r, b) => r.forEach((v, a) => { if (v != null && (!sel || v > car.map.nm[sel[1]][sel[0]])) sel = [a, b]; }));
  mapView($("big"), { yaw: 2.42, pitch: .5, sel });
}
function openTrip(id) {
  const t = D.trips[id], N = t.speed.length, fact = (a, v, u) => v == null ? "" : `<div class="card"><small>${a}</small><span class="fig">${v}<small>${u}</small></span></div>`;
  push(`<div class="night low"><div class="top">${backBtn}<b>${when(t)}</b><span style="width:32px"></span></div>
    <div class="big sum">${n1(t.km)} km</div><p class="s" id="scrub" style="font-size:14px">${dot([t.time && `${t.time} – ${endOf(t)}`, hm(t.min)])}</p>${N > 2 ? `<svg class="speed" id="speed" role="img" aria-label="Viteza pe parcursul drumului"></svg>` : `<div style="height:24px"></div>`}</div>
    <div class="body"><div class="facts">${fact("Consum", t.l == null ? null : n1(t.l), "L/100 km")}${fact(car.fuel === "Diesel" ? "Motorină" : car.fuel, t.litres == null ? null : n1(t.litres), "L")}${fact("Viteza medie", n0(t.km / t.min * 60), "km/h")}${fact("Viteza maximă", t.top, "km/h")}${fact("La ralanti", t.idle, "min")}${fact("Apă, maximum", t.water, "°C")}</div></div>`);
  if (N <= 2) return;
  const sv = $("speed"), text = $("scrub").textContent, most = Math.max(...t.speed, 10), end = N - 1;
  const draw = at => {
    const W = sv.clientWidth, H = sv.clientHeight, y = v => H - 26 - v / most * (H - 52), x = k => k / end * W;
    const d = t.speed.map((v, k) => `${x(k).toFixed(1)},${y(v).toFixed(1)}`).join("L"), k = at ?? t.speed.indexOf(Math.max(...t.speed));
    sv.innerHTML = `<defs><linearGradient id="sg" x1="0" y1="0" x2="0" y2="1"><stop stop-color="var(--acc)" stop-opacity=".38"/><stop offset="1" stop-color="var(--acc)" stop-opacity="0"/></linearGradient></defs>
      <path d="M0,${H}L${d}L${W},${H}Z" fill="url(#sg)"/><path d="M${d}" fill="none" stroke="var(--acc)" stroke-width="2.5" stroke-linejoin="round"/>
      <circle cx="${x(k)}" cy="${y(t.speed[k])}" r="5" fill="#fff"/><text x="${Math.min(W - 44, Math.max(44, x(k)))}" y="${Math.max(14, y(t.speed[k]) - 12)}" text-anchor="middle" fill="#fff" font-size="14" font-weight="500">${n0(t.speed[k])} km/h</text>`;
  };
  draw();
  const move = e => { const r = sv.getBoundingClientRect(), k = Math.min(end, Math.max(0, Math.round((e.clientX - r.left) / r.width * end))); draw(k); $("scrub").textContent = `Minutul ${Math.round(k / end * t.min)} din ${t.min}`; };
  sv.onpointerdown = move; sv.onpointermove = e => { if (e.buttons || e.pointerType === "mouse") move(e); }; sv.onpointerleave = () => { draw(); $("scrub").textContent = text; };
}
function openBattery() {
  const c = D.cranks, lo = Math.min(...c), from = Math.min(9, Math.floor(lo)), to = Math.max(11, ...c), state = battery();
  const fact = (a, v) => `<div class="card"><small>${a}</small><span class="fig">${n1(v)}<small>V</small></span></div>`;
  push(`<div class="night ${/^(Slabă|Descărcată)/.test(state) ? "alarm" : state === "Bună" ? "good" : "low"}"><div class="top">${backBtn}<b>Baterie</b><span style="width:32px"></span></div><div class="big sum">${state}</div><p class="s" style="font-size:14px">${D.volts == null ? "Tensiunea apare cu contactul pornit" : `${n1(D.volts)} V cu motorul ${D.running ? "pornit" : "oprit"}`}</p>
    ${c.length ? `<div class="bars">${c.map((v, k) => `<button disabled aria-label="${n1(v)} V"><i style="height:${Math.max(3, (v - from) / (to - from) * 100)}%;${k === c.length - 1 ? "background:var(--acc)" : ""}"></i></button>`).join("")}</div>
    <p class="s" style="margin-top:12px">${c.length === 1 ? "Tensiunea la ultima pornire" : `Tensiunea la ultimele ${c.length} porniri`}</p>` : ""}</div>
    <div class="body">${c.length ? `<div class="facts">${fact("La ultima pornire", c[c.length - 1])}${fact("Cea mai mică", lo)}</div><p class="s" style="padding:4px;font-size:14px">Sub 9,6 V la pornire, bateria e aproape de final</p>` : `<p class="s" style="padding:4px;font-size:14px">Cu motorul oprit, o baterie bună are peste 12,4 V. Sub 12,1 V e descărcată</p>`}</div>`);
}

// The soot in the filter is read only where the board knows how to ask this car for it.
const soot = () => D.mode === "sample" || (D.info.extra || []).includes("dpf_soot");
// Ready-made pages (templates.js), and the board's own ones that were taken out.
const MAX_PAGES = 12, FW = () => parseFloat(D.info.fw) || 0;
const full = () => S.layout.pages.filter(p => !p.hidden).length >= MAX_PAGES && (toast(`Ecranul ține cel mult ${MAX_PAGES} pagini`), true);
const gallery = () => {
  const own = window.DEFAULT_LAYOUT.pages.filter(p => car.fuel === "Diesel" && soot() || !p.widgets.some(w => /^dpf/.test(w.param || ""))).filter(p => !S.layout.pages.some(q => q.name === p.name))
    .map(p => ({ name: p.name, group: "De la început", about: "Pagină cu care a venit ecranul", needs: 0, page: { ...JSON.parse(JSON.stringify(p)), hidden: false } }));
  return window.Templates.list(car.fig || {}).concat(own);
};
function openGallery() {
  const all = gallery(), w = Math.min(420, $("phone").clientWidth - 48), on = t => S.layout.pages.some(p => p.name === t.name);
  push(`<div class="night low"><div class="top">${backBtn}<b>Adaugă o pagină</b><span style="width:32px"></span></div></div>
    <div class="body" style="--w:${w}px;--k:${w / 480}">${[...new Set(all.map(t => t.group))].map(g => `<h2>${g}</h2>${all.filter(t => t.group === g).map(t => `<div class="tpl"><div class="dev"><div>${Board.page(t.page, th(), screenCar())}</div></div>
      <div class="row"><span>${esc(t.name)}<small>${t.needs > FW() ? "Apare după ce actualizezi ecranul" : esc(t.about)}</small></span>${t.needs > FW() ? "" : on(t) ? `<small class="has">${i("check")}În listă</small>` : `<button class="btn soft" data-act="add" data-v="${esc(t.name)}">Adaugă</button>`}</div></div>`).join("")}`).join("")}</div>`);
}

// ----------------------------------------------------------------- sheets
const slotW = k => S.layout.pages[S.cur].widgets[k];
function slotSheet(k) {
  const w = slotW(k);
  if (w.type === "enginemap") return sheet(`<h3>Harta motorului</h3><div class="seg onlight">${[["grid", "Tabel"], ["surface", "3D"]].map(([v, t]) => `<button data-act="mapmode" data-w="${k}" data-v="${v}" aria-pressed="${(w.view || "grid") === v}">${t}</button>`).join("")}</div><button class="btn" data-act="close">Gata</button>`);
  const groups = [...new Set(Object.values(Board.params).map(p => p[6]))].filter(g => (car.fuel === "Diesel" || g !== "Filtru particule") && (FW() >= 2.1 || g !== "Cronometru"));
  sheet(`<h3>Ce arată aici</h3>${groups.map(g => `<h2 style="padding-top:2px">${g}</h2><div class="pick">${Object.entries(Board.params).filter(([id, p]) => p[6] === g && (id !== "dpf_soot" || soot())).map(([id, p]) => `<button data-act="param" data-w="${k}" data-v="${id}" aria-pressed="${w.param === id}">${Board.icon(p[5], "currentColor", 24)}${esc(Board.param(id, car.fig).name)}</button>`).join("")}</div>`).join("")}`);
}
const changed = () => { S.dirty = true; render(true); };

// ------------------------------------------------------------ first start
// The setup itself is app/setup.js; with the sample data it runs on sample answers. The QR code with
// the address of the app is on the board's display, never in the app.
const toHome = () => { S.dirty = S.entered = false; S.tab = "masina"; location.hash = "masina"; };
const chooseCar = () => window.Setup.open(D && D.mode === "sample" ? { io: D.io(S), change: true, done: carSet, leave: () => {} } : { io: Data.io, change: true, done: afterSetup, leave: () => {} });
const afterSetup = () => { D = null; toHome(); join(false); };
function carSet(c, l) {                                                   // sample only
  Object.assign(car, { make: c.brand, name: c.model, code: "", engine: Cars.label(c.engine || ""), hp: Cars.hp(c.kw, c.engine), nm: c.nm, year: c.year, fuel: ["Benzină", "Diesel", "GPL"][c.fuel], tank: c.tank || car.tank });
  if (l) S.layout = l;
  toHome(); render();
}
// a change for the board: says so when it does not get there
async function send(what, undo) {
  if (D.mode === "sample") return true;
  if (locked()) { if (undo) undo(); render(true); return false; }
  try { await what(Data.board); return true; } catch { if (undo) undo(); render(true); toast("N-a ajuns la ecran. Stai lângă el și încearcă din nou"); return false; }
}

// ---------------------------------------------------------------- actions
Object.assign(A, {
  back: () => { $("page").hidden = true; $("page").innerHTML = ""; }, map: openMap, battery: openBattery, trip: e => openTrip(+e.id),
  month: () => { S.range = 30; S.day = null; if (S.tab === "drumuri") render(); else location.hash = "drumuri"; }, range: e => { S.range = +e.v; S.day = null; render(true); }, day: e => { S.day = S.day === +e.v ? null : +e.v; render(true); },
  conn: () => D.mode === "board" ? sheet(`<h3>Ecranul e conectat</h3><p>Prin Bluetooth, la ${esc(D.info.name || "ecran")}</p><button class="btn" data-act="close">Gata</button>`) : join(true),
  join: () => { closeSheet(); join(true); }, reload: () => location.reload(), sample: () => { use(Data.sample()); render(); },
  read: async () => {
    if (S.reading || locked()) return;
    S.reading = true; render(true);
    let text = "";
    try {
      if (D.mode === "board") { D.codes = await Data.board.read(); D.at = Date.now(); } else await new Promise(r => setTimeout(r, 1800));
      const n = D.codes.live.length; text = n > 1 ? `${n} erori` : n ? "O eroare" : "Nicio eroare";
    } catch (e) { text = e.status === 503 ? "Mașina nu răspunde. Pune contactul" : "Citirea nu a mers. Încearcă din nou"; }
    S.reading = false; if (S.tab === "erori") render(true); else render(true); toast(text);
  },
  clear: () => locked() || sheet(`<h3>${D.codes.live.length > 1 ? "Ștergi toate erorile?" : `Ștergi ${D.codes.live[0].code}?`}</h3><p>Oprește motorul și lasă contactul pus. Dacă problema nu e reparată, eroarea apare din nou după câteva drumuri. Testele motorului pornesc de la zero</p><div class="btns"><button class="btn soft" data-act="close">Renunță</button><button class="btn red" data-act="clearYes">Șterge</button></div>`),
  clearYes: async () => {
    closeSheet();
    if (D.mode !== "board") { S.fault = false; D.codes = D.codesWith(false); render(); return toast("Eroarea a fost ștearsă"); }
    S.reading = true; render();
    let text = "Erorile au fost șterse";
    try { D.codes = await Data.board.clear(); if (D.codes.live.length) text = "Șterse, dar unele au apărut din nou"; }
    catch (e) { text = e.status === 503 ? "Mașina nu răspunde. Pune contactul" : e.status === 409 ? "Neșterse. Oprește motorul și lasă contactul pus" : "Ștergerea nu a mers. Încearcă din nou"; }
    S.reading = false; render(); toast(text);
  },
  slot: (e, b) => { if (locked()) return; const d = b.closest(".dev[data-k]"), r = $("reel"); if (d) { S.cur = +d.dataset.k; r.scrollLeft = S.cur * (d.offsetWidth + 14); } slotSheet(+e.w); },  // the neighbour page can be tapped too
  mapmode: e => { slotW(+e.w).view = e.v; changed(); slotSheet(+e.w); },
  param: e => { const w = slotW(+e.w), p = Board.param(e.v, car.fig); w.param = e.v; for (const k of ["min", "max", "dec", "warn", "crit", "low", "unit", "scale"]) delete w[k]; if (w.icon) w.icon = p.icon; if (w.label != null) w.label = p.name; closeSheet(); changed(); },
  accent: e => { if (locked()) return; th().accent = e.v; S.dirty = true; render(true); },
  show: e => { if (locked()) return; const p = S.layout.pages[+e.k]; if (!p.hidden && S.layout.pages.filter(q => !q.hidden).length === 1) return toast("Rămâne cel puțin o pagină"); if (p.hidden && full()) return; p.hidden = !p.hidden; changed(); },
  gallery: openGallery,
  add: e => {
    if (locked()) return;
    const t = gallery().find(x => x.name === e.v);
    if (!t || S.layout.pages.some(p => p.name === t.name)) return;
    if (full()) return;
    const k = S.layout.pages.push(t.page) - 1; S.dirty = true;
    A.back(); render(true); const r = $("reel"); r.scrollLeft = k * (r.children[0].offsetWidth + 14);   // its scroll sets S.cur
    toast(`${t.name} e în listă. Trimite pe ecran când ești gata`);
  },
  drop: e => { if (locked()) return; const p = S.layout.pages[+e.k]; sheet(`<h3>Scoți pagina ${esc(p.name)}?</h3><p>O poți pune la loc din „Adaugă o pagină”, dar fără schimbările făcute de tine</p><div class="btns"><button class="btn soft" data-act="close">Renunță</button><button class="btn red" data-act="dropYes" data-k="${e.k}">Scoate</button></div>`); },
  dropYes: e => { closeSheet(); S.layout.pages.splice(+e.k, 1); S.cur = Math.min(S.cur, S.layout.pages.length - 1); changed(); },
  send: async () => {
    if (S.sending || locked()) return;
    const sent = JSON.stringify(S.layout);
    S.sending = D.mode === "board"; render(true);
    const ok = await send(b => b.layout(JSON.parse(sent)));
    S.sending = false;
    if (ok) S.dirty = JSON.stringify(S.layout) !== sent;                   // changed again while it was on its way
    render(true); if (ok) toast("Ecranul e actualizat");
  },
  night: () => { S.night = !S.night; render(true); send(b => b.set({ nightDim: S.night }), () => { S.night = !S.night; }); },
  dash: () => { S.dash = !S.dash; render(true); send(b => b.set({ speedFactor: S.dash ? 1.04 : 1 }), () => { S.dash = !S.dash; }); },
  link: () => sheet(`<h3>Legătura cu mașina</h3><div class="list">${LINKS.map((t, k) => `<button class="row" data-act="linkSet" data-v="${k}"><span>${t}</span>${k === S.link ? i("check") : ""}</button>`).join("")}</div>`),
  linkSet: e => { const was = S.link; S.link = +e.v; closeSheet(); render(true); if (was !== S.link) send(b => b.set({ connMode: S.link }), () => { S.link = was; }); },
  photo: () => sheet(`<h3>Poza mașinii</h3><p>Poza rămâne doar pe telefonul tău</p><label class="btn" for="file">${i("photo")}Alege o poză</label><input id="file" type="file" accept="image/*" style="position:absolute;opacity:0;width:1px;height:1px">${S.photo ? `<button class="btn soft" data-act="photoBack">${car.photo ? "Pune-o pe cea din catalog" : "Scoate poza"}</button>` : ""}`),
  photoBack: () => { S.photo = null; keep.drop("photo"); closeSheet(); render(true); },
  reset: () => sheet(`<h3>Resetezi ecranul?</h3><p>Se șterg mașina, paginile și harta învățată. ${D.mode === "board" ? "Drumurile de pe ecran se șterg și ele" : "Drumurile salvate pe telefon rămân"}</p><div class="btns"><button class="btn soft" data-act="close">Renunță</button><button class="btn red" data-act="resetYes">Resetează</button></div>`),
  resetYes: async () => {
    closeSheet();
    if (D.mode !== "board") return chooseCar();
    if (await send(b => b.reset())) { Link.drop(); D = null; keep.drop("got"); toHome(); render(); toast("Ecranul repornește. Conectează-te din nou"); }
  },
  change: () => locked() || chooseCar(),
  mFault: () => { S.fault = !S.fault; D.codes = D.codesWith(S.fault); render(true); },
});
document.addEventListener("keydown", e => {
  if (e.key === "Escape") { if (!$("sheet").hidden) closeSheet(); else if (!$("page").hidden) A.back(); }
  const g = e.target.closest?.("[data-drag]"), d = { ArrowUp: -1, ArrowDown: 1 }[e.key];
  if (g && d) { e.preventDefault(); const k = +g.dataset.drag; moveTo(k, k + d); document.querySelector(`[data-drag="${Math.min(S.layout.pages.length - 1, Math.max(0, k + d))}"]`).focus(); }
});
const SLIDERS = { bright: ["bright", "brightness"], nightB: ["nightLevel", "nightLevel"] };   // id: its place in S, its name on the board
document.addEventListener("input", e => { const t = e.target, q = SLIDERS[t.id]; if (q) { S[q[0]] = +t.value; t.style.setProperty("--p", (t.value - t.min) / (t.max - t.min) * 100 + "%"); $(t.id + "V").textContent = t.value + "%"; } });
// the finger is off the slider: only now the board writes it down
document.addEventListener("change", e => { const q = SLIDERS[e.target.id]; if (q) send(b => b.set({ [q[1]]: S[q[0]] })); });
// the driver's own picture stays on this phone, made small enough to be kept
document.addEventListener("change", async e => {
  if (e.target.id !== "file" || !e.target.files[0]) return;
  const im = new Image(), url = URL.createObjectURL(e.target.files[0]);
  try {
    im.src = url; await im.decode();
    const k = Math.min(1, 1100 / Math.max(im.naturalWidth, im.naturalHeight)), c = document.createElement("canvas");
    c.width = Math.round(im.naturalWidth * k); c.height = Math.round(im.naturalHeight * k);
    c.getContext("2d").drawImage(im, 0, 0, c.width, c.height);
    S.photo = c.toDataURL("image/jpeg", .82);
    if (!keep.set("photo", S.photo)) toast("Telefonul nu mai are loc s-o păstreze");
    closeSheet(); render(true);
  } catch { toast("Poza nu se poate deschide"); }
  URL.revokeObjectURL(url);
});

// order of the pages: drag by the handle
function moveTo(from, to) { if (locked()) return render(true); to = Math.min(S.layout.pages.length - 1, Math.max(0, to)); if (from !== to) { const [p] = S.layout.pages.splice(from, 1); S.layout.pages.splice(to, 0, p); S.cur = to; S.dirty = true; } render(true); }
document.addEventListener("pointerdown", e => {
  const g = e.target.closest("[data-drag]"); if (!g) return;
  const row = g.closest(".pg"), rows = [...$("pages").querySelectorAll(".pg")], h = row.offsetHeight, from = +g.dataset.drag, y0 = e.clientY; let to = from;
  g.setPointerCapture(e.pointerId); row.classList.add("drag");
  g.onpointermove = m => { const dy = m.clientY - y0; to = Math.min(rows.length - 1, Math.max(0, from + Math.round(dy / h))); rows.forEach((r, k) => r.style.transform = r === row ? `translateY(${dy}px)` : k > from && k <= to ? `translateY(${-h}px)` : k < from && k >= to ? `translateY(${h}px)` : ""); };
  g.onpointerup = g.onpointercancel = () => { g.onpointermove = null; moveTo(from, to); };
});

// ------------------------------------------------------------------ start
function use(d) {
  if (D && (D.mode === "sample") !== (d.mode === "sample")) S.dirty = false;   // changes tried on the example stay there
  D = d; car = d.car; last = d.trips[0];
  if (!S.dirty || !S.layout) { S.layout = JSON.parse(JSON.stringify(d.layout || window.DEFAULT_LAYOUT)); S.dirty = false; S.cur = Math.min(S.cur, S.layout.pages.length - 1); }
  if (d.mode === "sample") S.layout.pages.forEach(p => { if (p.widgets.some(w => /^dpf/.test(w.param || ""))) p.hidden = true; });  // petrol
  else if (window.Setup) window.Setup.sample({ ...car.fig });            // the pages show figures this car can have
  Object.assign(S, { bright: d.set.bright, night: d.set.night, nightLevel: d.set.nightLevel, dash: d.set.dash, link: d.set.link });
}
const PERMIT = "Apasă Permite<br>pe ecran", NOT_LET_IN = "Telefonul n-a fost acceptat. Deschide pe ecran Meniu, apoi Aplicația de pe telefon, și încearcă din nou";
const pills = () => document.querySelectorAll(".pill").forEach(p => { p.outerHTML = pill(); });
const step = t => { joining = t; if (!D) render(); else pills(); };
const needLink = () => sheet(Link.has() ? `<h3>Conectează ecranul</h3><p>Schimbările se fac lângă mașină, cu ecranul pornit</p><button class="btn acc" data-act="join">Conectează</button>` : noLink());
// Safari has no Bluetooth of its own: the free beacio extension gives it one, in a normal tab only
const noLink = () => !iPhone ? `<h3>Fără Bluetooth</h3><p>Deschide pagina în Chrome, pe telefon</p><button class="btn" data-act="close">Gata</button>`
  : navigator.standalone ? `<h3>Deschide în Safari</h3><p>Conectarea merge dintr-o filă de Safari, nu de la iconița de pe ecranul principal</p><button class="btn" data-act="close">Gata</button>`
  : `<h3>Pornește beacio</h3><p>Safari ajunge la ecran prin extensia gratuită beacio. După ce o instalezi, pornește-o din meniul paginii, la Extensii, apoi reîncarcă pagina</p><a class="btn acc" href="https://apps.apple.com/app/id6761301368" target="_blank" rel="noopener">Vezi în App Store</a><button class="btn" data-act="reload">Reîncarcă pagina</button>`;

// Links to the board and reads everything. pick: the driver tapped, so the phone may show its list;
// otherwise only a board already known is tried, and nothing is said when it is not around.
async function join(pick) {
  if (joining) return;
  if (!Link.has()) return pick && sheet(noLink());
  problem = "";
  if (pick || Link.known()) step("Mă<br>conectez");
  try {
    if (!await Link.join(pick)) return step("");
    if (!$("setup").hidden) return step("");                               // the setup goes on by itself
    step("Citesc<br>ecranul");
    const d = await Data.loadBoard();
    joining = ""; closeSheet();
    if (d.setup) return window.Setup.open({ io: Data.io, done: afterSetup });
    use(d); render(true);
  } catch (e) {
    joining = "";
    const said = e.name === "NotFoundError" ? "" : e.status === 403 ? NOT_LET_IN : e.status === 410 ? "Telefonul ține minte o versiune veche a ecranului. Repornește telefonul și încearcă din nou" : e.status === 401 ? "Ecranul nu mai știe telefonul ăsta. Apasă Conectează și apoi Permite pe ecran" : "Ecranul nu răspunde. Vezi dacă e pornit și stai lângă el";
    if (!$("sheet").hidden && $("sheet").querySelector(".spin")) closeSheet();
    problem = said;
    if (D) { pills(); if (said && pick) e.status === 403 ? sheet(`<h3>Nu te-a lăsat ecranul</h3><p>${said}</p><button class="btn" data-act="close">Gata</button>`) : toast(said); } else if ($("setup").hidden) render();
  }
}
Link.on.step = () => { step(PERMIT); if (D) sheet(`<h3>Apasă Permite pe ecran</h3><p>Ecranul te întreabă o singură dată pentru telefonul ăsta</p><p style="text-align:center">${i("again", "spin")}</p>`); };
// the link dropped: show what is known, and try once more by itself
Link.on.lost = () => {
  if (D && D.mode === "board") { const g = Data.saved(); if (g) use(g); render(true); if ($("setup").hidden) toast("Legătura cu ecranul s-a închis"); }
  setTimeout(back, 1500);
};
const back = () => { if (document.visibilityState === "visible" && Link.known() && !Link.isOpen() && (!D || D.mode !== "sample")) join(false); };
document.addEventListener("visibilitychange", back);

// The phone's Back button closes what is open on top (a sheet, a step of the setup, a page) instead of
// leaving the app: while anything is open, one extra entry stands in the history for it to take.
const LAYERS = ["sheet", "setup", "page"], anyOpen = () => LAYERS.some(k => !$(k).hidden), extra = () => !!(history.state && history.state.over);
let leaving = false;
function even() {
  if (leaving) return;
  if (anyOpen() && !extra()) history.pushState({ over: 1 }, "");
  else if (!anyOpen() && extra()) { leaving = true; history.back(); }
}
addEventListener("popstate", () => {
  if (leaving) leaving = false;
  else if (anyOpen() && !extra()) {
    if (!$("sheet").hidden) closeSheet();
    else if (!$("setup").hidden) { if (!window.Setup.back()) return; }     // at its first step the next Back leaves the app
    else A.back();
  }
  even();
});
for (const k of LAYERS) new MutationObserver(even).observe($(k), { attributes: true, attributeFilter: ["hidden"], childList: k === "setup" });
even();

function route() { const t = location.hash.slice(1); S.tab = V[t] ? t : "masina"; A.back(); render(); }
addEventListener("hashchange", route);
let rz; addEventListener("resize", () => { clearTimeout(rz); rz = setTimeout(() => { if ($("setup").hidden) render(true); }, 150); });
route();
document.fonts?.ready.then(() => { if (D && S.tab === "masina") mapView($("mini"), { yaw: 2.42, pitch: .5, mini: true }); });
window.App = { S, A, V, use, join, openTrip, openMap, slotSheet, render, push, backBtn, data: () => D };  // tests and screenshots
{ const g = Data.saved(); if (g) { use(g); render(); } }
join(false);
}
