// What the setup knows about cars: reading the VIN, models and engines out of the engine list
// (web/engines.js) and the torque curve. No page code in here, so it can be tested on its own.
{
// row of the list: [make, model, y0, y1, name, fuel, cc, kW, turbo, Nm, NmRpm, NmRpmHi, kWRpm, kg, tank]
const MODEL = 1, Y0 = 2, Y1 = 3, NAME = 4, FUEL = 5, CC = 6, KW = 7, TURBO = 8, NM = 9, NMRPM = 10, NMRPMHI = 11, KWRPM = 12, KG = 13, TANK = 14;
const FIRST = 1996;                                              // no OBD-II before
const COMMON = ["Dacia", "Volkswagen", "Opel", "Ford", "Renault", "Skoda", "BMW", "Audi", "Mercedes-Benz", "Fiat", "Peugeot", "Citroen", "Toyota", "Hyundai", "SEAT", "Volvo"];
// makes the list files under another name (sister brands share their engines)
const SAME = { "Mercedes-Benz": ["Mercedes-AMG"], Opel: ["Vauxhall"], Citroen: ["DS"], SEAT: ["Cupra"] };

// ------------------------------------------------------------------ VIN
const WMI = Object.fromEntries(`BMW WBA WBS WBY WBX|Audi WAU WUA TRU WA1|Volkswagen WVW WVG WV1 WV2 WV3|Skoda TMB|SEAT VSS|Dacia UU1|Renault VF1 VF6|Peugeot VF3 VR3|Citroen VF7 VR7|Fiat ZFA|Alfa Romeo ZAR|Lancia ZLA|Ford WF0|Opel W0L W0V VXK|Mercedes-Benz WDB WDD WDC W1K W1N W1V WDF|Kia KNA KNE KND U5Y|Hyundai KMH TMA NLH|Toyota SB1 JTD JTE JTN JTM NMT VNK|Mazda JMZ|Nissan SJN VSK JN1|MINI WMW|Volvo YV1 YV4|Honda JHM SHH|Suzuki TSM JS2 JSA|Porsche WP0 WP1|Smart WME|Subaru JF1|Mitsubishi JMB|Jeep ZAC 1C4|Land Rover SAL|Jaguar SAJ|Chevrolet KL1|Lada XTA|SsangYong KPT|Lexus JTH`
  .split("|").flatMap(l => { const k = l.match(/ [A-Z0-9]{3}(?: [A-Z0-9]{3})*$/)[0]; return k.trim().split(" ").map(w => [w, l.slice(0, -k.length)]); }));
// Type code inside the VIN: characters 7-8 at the VW group, 4-6 at Fiat and Dacia. Only a suggestion
// (one code can stand for two models, like Golf and Jetta).
const CODES = {
  Volkswagen: "Golf:1H 1J 1K 5K AU CD|Polo:6N 9N 6R 6C AW|Passat:3B 3C|Touran:1T 5T|Tiguan:5N AD|Touareg:7L 7P|Sharan:7M 7N|Caddy:2K|Lupo:6X|Fox:5Z|Eos:1F|Phaeton:3D|T-Roc:A1",
  Skoda: "Octavia:1U 1Z 5E NX|Fabia:6Y 5J NJ|Superb:3U 3T 3V|Yeti:5L|Kodiaq:NS|Karoq:NU|Rapid:NH|Felicia:6U",
  SEAT: "Leon:1M 1P 5F|Ibiza:6K 6L 6J|Altea:5P|Alhambra:7M 7N",
  Audi: "A3:8L 8P 8V|A4:8D 8E 8K|A6:4B 4F 4G|A8:4D 4E 4H|TT:8N 8J|A1:8X|Q3:8U|Q5:8R|Q7:4L 4M|A5:8T",
  Fiat: "Punto:188 176|Grande Punto:199|Panda:169|Bravo:198|Stilo:192|Doblo:223 263|Tipo:356",
  Dacia: "Logan:LSD|Logan MCV:KSD|Sandero:BSD|Duster:HSD|Lodgy:JSD",
};
const VW = ["Volkswagen", "Audi", "Skoda", "SEAT"];
function readVin(vin) {
  const v = (vin || "").toUpperCase(), brand = v.length === 17 ? WMI[v.slice(0, 3)] || "" : "";
  const code = VW.includes(brand) ? v.slice(6, 8) : v.slice(3, 6), hit = (CODES[brand] || "").split("|").find(l => l.split(":").pop().split(" ").includes(code));
  // Model year, 10th character. Only the VW group writes it on cars for Europe; S and T can mean
  // the nineties or 2025-26, so they say nothing.
  const y = VW.includes(brand) ? "VWXY123456789ABCDEFGHJKLMNPR".indexOf(v[9]) : -1;
  return { brand, model: hit ? hit.split(":")[0] : "", year: y < 0 ? 0 : 1997 + y };
}

// --------------------------------------------------------------- models
// One name for all generations and trims of a model: "Golf V GTI", "Golf VII" -> "Golf",
// "3 Series (E90)" -> "Seria 3", "E-Klasse T-Modell (S211)", "E 63 AMG" -> "E-Class".
const TRIM = /\s+(-|\d{4}|LCI|(facelift|restyling)|((\d|two|three|four|five)[- ]?doors?)|I|II|III|IV|V|VI|VII|VIII|GTI|GTD|GTE|OPC|ST\d*|RS|R\.S\.|R|R32|R36|RSi|vRS|AMG|T-Modell|Lang|Long|LTD|LWB|SWB|Competition|CSL?|GTS|Black Series|4x4|Renault Sport|Williams|\d\d AMG|\d\d|(AMG )?\d+th Anniversary|(AMG )?F1 Edition|RSi|Twin Top|3P|5P|VXR|GSi|4MATIC\+?|(S )?E Performance)$/i;
function family(make, model) {
  let n = model.normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/\([^)]*\)?/g, " ").replace(/^\?|^\d{4}(?=[A-Z])/g, "").replace(/\s+/g, " ").trim();
  if (n.toLowerCase().startsWith(make.toLowerCase() + " ")) n = n.slice(make.length + 1);
  if (/^type r$|\btype[- ]r$/i.test(n)) n = n.replace(/\s*type[- ]r$/i, "") || n;
  if (make === "Fiat") n = n.replace(/^Abarth |\s*Abarth\b.*$| esseesse$/g, "") || n;
  if (make === "BMW") n = n.replace(/^(\d)[- ]Series( M)?\b/, "Seria $1").replace(/^(X\d) ?M\b/, "$1");
  if (/^Mercedes/.test(make)) {
    n = n.replace(/Klasse/, "Class").replace(/^AMG /, "").replace(/^(CL[AKS]?|SL[CKR]?|GL[ABCEKS]?|EQ[A-Z])[- ]Class/, "$1").replace(/^ML?-Class/, "ML")
      .replace(/^([A-Z]{1,3}) ?\d{2,3}\b( AMG)?/, "$1").replace(/^([ABCEGRSV])(?=$|\s)/, "$1-Class").replace(/^([A-Z]-Class|CL[AKS]?|SLK?|ML|G) (Sport ?Coupe|T-Modell|Lang|DTM|GTR|AMG|All[- ]Terrain|4x4 Squared|Professional|Sport|\d-door|W\d+|Coupe|Class)\b.*$/i, "$1").replace(/ (S|PRO|4MATIC.*)$/i, "");
  }
  for (let b = ""; b !== n;) { b = n; const t = n.replace(TRIM, "").trim(); if (t && (t !== "Type") && !/^\d\d$/.test(b.split(" ").pop() || "") || TRIM.test(n) && /^Dacia$/.test(make)) n = t || n; }
  if (make === "Dacia") n = n.replace(/ \d$/, "");
  return n;
}
const key = s => s.toLowerCase().replace(/[^a-z0-9+]/g, "");
const makesOf = (db, brand) => [brand, ...(SAME[brand] || [])].map(n => db.makes.indexOf(n)).filter(k => k >= 0);
const lately = r => (r[Y1] || 2100) >= FIRST;

