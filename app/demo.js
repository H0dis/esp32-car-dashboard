// Sample data, in the shape app/data.js gives.
{
const MAP_X = [0, 2, 4, 6, 9, 13, 18, 25, 35, 50, 70], MAP_Y = [700, 1000, 1300, 1700, 2100, 2600, 3200, 3900, 4700, 5600];
const FULL = [150, 178, 202, 224, 240, 248, 250, 247, 238, 222];  // 325i, full load, Nm
const nm = MAP_Y.map((rpm, j) => MAP_X.map((x, i) => {
  if ((j === 0 && i > 6) || (j === 1 && i > 8) || (j > 7 && i < 1) || (j === 9 && i > 2 && i < 6)) return null;  // not driven there yet
  const t = 1 - Math.exp(-Math.pow(x / (4.5 + rpm / 330), 1.35));
  return Math.round(FULL[j] * Math.min(1, t * 1.02));
}));

// days ago, start, km, minutes, top speed, L/100 km, minutes at idle, highest water temperature
const TRIPS = [
  [0, "08:12", 18.4, 29, 92, 8.9, 4, 92], [1, "17:40", 11.2, 22, 74, 10.4, 5, 93], [1, "08:05", 11.4, 24, 71, 10.1, 6, 91],
  [2, "19:20", 6.1, 14, 62, 11.8, 3, 88], [3, "07:55", 41, 41, 131, 7.8, 2, 94], [3, "16:30", 40.6, 44, 127, 7.9, 3, 95],
  [4, "18:05", 9.8, 24, 68, 11.2, 7, 91], [6, "11:10", 23.5, 31, 98, 8.6, 3, 92], [8, "08:10", 11.3, 23, 72, 10.3, 5, 92],
  [9, "17:45", 11.2, 26, 70, 10.9, 8, 93], [10, "09:30", 64.2, 58, 134, 7.6, 3, 95], [10, "18:40", 63.8, 61, 129, 7.7, 4, 95],
  [13, "08:08", 11.4, 22, 75, 10.2, 5, 91], [15, "20:15", 8.7, 17, 81, 10.6, 2, 89], [17, "10:20", 96.4, 74, 136, 7.4, 3, 96],
  [18, "15:05", 97.1, 81, 132, 7.5, 6, 95], [21, "08:11", 11.3, 25, 69, 10.7, 7, 92], [24, "17:35", 14.9, 33, 77, 10.8, 9, 94],
  [27, "12:00", 28.3, 35, 101, 8.4, 3, 93],
];
// speed over the trip, 90 points: stops and pulls shaped so that the mean and the top match the figures above
function profile(seed, km, min, top) {
  let s = seed * 7919 + 13;
  const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647, u = [];
  let v = 0, goal = 0, left = 0;
  for (let i = 0; i < 90; i++) {
    if (left-- <= 0) { goal = rnd() < .24 ? 0 : .35 + .65 * rnd(); left = 2 + Math.floor(rnd() * (goal ? 9 : 2)); }
    v += (goal - v) * .5;
    const w = v * (1 + .07 * (rnd() - .5));
    u.push(i > 86 ? w * (89 - i) / 3 : w);
  }
  const m = Math.max(...u), mean = km / min * 60 / top;
  let a = .1, b = 6;
  for (let k = 0; k < 30; k++) { const p = (a + b) / 2; if (u.reduce((t, x) => t + (x / m) ** p, 0) / 90 > mean) a = p; else b = p; }
  return u.map(x => top * (x / m) ** a);
}
const row = (y0, y1, name, fuel, cc, kw, turbo, nm, a, b, p, kg) => [0, "3 Series", y0, y1, name, fuel, cc, kw, turbo, nm, a, b, p, kg, 61];
const SAMPLE = { makes: ["BMW"], rows: [
  row(2005, 2011, "318i", 0, 1995, 105, 0, 190, 4250, 0, 6000, 1430), row(2005, 2011, "320i", 0, 1995, 125, 0, 210, 4250, 0, 6700, 1430), row(2005, 2011, "325i", 0, 2497, 160, 0, 250, 2750, 4250, 6500, 1530),
  row(2007, 2011, "325i", 0, 2996, 160, 0, 270, 2400, 0, 6100, 1630), row(2005, 2011, "330i", 0, 2996, 200, 0, 320, 2750, 3000, 6700, 1590), row(2006, 2011, "335i", 0, 2979, 225, 1, 400, 1300, 5000, 5800, 1650),
  row(2005, 2011, "320d", 1, 1995, 130, 1, 350, 1750, 2750, 4000, 1495), row(2005, 2011, "330d", 1, 2993, 170, 1, 500, 1750, 3000, 4000, 1650),
] };
const now = new Date(), shift = now.getHours() < 9 ? 1 : 0;
const FAULT = { code: "P0171", title: "Amestec prea sărac, bancul 1", note: "Motorul primește mai mult aer decât benzină. Caută întâi un furtun de vacuum fisurat sau supapa de aerisire a carterului", since: "",
  frame: [["Turație", "2.180 rpm"], ["Viteză", "64 km/h"], ["Apă", "91 °C"], ["Sarcină", "38 %"]] };
const OLD = [
  { code: "P0171", title: "Amestec prea sărac, bancul 1", note: "Des întâlnit la motorul N52: furtun de vacuum fisurat sau supapa de aerisire a carterului", gone: "Ștearsă 12 nov" },
  { code: "P0012", title: "Ax came admisie, calare întârziată", note: "Verifică electrovalva VANOS și nivelul uleiului", gone: "Ștearsă 3 sep" },
];
const DEMO = window.DEMO = {
  mode: "sample", at: Date.now(), info: { fw: "2.1.0", name: "Codriver" }, layout: null, set: { bright: 80, dash: true, link: 0, night: true, nightLevel: 25 }, running: false,
  car: { make: "BMW", name: "Seria 3 Coupé", code: "E92", engine: "325i", hp: 218, nm: 250, nmAt: "2.750", year: 2007, fuel: "Benzină", tank: 61, photo: "e92.webp", map: { x: MAP_X, y: MAP_Y, nm, known: nm.flat().filter(v => v != null).length } },
  fuel: 66, volts: 12.6,
  cranks: [10.6, 10.8, 10.5, 10.5, 10.4, 10.8, 10.6, 10.5, 10.3, 10.5, 10.7, 10.6, 10.5, 10.4],
  trips: TRIPS.map((t, i) => {
    const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() - t[0] - shift);
    return { id: i, day: t[0] + shift, date: d, time: t[1], km: t[2], min: t[3], top: t[4], l: t[5], litres: t[2] * t[5] / 100, idle: t[6], water: t[7], speed: profile(i + 1, t[2], t[3], t[4]) };
  }),
  tests: ["Rateuri la aprindere", "Sistem de combustibil", "Componente", "Catalizator", "Vapori de benzină", "Aer secundar", "Sonde lambda", "Încălzire sonde lambda"],
  // the sample codes, with or without one the car still has
  codesWith: live => ({ read: true, live: live ? [FAULT] : [], old: OLD.filter(c => !live || c.code !== FAULT.code) }),
  // the board's answers for the setup: a petrol BMW on the plug, and a few engines of one model
  io(S) {
    const wait = (ms, v) => new Promise(r => setTimeout(() => r(v), ms)), t0 = Date.now(), on = () => Date.now() - t0 > 2500;
    return {
      car: () => wait(200, { configured: false, vin: on() ? "WBA00000000000000" : "", ecuFuel: on() ? 0 : -1, mapPeak: 0 }), info: () => wait(100, { state: Date.now() - t0 > 900 ? "connected" : "connecting" }),
      layout: () => wait(50, JSON.parse(JSON.stringify(S.layout))), engines: () => wait(300, SAMPLE), saveCar: () => wait(700), saveLayout: () => wait(200), photo: () => "e92.webp",
    };
  },
};
DEMO.codes = DEMO.codesWith(false);
}
