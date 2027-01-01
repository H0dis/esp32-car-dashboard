// Ready-made pages for the board's screen. They live only here: the board gets the finished page
// (layout JSON) and nothing else, so adding one costs it no room.
// needs: the board's firmware that has what the page draws with (shift lights, stopwatch).
{
const W = (type, x, y, w, h, more) => ({ type, x, y, w, h, ...more });
const val = (param, x, y, w, h, font, label, more) => W("value", x, y, w, h, { param, label, font, color: "text", ...more });
const line = (x, y, w, h) => W("box", x, y, w, h);
const rpm = car => ({ param: "rpm", min: 0, max: car.scale, warn: car.red - 1000, crit: car.red - 200, scale: "engine" });
const water = { warn: 105, crit: 115 }, oil = { warn: 120, crit: 135 };

const LIST = [
  { name: "Sprint", group: "Sport", about: "Cronometrul pornește singur când pleci de pe loc", needs: 2.1, page: car => [
    W("lights", 16, 12, 448, 20, { param: "rpm", segments: 15 }),
    W("bar", 16, 40, 448, 12, { ...rpm(car), warn: undefined, label: "", color: "text" }),
    W("status", 16, 66, 220, 22, { param: "sprint", font: 14 }),
    val("sprint", 16, 94, 268, 84, 96, "", { color: "accent", dec: 1 }),
    W("label", 16, 184, 220, 20, { text: "0–100 km/h", font: 16, color: "dim" }),
    val("speed", 300, 62, 164, 70, 48, "Viteză"), val("rpm", 300, 146, 164, 58, 32, "Turație", { unit: "rpm" }),
    line(0, 218, 480, 1),
    val("t_50", 16, 234, 108, 68, 40, "0–50 km/h"), val("t_80_120", 132, 234, 108, 68, 40, "80–120 km/h"), val("t_400", 248, 234, 108, 68, 40, "0–400 m"), val("t_100_best", 364, 234, 108, 68, 40, "Cel mai bun") ] },
  { name: "Timpi", group: "Sport", about: "Toate măsurătorile ultimei porniri, cu accelerația în g", needs: 2.1, page: () => [
    W("status", 16, 14, 260, 24, { param: "sprint", font: 16 }), val("g", 364, 8, 108, 36, 24, "", { style: "inline", dec: 2 }),
    line(0, 54, 480, 1),
    val("t_50", 16, 78, 144, 84, 48, "0–50 km/h"), val("t_100", 172, 78, 144, 84, 48, "0–100 km/h", { color: "accent" }), val("t_100_best", 328, 78, 144, 84, 48, "Cel mai bun 0–100"),
    line(0, 186, 480, 1),
    val("t_80_120", 16, 214, 108, 76, 40, "80–120 km/h"), val("t_100_200", 132, 214, 108, 76, 40, "100–200 km/h"), val("t_400", 248, 214, 108, 76, 40, "0–400 m"), val("g_max", 364, 214, 108, 76, 40, "Accelerație max.", { dec: 2 }) ] },
  { name: "Circuit", group: "Sport", about: "Turația mare, cu temperaturile lângă ea", page: car => [
    W("arc", 12, 14, 292, 292, { ...rpm(car), label: "rpm", font: 48, color: "accent" }),
    val("speed", 324, 16, 148, 74, 48, "Viteză"), line(324, 106, 140, 1),
    val("coolant", 324, 120, 148, 54, 32, "Apă", water), val("oil_est", 324, 186, 148, 54, 32, "Ulei", oil),
    car.turbo ? val("boost", 324, 252, 148, 54, 32, "Turbo", { dec: 2 }) : val("intake_temp", 324, 252, 148, 54, 32, "Aer admisie") ] },
  { name: "Putere", group: "Sport", about: "Cai putere și cuplu, cu graficul ultimului minut", page: car => [
    val("power", 16, 12, 220, 82, 48, "Putere", { color: "accent" }), val("torque_nm", 256, 12, 208, 82, 48, "Cuplu"),
    W("chart", 12, 108, 456, 124, { param: "power", min: 0, max: car.hpScale, seconds: 60, label: "Putere, ultimul minut", color: "accent" }),
    val("rpm", 16, 248, 144, 60, 32, "Turație", { unit: "rpm" }), val("load", 172, 248, 144, 60, 32, "Sarcină"), val("speed", 328, 248, 144, 60, 32, "Viteză") ] },
  { name: "Turbo", group: "Sport", about: "Presiunea turbinei și aerul de la intrare", only: car => car.turbo, page: car => [
    W("arc", 12, 14, 292, 292, { param: "boost", min: -1, max: 2, dec: 2, label: "bar", font: 48, color: "accent", warn: 1.6, crit: 1.9 }),
    val("rpm", 324, 16, 148, 62, 32, "Turație", { unit: "rpm" }), line(324, 92, 140, 1), val("intake_temp", 324, 106, 148, 56, 32, "Aer admisie", { warn: 60 }),
    val("maf", 324, 178, 148, 56, 32, "Debit aer"), val("load", 324, 250, 148, 56, 32, "Sarcină") ] },
  { name: "Viteză", group: "Drum", about: "Viteza cu cifre mari, turația și consumul sub ea", page: () => [
    val("speed", 0, 14, 480, 190, 96, "", { style: "big", color: "accent" }), line(0, 218, 480, 1),
    val("rpm", 16, 238, 144, 66, 32, "Turație", { unit: "rpm" }), val("consumption", 172, 238, 144, 66, 32, "Consum", { dec: 1 }), val("coolant", 328, 238, 144, 66, 32, "Apă", water) ] },
  { name: "Drum lung", group: "Drum", about: "Consumul, rezervorul și vremea de afară", page: () => [
    val("consumption", 16, 20, 268, 84, 48, "Consum L/100 km", { unit: "", dec: 1, color: "accent" }), val("speed", 300, 20, 172, 84, 48, "Viteză"),
    W("chart", 12, 128, 456, 92, { param: "consumption", min: 0, max: 20, seconds: 300, label: "Ultimele 5 minute", color: "accent" }),
    W("bar", 16, 232, 292, 40, { param: "fuel_level", min: 0, max: 100, label: "Rezervor", color: "text", low: 12 }), val("ambient", 328, 236, 144, 66, 32, "Exterior") ] },
  { name: "Noapte", group: "Drum", about: "Doar viteza, stinsă, ca să nu te deranjeze lumina", page: () => [
    val("speed", 0, 60, 480, 160, 96, "", { style: "big", color: "dim", unit: "" }), W("label", 0, 208, 480, 30, { text: "km/h", font: 24, color: "dim", align: "center" }) ] },
  { name: "Încălzire", group: "Motor", about: "Cât mai are uleiul până poți accelera tare", page: car => [
    val("oil_est", 16, 12, 220, 82, 48, "Ulei", { ...oil, color: "accent" }), val("coolant", 256, 12, 208, 82, 48, "Apă", water),
    W("bar", 16, 104, 448, 40, { param: "oil_est", min: 0, max: 80, label: "Ulei, până la 80 °C", color: "accent" }),
    W("bar", 16, 158, 448, 40, { param: "coolant", min: 0, max: 90, label: "Apă, până la 90 °C", color: "text" }), line(0, 214, 480, 1),
    val("rpm", 16, 234, 144, 66, 32, "Turație", { unit: "rpm" }), val("ambient", 172, 234, 144, 66, 32, "Exterior"), val("battery", 328, 234, 144, 66, 32, "Baterie", { dec: 1, low: 11.8 }) ] },
  { name: "Amestec", group: "Motor", about: "Cum își corectează motorul benzina. Bun când cauți o defecțiune", only: car => car.fuel !== 1, page: () => [
    val("stft1", 16, 14, 220, 82, 48, "Corecție acum", { color: "accent", dec: 1 }), val("ltft1", 256, 14, 208, 82, 48, "Corecție învățată", { dec: 1 }),
    W("chart", 12, 108, 456, 108, { param: "stft1", min: -25, max: 25, seconds: 60, label: "Ultimul minut", color: "accent" }),
    val("lambda", 16, 234, 108, 68, 32, "Lambda", { dec: 2 }), val("maf", 132, 234, 108, 68, 32, "Debit aer"), val("map", 248, 234, 108, 68, 32, "Admisie"), val("timing", 364, 234, 108, 68, 32, "Avans") ] },
  { name: "Baterie", group: "Motor", about: "Tensiunea pe ultimele 5 minute, ca să vezi dacă încarcă", page: () => [
    val("battery", 16, 12, 268, 90, 48, "Baterie", { dec: 2, color: "accent", low: 11.8 }), val("ecu_volt", 300, 12, 172, 90, 48, "La calculator", { dec: 1 }),
    W("chart", 12, 116, 456, 190, { param: "battery", min: 11, max: 15, seconds: 300, label: "Ultimele 5 minute", color: "accent" }) ] },
];

const SCALES = [4000, 4800, 6000, 8000, 9600];      // as rpmScale() in src/ui/layout.cpp
// fig: the car as the board keeps it (kw, nm, fuel 0/1/2, turbo, rpm figures)
function forCar(fig) {
  const red = window.Cars.redline(fig), hp = fig.kw ? fig.kw * 1.36 : (fig.nm || 150) * .7;
  return { fuel: fig.fuel || 0, turbo: !!fig.turbo, red, scale: SCALES.find(s => s >= red) || 12000, hpScale: Math.ceil(hp * 1.1 / 50) * 50 };
}
// the pages this car can use; the JSON drops what is undefined
const list = fig => { const c = forCar(fig); return LIST.filter(t => !t.only || t.only(c)).map(t => ({ name: t.name, group: t.group, about: t.about, needs: t.needs || 0, page: JSON.parse(JSON.stringify({ name: t.name, widgets: t.page(c) })) })); };
window.Templates = { list, scale: fig => forCar(fig).scale };
}