// makes with cars new enough to have OBD-II
const brands = db => { const s = new Set(db.rows.filter(lately).map(r => r[0])); return db.makes.filter((_, k) => s.has(k)); };

let cache = {};
// models of a brand: { name, rows }, by name
function models(db, brand) {
  if (cache.db !== db) cache = { db };
  if (cache[brand]) return cache[brand];
  const of = new Set(makesOf(db, brand)), m = new Map();
  for (const r of db.rows) {
    if (!of.has(r[0]) || !lately(r)) continue;
    const n = family(brand, r[MODEL]);
    if (/^(19|20)\d\d$/.test(n) && brand !== "Peugeot") continue;   // a year where the name should be
    const k = key(n), g = m.get(k) || { names: {}, rows: [] };
    g.names[n] = (g.names[n] || 0) + 1; g.rows.push(r); m.set(k, g);
  }
  return cache[brand] = [...m.values()].map(g => ({ name: Object.entries(g.names).sort((a, b) => b[1] - a[1])[0][0], rows: g.rows }))
    .sort((a, b) => a.name.localeCompare(b.name, "ro", { numeric: true }));
}
function years(model) {
  const now = new Date().getFullYear(), s = new Set();
  for (const r of model.rows) for (let y = Math.max(FIRST, r[Y0]); y <= Math.min(now, r[Y1] || now); y++) s.add(y);
  return [...s].sort((a, b) => b - a);
}

