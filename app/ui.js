// Helpers shared by the app and the setup: icons, messages, sheets and the taps on [data-act].
{
const $ = id => document.getElementById(id);
const n1 = v => v.toLocaleString("ro-RO", { minimumFractionDigits: 1, maximumFractionDigits: 1 }), n0 = v => Math.round(v).toLocaleString("ro-RO");
const I = {
  masina: "M4 16v-3.6l2-5A2 2 0 0 1 7.9 6h8.2A2 2 0 0 1 18 7.4l2 5V16M4 16h16M4 16v2.5M20 16v2.5M4.6 11.5h14.8M7.5 13.8h.01M16.5 13.8h.01",
  drumuri: "M8 18h7a3 3 0 0 0 0-6H9a3 3 0 0 1 0-6h7M4 18a2 2 0 1 0 4 0a2 2 0 1 0-4 0M16 6a2 2 0 1 0 4 0a2 2 0 1 0-4 0",
  erori: "M12 4l9 15.5H3zM12 10v4M12 16.8h.01", ecran: "M3 6.5h18v11H3zM7 14v-1.5M10.5 14v-3M14 14v-4.5M17.5 14V9.5",
  setari: "M4 7h9M17 7h3M4 17h3M11 17h9M13 7a2 2 0 1 0 4 0a2 2 0 1 0-4 0M7 17a2 2 0 1 0 4 0a2 2 0 1 0-4 0",
  next: "M9 6l6 6-6 6", back: "M15 5l-7 7 7 7", check: "M5 12.5l4.5 4.5L19 7.5", again: "M20 12a8 8 0 1 1-2.5-5.8M20 3.5v4h-4", search: "M4 10.5a6.5 6.5 0 1 0 13 0a6.5 6.5 0 1 0-13 0M15.5 15.5L20 20",
  grip: "M5 9h14M5 15h14", plus: "M12 5v14M5 12h14", trash: "M5 7h14M10 7V4.5h4V7M7 7l1 12.5h8L17 7", photo: "M4 7h3.5L9 5h6l1.5 2H20v12H4zM8.8 12.7a3.2 3.2 0 1 0 6.4 0a3.2 3.2 0 1 0-6.4 0",
};
const i = (k, cls = "") => `<svg class="i ${cls}" viewBox="0 0 24 24" aria-hidden="true"><path d="${I[k]}"/></svg>`;
const ACCENTS = [["#FFAA00", "Chihlimbar"], ["#FF453A", "Roșu"], ["#30D158", "Verde"], ["#32D2E6", "Turcoaz"], ["#F2F2F2", "Alb"]];
function toast(t) { const e = $("toast"); e.textContent = t; e.classList.add("on"); clearTimeout(toast.t); toast.t = setTimeout(() => e.classList.remove("on"), 2600); }

let opener = null;
function sheet(html) { if ($("sheet").hidden) opener = document.activeElement; $("sheet").innerHTML = html; $("sheet").hidden = $("veil").hidden = false; $("sheet").scrollTop = 0; $("sheet").querySelector("button,a,input")?.focus({ preventScroll: true }); }
function closeSheet() { $("sheet").hidden = $("veil").hidden = true; if (opener && opener.isConnected) opener.focus({ preventScroll: true }); }

// a tap on [data-act=name] calls A.name(its data attributes, the element)
const A = { close: closeSheet };
document.addEventListener("click", e => { const b = e.target.closest("[data-act]"); if (b && A[b.dataset.act]) A[b.dataset.act](b.dataset, b); });
$("veil").onclick = closeSheet;
window.UI = { $, i, n0, n1, toast, sheet, closeSheet, ACCENTS, A };
}