// -------------------------------------------------------------- engines
const near = (a, b, share) => !a || !b || Math.abs(a - b) <= share * Math.max(a, b);
// a name that says another displacement than the figures do
const slip = r => { const l = parseFloat((r[NAME].match(/\b(\d[.,]\d)(?=\D|$)/) || [])[1]); return l > 0 && Math.abs(l * 1000 - r[CC]) > 90; };
// how much a row can be trusted to stand for its engine: full figures, and a name that fits them
function worth(r) {
  return (r[NM] ? 8 : 0) + (r[NMRPM] ? 2 : 0) + (r[KWRPM] ? 1 : 0) + (r[KG] ? 2 : 0) + (r[TANK] ? 1 : 0) + (slip(r) ? -12 : 0);
}
// The same engine is listed once per generation, body and source, with slightly different figures.
// Keeps the best row of each and fills its missing weight and tank from the others.
function distinct(rows) {
  const out = [];
  for (const r of rows.slice().sort((a, b) => worth(b) - worth(a))) {
    const t = out.find(o => o[FUEL] === r[FUEL] && (near(o[CC], r[CC], .015) || slip(r)) && Math.abs(o[KW] - r[KW]) <= 1 && near(o[NM], r[NM], .05));
    if (!t) out.push(r.slice());
    else { t[KG] = t[KG] || r[KG]; t[TANK] = t[TANK] || r[TANK]; }
  }
  return out.sort((a, b) => a[KW] - b[KW] || a[CC] - b[CC] || a[NM] - b[NM]);
}
const built = (r, year, slack = 0) => !year || (year >= r[Y0] - slack && year <= (r[Y1] || 2100) + slack);
// o: year, fuel (-1 any), boost (the board measured turbo pressure)
function engines(model, o) {
  const fit = distinct(model.rows.filter(r => built(r, o.year) && (o.fuel < 0 || r[FUEL] === (o.fuel === 1 ? 1 : 0))));
  const blown = o.boost ? fit.filter(r => r[TURBO]) : [];
  return blown.length ? blown : fit;
}
// Engines of the brand (any brand when it is not in the list) that fit the registration
// certificate: P.1 within 25 cm3, P.2 within 3 kW, P.3; closest power first.
function byCertificate(db, car) {
  if (!car.cc || !car.kw) return [];
  const of = makesOf(db, car.brand), k = key(car.model);
  const fit = db.rows.filter(r => (!of.length || of.includes(r[0])) && r[FUEL] === (car.fuel === 1 ? 1 : 0) && r[NM] && built(r, car.year, 1) &&
    Math.abs(r[CC] - car.cc) <= 25 && Math.abs(r[KW] - car.kw) <= 3);
  const off = r => Math.abs(r[KW] - car.kw) * 10 + Math.abs(r[CC] - car.cc) / 5 + (k && !key(family(car.brand, r[MODEL])).includes(k) ? 40 : 0);
  const best = new Map();
  for (const r of fit.sort((a, b) => off(a) - off(b))) { const q = [r[TURBO], Math.round(r[NM] / 10)].join(); if (!best.has(q)) best.set(q, r); }
  return [...best.values()].slice(0, 5);
}
// Horsepower as the maker sells it when the name says so ("1.9L TDI (115 HP)" is 85 kW = 115.6)
const hp = (kw, name) => { const c = Math.round(kw * 1.35962), n = +((name || "").match(/\((\d+) HP/) || [])[1]; return n && Math.abs(n - c) <= 3 ? n : c; };
// "1.9L JTD (80 HP)" -> "1.9 JTD"
const label = n => n.replace(/\s*\([^)]*\bHP\)*\s*/gi, " ").replace(/(\d[.,]\d) ?L\b/g, "$1").replace(/:/g, "").replace(/dCI/g, "dCi").replace(/\s+/g, " ").trim();

// ---------------------------------------------------------------- curve
// Typical peak torque from displacement and power, per kind of engine. Checked against stock figures,
// e.g. Fiat 1.2 8V 102 Nm, VW 1.9 TDI 250 Nm, BMW N47 2.0d 350 Nm, VW 1.4 TSI 200 Nm.
function typicalNm({ cc, kw, fuel, turbo }) {
  if (!cc && !kw) return 0;
  let a, b, wa;                                                  // Nm per cm3, Nm per kW, weight of the cm3 term
  if (fuel === 1) { a = 0.155; b = 2.8; wa = 0.5; }
  else if (turbo) { a = 0.145; b = 2.1; wa = 0.5; }
  else { a = 0.088; b = 1.9; wa = 0.6; }
  if (cc && kw) return Math.round(wa * a * cc + (1 - wa) * b * kw);
  return Math.round(cc ? a * cc : b * kw * (fuel === 1 ? 1.1 : 1.05));
}
const typicalRpm = c => c.fuel === 1 ? 2000 : c.turbo ? 1800 : 3000;
// Torque at a given rpm as a share of the peak. Same maths as the board (include/obd/engine_model.h):
// the maker's figures where known (peak start and end, rated power rpm), the usual shapes otherwise,
// limited by the rated power.
const peakRpm = c => c.rpm || typicalRpm(c);
const peakEnd = c => { const p = peakRpm(c); return c.rpmHi > p ? c.rpmHi : c.turbo ? p + (c.fuel === 1 ? 1000 : 2000) : p; };
function ratedShare(c) {
  if (!c.kwRpm || !c.kw || !c.nm || c.kwRpm <= peakEnd(c)) return 0;
  const k = c.kw * 9549 / c.kwRpm / c.nm;
  return k >= 0.3 && k <= 1 ? k : 0;
}
const redline = c => ratedShare(c) > 0 ? c.kwRpm + (c.fuel === 1 ? 500 : 800) : c.fuel === 1 ? 4500 : 6500;
function rawShape(c, r) {
  const p = peakRpm(c), red = redline(c), end = Math.min(peakEnd(c), red - 300);
  r = Math.max(r, 600);
  if (r < p) {
    if (!c.turbo) { const t = (p - r) / Math.max(1, p - 1000); return Math.max(0.4, 1 - 0.25 * t * t); }
    const t = Math.max(0, (r - 1000) / Math.max(1, p - 1000)); return 0.5 + 0.5 * Math.sin(Math.min(t, 1) * Math.PI / 2);
  }
  if (r <= end) return 1;
  const k = ratedShare(c), n = c.kwRpm;
  if (k > 0) return r <= n ? 1 - (1 - k) * ((r - end) / Math.max(1, n - end)) ** 2 : Math.max(0.3, k * n / r);
  return Math.max(0.35, 1 - (c.turbo ? 0.38 : 0.32) * ((r - end) / Math.max(1, red - end)) ** 2);
}
function shape(c, r) {
  const s = rawShape(c, r);
  return c.kw && c.nm && c.kw * 9549 / peakRpm(c) >= 0.9 * c.nm ? Math.min(s, c.kw * 9549 / (Math.max(r, 1000) * c.nm)) : s;
}

window.Cars = { COMMON, readVin, family, brands, models, years, engines, byCertificate, label, hp, typicalNm, typicalRpm, redline, shape };
}
