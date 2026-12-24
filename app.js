/* Scheune (intern: wandbuch) – Boulder auf der eigenen Wand. Lokal (IndexedDB) mit optionaler Crew-Synchronisation, kein Login. */
'use strict';
{
// ---------- Konstanten ----------
const GRADES = {
  warmup:  { label: 'Warm-Up', pts: 1 },
  solid:   { label: 'Solid',   pts: 3 },
  project: { label: 'Project', pts: 10 },
};
const HOLD = {
  start: { label: 'Start', color: '#2fd05a' },
  hand:  { label: 'Griff', color: '#ffffff' },
  foot:  { label: 'Tritt', color: '#b45cff' },
  top:   { label: 'Top',   color: '#ff3b3b' },
};
const RULES = ['Feet follow hands', 'Nur lila Tritte', 'Kein Kickboard', 'Tritte frei', 'Sitzstart'];
const COLORS = ['#ff8a5c', '#f2a65a', '#ffd166', '#c7e36b', '#8fd36b', '#7fd6c2', '#7cc4ff', '#9db4ff', '#b49bff', '#e8a3ff', '#ff8fb8', '#ff6b6b', '#d9d6cf', '#8a8f9c'];
// Boulder-Motive für Avatare: 24er Raster, Linien, minimalistisch
// Motive: Strichmännchen-Szenen (viewBox 48×48, Farben fest im SVG; Hintergrund = Farbe der Person)
const AVATAR_ICONS = {
  dyno: ["Dyno", "<ellipse cx=\"37\" cy=\"9\" rx=\"4.5\" ry=\"3\" transform=\"rotate(-10 37 9)\" fill=\"#ff7a3d\" stroke=\"#1b1b1f\" stroke-width=\"1.5\" stroke-linejoin=\"round\"/><ellipse cx=\"9\" cy=\"40\" rx=\"3.5\" ry=\"2.4\" transform=\"rotate(0 9 40)\" fill=\"#fff\" stroke=\"#1b1b1f\" stroke-width=\"1.5\" stroke-linejoin=\"round\"/><g stroke=\"#fff\" stroke-width=\"1.6\" stroke-linecap=\"round\" opacity=\".75\"><path d=\"M6 30 L12 25\"/><path d=\"M9 34 L15 29\"/><path d=\"M12 38 L17 34\"/></g><g fill=\"none\" stroke=\"#1b1b1f\" stroke-width=\"2.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M28 20.5 L21 29\"/><path d=\"M28 20.5 L32.5 23.5 L36 25.5\"/><path d=\"M28 20.5 L32 15.5 L35.5 11.5\"/><path d=\"M21 29 L15.5 29.5 L11 35\"/><path d=\"M21 29 L19 35 L15 40\"/></g><circle cx=\"30.5\" cy=\"16.5\" r=\"3.3\" fill=\"#1b1b1f\"/>"],
  heelhook: ["Heel Hook", "<ellipse cx=\"16\" cy=\"7.5\" rx=\"5\" ry=\"2.6\" transform=\"rotate(0 16 7.5)\" fill=\"#ffd166\" stroke=\"#1b1b1f\" stroke-width=\"1.5\" stroke-linejoin=\"round\"/><ellipse cx=\"35\" cy=\"19\" rx=\"4\" ry=\"3\" transform=\"rotate(15 35 19)\" fill=\"#ff8fb8\" stroke=\"#1b1b1f\" stroke-width=\"1.5\" stroke-linejoin=\"round\"/><g fill=\"none\" stroke=\"#1b1b1f\" stroke-width=\"2.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M17 21.5 L18.5 31\"/><path d=\"M17 21.5 L12 15.5 L13.5 9.5\"/><path d=\"M17 21.5 L22 15.5 L18.5 9.5\"/><path d=\"M18.5 31 L16 36 L19.5 41.5\"/><path d=\"M18.5 31 L27 24.5 L33.5 16.8\"/></g><circle cx=\"16.5\" cy=\"17.5\" r=\"3.3\" fill=\"#1b1b1f\"/>"],
  toehook: ["Toe Hook", "<ellipse cx=\"14\" cy=\"9\" rx=\"5\" ry=\"2.6\" transform=\"rotate(0 14 9)\" fill=\"#ffd166\" stroke=\"#1b1b1f\" stroke-width=\"1.5\" stroke-linejoin=\"round\"/><ellipse cx=\"38\" cy=\"19.5\" rx=\"4\" ry=\"2.6\" transform=\"rotate(8 38 19.5)\" fill=\"#7cc4ff\" stroke=\"#1b1b1f\" stroke-width=\"1.5\" stroke-linejoin=\"round\"/><g fill=\"none\" stroke=\"#1b1b1f\" stroke-width=\"2.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M15 21.5 L19 31\"/><path d=\"M15 21.5 L10 15.5 L11.5 9.5\"/><path d=\"M15 21.5 L20 15.5 L16.5 9.5\"/><path d=\"M19 31 L17 37 L20 42.5\"/><path d=\"M19 31 L27 28.5 L35 26.5\"/></g><circle cx=\"14.5\" cy=\"17.5\" r=\"3.3\" fill=\"#1b1b1f\"/><path d=\"M35 26.5L37.6 22.4\" stroke=\"#1b1b1f\" stroke-width=\"2.8\" stroke-linecap=\"round\"/><g stroke=\"#1b1b1f\" stroke-width=\"1.6\" stroke-linecap=\"round\" opacity=\".75\"><path d=\"M40 25 L43 27\"/><path d=\"M41 22.5 L44.5 23\"/></g>"],
  mantle: ["Mantle", "<g stroke=\"#fff\" stroke-width=\"1.6\" stroke-linecap=\"round\" opacity=\".75\"><path d=\"M22 5 L22 8\"/><path d=\"M17 6 L18.5 9\"/><path d=\"M27 6 L25.5 9\"/></g><g fill=\"none\" stroke=\"#1b1b1f\" stroke-width=\"2.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M22 16.5 L24 27\"/><path d=\"M22 16.5 L18 21 L16.5 25.5\"/><path d=\"M22 16.5 L26.5 21 L27.5 25.5\"/><path d=\"M24 27 L21 33.5 L22.5 40\"/><path d=\"M24 27 L31 19.5 L35 25.5\"/></g><circle cx=\"22\" cy=\"12.5\" r=\"3.3\" fill=\"#1b1b1f\"/><path d=\"M2 27C10 25 38 25 46 27V46H2Z\" fill=\"#8a8f9c\" stroke=\"#1b1b1f\" stroke-width=\"1.5\" stroke-linejoin=\"round\"/><path d=\"M8 34l6 2M30 38l7-2M18 42l5-1\" stroke=\"#1b1b1f\" stroke-width=\"1.2\" opacity=\".5\"/>"],
  climb: ["Klettern", "<ellipse cx=\"14\" cy=\"12\" rx=\"3\" ry=\"2.2\" transform=\"rotate(0 14 12)\" fill=\"#fff\" stroke=\"#1b1b1f\" stroke-width=\"1.5\" stroke-linejoin=\"round\"/><ellipse cx=\"32\" cy=\"8\" rx=\"3\" ry=\"2.2\" transform=\"rotate(0 32 8)\" fill=\"#fff\" stroke=\"#1b1b1f\" stroke-width=\"1.5\" stroke-linejoin=\"round\"/><ellipse cx=\"17\" cy=\"39\" rx=\"2.6\" ry=\"1.8\" transform=\"rotate(0 17 39)\" fill=\"#9b6bff\" stroke=\"#1b1b1f\" stroke-width=\"1.5\" stroke-linejoin=\"round\"/><ellipse cx=\"31\" cy=\"35\" rx=\"2.6\" ry=\"1.8\" transform=\"rotate(0 31 35)\" fill=\"#9b6bff\" stroke=\"#1b1b1f\" stroke-width=\"1.5\" stroke-linejoin=\"round\"/><g fill=\"none\" stroke=\"#1b1b1f\" stroke-width=\"2.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M24 19.8 L24 30\"/><path d=\"M24 19.8 L17.5 18 L14 13\"/><path d=\"M24 19.8 L29.5 14.5 L32 9\"/><path d=\"M24 30 L17 31.5 L17 37.5\"/><path d=\"M24 30 L31 29 L31 33.5\"/></g><circle cx=\"24\" cy=\"16\" r=\"3.3\" fill=\"#1b1b1f\"/>"],
  flag: ["Flagging", "<ellipse cx=\"30.5\" cy=\"8.5\" rx=\"3\" ry=\"2.2\" transform=\"rotate(0 30.5 8.5)\" fill=\"#fff\" stroke=\"#1b1b1f\" stroke-width=\"1.5\" stroke-linejoin=\"round\"/><ellipse cx=\"17\" cy=\"15\" rx=\"2.6\" ry=\"2\" transform=\"rotate(0 17 15)\" fill=\"#fff\" stroke=\"#1b1b1f\" stroke-width=\"1.5\" stroke-linejoin=\"round\"/><ellipse cx=\"29\" cy=\"41.5\" rx=\"2.8\" ry=\"1.8\" transform=\"rotate(0 29 41.5)\" fill=\"#9b6bff\" stroke=\"#1b1b1f\" stroke-width=\"1.5\" stroke-linejoin=\"round\"/><g fill=\"none\" stroke=\"#1b1b1f\" stroke-width=\"2.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M24 19.5 L24 30\"/><path d=\"M24 19.5 L19.5 19 L17.5 15.5\"/><path d=\"M24 19.5 L28.5 14 L30.5 9.5\"/><path d=\"M24 30 L16 31.5 L8 32.5\"/><path d=\"M24 30 L29 35 L29 40\"/></g><circle cx=\"24.5\" cy=\"15.5\" r=\"3.3\" fill=\"#1b1b1f\"/>"],
  roof: ["Dach", "<g transform=\"translate(0 7)\"><path d=\"M2 5.5H46\" stroke=\"#1b1b1f\" stroke-width=\"3\" stroke-linecap=\"round\"/><ellipse cx=\"15.5\" cy=\"7.2\" rx=\"4.5\" ry=\"2\" transform=\"rotate(0 15.5 7.2)\" fill=\"#7cc4ff\" stroke=\"#1b1b1f\" stroke-width=\"1.5\" stroke-linejoin=\"round\"/><ellipse cx=\"35.5\" cy=\"7.2\" rx=\"3.5\" ry=\"1.8\" transform=\"rotate(0 35.5 7.2)\" fill=\"#ff7a3d\" stroke=\"#1b1b1f\" stroke-width=\"1.5\" stroke-linejoin=\"round\"/><g fill=\"none\" stroke=\"#1b1b1f\" stroke-width=\"2.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M16.5 16.5 L27.5 17.5\"/><path d=\"M16.5 16.5 L11.5 12 L13.5 8.5\"/><path d=\"M16.5 16.5 L20.5 12.5 L18 8.5\"/><path d=\"M27.5 17.5 L31.5 12 L35.5 8.5\"/><path d=\"M27.5 17.5 L32.5 21 L38 23\"/></g><circle cx=\"14.5\" cy=\"19.5\" r=\"3.3\" fill=\"#1b1b1f\"/></g>"],
  topout: ["Top-out", "<path d=\"M3 46L9 34L18 30H30L39 35L45 46Z\" fill=\"#8a8f9c\" stroke=\"#1b1b1f\" stroke-width=\"1.5\" stroke-linejoin=\"round\"/><path d=\"M12 38l5-2M30 36l6 2\" stroke=\"#1b1b1f\" stroke-width=\"1.2\" opacity=\".5\"/><path d=\"M35 6v-4l5 1.6-5 1.6\" fill=\"#ff5a4a\" stroke=\"#1b1b1f\" stroke-width=\"1.5\" stroke-linejoin=\"round\"/><g fill=\"none\" stroke=\"#1b1b1f\" stroke-width=\"2.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M24 12 L24 21\"/><path d=\"M24 12 L19 8.5 L16.5 4.5\"/><path d=\"M24 12 L29 8.5 L31.5 4.5\"/><path d=\"M24 21 L21.5 25.5 L20.5 30\"/><path d=\"M24 21 L26.5 25.5 L27.5 30\"/></g><circle cx=\"24\" cy=\"8.3\" r=\"3.3\" fill=\"#1b1b1f\"/>"],
  highball: ["Highball", "<path d=\"M5 46L7 26L11 14L19 6L29 5L37 10L42 22L44 46Z\" fill=\"#8a8f9c\" stroke=\"#1b1b1f\" stroke-width=\"1.5\" stroke-linejoin=\"round\"/><path d=\"M18 20l6 3M28 30l6-2M16 36l5 1\" stroke=\"#1b1b1f\" stroke-width=\"1.2\" opacity=\".5\"/><rect x=\"4\" y=\"41\" width=\"40\" height=\"5\" rx=\"2\" fill=\"#2f63c9\" stroke=\"#1b1b1f\" stroke-width=\"1.5\" stroke-linejoin=\"round\"/><path d=\"M24 41v5\" stroke=\"#1b1b1f\" stroke-width=\"1.2\" opacity=\".6\"/><g transform=\"translate(13 3) scale(.58)\"><ellipse cx=\"14\" cy=\"12\" rx=\"3\" ry=\"2.2\" transform=\"rotate(0 14 12)\" fill=\"#fff\" stroke=\"#1b1b1f\" stroke-width=\"1.5\" stroke-linejoin=\"round\"/><ellipse cx=\"32\" cy=\"8\" rx=\"3\" ry=\"2.2\" transform=\"rotate(0 32 8)\" fill=\"#fff\" stroke=\"#1b1b1f\" stroke-width=\"1.5\" stroke-linejoin=\"round\"/><g fill=\"none\" stroke=\"#1b1b1f\" stroke-width=\"2.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M24 19.8 L24 30\"/><path d=\"M24 19.8 L17.5 18 L14 13\"/><path d=\"M24 19.8 L29.5 14.5 L32 9\"/><path d=\"M24 30 L17 31.5 L17 37.5\"/><path d=\"M24 30 L31 29 L31 33.5\"/></g><circle cx=\"24\" cy=\"16\" r=\"3.3\" fill=\"#1b1b1f\"/></g>"],
  fall: ["Abflug", "<rect x=\"5\" y=\"37\" width=\"38\" height=\"7\" rx=\"2\" fill=\"#2f63c9\" stroke=\"#1b1b1f\" stroke-width=\"1.5\" stroke-linejoin=\"round\"/><path d=\"M24 37v7\" stroke=\"#1b1b1f\" stroke-width=\"1.2\" opacity=\".6\"/><g stroke=\"#fff\" stroke-width=\"1.6\" stroke-linecap=\"round\" opacity=\".75\"><path d=\"M30 8 L30 13\"/><path d=\"M35 10 L34 15\"/><path d=\"M25 9 L26 14\"/></g><g fill=\"none\" stroke=\"#1b1b1f\" stroke-width=\"2.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M15 26.5 L25 28.5\"/><path d=\"M15 26.5 L12 21 L9.5 16.5\"/><path d=\"M15 26.5 L18 21 L17 16\"/><path d=\"M25 28.5 L31 22.5 L35 17.5\"/><path d=\"M25 28.5 L31 27 L37.5 24.5\"/></g><circle cx=\"11.5\" cy=\"27.5\" r=\"3.3\" fill=\"#1b1b1f\"/>"],
  chalk: ["Chalken", "<circle cx=\"13\" cy=\"5.5\" r=\"2.6\" fill=\"#fff\" opacity=\".9\"/><circle cx=\"17.5\" cy=\"4\" r=\"1.8\" fill=\"#fff\" opacity=\".9\"/><circle cx=\"10\" cy=\"9\" r=\"1.6\" fill=\"#fff\" opacity=\".9\"/><circle cx=\"16\" cy=\"8.5\" r=\"1.2\" fill=\"#fff\" opacity=\".9\"/><path d=\"M27 26.5H34.5L33.8 33.5C33.7 34.3 33 35 32.2 35H29.3C28.5 35 27.8 34.3 27.7 33.5Z\" fill=\"#2fb3a8\" stroke=\"#1b1b1f\" stroke-width=\"1.5\" stroke-linejoin=\"round\"/><ellipse cx=\"30.75\" cy=\"26.5\" rx=\"3.9\" ry=\"1.2\" fill=\"#eef1f4\" stroke=\"#1b1b1f\" stroke-width=\"1.5\" stroke-linejoin=\"round\" stroke-width=\"1.1\"/><g fill=\"none\" stroke=\"#1b1b1f\" stroke-width=\"2.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M22 13.5 L22 26.5\"/><path d=\"M22 13.5 L16.5 11 L14.5 7\"/><path d=\"M22 13.5 L27 19.5 L30 26\"/><path d=\"M22 26.5 L19 34 L18 42\"/><path d=\"M22 26.5 L25 34 L27 42\"/></g><circle cx=\"22\" cy=\"9.5\" r=\"3.3\" fill=\"#1b1b1f\"/>"],
  brush: ["Bürsten", "<ellipse cx=\"36\" cy=\"10\" rx=\"4\" ry=\"2.8\" transform=\"rotate(-15 36 10)\" fill=\"#ffd166\" stroke=\"#1b1b1f\" stroke-width=\"1.5\" stroke-linejoin=\"round\"/><circle cx=\"39.5\" cy=\"6.5\" r=\"1.1\" fill=\"#fff\" opacity=\".9\"/><circle cx=\"41\" cy=\"9.5\" r=\"0.9\" fill=\"#fff\" opacity=\".9\"/><circle cx=\"38\" cy=\"4.8\" r=\"0.8\" fill=\"#fff\" opacity=\".9\"/><path d=\"M30.5 13.5L35 9.6\" stroke=\"#c7864a\" stroke-width=\"2.4\" stroke-linecap=\"round\"/><path d=\"M34 8.6l2.6-2.2 1.6 1.8-2.6 2.2z\" fill=\"#3a3a42\" stroke=\"#1b1b1f\" stroke-width=\"1.5\" stroke-linejoin=\"round\" stroke-width=\"1\"/><g fill=\"none\" stroke=\"#1b1b1f\" stroke-width=\"2.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M21 19.5 L19.5 31\"/><path d=\"M21 19.5 L15.5 24.5 L14.5 29.5\"/><path d=\"M21 19.5 L26.5 16 L30.5 13.5\"/><path d=\"M19.5 31 L17 37.5 L15.5 44\"/><path d=\"M19.5 31 L22.5 37.5 L24.5 44\"/></g><circle cx=\"20\" cy=\"15.5\" r=\"3.3\" fill=\"#1b1b1f\"/>"],
  hang: ["Hangboard", "<rect x=\"7\" y=\"4\" width=\"34\" height=\"7\" rx=\"2.5\" fill=\"#c7864a\" stroke=\"#1b1b1f\" stroke-width=\"1.5\" stroke-linejoin=\"round\"/><path d=\"M13 7.5h6M29 7.5h6\" stroke=\"#1b1b1f\" stroke-width=\"1.6\" stroke-linecap=\"round\"/><g fill=\"none\" stroke=\"#1b1b1f\" stroke-width=\"2.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M24 20.5 L24 31\"/><path d=\"M24 20.5 L19.5 15.5 L17 9.5\"/><path d=\"M24 20.5 L28.5 15.5 L31 9.5\"/><path d=\"M24 31 L19.5 35 L21 42\"/><path d=\"M24 31 L28.5 35 L27 42\"/></g><circle cx=\"24\" cy=\"16.5\" r=\"3.3\" fill=\"#1b1b1f\"/>"],
  campus: ["Campus", "<path d=\"M12 46L16 2H36L32 46Z\" fill=\"#e8c69a\" stroke=\"#1b1b1f\" stroke-width=\"1.5\" stroke-linejoin=\"round\"/><g stroke=\"#1b1b1f\" stroke-width=\"2.2\" stroke-linecap=\"round\"><path d=\"M15 7.5h20M14.3 16.5h20M13.5 25.5h20\"/></g><g fill=\"none\" stroke=\"#1b1b1f\" stroke-width=\"2.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M23.5 24 L24.5 34\"/><path d=\"M23.5 24 L18.5 21 L19.5 16.5\"/><path d=\"M23.5 24 L28.5 13.5 L29.5 7.5\"/><path d=\"M24.5 34 L21 39 L19 45\"/><path d=\"M24.5 34 L28 39 L29.5 45\"/></g><circle cx=\"23.5\" cy=\"20\" r=\"3.3\" fill=\"#1b1b1f\"/>"],
  send: ["Send!", "<g fill=\"#ffd166\" stroke=\"#1b1b1f\" stroke-width=\"1.5\" stroke-linejoin=\"round\" stroke-width=\"1.1\"><path d=\"M9 13l1.3 2.7 3 .4-2.2 2 .6 3-2.7-1.5-2.7 1.5.6-3-2.2-2 3-.4z\"/><path d=\"M39 13l1.3 2.7 3 .4-2.2 2 .6 3-2.7-1.5-2.7 1.5.6-3-2.2-2 3-.4z\"/></g><g stroke-width=\"2\" stroke-linecap=\"round\"><path d=\"M12 30l2-1\" stroke=\"#ff7a3d\"/><path d=\"M36 30l-2-1\" stroke=\"#7cc4ff\"/><path d=\"M24 2.5v2\" stroke=\"#ff5fa2\"/><path d=\"M15 40l1.5 1.5\" stroke=\"#8fd36b\"/><path d=\"M33 40l-1.5 1.5\" stroke=\"#ff7a3d\"/></g><g fill=\"none\" stroke=\"#1b1b1f\" stroke-width=\"2.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M24 14 L24 26\"/><path d=\"M24 14 L18.5 10 L15 5\"/><path d=\"M24 14 L29.5 10 L33 5\"/><path d=\"M24 26 L19.5 32 L16 38.5\"/><path d=\"M24 26 L28.5 32 L32 38.5\"/></g><circle cx=\"24\" cy=\"10\" r=\"3.3\" fill=\"#1b1b1f\"/>"],
  shoes: ["Schuhe an", "<rect x=\"6\" y=\"37\" width=\"36\" height=\"7\" rx=\"2\" fill=\"#2f63c9\" stroke=\"#1b1b1f\" stroke-width=\"1.5\" stroke-linejoin=\"round\"/><path d=\"M24 37v7\" stroke=\"#1b1b1f\" stroke-width=\"1.2\" opacity=\".6\"/><path d=\"M32 30.5c.5-1.6 2.2-2 3.4-1.2l3.6 2.8c1 .8.6 2.4-.8 2.4H32.6c-.8 0-1.2-.6-1-1.4z\" fill=\"#ff7a3d\" stroke=\"#1b1b1f\" stroke-width=\"1.5\" stroke-linejoin=\"round\"/><g fill=\"none\" stroke=\"#1b1b1f\" stroke-width=\"2.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M22.5 25 L17 35.5\"/><path d=\"M22.5 25 L27 29 L31.5 31\"/><path d=\"M22.5 25 L25 31 L30 33.5\"/><path d=\"M17 35.5 L26 27.5 L32 32\"/><path d=\"M17 35.5 L27 36 L36 36\"/></g><circle cx=\"24.5\" cy=\"21.5\" r=\"3.3\" fill=\"#1b1b1f\"/>"],
  chill: ["Chillen", "<rect x=\"4\" y=\"33\" width=\"40\" height=\"7\" rx=\"2\" fill=\"#2f63c9\" stroke=\"#1b1b1f\" stroke-width=\"1.5\" stroke-linejoin=\"round\"/><path d=\"M24 33v7\" stroke=\"#1b1b1f\" stroke-width=\"1.2\" opacity=\".6\"/><text x=\"34\" y=\"13\" font-family=\"system-ui\" font-weight=\"900\" font-size=\"7\" fill=\"#1b1b1f\">z</text><text x=\"39\" y=\"8\" font-family=\"system-ui\" font-weight=\"900\" font-size=\"5\" fill=\"#1b1b1f\">z</text><g fill=\"none\" stroke=\"#1b1b1f\" stroke-width=\"2.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M14 30.5 L25.5 31\"/><path d=\"M14 30.5 L11 23.5 L8 26.5\"/><path d=\"M14 30.5 L15.5 24 L11.5 25\"/><path d=\"M25.5 31 L31.5 24.5 L37 31\"/><path d=\"M25.5 31 L31.5 24.5 L38.5 22.5\"/></g><circle cx=\"10.5\" cy=\"28.5\" r=\"3.3\" fill=\"#1b1b1f\"/>"],
};
// alte Motiv-Namen → neue Szene
const ICON_MAP = { crimp: 'climb', sloper: 'flag', jug: 'heelhook', pinch: 'campus', volume: 'highball', boulder: 'topout', shoe: 'shoes', hand: 'hang', pad: 'fall', biner: 'roof', flash: 'send', top: 'chill' };
const ICON_KEYS = Object.keys(AVATAR_ICONS);
const iconSvg = k => `<svg viewBox="0 0 48 48" class="avi" aria-hidden="true">${AVATAR_ICONS[k][1]}</svg>`;
const iconOf = u => AVATAR_ICONS[u.icon] ? u.icon : ICON_MAP[u.icon] || (u.emoji || u.icon ? ICON_KEYS[[...String(u.id)].reduce((a, c) => a + c.charCodeAt(0), 0) % ICON_KEYS.length] : null);

// ---------- Hilfen ----------
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
const fmtDate = t => new Date(t).toLocaleDateString('de-DE', { day: '2-digit', month: '2-digit', year: '2-digit' });
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

function toast(msg) {
  const t = $('#toast'); t.textContent = msg; t.classList.add('show');
  clearTimeout(toast.t); toast.t = setTimeout(() => t.classList.remove('show'), 2200);
}

// ---------- Speicher (IndexedDB, Fallback: Speicher im Tab) ----------
const mem = {};
let idb = null;
function openDB() {
  return new Promise(res => {
    try {
      const r = indexedDB.open('wandbuch', 1);
      r.onupgradeneeded = () => r.result.createObjectStore('kv');
      r.onsuccess = () => res(r.result);
      r.onerror = () => res(null);
    } catch (e) { res(null); }
  });
}
function kvGet(k) {
  if (!idb) return Promise.resolve(mem[k]);
  return new Promise(res => {
    try { const q = idb.transaction('kv').objectStore('kv').get(k); q.onsuccess = () => res(q.result); q.onerror = () => res(mem[k]); }
    catch (e) { res(mem[k]); }
  });
}
function kvSet(k, v) {
  mem[k] = v;
  if (!idb) return Promise.resolve();
  return new Promise(res => {
    try { const tx = idb.transaction('kv', 'readwrite'); tx.objectStore('kv').put(v, k); tx.oncomplete = res; tx.onerror = res; }
    catch (e) { res(); }
  });
}

// ---------- Zustand ----------
const S = { wall: null, boulders: [], users: [], sends: [], me: null, cfg: {} };
// Anmeldung: mode 'accounts' (Server mit Accounts), 'legacy' (alter Server ohne Login) oder 'local' (ohne Server)
const ACC = { mode: null, token: null, name: '', person: null, admin: false, crew: null, keep: true };
const isAcc = () => ACC.mode === 'accounts';
const needLogin = () => isAcc() && !ACC.token;
const canEditBoulder = b => !isAcc() || ACC.admin || b?.setter === ACC.person;
const canEditPerson = u => !isAcc() || ACC.admin || u?.id === ACC.person;
const saveData = () => kvSet('data', { boulders: S.boulders, users: S.users, sends: S.sends, cfg: S.cfg }).then(() => syncSoon());
const saveMe = () => kvSet('me', S.me);

// ---------- Admin-Passwort ----------
// Gilt für die ganze Crew (wird mit abgeglichen). Gespeichert wird nur ein PBKDF2-Prüfwert.
// Schutz gegen versehentliches Löschen, kein echter Zugriffsschutz.
const b64 = buf => btoa(String.fromCharCode(...new Uint8Array(buf)));
async function pwHash(pw, salt) {
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(pw), 'PBKDF2', false, ['deriveBits']);
  const bits = await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: Uint8Array.from(atob(salt), c => c.charCodeAt(0)), iterations: 150000 }, key, 256);
  return b64(bits);
}
function pwDialog(title, text, fields, check) {
  return openDialog(`<h3>${esc(title)}</h3><p>${esc(text)}</p>
    ${fields.map((f, i) => `<label class="field"><span>${esc(f)}</span><input type="password" id="pw${i}" autocomplete="off" autocapitalize="off" spellcheck="false"></label>`).join('')}
    <p class="err" id="pwe" hidden></p>
    <div class="acts"><button type="button" class="btn ghost" data-x>Abbrechen</button><button type="button" class="btn pri" data-ok>OK</button></div>`,
    (d, done) => {
      const ok = async () => {
        const vals = fields.map((_, i) => $('#pw' + i, d).value);
        const err = await check(vals); if (!err) return done(vals);
        $('#pwe', d).textContent = err; $('#pwe', d).hidden = false; $('#pw0', d).select();
      };
      $('[data-x]', d).onclick = () => done(null);
      $('[data-ok]', d).onclick = ok;
      d.querySelectorAll('input').forEach(i => i.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); ok(); } }));
      setTimeout(() => $('#pw0', d)?.focus(), 50);
    });
}
async function setAdminPassword(title, text) {
  const r = await pwDialog(title, text, ['Neues Admin-Passwort', 'Nochmal eingeben'], ([a, b]) =>
    a.length < 4 ? 'Mindestens 4 Zeichen' : a !== b ? 'Die beiden Eingaben sind verschieden' : null);
  if (!r) return false;
  const salt = b64(crypto.getRandomValues(new Uint8Array(16)));
  S.cfg ||= {}; S.cfg.admin = { salt, hash: await pwHash(r[0], salt), set: Date.now() };
  await saveData(); toast('Admin-Passwort gespeichert');
  return true;
}
async function checkAdmin(text) {
  if (isAcc()) { if (ACC.admin) return true; toast('Das darf nur der Admin.'); return false; }
  const a = S.cfg?.admin;
  if (!a) return setAdminPassword('Admin-Passwort festlegen', 'Es gibt noch kein Admin-Passwort. Leg jetzt eins fest – es wird ab dann vor dem Löschen einer Person abgefragt und wenn beim Ersetzen des Wandfotos Boulder abgebaut werden, auf allen Geräten der Crew.');
  const r = await pwDialog('Admin-Passwort', text, ['Passwort'], async ([pw]) => await pwHash(pw, a.salt) === a.hash ? null : 'Falsches Passwort');
  return !!r;
}

// ---------- Farbgestaltung (pro Gerät) ----------
const THEME_DEFAULT = '#1f4fbf';
const THEME = { sync: false, color: THEME_DEFAULT };
const saveTheme = () => kvSet('theme', { ...THEME });

// ---------- Neu-Markierung (pro Gerät) ----------
// Neu = von woanders dazugekommen und auf diesem Gerät noch nicht geöffnet. Alles, was vor dem ersten Start
// dieser Funktion (oder vor dem Beitritt zur Crew) erstellt wurde, gilt als gesehen.
const SEEN = { since: 0, ids: new Set() };
const saveSeen = () => kvSet('seen', { since: SEEN.since, ids: [...SEEN.ids] });
const isNew = b => !b.retired && (b.created || 0) > SEEN.since && !SEEN.ids.has(b.id);
function markSeen(id) {
  if (SEEN.ids.has(id)) return;
  SEEN.ids.add(id);
  for (const x of SEEN.ids) if (!boulder(x)) SEEN.ids.delete(x);
  saveSeen(); updateNewBadge();
}
function updateNewBadge() {
  const el = $('#tabs [data-tab="boulders"] .nb'); if (!el) return;
  const n = S.boulders.filter(isNew).length; el.textContent = n > 9 ? '9+' : n; el.hidden = !n;
}
function hexHsl(hex) {
  const n = parseInt(String(hex).replace('#', '').padEnd(6, '0').slice(0, 6), 16), r = (n >> 16 & 255) / 255, g = (n >> 8 & 255) / 255, b = (n & 255) / 255;
  const mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2, d = mx - mn;
  if (!d) return [0, 0, l];
  const sat = d / (1 - Math.abs(2 * l - 1));
  const h = mx === r ? ((g - b) / d + 6) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return [h * 60, sat, l];
}
const hsl = (h, s, l) => `hsl(${h.toFixed(1)} ${(clamp(s, 0, 1) * 100).toFixed(1)}% ${(clamp(l, 0, 1) * 100).toFixed(1)}%)`;
function themeBase() { const u = THEME.sync && user(S.me); return u?.color || THEME.color || THEME_DEFAULT; }
function applyTheme() {
  const [h, s0, l0] = hexHsl(themeBase());
  const sat = s0 < .12 ? s0 : clamp(s0, .45, .85), l = clamp(l0, .3, .45); // kräftig genug für weiße Schrift
  const r = document.documentElement.style;
  r.setProperty('--accent', hsl(h, sat, l));
  r.setProperty('--accent-top', hsl(h, sat, l + .07));
  r.setProperty('--accent-bot', hsl(h, sat, l - .07));
  r.setProperty('--accent-hi', hsl(h, Math.min(1, sat + .1), Math.max(.7, l0)));
}
const user = id => S.users.find(u => u.id === id);
const boulder = id => S.boulders.find(b => b.id === id);
const sendOf = (uid_, bid) => S.sends.find(s => s.userId === uid_ && s.boulderId === bid);
const sendsFor = bid => S.sends.filter(s => s.boulderId === bid).sort((a, b) => a.date - b.date);
const FLASH_BONUS = 1;
const sendWord = s => s?.flash ? 'FLASH' : 'SENT';
const FEEL = [[-1, 'Eher leichter'], [0, 'Passt'], [1, 'Eher schwerer']];

// ---------- Wandbild ----------
const W = { img: null, gray: null, w: 0, h: 0 };
function loadImage(src) {
  return new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = src; });
}
async function setWallImage(dataUrl) {
  const img = await loadImage(dataUrl);
  W.img = img; W.w = img.naturalWidth; W.h = img.naturalHeight;
  // Graue, abgedunkelte Version einmal berechnen (Safari kann keinen ctx.filter)
  const c = document.createElement('canvas'); c.width = W.w; c.height = W.h;
  const x = c.getContext('2d'); x.drawImage(img, 0, 0);
  const d = x.getImageData(0, 0, W.w, W.h), p = d.data;
  for (let i = 0; i < p.length; i += 4) {
    const v = (p[i] * .299 + p[i + 1] * .587 + p[i + 2] * .114) * .55 + 20;
    p[i] = p[i + 1] = p[i + 2] = v;
  }
  x.putImageData(d, 0, 0);
  W.gray = c;
  buildAnalysis(img);
  samSetWall();
}
// ---------- Griff-Erkennung: Antippen -> Form des Griffs anhand der Farbe ----------
// Arbeitet in voller Bildauflösung, aber nur im Ausschnitt um die Tippstelle.
const A = { w: 0, h: 0, px: null };
const LIN = new Float32Array(256).map((_, v) => (v /= 255) <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4);
function buildAnalysis(img) {
  const w = img.naturalWidth, h = img.naturalHeight, c = document.createElement('canvas');
  c.width = w; c.height = h;
  const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(img, 0, 0);
  Object.assign(A, { w, h, px: x.getImageData(0, 0, w, h).data });
}
function labWindow(x0, y0, bw, bh) {
  const lab = new Float32Array(bw * bh * 3), p = A.px;
  const f = t => t > .008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116;
  for (let y = 0; y < bh; y++) for (let x = 0; x < bw; x++) {
    const i = ((y + y0) * A.w + x + x0) * 4, j = (y * bw + x) * 3;
    const r = LIN[p[i]], g = LIN[p[i + 1]], b = LIN[p[i + 2]];
    const X = f((r * .4124 + g * .3576 + b * .1805) / .95047), Y = f(r * .2126 + g * .7152 + b * .0722), Z = f((r * .0193 + g * .1192 + b * .9505) / 1.08883);
    lab[j] = 116 * Y - 16; lab[j + 1] = 500 * (X - Y); lab[j + 2] = 200 * (Y - Z);
  }
  return lab;
}
// Wächst von si aus über ähnliche Pixel. Bricht ab, sobald der Rand des Ausschnitts erreicht ist.
function growRegion(lab, bw, bh, si, T, lw, maxCount) {
  const mask = new Uint8Array(bw * bh), q = new Int32Array(bw * bh);
  const sx = si % bw, sy = (si / bw) | 0;
  let mL = 0, ma = 0, mb = 0, n = 0;
  for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
    const j = (clamp(sy + dy, 0, bh - 1) * bw + clamp(sx + dx, 0, bw - 1)) * 3;
    mL += lab[j]; ma += lab[j + 1]; mb += lab[j + 2]; n++;
  }
  const sL = mL / n, sa = ma / n, sb = mb / n; mL = sL; ma = sa; mb = sb; n = 1;
  const d = (j, L, a, b) => Math.sqrt(((lab[j] - L) * lw) ** 2 + (lab[j + 1] - a) ** 2 + (lab[j + 2] - b) ** 2);
  const step = Math.max(6, T * .55), T2 = T * 1.6;
  let head = 0, tail = 0; mask[si] = 1; q[tail++] = si;
  while (head < tail) {
    const i = q[head++], x = i % bw, y = (i / bw) | 0, ji = i * 3;
    if (x === 0 || y === 0 || x === bw - 1 || y === bh - 1 || tail > maxCount) return { touches: true };
    for (const ni of [i - 1, i + 1, i - bw, i + bw]) {
      if (mask[ni]) continue;
      const j = ni * 3;
      if (d(j, mL, ma, mb) < T && d(j, sL, sa, sb) < T2 && d(j, lab[ji], lab[ji + 1], lab[ji + 2]) < step) {
        mask[ni] = 1; q[tail++] = ni; n++;
        mL += (lab[j] - mL) / n; ma += (lab[j + 1] - ma) / n; mb += (lab[j + 2] - mb) / n;
      }
    }
  }
  return { touches: false, mask, count: tail };
}
// Für einen Startpunkt: Schwellen von eng nach weit. Ein echter Griff bleibt über mehrere
// Schwellen gleich groß (Plateau), bevor er in die Wand ausläuft.
const TS = [5, 7, 9, 11, 14, 17, 21, 26, 32, 40];
function analyzeSeed(lab, bw, bh, si, maxCount) {
  const j = si * 3, chroma = Math.hypot(lab[j + 1], lab[j + 2]);
  const lw = chroma < 12 ? 1 : .5; // graue/schwarze Griffe: Helligkeit zählt voll
  const lv = [];
  for (const T of TS) { const r = growRegion(lab, bw, bh, si, T, lw, maxCount); if (r.touches) break; lv.push(r); }
  if (!lv.length) return null;
  // längstes Plateau suchen (benachbarte Flächen < 1.35x)
  let best = { len: 1, end: 0 }, len = 1;
  for (let i = 1; i < lv.length; i++) {
    len = lv[i].count / lv[i - 1].count < 1.35 ? len + 1 : 1;
    if (len >= best.len) best = { len, end: i };
  }
  const r = lv[best.end];
  if (r.count < 6) return null;
  return { mask: r.mask, count: r.count, plateau: best.len, si };
}
// ix, iy in Bildpixeln; tol = Fingerungenauigkeit in Bildpixeln
function detectHold(ix, iy, tol = 10) {
  if (!A.px) return null;
  const R = Math.round(Math.max(A.w, A.h) * .1);
  const cx = clamp(Math.round(ix), 0, A.w - 1), cy = clamp(Math.round(iy), 0, A.h - 1);
  const x0 = Math.max(0, cx - R), y0 = Math.max(0, cy - R), x1 = Math.min(A.w - 1, cx + R), y1 = Math.min(A.h - 1, cy + R);
  const bw = x1 - x0 + 1, bh = y1 - y0 + 1, lab = labWindow(x0, y0, bw, bh);
  // Startpunkte: Tippstelle und zwei Ringe drumherum (für kleine Griffe neben dem Finger)
  const seeds = [[0, 0]];
  for (const f of [.5, 1]) for (let a = 0; a < 8; a++) seeds.push([Math.cos(a * Math.PI / 4) * tol * f, Math.sin(a * Math.PI / 4) * tol * f]);
  const seen = new Uint8Array(bw * bh), area = bw * bh, ci = (cy - y0) * bw + (cx - x0);
  const finger = Math.PI * tol * tol, minHold = (Math.max(A.w, A.h) * .006) ** 2, maxHold = Math.PI * (Math.max(A.w, A.h) * .06) ** 2;
  let best = null;
  for (const [dx, dy] of seeds) {
    const sx = Math.round(cx + dx) - x0, sy = Math.round(cy + dy) - y0;
    if (sx < 1 || sy < 1 || sx >= bw - 1 || sy >= bh - 1) continue;
    const si = sy * bw + sx; if (seen[si]) continue;
    const c = analyzeSeed(lab, bw, bh, si, maxHold);
    if (!c) continue;
    const filled = fillHoles(c.mask, bw, bh);
    for (let i = 0; i < area; i++) if (filled[i]) seen[i] = 1;
    // Bewertung: umschließt die Tippstelle? ungefähr Griffgröße (Fingerkuppe als Maßstab)? stabil?
    const dist = filled[ci] ? 0 : Math.hypot(dx, dy) / Math.max(tol, 1);
    const sz = Math.log2(c.count / finger);
    c.score = -(sz < 0 ? -2 * sz : sz) - (c.count < minHold ? 8 : 0) - dist * 4 + Math.min(c.plateau, 4) * 1.5;
    if (!best || c.score > best.score) best = c;
  }
  if (!best) return null;
  const rc = clamp(Math.round(Math.sqrt(best.count) * .14), 1, 8);
  let m = fillHoles(morph(morph(best.mask, bw, bh, rc, true), bw, bh, rc, false), bw, bh);
  if (best.count > 150) { const o = morph(morph(m, bw, bh, 1, false), bw, bh, 1, true); o[best.si] = 1; m = o; }
  m = keepComponent(m, bw, bh, best.si);
  let pts = traceContour(m, bw, bh);
  if (pts.length < 4) return null;
  pts = smoothOutline(pts, best.count);
  if (pts.length < 4) return null;
  return pts.map(([x, y]) => [+((x + x0 + .5) / A.w).toFixed(5), +((y + y0 + .5) / A.h).toFixed(5)]);
}

function morph(mask, bw, bh, r, grow) { // Dilatation (grow) oder Erosion, quadratisch
  const out = new Uint8Array(bw * bh);
  for (let y = 0; y < bh; y++) for (let x = 0; x < bw; x++) {
    let v = grow ? 0 : 1;
    for (let dy = -r; dy <= r && v === (grow ? 0 : 1); dy++) for (let dx = -r; dx <= r; dx++) {
      const X = x + dx, Y = y + dy, m = X < 0 || Y < 0 || X >= bw || Y >= bh ? 0 : mask[Y * bw + X];
      if (grow && m) { v = 1; break; } if (!grow && !m) { v = 0; break; }
    }
    out[y * bw + x] = v;
  }
  return out;
}
function fillHoles(mask, bw, bh) {
  const out = new Uint8Array(bw * bh).fill(1), q = [];
  const push = i => { if (!mask[i] && out[i]) { out[i] = 0; q.push(i); } };
  for (let x = 0; x < bw; x++) { push(x); push((bh - 1) * bw + x); }
  for (let y = 0; y < bh; y++) { push(y * bw); push(y * bw + bw - 1); }
  while (q.length) {
    const i = q.pop(), x = i % bw, y = (i / bw) | 0;
    if (x > 0) push(i - 1); if (x < bw - 1) push(i + 1); if (y > 0) push(i - bw); if (y < bh - 1) push(i + bw);
  }
  return out;
}
function keepComponent(mask, bw, bh, si) {
  const out = new Uint8Array(bw * bh); if (!mask[si]) return out;
  const q = [si]; out[si] = 1;
  while (q.length) {
    const i = q.pop(), x = i % bw, y = (i / bw) | 0;
    for (const j of [x > 0 ? i - 1 : -1, x < bw - 1 ? i + 1 : -1, y > 0 ? i - bw : -1, y < bh - 1 ? i + bw : -1])
      if (j >= 0 && mask[j] && !out[j]) { out[j] = 1; q.push(j); }
  }
  return out;
}
// Umriss verfolgen (Moore-Nachbarschaft), Ergebnis: Punkte im Ausschnitt
function traceContour(mask, bw, bh) {
  const at = (x, y) => x >= 0 && y >= 0 && x < bw && y < bh && mask[y * bw + x];
  let s = -1; for (let i = 0; i < mask.length; i++) if (mask[i]) { s = i; break; }
  if (s < 0) return [];
  const D = [[1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0], [-1, -1], [0, -1], [1, -1]];
  const sx = s % bw, sy = (s / bw) | 0, pts = [[sx, sy]];
  let x = sx, y = sy, d = 4, guard = 0;
  while (guard++ < 40000) {
    let found = false;
    for (let k = 0; k < 8; k++) {
      const dd = (d + k) % 8, nx = x + D[dd][0], ny = y + D[dd][1];
      if (at(nx, ny)) { x = nx; y = ny; d = (dd + (dd % 2 ? 5 : 6)) % 8; found = true; break; }
    }
    if (!found || (x === sx && y === sy)) break;
    pts.push([x, y]);
  }
  return pts;
}
// Pixel-Umriss -> glatte Kurve: Gauß-Glättung entlang der Kontur, dann auf die echte Kante
// (Pixelrand = +0,5 px nach außen) schieben und ausdünnen.
function smoothOutline(pts, count) {
  const n = pts.length, sig = clamp(Math.sqrt(count) / 14, 1, 2.6), r = Math.ceil(sig * 2.5);
  const wts = []; for (let k = -r; k <= r; k++) wts.push(Math.exp(-(k * k) / (2 * sig * sig)));
  const sm = pts.map((_, i) => {
    let x = 0, y = 0, ws = 0;
    for (let k = -r; k <= r; k++) { const p = pts[(i + k + n) % n], w = wts[k + r]; x += p[0] * w; y += p[1] * w; ws += w; }
    return [x / ws, y / ws];
  });
  let area = 0; for (let i = 0; i < n; i++) { const a = sm[i], b = sm[(i + 1) % n]; area += a[0] * b[1] - b[0] * a[1]; }
  const sgn = area > 0 ? 1 : -1, off = .5 + sig * .15; // Glättung schrumpft minimal -> ausgleichen
  const out = sm.map((p, i) => {
    const a = sm[(i - 2 + n) % n], b = sm[(i + 2) % n], tx = b[0] - a[0], ty = b[1] - a[1], L = Math.hypot(tx, ty) || 1;
    return [p[0] - sgn * ty / L * off, p[1] + sgn * tx / L * off];
  });
  // geschlossene Kurve: am weitesten entfernten Punkt teilen, beide Hälften vereinfachen
  let m = 0, md = 0; out.forEach((p, i) => { const d = Math.hypot(p[0] - out[0][0], p[1] - out[0][1]); if (d > md) { md = d; m = i; } });
  return [...douglasPeucker(out.slice(0, m + 1), .25).slice(0, -1), ...douglasPeucker([...out.slice(m), out[0]], .25).slice(0, -1)];
}
function douglasPeucker(pts, eps) {
  if (pts.length < 4) return pts;
  const keep = new Uint8Array(pts.length); keep[0] = keep[pts.length - 1] = 1;
  const st = [[0, pts.length - 1]];
  while (st.length) {
    const [a, b] = st.pop(); let md = 0, mi = -1;
    const [ax, ay] = pts[a], [bx, by] = pts[b], L = Math.hypot(bx - ax, by - ay) || 1;
    for (let i = a + 1; i < b; i++) { const d = Math.abs((bx - ax) * (ay - pts[i][1]) - (ax - pts[i][0]) * (by - ay)) / L; if (d > md) { md = d; mi = i; } }
    if (md > eps) { keep[mi] = 1; st.push([a, mi], [mi, b]); }
  }
  return pts.filter((_, i) => keep[i]);
}

// ---------- KI-Erkennung (MobileSAM im Hintergrund-Thread) ----------
// Die Wand wird in überlappende Kacheln (Seitenverhältnis 1024:682) zerlegt. Jede Kachel wird einmal
// analysiert und auf dem Gerät gespeichert; danach dauert eine Erkennung nur Sekundenbruchteile.
const SAM = { w: null, d: null, ok: false, failed: false, seq: 0, calls: new Map(), tiles: [], done: new Set(), queue: [], running: false, wallKey: '', onProgress: null };
const KTW = 1024, KTH = 682;
// Zwei Threads: SAM.w analysiert Kacheln (langsam), SAM.d erkennt Griffe (schnell, nie blockiert)
function samCall(type, data = {}, transfer = [], wk = SAM.w) {
  return new Promise((res, rej) => {
    const id = ++SAM.seq; SAM.calls.set(id, { res, rej });
    wk.postMessage({ id, type, ...data }, transfer);
  });
}
function samStart() { return SAM.startP || (SAM.startP = samBoot()); }
async function samBoot() {
  try {
    if (!window.Worker || typeof WebAssembly !== 'object') throw new Error('no wasm');
    const mk = role => {
      const wk = new Worker('sam-worker.js?role=' + role);
      wk.onmessage = e => { const c = SAM.calls.get(e.data.id); if (!c) return; SAM.calls.delete(e.data.id); e.data.ok ? c.res(e.data.result) : c.rej(new Error(e.data.error)); };
      wk.onerror = () => { SAM.failed = true; SAM.ok = false; SAM.calls.forEach(c => c.rej(new Error('worker'))); SAM.calls.clear(); };
      return wk;
    };
    SAM.w = mk('enc'); SAM.d = mk('dec');
    await Promise.all([samCall('init'), samCall('init', {}, [], SAM.d)]);
    SAM.ok = true;
    samSetWall();
  } catch (e) { SAM.failed = true; SAM.ok = false; console.warn('KI-Erkennung nicht verfügbar', e); }
}
function samSetWall() {
  if (!SAM.ok || !W.img) return;
  SAM.wallKey = String(S.wall?.updated || 'w');
  const M = Math.max(W.w, W.h), tw = Math.round(Math.min(W.w, M * .5)), th = Math.round(tw * KTH / KTW);
  const pos = (L, t) => { if (L <= t) return [0]; const n = Math.ceil((L - t) / (t / 2)); return [...Array(n + 1)].map((_, i) => Math.round(i * (L - t) / n)); };
  SAM.tiles = [];
  for (const y of pos(W.h, th)) for (const x of pos(W.w, tw)) SAM.tiles.push({ x, y, w: tw, h: th, s: KTW / tw, key: `${SAM.wallKey}|${x},${y},${tw}` });
  SAM.done = new Set(); SAM.queue = [];
  samCall('clear', { prefix: SAM.wallKey + '|' }).catch(() => {});
  samCall('have', { keys: SAM.tiles.map(t => t.key) }).then(k => { k.forEach(x => SAM.done.add(x)); SAM.onProgress?.(); }).catch(() => {});
}
function samTileFor(ix, iy) {
  let best = null, bm = -Infinity;
  for (const t of SAM.tiles) { const m = Math.min(ix - t.x, t.x + t.w - ix, iy - t.y, t.y + t.h - iy); if (m > bm) { bm = m; best = t; } }
  return best;
}
function samPixels(t) {
  const c = document.createElement('canvas'); c.width = KTW; c.height = KTH;
  const x = c.getContext('2d'); x.fillStyle = '#000'; x.fillRect(0, 0, KTW, KTH); x.imageSmoothingQuality = 'high';
  x.drawImage(W.img, t.x, t.y, t.w, t.h, 0, 0, KTW, KTH);
  return x.getImageData(0, 0, KTW, KTH).data.buffer;
}
// Warteschlange: angetippte Kacheln zuerst, der Rest der Wand im Hintergrund
function samEnsure(t, urgent) {
  if (SAM.done.has(t.key)) return Promise.resolve();
  let job = SAM.queue.find(j => j.t === t) || (SAM.cur?.t === t ? SAM.cur : null);
  if (!job) { job = { t }; job.p = new Promise((res, rej) => { job.res = res; job.rej = rej; }); SAM.queue.push(job); }
  if (urgent) job.urgent = true;
  if (urgent && SAM.cur !== job) { SAM.queue = [job, ...SAM.queue.filter(j => j !== job)]; }
  samPump();
  return job.p;
}
async function samPump() {
  if (SAM.running) return; SAM.running = true;
  while (SAM.queue.length && SAM.ok) {
    const job = SAM.cur = SAM.queue.shift(), key = SAM.wallKey;
    try {
      const buf = samPixels(job.t);
      await samCall('encode', { key: job.t.key, rgba: buf }, [buf]);
      if (key === SAM.wallKey) SAM.done.add(job.t.key);
      job.res();
    } catch (e) { job.rej(e); }
    SAM.cur = null; SAM.onProgress?.();
  }
  SAM.running = false;
}
function samPrefetch() { if (SAM.ok) SAM.tiles.forEach(t => samEnsure(t, false).catch(() => {})); }
const samProgress = () => ({ done: SAM.tiles.filter(t => SAM.done.has(t.key)).length, all: SAM.tiles.length });

// Tippstelle (Bildpixel) -> Umriss (normierte Punkte) oder null
async function samDetect(ix, iy) {
  if (!SAM.ok) { await samStart(); if (!SAM.ok) return null; }
  const t = samTileFor(ix, iy); if (!t) return null;
  await samEnsure(t, true);
  const mx = Math.round((ix - t.x) * t.s), my = Math.round((iy - t.y) * t.s);
  const dec = async (x, y) => (await samCall('decode', { key: t.key, x, y }, [], SAM.d)).mask;
  const m1 = await dec(mx, my), c1 = maskComponent(m1, mx, my);
  if (!c1) return null;
  // Winzig (z. B. Schraubloch oder Fleck mitten im Griff)? Dann fragen, was drumherum ist.
  const M = Math.max(W.w, W.h) * t.s;
  if (c1.n < (M * .008) ** 2) {
    let ex = -1, ey = -1, best = 1e9;
    for (let a = 0; a < 16; a++) {
      const dx = Math.cos(a * Math.PI / 8), dy = Math.sin(a * Math.PI / 8);
      for (let r = 1; r < 80; r++) {
        const x = Math.round(mx + dx * r), y = Math.round(my + dy * r);
        if (x < 0 || y < 0 || x >= KTW || y >= KTH) break;
        if (!c1.comp[y * KTW + x]) { const rr = r + 3; if (rr < best) { best = rr; ex = Math.round(mx + dx * rr); ey = Math.round(my + dy * rr); } break; }
      }
    }
    if (ex >= 0 && ex < KTW && ey >= 0 && ey < KTH) {
      const c2 = maskComponent(await dec(ex, ey), ex, ey);
      if (c2 && holdOk(c2, t) && c2.n > c1.n * 3) {
        const f2 = fillHoles(c2.crop, c2.bw, c2.bh), lx = mx - c2.x0 + 1, ly = my - c2.y0 + 1;
        if (lx >= 0 && ly >= 0 && lx < c2.bw && ly < c2.bh && f2[ly * c2.bw + lx]) return compToHold(c2, t);
      }
    }
  }
  return holdOk(c1, t) ? compToHold(c1, t) : null;
}
// Zusammenhängende Maskenfläche an (sx, sy) (oder nächstgelegenes Maskenpixel)
function maskComponent(mask, sx, sy) {
  const w = KTW, h = KTH;
  let si = -1;
  for (let r = 0; r <= 8 && si < 0; r++) for (let dy = -r; dy <= r && si < 0; dy++) for (let dx = -r; dx <= r; dx++) {
    const x = sx + dx, y = sy + dy; if (x < 0 || y < 0 || x >= w || y >= h) continue;
    if (mask[y * w + x]) { si = y * w + x; break; }
  }
  if (si < 0) return null;
  const comp = new Uint8Array(w * h), q = [si]; comp[si] = 1;
  let x0 = w, y0 = h, x1 = 0, y1 = 0, n = 0, touches = false;
  while (q.length) {
    const i = q.pop(), x = i % w, y = (i / w) | 0; n++;
    if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y;
    if (x === 0 || y === 0 || x === w - 1 || y === h - 1) touches = true;
    for (const j of [x > 0 ? i - 1 : -1, x < w - 1 ? i + 1 : -1, y > 0 ? i - w : -1, y < h - 1 ? i + w : -1])
      if (j >= 0 && mask[j] && !comp[j]) { comp[j] = 1; q.push(j); }
  }
  const bw = x1 - x0 + 3, bh = y1 - y0 + 3, crop = new Uint8Array(bw * bh);
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) if (comp[y * w + x]) crop[(y - y0 + 1) * bw + (x - x0 + 1)] = 1;
  return { comp, crop, n, x0, y0, bw, bh, touches };
}
function holdOk(c, t) { // keine Wandfläche, kein Volumen
  const maxHold = Math.PI * (Math.max(W.w, W.h) * .06 * t.s) ** 2;
  return c.n >= 6 && c.n <= maxHold && !(c.touches && c.n > maxHold * .3);
}
function compToHold(c, t) {
  const filled = fillHoles(c.crop, c.bw, c.bh);
  let pts = traceContour(filled, c.bw, c.bh);
  if (pts.length < 4) return null;
  pts = smoothOutline(pts, c.n);
  if (pts.length < 4) return null;
  return pts.map(([x, y]) => [
    +clamp((t.x + (x + c.x0 - 1 + .5) / t.s) / W.w, 0, 1).toFixed(5),
    +clamp((t.y + (y + c.y0 - 1 + .5) / t.s) / W.h, 0, 1).toFixed(5)]);
}

async function fileToWallData(file) {
  const url = URL.createObjectURL(file);
  try {
    const img = await loadImage(url);
    const max = 2400, s = Math.min(1, max / Math.max(img.naturalWidth, img.naturalHeight));
    const c = document.createElement('canvas');
    c.width = Math.round(img.naturalWidth * s); c.height = Math.round(img.naturalHeight * s);
    c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
    return c.toDataURL('image/jpeg', .86);
  } finally { URL.revokeObjectURL(url); }
}

// ---------- Griff-Formen ----------
function holdPath(h) {
  const p = h.pts.map(([x, y]) => [x * W.w, y * W.h]), n = p.length, path = new Path2D();
  const mid = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
  const m = mid(p[n - 1], p[0]); path.moveTo(m[0], m[1]);
  for (let i = 0; i < n; i++) { const q = mid(p[i], p[(i + 1) % n]); path.quadraticCurveTo(p[i][0], p[i][1], q[0], q[1]); }
  path.closePath();
  return path;
}
function circleHold(type, ix, iy, rFrac) {
  const r = rFrac * Math.max(W.w, W.h), pts = [];
  for (let i = 0; i < 18; i++) { const a = i / 18 * Math.PI * 2; pts.push([(ix + Math.cos(a) * r * 1.15) / W.w, (iy + Math.sin(a) * r * .9) / W.h]); }
  return { type, pts };
}
function simplify(pts, minDist) {
  const out = [pts[0]];
  for (const p of pts) { const l = out[out.length - 1]; if (Math.hypot(p[0] - l[0], p[1] - l[1]) >= minDist) out.push(p); }
  return out;
}

// Zeichnet die Wand mit Griffen in Bildkoordinaten. k = Bildpixel -> CSS-Pixel
function drawWall(ctx, holds, { gray = true, k = 1, sel = -1, lasso = null, lassoType = 'hand' } = {}) {
  if (!W.img) return;
  ctx.drawImage(gray ? W.gray : W.img, 0, 0);
  const paths = holds.map(holdPath);
  if (gray) paths.forEach(p => { ctx.save(); ctx.clip(p); ctx.drawImage(W.img, 0, 0); ctx.restore(); });
  const lw = 3 / k;
  ctx.lineJoin = 'round';
  holds.forEach((h, i) => {
    // Rahmen nur außerhalb des Griffs zeichnen, damit er nichts vom Griff verdeckt
    const outside = new Path2D(); outside.rect(-1e5, -1e5, 2e5, 2e5); outside.addPath(paths[i]);
    ctx.save(); ctx.clip(outside, 'evenodd');
    ctx.lineWidth = lw * 3.6; ctx.strokeStyle = 'rgba(0,0,0,.3)'; ctx.stroke(paths[i]);
    if (h._p) ctx.setLineDash([5 / k, 4 / k]);
    ctx.lineWidth = lw * 2; ctx.strokeStyle = HOLD[h.type].color; ctx.stroke(paths[i]);
    ctx.restore();
    if (i === sel) {
      ctx.save(); ctx.setLineDash([6 / k, 5 / k]); ctx.lineWidth = lw * .8; ctx.strokeStyle = '#ffd43b';
      ctx.stroke(paths[i]); ctx.restore();
    }
  });
  if (lasso && lasso.length > 1) {
    ctx.beginPath(); ctx.moveTo(lasso[0][0], lasso[0][1]);
    lasso.forEach(p => ctx.lineTo(p[0], p[1]));
    ctx.lineWidth = lw; ctx.strokeStyle = HOLD[lassoType].color; ctx.setLineDash([8 / k, 6 / k]); ctx.stroke(); ctx.setLineDash([]);
  }
}
function makeThumb(holds) {
  const tw = 560, k = tw / W.w, c = document.createElement('canvas');
  c.width = tw; c.height = Math.round(W.h * k);
  const x = c.getContext('2d'); x.scale(k, k);
  drawWall(x, holds, { gray: true, k: k * 1.4 });
  return c.toDataURL('image/jpeg', .78);
}

// ---------- Zoombare Wand-Ansicht ----------
class WallView {
  constructor(canvas, opts = {}) {
    this.c = canvas; this.ctx = canvas.getContext('2d');
    this.edit = !!opts.edit; this.gray = opts.gray ?? true;
    this.holds = opts.holds || []; this.sel = -1; this.lasso = null; this.lassoType = 'hand';
    this.cover = !!opts.cover; this.keep = opts.view || null; this.onDraw = opts.onDraw || null; this.insets = opts.insets || (() => ({ top: 0, bottom: 0 })); this.drawMode = false; this.onTap = opts.onTap || (() => {}); this.onLasso = opts.onLasso || (() => {});
    this.k = 1; this.ox = 0; this.oy = 0; this.fitted = false;
    this.ptrs = new Map(); this.g = null; this.pinch = null;
    this.ro = new ResizeObserver(() => this.resize()); this.ro.observe(canvas);
    const on = (e, f, o) => canvas.addEventListener(e, f, o);
    on('pointerdown', e => this.down(e)); on('pointermove', e => this.move(e));
    on('pointerup', e => this.up(e)); on('pointercancel', e => this.up(e, true));
    on('wheel', e => { e.preventDefault(); const r = this.c.getBoundingClientRect(); this.zoomAt(e.clientX - r.left, e.clientY - r.top, Math.exp(-e.deltaY * .0015)); }, { passive: false });
    on('contextmenu', e => e.preventDefault());
    on('dblclick', e => { if (this.edit) return; const r = this.c.getBoundingClientRect(); this.zoomAt(e.clientX - r.left, e.clientY - r.top, this.k > this.base * 1.2 ? 0.01 : 2.5); });
  }
  destroy() { this.ro.disconnect(); }
  get base() { return Math.min(this.cw / W.w, this.ch / W.h); }
  resize() {
    const r = this.c.getBoundingClientRect(); if (!r.width || !r.height) return;
    this.cw = r.width; this.ch = r.height; this.dpr = window.devicePixelRatio || 1;
    this.c.width = Math.round(r.width * this.dpr); this.c.height = Math.round(r.height * this.dpr);
    if (!this.fitted && this.keep) { // gleicher Boulder neu gezeichnet: Zoom und Ausschnitt behalten
      Object.assign(this, { k: clamp(this.keep.k, this.base, this.base * 10), ox: this.keep.ox, oy: this.keep.oy, fitted: true }); this.keep = null;
      this.clampPan(); this.draw(); return;
    }
    if (!this.fitted || (!this.cover && this.k <= this.base * 1.001)) this.fit(); else { this.clampPan(); this.draw(); }
  }
  fit() {
    this.k = this.base; this.fitted = true;
    if (this.cover && this.holds.length) {
      // Bildschirm füllen und auf die Griffe des Boulders ausrichten
      let x0 = 1, y0 = 1, x1 = 0, y1 = 0;
      for (const h of this.holds) for (const [x, y] of h.pts) { x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); }
      const bw = (x1 - x0) * W.w * 1.25 + 40, bh = (y1 - y0) * W.h * 1.25 + 40;
      const { top, bottom } = this.insets(), vh = Math.max(80, this.ch - top - bottom);
      const fill = Math.max(this.cw / W.w, this.ch / W.h);
      this.k = clamp(Math.max(fill, Math.min(this.cw / bw, vh / bh, fill * 2.5)), this.base, this.base * 10); // immer bildschirmfüllend, bei kleinen Bouldern näher ran
      this.ox = this.cw / 2 - (x0 + x1) / 2 * W.w * this.k; this.oy = top + vh / 2 - (y0 + y1) / 2 * W.h * this.k;
    }
    this.clampPan(); this.draw();
  }
  clampPan() {
    const iw = W.w * this.k, ih = W.h * this.k;
    this.ox = iw <= this.cw ? (this.cw - iw) / 2 : clamp(this.ox, this.cw - iw, 0);
    this.oy = ih <= this.ch ? (this.ch - ih) / 2 : clamp(this.oy, this.ch - ih, 0);
  }
  zoomAt(sx, sy, f) {
    const nk = clamp(this.k * f, this.base, this.base * 10), ix = (sx - this.ox) / this.k, iy = (sy - this.oy) / this.k;
    this.k = nk; this.ox = sx - ix * nk; this.oy = sy - iy * nk; this.clampPan(); this.draw();
  }
  toImg(sx, sy) { return [(sx - this.ox) / this.k, (sy - this.oy) / this.k]; }
  local(e) { const r = this.c.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; }
  draw() {
    if (!this.cw) return;
    const x = this.ctx; x.setTransform(1, 0, 0, 1, 0, 0); x.fillStyle = '#0c0c0d'; x.fillRect(0, 0, this.c.width, this.c.height);
    x.setTransform(this.k * this.dpr, 0, 0, this.k * this.dpr, this.ox * this.dpr, this.oy * this.dpr);
    x.imageSmoothingQuality = 'high';
    drawWall(x, this.holds, { gray: this.gray, k: this.k, sel: this.sel, lasso: this.lasso, lassoType: this.lassoType });
    this.onDraw?.();
  }
  down(e) {
    this.c.setPointerCapture?.(e.pointerId);
    const p = this.local(e); this.ptrs.set(e.pointerId, p);
    if (this.ptrs.size === 1) {
      const panBtn = e.pointerType === 'mouse' && e.button !== 0;
      this.g = { sx: p.x, sy: p.y, t: Date.now(), moved: false, ox: this.ox, oy: this.oy, pan: !this.edit || !this.drawMode || panBtn };
      this.lasso = null;
    } else if (this.ptrs.size === 2) {
      this.g = null; this.lasso = null;
      const [a, b] = [...this.ptrs.values()];
      this.pinch = { d: Math.hypot(a.x - b.x, a.y - b.y) || 1, mx: (a.x + b.x) / 2, my: (a.y + b.y) / 2, k: this.k, ox: this.ox, oy: this.oy };
      this.draw();
    }
  }
  move(e) {
    if (!this.ptrs.has(e.pointerId)) return;
    const p = this.local(e); this.ptrs.set(e.pointerId, p);
    if (this.pinch && this.ptrs.size >= 2) {
      const [a, b] = [...this.ptrs.values()], P = this.pinch;
      const d = Math.hypot(a.x - b.x, a.y - b.y), mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2;
      const nk = clamp(P.k * d / P.d, this.base, this.base * 10);
      const ix = (P.mx - P.ox) / P.k, iy = (P.my - P.oy) / P.k;
      this.k = nk; this.ox = mx - ix * nk; this.oy = my - iy * nk; this.clampPan(); this.draw();
      return;
    }
    const g = this.g; if (!g) return;
    if (!g.moved && Math.hypot(p.x - g.sx, p.y - g.sy) > 7) {
      g.moved = true;
      if (!g.pan) this.lasso = [this.toImg(g.sx, g.sy)];
    }
    if (!g.moved) return;
    if (g.pan) { this.ox = g.ox + p.x - g.sx; this.oy = g.oy + p.y - g.sy; this.clampPan(); this.draw(); }
    else { this.lasso.push(this.toImg(p.x, p.y)); this.draw(); }
  }
  up(e, cancel) {
    if (!this.ptrs.has(e.pointerId)) return;
    this.ptrs.delete(e.pointerId);
    if (this.ptrs.size < 2) this.pinch = null;
    const g = this.g;
    if (this.ptrs.size === 0 && g && !cancel) {
      if (!g.moved && Date.now() - g.t < 600) { const [ix, iy] = this.toImg(g.sx, g.sy); this.onTap(ix, iy); }
      else if (!g.pan && this.lasso) {
        const pts = simplify(this.lasso, 4 / this.k);
        if (pts.length >= 5) this.onLasso(pts);
      }
    }
    if (this.ptrs.size === 0) { this.g = null; this.lasso = null; this.draw(); }
  }
}

// ---------- Avatare ----------
function avatar(u, size = 36) {
  if (!u) return `<span class="av" style="--s:${size}px">?</span>`;
  if (u.photo) return `<span class="av" style="--s:${size}px"><img src="${esc(u.photo)}" alt=""></span>`;
  // alte Motive/Smileys werden auf eine neue Szene abgebildet
  const ic = iconOf(u);
  if (ic) return `<span class="av ico" style="--s:${size}px;background:${esc(u.color)}">${iconSvg(ic)}</span>`;
  const ini = (u.name || '?').trim().split(/\s+/).map(w => w[0]).join('').slice(0, 2).toUpperCase();
  return `<span class="av" style="--s:${size}px;background:${esc(u.color)}">${esc(ini)}</span>`;
}
const stampHtml = (date, grade, cls = '', flash = false) => `<span class="stamp ${cls}" style="--c:var(--${grade})">${flash ? 'FLASH' : 'SENT'}<small>${fmtDate(date)}</small></span>`;

// ---------- Dialoge ----------
const dlg = $('#dlg');
function openDialog(html, mount) {
  return new Promise(res => {
    dlg.innerHTML = `<form method="dialog" class="dl">${html}</form>`;
    let result = null;
    const done = v => { result = v; dlg.close(); };
    dlg.onclose = () => res(result);
    dlg.querySelector('form').addEventListener('submit', e => e.preventDefault());
    mount?.(dlg, done);
    dlg.showModal();
  });
}
function ask(title, text, ok = 'OK', danger = false) {
  return openDialog(`<h3>${esc(title)}</h3><p>${esc(text)}</p>
    <div class="acts"><button type="button" class="btn ghost" data-x>Abbrechen</button><button type="button" class="btn ${danger ? 'danger' : 'pri'}" data-ok>${esc(ok)}</button></div>`,
    (d, done) => { $('[data-x]', d).onclick = () => done(false); $('[data-ok]', d).onclick = () => done(true); });
}
function pickFile(input) {
  return new Promise(res => {
    input.value = ''; input.onchange = () => res(input.files[0] || null); input.click();
  });
}


// ---------- iPhone-Vollbild ----------
// Als Home-Bildschirm-App meldet iOS eine zu kleine Höhe, unten bleibt ein Streifen frei.
// Dort die echte Bildschirmhöhe nehmen.
function fixIosHeight() {
  if (!navigator.standalone) return;
  const land = matchMedia('(orientation: landscape)').matches;
  const h = land ? Math.min(screen.width, screen.height) : Math.max(screen.width, screen.height);
  if (h > innerHeight) document.documentElement.style.setProperty('--app-h', h + 'px');
  else document.documentElement.style.removeProperty('--app-h');
}
fixIosHeight(); addEventListener('resize', fixIosHeight); addEventListener('orientationchange', () => setTimeout(fixIosHeight, 300));

// ---------- Haptik ----------
// Android: Vibration-API. iPhone: Safari klopft nur, wenn der Finger direkt einen echten Schalter (<input switch>) trifft –
// per Skript ausgelöst klappt es nicht. Darum liegt über ausgewählten Knöpfen ein unsichtbarer Schalter; der Tipp geht an den Knopf weiter.
const CAN_VIBRATE = typeof navigator.vibrate === 'function';
const IS_IOS = /iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
function buzz(strong = false) {
  try { if (CAN_VIBRATE) navigator.vibrate(strong ? [18, 50, 28] : 9); } catch (e) {}
}
let lastBuzz = 0;
const tapTarget = e => { const t = e.target.closest?.('button,[data-b],a,.chip,label.check'); return t && !t.disabled ? t : null; };
if (CAN_VIBRATE) document.addEventListener('pointerdown', e => {
  if (!tapTarget(e) || performance.now() - lastBuzz < 60) return;
  lastBuzz = performance.now(); buzz();
}, { capture: true, passive: true });
if (IS_IOS && !CAN_VIBRATE) {
  // Nur Knöpfe, auf denen niemand zu scrollen anfängt: Ein Schalter fängt auch Wischbewegungen ab,
  // auf Boulder-Karten, Listen oder Chips würde Scrollen dann den Knopf auslösen.
  const HAP_SEL = '#top button,#tabs button,.fab,.icon-btn,.tbtn,.bhandle,.seg button,#dlg .acts button,#dlg .acc-list button';
  const addHap = el => {
    if (el.hapEl?.parentNode === el || el.closest('a,label,.hap-off,.wstamp')) return;
    const i = document.createElement('input');
    i.type = 'checkbox'; i.setAttribute('switch', ''); i.className = 'hap'; i.tabIndex = -1; i.setAttribute('aria-hidden', 'true');
    el.hapEl = i; el.appendChild(i);
  };
  const scan = () => document.querySelectorAll(HAP_SEL).forEach(addHap);
  let queued = false;
  new MutationObserver(() => { if (!queued) { queued = true; queueMicrotask(() => { queued = false; scan(); }); } })
    .observe(document.documentElement, { childList: true, subtree: true });
  scan();
  // Der Tipp landet auf dem Schalter: Absenden-Knöpfe in Formularen selbst auslösen
  document.addEventListener('click', e => {
    if (!e.target.classList?.contains('hap')) return;
    const btn = e.target.parentNode;
    if (btn.disabled) { e.preventDefault(); e.stopImmediatePropagation(); return; }
    if (btn.tagName === 'BUTTON' && btn.type === 'submit' && btn.form) queueMicrotask(() => btn.form.requestSubmit(btn));
  }, true);
}
document.addEventListener('touchstart', () => {}, { passive: true }); // :active-Zustand auf iOS aktivieren

// ---------- Personen ----------
async function editPerson(u) {
  const isNew = !u;
  const d = u ? { ...u } : { id: uid(), name: '', color: COLORS[S.users.length % COLORS.length], icon: ICON_KEYS[S.users.length % ICON_KEYS.length], photo: null, created: Date.now() };
  const ok = await openDialog(`
    <h3>${isNew ? 'Neue Person' : 'Person bearbeiten'}</h3>
    <div class="avprev"><span id="pv"></span><div class="row">
      <button type="button" class="btn ghost" id="ph">Foto wählen</button>
      <button type="button" class="btn ghost" id="phx" ${d.photo ? '' : 'hidden'}>Foto weg</button></div></div>
    <label class="field"><span>Name</span><input type="text" id="pn" maxlength="24" value="${esc(d.name)}" placeholder="z. B. Fabi" autocomplete="off"></label>
    <div class="field"><span>Farbe</span><div class="swatches">${COLORS.map(c => `<button type="button" data-c="${c}" style="background:${c}" class="${c === d.color ? 'on' : ''}" aria-label="Farbe ${c}"></button>`).join('')}<label class="cpick ${COLORS.includes(d.color) ? '' : 'on'}" aria-label="Eigene Farbe" style="--c:${esc(d.color)}"><input type="color" id="pc" value="${esc(d.color)}"></label></div></div>
    <div class="field"><span>Motiv</span><div class="icons" style="--c:${esc(d.color)}">${['', ...ICON_KEYS].map(k => `<button type="button" data-e="${k}" class="${k === (d.icon || d.emoji ? iconOf(d) || '' : '') ? 'on' : ''}" aria-label="${k ? AVATAR_ICONS[k][0] : 'Initialen'}" title="${k ? AVATAR_ICONS[k][0] : 'Initialen'}">${k ? iconSvg(k) : 'Aa'}</button>`).join('')}</div></div>
    ${!isNew && isAcc() && ACC.admin && d.id !== ACC.person ? '<button type="button" class="btn ghost wide" data-login style="margin-top:4px">Login verwalten …</button>' : ''}
    <div class="acts">${!isNew && S.users.length > 1 && (!isAcc() || (ACC.admin && d.id !== ACC.person)) ? '<button type="button" class="btn danger" data-del style="margin-right:auto">Löschen</button>' : ''}
      <button type="button" class="btn ghost" data-x>Abbrechen</button><button type="button" class="btn pri" data-ok>Speichern</button></div>`,
    (dl, done) => {
      const pv = () => { $('#pv', dl).innerHTML = avatar({ ...d, name: $('#pn', dl).value || '?' }, 64); $('#phx', dl).hidden = !d.photo; };
      pv();
      $('#pn', dl).oninput = pv;
      const setColor = (c, el) => {
        d.color = c; $$('[data-c]', dl).forEach(x => x.classList.toggle('on', x === el));
        $('.cpick', dl).classList.toggle('on', !el); $('.cpick', dl).style.setProperty('--c', c); $('.icons', dl).style.setProperty('--c', c); pv();
      };
      $$('[data-c]', dl).forEach(b => b.onclick = () => setColor(b.dataset.c, b));
      $('#pc', dl).oninput = e => setColor(e.target.value, null);
      $$('[data-e]', dl).forEach(b => b.onclick = () => { d.icon = b.dataset.e; delete d.emoji; d.photo = null; $$('[data-e]', dl).forEach(x => x.classList.toggle('on', x === b)); pv(); });
      $('#ph', dl).onclick = async () => {
        const f = await pickFile($('#filePick')); if (!f) return;
        d.photo = await squareThumb(f); pv();
      };
      $('#phx', dl).onclick = () => { d.photo = null; pv(); };
      $('[data-x]', dl).onclick = () => done(false);
      $('[data-del]', dl)?.addEventListener('click', () => done('del'));
      $('[data-login]', dl)?.addEventListener('click', () => done('login'));
      $('[data-ok]', dl).onclick = () => {
        const n = $('#pn', dl).value.trim(); if (!n) { $('#pn', dl).focus(); return; }
        d.name = n; done(true);
      };
      setTimeout(() => isNew && $('#pn', dl).focus(), 50);
    });
  if (ok === 'login') { await accMember(d.id); return null; }
  if (ok === 'del') {
    if (!await checkAdmin(`Zum Löschen von ${d.name} brauchst du das Admin-Passwort.`)) return null;
    if (!await ask('Person löschen?', `${d.name} und alle Stempel von ${d.name} werden gelöscht.${isAcc() ? ` Auch der Login von ${d.name} wird entfernt.` : ''}`, 'Löschen', true)) return null;
    if (isAcc()) try { await syncRpc('wandbuch_admin_remove', { p_token: ACC.token, p_person: d.id }); } catch (e) { toast(accErr(e)); return null; }
    S.users = S.users.filter(x => x.id !== d.id);
    S.sends = S.sends.filter(s => s.userId !== d.id);
    if (S.me === d.id) { S.me = S.users[0]?.id || null; saveMe(); }
    await saveData(); return null;
  }
  if (!ok) return null;
  if (isNew) S.users.push(d); else Object.assign(user(d.id), d);
  await saveData();
  return d;
}
async function squareThumb(file) {
  const url = URL.createObjectURL(file);
  try {
    const img = await loadImage(url), s = Math.min(img.naturalWidth, img.naturalHeight);
    const c = document.createElement('canvas'); c.width = c.height = 200;
    c.getContext('2d').drawImage(img, (img.naturalWidth - s) / 2, (img.naturalHeight - s) / 2, s, s, 0, 0, 200, 200);
    return c.toDataURL('image/jpeg', .82);
  } finally { URL.revokeObjectURL(url); }
}
async function chooseMe() {
  if (isAcc()) return accountSheet();
  const id = await openDialog(`<h3>Wer klettert gerade?</h3><p>Stempel auf diesem Gerät gehen an diese Person.</p>
    <div class="crew">${S.users.map(u => `<button type="button" class="person" data-u="${u.id}">${avatar(u, 40)}<span class="n">${esc(u.name)}</span>${u.id === S.me ? '<span class="tag">Ich</span>' : ''}</button>`).join('')}
    <button type="button" class="person" data-new><span class="av" style="--s:40px;background:var(--panel2);color:var(--ink)">+</span><span class="n">Neue Person</span></button></div>`,
    (d, done) => {
      $$('[data-u]', d).forEach(b => b.onclick = () => done(b.dataset.u));
      $('[data-new]', d).onclick = () => done('new');
    });
  if (id === 'new') { const u = await editPerson(); if (u) { S.me = u.id; saveMe(); } }
  else if (id) { S.me = id; saveMe(); }
  renderMe(); render();
}
function renderMe() {
  const u = user(S.me);
  $('#meBtn').hidden = needLogin();
  $('#meBtn').innerHTML = u ? `${avatar(u, 36)}<span>${esc(u.name)}</span>` : isAcc() && ACC.name ? `${avatar({ name: ACC.name }, 36)}<span>${esc(ACC.name)}</span>` : `<span class="av" style="--s:36px">?</span><span>Wer bist du?</span>`;
}

// ---------- Navigation ----------
let route = { tab: 'boulders' }, filter = { grade: 'all', open: false, fresh: false, retired: false };
let active = null; // aktive WallView
let keepView = null; // Zoom/Ausschnitt beim Neuzeichnen desselben Boulders
// Finger auf dem Bildschirm? Dann nicht neu zeichnen (Sync wartet bis zum Loslassen)
const touching = new Set();
addEventListener('pointerdown', e => touching.add(e.pointerId), true);
const release = e => { touching.delete(e.pointerId); if (!touching.size && SY.renderLater && !route.edit && !dlg.open) setTimeout(() => { if (!touching.size && SY.renderLater) render(); }, 50); };
addEventListener('pointerup', release, true); addEventListener('pointercancel', release, true);
dlg.addEventListener('close', () => setTimeout(() => { if (SY.renderLater && !dlg.open && !route.edit && !touching.size) render(); }, 0));
const TABS = ['boulders', 'sends', 'board', 'crew'];
function go(r) {
  const from = TABS.indexOf(route.tab), to = TABS.indexOf(r.tab), tabSwitch = !route.edit && !route.boulder && !r.edit && !r.boulder && from !== to;
  route = r; render(); $('#view').scrollTop = 0;
  // Inhalt gleitet aus der Richtung des neuen Tabs herein
  if (tabSwitch && from >= 0 && to >= 0 && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
    const v = $('#view'); v.classList.remove('in-l', 'in-r'); void v.offsetWidth; v.classList.add(to > from ? 'in-r' : 'in-l');
  }
}
$$('#tabs button').forEach(b => b.onclick = () => go({ tab: b.dataset.tab }));
$('#meBtn').onclick = chooseMe;
$('#setBtn').onclick = () => go({ tab: 'settings' });
// Zurück: nutzt den Browser-Verlauf, wenn die App selbst einen Eintrag angelegt hat, sonst direkt zur Liste
function back() { if (history.state && history.state.w) history.back(); else go(route.back || { tab: 'boulders' }); }
window.addEventListener('popstate', () => { if (route.boulder || route.edit) go(route.back || { tab: 'boulders' }); });

let updateReady = false;
function render() {
  if (updateReady && !route.edit) return location.reload();
  SY.renderLater = false;
  applyTheme();
  keepView = active?.boulderId && active.boulderId === route.boulder && !route.edit && active.fitted ? { k: active.k, ox: active.ox, oy: active.oy } : null;
  active?.destroy(); active = null;
  if (!route.edit) SAM.queue = SAM.queue.filter(j => j.urgent);
  document.body.classList.toggle('full', !!(route.edit || route.boulder));
  $$('#tabs button').forEach(b => b.classList.toggle('on', b.dataset.tab === route.tab));
  $('#tabs').style.setProperty('--i', Math.max(0, TABS.indexOf(route.tab)));
  $('#tabs').classList.toggle('none', !TABS.includes(route.tab));
  $('#setBtn').classList.toggle('on', route.tab === 'settings');
  updateNewBadge();
  const v = $('#view'); v.classList.remove('in-l', 'in-r');
  document.body.classList.toggle('login', needLogin());
  if (needLogin()) return renderLogin(v);
  if (!W.img) return renderOnboarding(v);
  if (route.edit) return renderEditor(v);
  if (route.boulder) return renderDetail(v);
  if (route.tab === 'sends') return renderSends(v);
  if (route.tab === 'board') return renderBoard(v);
  if (route.tab === 'crew') return renderCrew(v);
  if (route.tab === 'settings') return renderSettings(v);
  renderList(v);
}

// ---------- Onboarding ----------
function renderOnboarding(v) {
  v.innerHTML = `<div class="onb">
    <div class="art">${[['18%', '30%', 38, '#2fd05a'], ['44%', '22%', 30, '#fff'], ['62%', '48%', 34, '#fff'], ['30%', '70%', 22, '#b45cff'], ['76%', '14%', 36, '#ff3b3b'], ['54%', '78%', 20, '#b45cff']]
      .map(([l, t, s, c]) => `<span style="left:${l};top:${t};width:${s * 1.3}px;height:${s}px;--c:${c}"></span>`).join('')}</div>
    <h2>Eure Wand.<br>Eure Boulder.</h2>
    <p>Mach ein Foto von der ganzen Wand, möglichst frontal und gut ausgeleuchtet. Danach tippst du Griffe an und baust Boulder.</p>
    ${isAcc() && !ACC.admin ? `<p class="hint">${SY.busy || !SY.last ? 'Die Wand wird geladen …' : 'Noch kein Wandfoto. Das lädt der Admin hoch.'}</p>`
      : `<button class="btn pri wide" id="up">Wandfoto wählen</button>
    ${SYNC_CFG && !isAcc() ? '<button class="btn wide" id="join">Einladung zu einer Crew eingeben</button>' : ''}
    <button class="btn ghost wide" id="imp">Backup importieren</button>`}
  </div>`;
  $('#join', v)?.addEventListener('click', enterInvite);
  $('#up', v)?.addEventListener('click', changeWall);
  $('#imp', v)?.addEventListener('click', importData);
}
async function changeWall() {
  if (isAcc() && !ACC.admin) return toast('Nur der Admin kann das Wandfoto ersetzen.');
  const f = await pickFile($('#filePick')); if (!f) return;
  const data = await fileToWallData(f);
  const live = S.boulders.filter(b => !b.retired);
  const plan = live.length && W.img ? await planWallSwap(data, live) : { live: [] };
  if (!plan) return; // abgebrochen
  for (const b of plan.gone || []) if (!b.thumb) b.thumb = makeThumb(b.holds); // Vorschau noch von der alten Wand
  S.wall = { image: data, updated: Date.now() };
  await kvSet('wall', S.wall); syncSoon();
  await setWallImage(data);
  if (plan.live.length) {
    applyWallSwap(plan); await saveData();
    toast(plan.gone.length ? `${plan.keep.length} Boulder übernommen, ${plan.gone.length} abgebaut` : `Alle ${plan.keep.length} Boulder übernommen`);
  } else toast('Wandfoto gespeichert');
  if (!S.users.length) { const u = await editPerson(); if (u) { S.me = u.id; saveMe(); renderMe(); } }
  render();
}

// ---------- Neue Wand: Boulder automatisch übernehmen ----------
// Das neue Foto wird mit dem alten abgeglichen (wallmatch.js im Hintergrund). Ein Boulder wandert
// mit, wenn jeder seiner Griffe an der abgebildeten Stelle noch genauso aussieht; sonst gilt er als abgebaut.
function imageDataOf(img) {
  const c = document.createElement('canvas'); c.width = img.naturalWidth; c.height = img.naturalHeight;
  const x = c.getContext('2d'); x.drawImage(img, 0, 0);
  return { w: c.width, h: c.height, data: x.getImageData(0, 0, c.width, c.height).data };
}
function runWallMatch(oldImg, newImg, holds, points, onProgress) {
  return new Promise((res, rej) => {
    const w = new Worker('wallmatch.js'), a = imageDataOf(oldImg), b = imageDataOf(newImg);
    w.onmessage = e => {
      if (e.data.progress != null) return onProgress(e.data.progress);
      w.terminate(); e.data.error ? rej(new Error(e.data.error)) : res(e.data.result);
    };
    w.onerror = e => { w.terminate(); rej(e); };
    w.postMessage({ a, b, holds, points }, [a.data.buffer, b.data.buffer]);
  });
}
async function planWallSwap(data, live) {
  const newImg = await loadImage(data);
  const holds = live.flatMap(b => b.holds.map((h, i) => ({ id: `${b.id}:${i}`, pts: h.pts })));
  const ids = new Set(live.map(b => b.id));
  const points = S.sends.filter(x => x.pos && ids.has(x.boulderId)).map(x => ({ id: x.id, p: x.pos }));
  // Fortschritt (nicht wegklickbar)
  let close;
  const shown = openDialog(`<h3>Neue Wand wird geprüft</h3><p>Die App vergleicht jeden Griff deiner ${live.length} Boulder mit dem neuen Foto.</p><div class="prog"><i id="pg"></i></div>`, (d, done) => { close = done; });
  dlg.oncancel = e => e.preventDefault();
  let res = null;
  try { res = await runWallMatch(W.img, newImg, holds, points, p => { const el = $('#pg'); if (el) el.style.width = `${Math.round(p * 100)}%`; }); }
  catch (e) { res = null; }
  dlg.oncancel = null; close(); await shown;
  if (!res?.ok) {
    const force = await ask('Wand nicht wiedererkannt', `Das neue Foto lässt sich nicht mit der alten Wand abgleichen. Ersetzt du es trotzdem, kommen alle ${live.length} Boulder unter „Abgebaut“.`, 'Trotzdem ersetzen', true);
    if (!force || !await checkAdmin(`Dabei kommen ${live.length === 1 ? "der Boulder" : `alle ${live.length} Boulder`} unter „Abgebaut“. Dafür brauchst du das Admin-Passwort.`)) return null;
    return { live, keep: [], gone: live, res: null };
  }
  const byId = new Map(res.holds.map(h => [h.id, h]));
  const keep = [], gone = [];
  for (const b of live) {
    const miss = b.holds.filter((h, i) => !byId.get(`${b.id}:${i}`)?.ok).length;
    (miss ? gone : keep).push(b); b._miss = miss;
  }
  const ok = await openDialog(`<h3>Neue Wand</h3>
    <p>${keep.length === live.length ? `Alle ${live.length} Boulder passen auf die neue Wand und werden übernommen.` : `${keep.length} von ${live.length} Bouldern passen auf die neue Wand und werden übernommen.`}</p>
    ${gone.length ? `<p>Bei ${gone.length === 1 ? 'diesem Boulder fehlen' : 'diesen Bouldern fehlen'} Griffe. ${gone.length === 1 ? 'Er kommt' : 'Sie kommen'} unter „Abgebaut“ und ${gone.length === 1 ? 'bleibt' : 'bleiben'} im Leaderboard:</p>
      <ul class="golist">${gone.map(b => `<li><span class="grade g-${b.grade}">${GRADES[b.grade].label}</span><b>${esc(b.name)}</b><em>${b._miss} ${b._miss === 1 ? 'Griff fehlt' : 'Griffe fehlen'}</em></li>`).join('')}</ul>` : ''}
    <div class="acts"><button type="button" class="btn ghost" data-x>Abbrechen</button><button type="button" class="btn pri" data-ok>Neue Wand übernehmen</button></div>`,
    (d, done) => { $('[data-x]', d).onclick = () => done(false); $('[data-ok]', d).onclick = () => done(true); });
  live.forEach(b => delete b._miss);
  if (!ok) return null;
  if (gone.length && !await checkAdmin(`${gone.length === 1 ? "Ein Boulder kommt" : `${gone.length} Boulder kommen`} unter „Abgebaut“. Dafür brauchst du das Admin-Passwort.`)) return null;
  return { live, keep, gone, res };
}
function applyWallSwap(plan) {
  const holds = new Map((plan.res?.holds || []).map(h => [h.id, h])), pts = new Map((plan.res?.points || []).map(p => [p.id, p.p]));
  const keep = new Set(plan.keep.map(b => b.id)), now = Date.now();
  for (const b of plan.live) {
    if (keep.has(b.id)) {
      b.holds = b.holds.map((h, i) => ({ ...h, pts: holds.get(`${b.id}:${i}`).pts }));
      b.thumb = makeThumb(b.holds);
    } else b.retired = now; // Vorschaubild der alten Wand bleibt
  }
  for (const x of S.sends) if (keep.has(x.boulderId) && pts.has(x.id)) x.pos = pts.get(x.id);
}

// ---------- Boulder-Liste ----------
function renderList(v) {
  const me = S.me;
  const nLive = S.boulders.filter(b => !b.retired).length, nGone = S.boulders.length - nLive;
  if (!nGone) filter.retired = false;
  let list = S.boulders.filter(b => !b.retired === !filter.retired).sort((a, b) => (b.retired || b.created) - (a.retired || a.created));
  if (filter.grade !== 'all') list = list.filter(b => b.grade === filter.grade);
  if (filter.open && me) list = list.filter(b => !sendOf(me, b.id));
  if (filter.fresh) list = list.filter(isNew);
  // eigene Sends ans Ende, sonst bleibt die Reihenfolge (neueste zuerst)
  if (me) list = [...list.filter(b => !sendOf(me, b.id)), ...list.filter(b => sendOf(me, b.id))];
  const nNew = S.boulders.filter(isNew).length;
  v.innerHTML = `
    <div class="list-head"><div><h2>Boulder</h2><p>${nLive} an der Wand${nNew ? ` · <b class="newcount">${nNew} neu</b>` : ''}${nGone ? ` · ${nGone} abgebaut` : ''}</p></div></div>
    <div class="chips">
      ${[['all', 'Alle'], ...Object.entries(GRADES).map(([k, g]) => [k, g.label])].map(([k, l]) => `<button class="chip ${filter.grade === k ? 'on' : ''}" data-g="${k}">${l}</button>`).join('')}
      <button class="chip ${filter.fresh ? 'on' : ''}" data-fresh>Neu${nNew ? ` · ${nNew}` : ''}</button>
      <button class="chip ${filter.open ? 'on' : ''}" data-open>Noch offen</button>
      ${nGone ? `<button class="chip ${filter.retired ? 'on' : ''}" data-ret>Abgebaut</button>` : ''}
    </div>
    ${list.length ? `<div class="cards">${list.map(b => {
      const s = me && sendOf(me, b.id), n = sendsFor(b.id).length, setter = user(b.setter);
      return `<button class="card" data-b="${b.id}">
        <span class="th" style="background-image:url(${b.thumb})"></span>
        ${s ? `<span class="mini-stamp">${stampHtml(s.date, b.grade, 'sm', s.flash)}</span>` : ''}
        ${b.retired ? '<span class="gone-tag">Abgebaut</span>' : isNew(b) ? '<span class="new-tag">Neu</span>' : ''}
        <span class="meta"><h3>${esc(b.name)}</h3>
          <span class="sub"><span class="grade g-${b.grade}">${GRADES[b.grade].label}</span>
          <span>${n} ${n === 1 ? 'Send' : 'Sends'}</span>${setter ? `<span style="margin-left:auto;display:flex;align-items:center;gap:6px">${avatar(setter, 22)}${esc(setter.name)}</span>` : ''}</span></span>
      </button>`;
    }).join('')}</div>`
    : `<div class="empty"><h3>${filter.fresh && !nNew ? 'Nichts Neues' : nLive || filter.retired ? 'Nichts gefunden' : 'Noch keine Boulder'}</h3><p>${filter.fresh && !nNew ? 'Du hast alle Boulder schon angeschaut.' : nLive || filter.retired ? 'Ändere den Filter.' : 'Schraub den ersten: Griffe auf dem Foto antippen und fertig.'}</p></div>`}
    <button class="fab" id="new" aria-label="Neuer Boulder"><svg viewBox="0 0 24 24"><path d="M12 5v14M5 12h14"/></svg></button>`;
  $$('[data-g]', v).forEach(b => b.onclick = () => { filter.grade = b.dataset.g; render(); });
  $('[data-open]', v).onclick = () => { filter.open = !filter.open; render(); };
  $('[data-fresh]', v).onclick = () => { filter.fresh = !filter.fresh; render(); };
  $('[data-ret]', v)?.addEventListener('click', () => { filter.retired = !filter.retired; render(); });
  $$('[data-b]', v).forEach(b => b.onclick = () => { history.pushState({ w: 1 }, ''); go({ tab: 'boulders', boulder: b.dataset.b }); });
  $('#new', v).onclick = () => { history.pushState({ w: 1 }, ''); go({ tab: 'boulders', edit: 'new' }); };
}

// ---------- Boulder-Detail ----------
let justSent = null;
let barHidden = null; // Boulder, bei dem die untere Leiste eingeklappt ist
function renderDetail(v) {
  const b = boulder(route.boulder); if (!b) return go({ tab: 'boulders' });
  if (b.retired) return renderRetired(v, b);
  markSeen(b.id);
  const me = S.me, mine = me && sendOf(me, b.id), g = GRADES[b.grade], n = sendsFor(b.id).length, setter = user(b.setter);
  const feel = feelSummary(b.id);
  const pts = `${g.pts} ${g.pts === 1 ? 'Punkt' : 'Punkte'}`;
  if (barHidden !== b.id) barHidden = null;
  v.innerHTML = `<div class="bview ${barHidden ? 'bar-off' : ''}">
    <div class="bwall"><canvas id="wc"></canvas><div class="wstamps" id="ws"></div>
      <div class="btop">
        <button class="icon-btn glass" id="back" aria-label="Zurück"><svg viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7"/></svg></button>
        <h2>${esc(b.name)}</h2>
        ${canEditBoulder(b) ? '<button class="icon-btn glass" id="edit" aria-label="Bearbeiten"><svg viewBox="0 0 24 24"><path d="M4 20h4L19 9l-4-4L4 16z"/></svg></button>' : '<span style="width:44px"></span>'}
      </div>
    <div class="bbar">
      <button class="bhandle glass" id="bhide" aria-label="${barHidden ? 'Leiste einblenden' : 'Leiste ausblenden'}"><svg viewBox="0 0 24 24"><path d="m6 9 6 6 6-6"/></svg></button>
      <div class="bcard">
      <div class="binfo">
        <div class="bmeta"><span class="grade g-${b.grade}">${g.label} · ${pts}</span>
          ${setter ? `<span class="bset">${avatar(setter, 22)}<span>gesetzt von <b>${esc(setter.name)}</b></span></span>` : ''}</div>
        ${b.rules?.length ? `<div class="rules">${b.rules.map(r => `<span class="rule">${esc(r)}</span>`).join('')}</div>` : `<span class="norules">Keine Regeln</span>`}
        ${feel ? `<span class="feel-sum">Grad gefühlt: ${feel}</span>` : ''}
      </div>
      ${mine
        ? `<button class="sendit done" id="unsend" aria-label="Send entfernen"><span class="bstamp-av" style="--c:var(--${b.grade})"><span class="ws-in" style="--r:${stampRot(mine.id || b.id)}deg">${avatar(user(me), 46)}<b>${sendWord(mine)}</b></span><small>${fmtDate(mine.date)}</small></span></button>`
        : `<button class="sendit" id="send">Send it<small>${n ? `${n} ${n === 1 ? 'Send' : 'Sends'}` : `+${pts}`}</small></button>`}
    </div></div>
    </div>
  </div>`;
  const fresh = mine && justSent === b.id ? mine.id : null; justSent = null;
  const insets = () => ({ top: $('.btop', v)?.offsetHeight || 0, bottom: barHidden ? 0 : $('.bbar', v)?.offsetHeight || 0 });
  let wallStamps = null;
  active = new WallView($('#wc', v), { holds: b.holds, gray: true, cover: true, insets, view: keepView, onDraw: () => wallStamps?.update() });
  active.boulderId = b.id;
  wallStamps = mountWallStamps($('#ws', v), active, b, insets, fresh);
  $('#back', v).onclick = back;
  // untere Leiste ein-/ausklappen (Antippen des Griffs oder nach unten/oben wischen)
  const setBar = off => {
    barHidden = off ? b.id : null;
    $('.bview', v).classList.toggle('bar-off', off);
    $('#bhide', v).setAttribute('aria-label', off ? 'Leiste einblenden' : 'Leiste ausblenden');
    if (active) { active.clampPan?.(); active.draw(); }
  };
  $('#bhide', v).onclick = () => setBar(!barHidden);
  let sw = null;
  $('.bbar', v).addEventListener('pointerdown', e => { sw = { y: e.clientY, id: e.pointerId }; });
  $('.bbar', v).addEventListener('pointerup', e => {
    if (!sw || e.pointerId !== sw.id) return; const dy = e.clientY - sw.y; sw = null;
    if (dy > 40 && !barHidden) setBar(true); else if (dy < -40 && barHidden) setBar(false);
  });
  $('.bbar', v).addEventListener('pointercancel', () => { sw = null; });
  $('#edit', v)?.addEventListener('click', () => go({ tab: 'boulders', edit: b.id }));
  $('#send', v)?.addEventListener('click', async () => {
    if (!me) { await chooseMe(); if (!S.me) return; }
    if (sendOf(S.me, b.id)) return render();
    const r = await sendSheet(b, null); if (!r || sendOf(S.me, b.id)) return;
    S.sends.push({ id: uid(), userId: S.me, boulderId: b.id, date: Date.now(), ...r });
    justSent = b.id; buzz(true); await saveData(); render();
  });
  $('#unsend', v)?.addEventListener('click', async () => {
    const r = await sendSheet(b, mine); if (!r) return;
    if (r === 'del') {
      if (!await ask('Stempel entfernen?', 'Der Send wird aus dem Leaderboard genommen.', 'Entfernen', true)) return;
      S.sends = S.sends.filter(s => s !== mine);
    } else { Object.assign(mine, r); if (r.feel === undefined) delete mine.feel; }
    await saveData(); render();
  });
}

// Beim Senden: Flash? und wie fühlt sich der Grad an? Mit vorhandenem Send: ändern oder entfernen.
function sendSheet(b, s) {
  const g = GRADES[b.grade];
  let flash = !!s?.flash, feel = s?.feel;
  return openDialog(`<h3>${s ? 'Dein Send' : 'Send it!'}</h3>
    <p>${esc(b.name)} · ${g.label}</p>
    <label class="check flashpick"><input type="checkbox" id="sf" ${flash ? 'checked' : ''}><span>⚡ Flash<small>Im ersten Versuch geschafft · +${FLASH_BONUS} Punkt</small></span></label>
    <div class="field"><span>Wie fühlt sich ${g.label} hier an? (freiwillig)</span>
      <div class="seg feel">${FEEL.map(([k, l]) => `<button type="button" data-f="${k}" class="${feel === k ? 'on' : ''}">${l}</button>`).join('')}</div></div>
    <div class="acts">${s ? '<button type="button" class="btn danger" data-del>Entfernen</button><span style="flex:1"></span>' : ''}<button type="button" class="btn ghost" data-x>Abbrechen</button><button type="button" class="btn pri" data-ok>${s ? 'Speichern' : 'Eintragen'}</button></div>`,
    (d, done) => {
      $('#sf', d).onchange = e => { flash = e.target.checked; buzz(); };
      $$('[data-f]', d).forEach(x => x.onclick = () => {
        const k = +x.dataset.f; feel = feel === k ? undefined : k; buzz();
        $$('[data-f]', d).forEach(y => y.classList.toggle('on', +y.dataset.f === feel));
      });
      $('[data-x]', d).onclick = () => done(null);
      $('[data-del]', d)?.addEventListener('click', () => done('del'));
      $('[data-ok]', d).onclick = () => done(feel === undefined ? { flash } : { flash, feel });
    });
}
function feelSummary(bid) {
  const c = new Map(); for (const s of sendsFor(bid)) if (s.feel !== undefined && user(s.userId)) c.set(s.feel, (c.get(s.feel) || 0) + 1);
  return FEEL.filter(([k]) => c.get(k)).map(([k, l]) => `${c.get(k)}× ${k ? l.replace('Eher ', '') : 'passt'}`).join(' · ');
}

// Abgebaut: nur noch das Vorschaubild der alten Wand, kein Senden/Bearbeiten
function renderRetired(v, b) {
  const g = GRADES[b.grade], setter = user(b.setter), sends = sendsFor(b.id).filter(s => user(s.userId));
  v.innerHTML = `<div class="bview">
    <div class="bwall gone">${b.thumb ? `<img src="${b.thumb}" alt="">` : ''}
      <div class="btop">
        <button class="icon-btn glass" id="back" aria-label="Zurück"><svg viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7"/></svg></button>
        <h2>${esc(b.name)}</h2><span style="width:44px"></span>
      </div>
    <div class="bbar"><div class="bcard">
      <div class="binfo">
        <div class="bmeta"><span class="grade g-${b.grade}">${g.label} · ${g.pts} ${g.pts === 1 ? 'Punkt' : 'Punkte'}</span>
          ${setter ? `<span class="bset">${avatar(setter, 22)}<span>gesetzt von <b>${esc(setter.name)}</b></span></span>` : ''}</div>
        <span class="norules">Abgebaut am ${fmtDate(b.retired)} · ${sends.length} ${sends.length === 1 ? 'Send' : 'Sends'}</span>
        ${sends.length ? `<div class="gone-sends">${sends.map(s => avatar(user(s.userId), 28)).join('')}</div>` : ''}
      </div>
    </div></div>
    </div>
  </div>`;
  $('#back', v).onclick = back;
}

// ---------- Stempel auf der Wand ----------
// Jeder Send klebt als Stempel mit dem Avatar auf der Wand. Neue Stempel landen zufällig am Rand
// des sichtbaren Bereichs, möglichst nicht auf Griffen; verschieben per Ziehen.
const STAMP_PX = 60;
function stampRot(id) { let h = 0; for (const c of String(id)) h = (h * 31 + c.charCodeAt(0)) | 0; return (((h % 25) + 25) % 25) - 12; }
function placeStamps(view, sends, holds, ins) {
  const k = view.k, R = STAMP_PX / 2 / k, m = R * 1.25;
  let x0 = Math.max(0, -view.ox / k) + m, x1 = Math.min(W.w, (view.cw - view.ox) / k) - m;
  let y0 = Math.max(0, (ins.top - view.oy) / k) + m, y1 = Math.min(W.h, (view.ch - ins.bottom - view.oy) / k) - m;
  if (x1 < x0) x0 = x1 = (x0 + x1) / 2;
  if (y1 < y0) y0 = y1 = (y0 + y1) / 2;
  const boxes = holds.map(h => {
    let a = 1, b = 1, c = 0, d = 0;
    for (const [x, y] of h.pts) { a = Math.min(a, x); b = Math.min(b, y); c = Math.max(c, x); d = Math.max(d, y); }
    return [a * W.w, b * W.h, c * W.w, d * W.h];
  });
  const taken = sends.filter(s => s.pos).map(s => [s.pos[0] * W.w, s.pos[1] * W.h]);
  const clearance = (px, py) => Math.min(1e9,
    ...boxes.map(([a, b, c, d]) => Math.hypot(Math.max(a - px, 0, px - c), Math.max(b - py, 0, py - d)) - R),
    ...taken.map(([tx, ty]) => Math.hypot(px - tx, py - ty) - 2 * R));
  let changed = false;
  for (const s of sends) {
    if (s.pos) continue;
    const w = x1 - x0, h = y1 - y0, per = 2 * (w + h) || 1;
    let best = [x0, y0], bestC = -Infinity;
    for (let i = 0; i < 120; i++) {
      // zufälliger Punkt in einem schmalen Streifen entlang des Rands
      let d = Math.random() * per, px, py;
      const band = Math.random() * R * 1.5;
      if (d < w) { px = x0 + d; py = y0 + band; }
      else if ((d -= w) < h) { px = x1 - band; py = y0 + d; }
      else if ((d -= h) < w) { px = x1 - d; py = y1 - band; }
      else { d -= w; px = x0 + band; py = y1 - d; }
      const c = clearance(px, py);
      if (c > bestC) { bestC = c; best = [px, py]; }
      if (c > R * 0.6 && i > 20) break;
    }
    s.pos = [+(best[0] / W.w).toFixed(4), +(best[1] / W.h).toFixed(4)];
    taken.push(best); changed = true;
  }
  return changed;
}
function mountWallStamps(box, view, b, insets, freshId) {
  let placed = false;
  const els = new Map();
  const list = () => sendsFor(b.id).filter(s => user(s.userId));
  const pos = (el, s) => { el.style.transform = `translate(${s.pos[0] * W.w * view.k + view.ox - STAMP_PX / 2}px,${s.pos[1] * W.h * view.k + view.oy - STAMP_PX / 2}px)`; };
  function dragStamp(el, id) {
    let d = null;
    el.addEventListener('pointerdown', e => {
      e.stopPropagation(); el.setPointerCapture?.(e.pointerId);
      const s = S.sends.find(x => x.id === id); if (!s?.pos) return;
      d = { id: e.pointerId, x: e.clientX, y: e.clientY, p: [...s.pos], s, moved: false };
    });
    el.addEventListener('pointermove', e => {
      if (!d || e.pointerId !== d.id) return;
      const dx = e.clientX - d.x, dy = e.clientY - d.y;
      if (!d.moved && Math.hypot(dx, dy) < 6) return;
      if (!d.moved) { d.moved = true; el.classList.add('drag'); el.classList.remove('fresh'); }
      d.s.pos = [clamp(d.p[0] + dx / view.k / W.w, 0, 1), clamp(d.p[1] + dy / view.k / W.h, 0, 1)];
      pos(el, d.s);
    });
    const end = e => {
      if (!d || e.pointerId !== d.id) return;
      const { s, moved } = d; d = null; el.classList.remove('drag');
      if (moved) { s.pos = [+s.pos[0].toFixed(4), +s.pos[1].toFixed(4)]; buzz(); saveData(); }
      else { const u = user(s.userId); toast(`${u?.name || '?'} · ${s.flash ? 'Flash · ' : ''}${fmtDate(s.date)}`); }
    };
    el.addEventListener('pointerup', end); el.addEventListener('pointercancel', end);
  }
  box.innerHTML = list().map(s => {
    const u = user(s.userId);
    return `<button class="wstamp${s.id === freshId ? ' fresh' : ''}" data-s="${s.id}" style="--c:var(--${b.grade});--r:${stampRot(s.id)}deg" aria-label="Stempel von ${esc(u.name)}"><span class="ws-in">${avatar(u, 40)}<b>${sendWord(s)}</b></span></button>`;
  }).join('');
  $$('.wstamp', box).forEach(el => { els.set(el.dataset.s, el); dragStamp(el, el.dataset.s); });
  const update = () => {
    if (!view.fitted || !view.cw) return;
    if (!placed) { placed = true; if (placeStamps(view, list(), b.holds, insets())) saveData(); }
    for (const s of list()) { const el = els.get(s.id); if (el && s.pos) pos(el, s); }
  };
  update();
  return { update };
}

// ---------- Editor ----------
// Mehrfach antippen: Griff -> Tritt -> Start -> Top -> wieder weg
const CYCLE = ['hand', 'foot', 'start', 'top'];
function renderEditor(v) {
  const isNew = route.edit === 'new', orig = isNew ? null : boulder(route.edit);
  if (!isNew && (!orig || orig.retired || !canEditBoulder(orig))) return go({ tab: 'boulders' });
  const st = { holds: orig ? orig.holds.map(h => ({ type: h.type, pts: h.pts.map(p => [...p]) })) : [], undo: [], color: false, pend: new Set() };
  v.innerHTML = `<div class="editor">
    <div class="ebar">
      <button class="btn ghost" id="cancel">Abbrechen</button>
      <h2>${isNew ? 'Neuer Boulder' : esc(orig.name)}</h2>
      <button class="btn pri" id="next">Weiter</button>
    </div>
    <div class="ecanvas"><canvas id="ec"></canvas><div class="ehint"><span id="hint"></span></div></div>
    <div class="etools">
      <div class="cycle">${CYCLE.map(k => `<span style="--c:${HOLD[k].color}"><i></i>${HOLD[k].label}<b id="n-${k}"></b></span>`).join('<em>›</em>')}<em>›</em><span class="off">weg</span></div>
      <div class="row">
        <button class="icon-btn" id="undo" aria-label="Rückgängig"><svg viewBox="0 0 24 24"><path d="M9 14 4 9l5-5"/><path d="M4 9h10a6 6 0 0 1 0 12h-3"/></svg></button>
        <button class="tbtn" id="drawT" aria-pressed="false"><svg viewBox="0 0 24 24"><path d="M4 20h4L19 9l-4-4L4 16z"/></svg>Umfahren</button>
        <button class="icon-btn" id="colT" aria-label="Ganze Wand in Farbe zeigen"><svg viewBox="0 0 24 24"><path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/></svg></button>
        <button class="icon-btn" id="fit" aria-label="Ganze Wand"><svg viewBox="0 0 24 24"><path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/></svg></button>
      </div>
    </div></div>`;
  const view = active = new WallView($('#ec', v), {
    edit: true, gray: st.holds.length > 0, holds: st.holds,
    onTap: (ix, iy) => {
      // Treffer: im Griff, knapp daneben (Fingerbreite) oder an der Stelle eines noch laufenden Tipps
      const d = view.dpr, sx = (ix * view.k + view.ox) * d, sy = (iy * view.k + view.oy) * d, c = view.ctx, tol = 9 / view.k;
      const idx = [...st.holds.keys()].reverse();
      c.save(); c.lineWidth = 18 / view.k; // in Bildpixeln (Transformation ist aktiv)
      const hit = idx.find(i => c.isPointInPath(holdPath(st.holds[i]), sx, sy))
        ?? idx.find(i => st.holds[i]._at && Math.hypot(st.holds[i]._at[0] - ix, st.holds[i]._at[1] - iy) < tol * 2)
        ?? idx.find(i => c.isPointInStroke(holdPath(st.holds[i]), sx, sy));
      c.restore();
      push();
      if (hit !== undefined) {
        const h = st.holds[hit], next = CYCLE.indexOf(h.type) + 1;
        if (next >= CYCLE.length) st.holds.splice(hit, 1); else h.type = CYCLE[next];
        buzz(); return upd();
      }
      if (ix < 0 || iy < 0 || ix > W.w || iy > W.h) { st.undo.pop(); return; }
      // sofort: schnelle Farberkennung; dann ersetzt die KI-Erkennung die Form
      const quick = detectHold(ix, iy, Math.max(3, 10 / view.k));
      const h = { type: 'hand', pts: quick || circleHold('hand', ix, iy, .008).pts, _p: 1, _at: [ix, iy] };
      st.holds.push(h); buzz(); upd();
      const job = samDetect(ix, iy).catch(() => null).then(p => {
        delete h._p; delete h._at;
        if (!st.holds.includes(h)) return;
        if (p) h.pts = p;
        else if (!quick) { st.holds.splice(st.holds.indexOf(h), 1); toast('Griff nicht erkannt. Tipp: „Umfahren“ einschalten und selbst zeichnen'); }
        if (active === view) upd();
      });
      st.pend.add(job); job.finally(() => st.pend.delete(job));
    },
    onLasso: pts => {
      push(); buzz(); st.holds.push({ type: 'hand', pts: pts.map(([x, y]) => [clamp(x, 0, W.w) / W.w, clamp(y, 0, W.h) / W.h]) });
      upd();
    },
  });
  function push() { st.undo.push(JSON.stringify(st.holds)); if (st.undo.length > 80) st.undo.shift(); }
  function upd() {
    view.holds = st.holds; view.gray = !st.color && st.holds.length > 0; view.draw();
    $('#drawT', v).classList.toggle('on', view.drawMode); $('#drawT', v).setAttribute('aria-pressed', view.drawMode);
    $('#colT', v).style.color = st.color ? 'var(--accent-hi)' : '';
    $('#undo', v).style.opacity = st.undo.length ? 1 : .4;
    CYCLE.forEach(k => { const n = st.holds.filter(h => h.type === k).length; $('#n-' + k, v).textContent = n ? n : ''; });
    const pr = samProgress(), busy = st.holds.some(h => h._p);
    $('#hint', v).textContent = busy ? 'Griff wird erkannt …' : SAM.ok && pr.done < pr.all ? `KI lernt eure Wand kennen … ${pr.done}/${pr.all}` : view.drawMode ? 'Umfahre den Griff mit einem Finger' : st.holds.length ? 'Nochmal tippen = Art ändern' : 'Tippe auf die Griffe deines Boulders';
  }
  $('#drawT', v).onclick = () => { view.drawMode = !view.drawMode; upd(); };
  SAM.onProgress = () => { if (active === view) upd(); };
  samStart().then(() => { samPrefetch(); if (active === view) upd(); });
  $('#undo', v).onclick = () => { if (!st.undo.length) return; st.holds = JSON.parse(st.undo.pop()); upd(); };
  $('#colT', v).onclick = () => { st.color = !st.color; upd(); };
  $('#fit', v).onclick = () => view.fit();
  $('#cancel', v).onclick = async () => {
    if (st.undo.length && !await ask('Verwerfen?', 'Deine Änderungen gehen verloren.', 'Verwerfen', true)) return;
    orig ? go({ tab: 'boulders', boulder: orig.id }) : back();
  };
  $('#next', v).onclick = async () => {
    if (st.pend.size) { $('#next', v).disabled = true; await Promise.all([...st.pend]); $('#next', v).disabled = false; }
    if (!st.holds.length) return toast('Tippe zuerst ein paar Griffe an');
    const saved = await boulderDetails(orig, st.holds.map(({ type, pts }) => ({ type, pts })));
    if (saved === 'del') { back(); return; }
    if (saved) go({ tab: 'boulders', boulder: saved.id });
  };
  upd();
}
async function boulderDetails(orig, holds) {
  const d = { name: orig?.name || '', grade: orig?.grade || 'solid', rules: [...(orig?.rules || [])], notes: orig?.notes || '' };
  const miss = ['start', 'top'].filter(t => !holds.some(h => h.type === t)).map(t => HOLD[t].label);
  const r = await openDialog(`
    <h3>${orig ? 'Boulder bearbeiten' : 'Boulder speichern'}</h3>
    ${miss.length ? `<p>Hinweis: Es fehlt noch ${miss.join(' und ')}.</p>` : ''}
    <label class="field"><span>Name</span><input type="text" id="bn" maxlength="40" value="${esc(d.name)}" placeholder="z. B. Lila Laune" autocomplete="off"></label>
    <div class="field"><span>Grad</span><div class="seg">${Object.entries(GRADES).map(([k, g]) => `<button type="button" class="g-${k} ${d.grade === k ? 'on' : ''}" data-g="${k}">${g.label}<small>${g.pts} ${g.pts === 1 ? 'Punkt' : 'Punkte'}</small></button>`).join('')}</div></div>
    <div class="field"><span>Regeln</span><div class="row">${[...new Set([...RULES, ...d.rules])].map(x => `<button type="button" class="chip ${d.rules.includes(x) ? 'on' : ''}" data-r="${esc(x)}">${esc(x)}</button>`).join('')}</div></div>
    <label class="field"><span>Notiz (optional)</span><textarea id="bt" maxlength="300" placeholder="Beta, Tipps, eigene Regeln …">${esc(d.notes)}</textarea></label>
    <div class="acts">${orig ? '<button type="button" class="btn danger" data-del style="margin-right:auto">Löschen</button>' : ''}
      <button type="button" class="btn ghost" data-x>Zurück</button><button type="button" class="btn pri" data-ok>Speichern</button></div>`,
    (dl, done) => {
      $$('[data-g]', dl).forEach(b => b.onclick = () => { d.grade = b.dataset.g; $$('[data-g]', dl).forEach(x => x.classList.toggle('on', x === b)); });
      $$('[data-r]', dl).forEach(b => b.onclick = () => { const x = b.dataset.r; d.rules = d.rules.includes(x) ? d.rules.filter(y => y !== x) : [...d.rules, x]; b.classList.toggle('on'); });
      $('[data-x]', dl).onclick = () => done(null);
      $('[data-del]', dl)?.addEventListener('click', () => done('del'));
      $('[data-ok]', dl).onclick = () => {
        const n = $('#bn', dl).value.trim(); if (!n) { $('#bn', dl).focus(); return; }
        d.name = n; d.notes = $('#bt', dl).value.trim(); done('ok');
      };
    });
  if (r === 'del') {
    if (!await ask('Boulder löschen?', `„${d.name}“ und alle Stempel dazu werden gelöscht.`, 'Löschen', true)) return null;
    S.boulders = S.boulders.filter(b => b.id !== orig.id); S.sends = S.sends.filter(s => s.boulderId !== orig.id);
    await saveData(); toast('Boulder gelöscht'); return 'del';
  }
  if (r !== 'ok') return null;
  const b = orig || { id: uid(), created: Date.now(), setter: S.me };
  Object.assign(b, d, { holds, thumb: makeThumb(holds), updated: Date.now() });
  if (!orig) S.boulders.push(b);
  await saveData(); toast('Boulder gespeichert');
  return b;
}

// ---------- Leaderboard ----------
let period = 'all';
function renderBoard(v) {
  const since = period === 'month' ? new Date(new Date().getFullYear(), new Date().getMonth(), 1).getTime() : 0;
  const rows = S.users.map(u => {
    const c = { warmup: 0, solid: 0, project: 0 }; let pts = 0, fl = 0;
    S.sends.filter(s => s.userId === u.id && s.date >= since).forEach(s => {
      const b = boulder(s.boulderId); if (!b || (period === 'wall' && b.retired)) return;
      c[b.grade]++; pts += GRADES[b.grade].pts; if (s.flash) { fl++; pts += FLASH_BONUS; }
    });
    return { u, c, pts, fl, n: c.warmup + c.solid + c.project };
  }).sort((a, b) => b.pts - a.pts || b.c.project - a.c.project || b.n - a.n || a.u.name.localeCompare(b.u.name));
  const top = rows.filter(r => r.pts > 0).slice(0, 3);
  v.innerHTML = `
    <div class="list-head"><div><h2>Leaderboard</h2><p>${period === 'month' ? new Date().toLocaleDateString('de-DE', { month: 'long', year: 'numeric' }) : period === 'wall' ? 'Nur Boulder, die gerade an der Wand sind' : 'Seit Tag eins'}</p></div></div>
    <div class="chips">${[['all', 'Gesamt'], ['wall', 'Aktuelle Wand'], ['month', 'Dieser Monat']].map(([k, l]) => `<button class="chip ${period === k ? 'on' : ''}" data-p="${k}">${l}</button>`).join('')}</div>
    ${top.length >= 2 ? `<div class="podium">${[1, 0, 2].map(i => top[i] ? `<div class="pod p${i + 1}" data-u="${top[i].u.id}">${avatar(top[i].u, i ? 44 : 56)}<b>${esc(top[i].u.name)}</b><span>${top[i].pts} P</span><div class="bar">${i + 1}</div></div>` : '<div></div>').join('')}</div>` : ''}
    <div class="board">${rows.length ? rows.map((r, i) => `<div class="rank ${r.u.id === S.me ? 'mine' : ''}" data-u="${r.u.id}" data-p="${r.pts}">
      <span class="no">${i + 1}</span>${avatar(r.u, 42)}
      <span class="who"><b>${esc(r.u.name)}</b><span>${Object.keys(GRADES).map(k => `<em class="g-${k}">${r.c[k]}× ${GRADES[k].label}</em>`).join('')}${r.fl ? `<em class="fl">${r.fl}× ⚡</em>` : ''}</span></span>
      <span class="pts"><i>${r.pts}</i><small>Punkte</small></span></div>`).join('')
      : '<div class="empty"><h3>Noch niemand da</h3><p>Leg in der Crew Personen an.</p></div>'}</div>
    <div class="ptsinfo">${Object.values(GRADES).map(g => `<span>${g.label} = ${g.pts} ${g.pts === 1 ? 'Punkt' : 'Punkte'}</span>`).join('<span>·</span>')}<span>·</span><span>Flash = +${FLASH_BONUS}</span></div>`;
  $$('.chips [data-p]', v).forEach(b => b.onclick = () => { if (period === b.dataset.p) return; buzz(); switchBoard(v, b.dataset.p); });
  $$('.rank[data-u], .pod[data-u]', v).forEach(el => el.onclick = () => go({ tab: 'sends', user: el.dataset.u }));
}
// Zeitraum wechseln: Zeilen gleiten an ihren neuen Platz, Punkte zählen hoch/runter, Podest wächst nach
function switchBoard(v, p) {
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const old = new Map($$('.rank', v).map(el => [el.dataset.u, { y: el.getBoundingClientRect().top, p: +el.dataset.p }]));
  const oldPod = new Map($$('.pod', v).map(el => [el.dataset.u, el.className]));
  period = p; render();
  if (calm) return;
  const ease = 'cubic-bezier(.2,.8,.2,1)';
  $$('.rank', v).forEach(el => {
    const o = old.get(el.dataset.u); if (!o) return;
    const dy = o.y - el.getBoundingClientRect().top;
    if (Math.abs(dy) > 1) el.animate([{ transform: `translateY(${dy}px)` }, { transform: 'none' }], { duration: 520, easing: ease });
    const to = +el.dataset.p, num = $('.pts i', el);
    if (o.p !== to) {
      const t0 = performance.now();
      const tick = t => { const k = Math.min(1, (t - t0) / 520), e = 1 - Math.pow(1 - k, 3); num.textContent = Math.round(o.p + (to - o.p) * e); if (k < 1) requestAnimationFrame(tick); };
      requestAnimationFrame(tick);
      num.animate([{ transform: 'scale(1.18)', color: 'var(--accent-hi)' }, { transform: 'none' }], { duration: 520, easing: ease });
    }
  });
  $$('.pod', v).forEach((el, i) => {
    if (oldPod.get(el.dataset.u) === el.className) return; // gleicher Platz → bleibt ruhig
    $('.bar', el)?.animate([{ transform: 'scaleY(.4)', opacity: .5 }, { transform: 'none', opacity: 1 }], { duration: 480, easing: ease, delay: i * 40 });
    $$('.av, b, span', el).forEach(x => x.animate([{ opacity: 0, transform: 'translateY(8px)' }, { opacity: 1, transform: 'none' }], { duration: 380, easing: ease, delay: 80 + i * 40, fill: 'backwards' }));
  });
  $('.list-head p', v)?.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 250 });
}

// ---------- Sends ----------
const ptsOf = s => { const b = boulder(s.boulderId); return b ? GRADES[b.grade].pts + (s.flash ? FLASH_BONUS : 0) : 0; };
function renderSends(v) {
  const uid_ = user(route.user) ? route.user : user(S.me) ? S.me : S.users[0]?.id, u = user(uid_), mine = uid_ === S.me;
  if (!u) { v.innerHTML = '<div class="list-head"><div><h2>Sends</h2></div></div><div class="empty"><h3>Noch niemand da</h3><p>Leg in der Crew Personen an.</p></div>'; return; }
  const list = S.sends.filter(s => s.userId === uid_ && boulder(s.boulderId)).sort((a, b) => b.date - a.date);
  const c = { warmup: 0, solid: 0, project: 0 }; let pts = 0, fl = 0;
  list.forEach(s => { c[boulder(s.boulderId).grade]++; pts += ptsOf(s); if (s.flash) fl++; });
  const live = S.boulders.filter(b => !b.retired), done = live.filter(b => sendOf(uid_, b.id));
  const byG = g => [live.filter(b => b.grade === g).length, done.filter(b => b.grade === g).length];
  const pct = live.length ? Math.round(done.length / live.length * 100) : 0;
  // nach Monat gruppiert, neueste zuerst
  const groups = []; let last = '';
  list.forEach(s => { const m = new Date(s.date).toLocaleDateString('de-DE', { month: 'long', year: 'numeric' }); if (m !== last) groups.push({ m, items: [] }), last = m; groups.at(-1).items.push(s); });
  v.innerHTML = `
    <div class="list-head"><div><h2>${mine ? 'Meine Sends' : 'Sends'}</h2><p>${mine ? 'Alles, was du schon geschafft hast' : `Alles, was ${esc(u.name)} schon geschafft hat`}</p></div></div>
    ${S.users.length > 1 ? `<div class="whos">${S.users.map(x => `<button class="who ${x.id === uid_ ? 'on' : ''}" data-who="${x.id}" aria-label="${esc(x.name)}">${avatar(x, 40)}<span>${esc(x.id === S.me ? 'Ich' : x.name)}</span></button>`).join('')}</div>` : ''}
    <div class="sstats">
      <div><b>${pts}</b><span>Punkte</span></div>
      <div><b>${list.length}</b><span>${list.length === 1 ? 'Send' : 'Sends'}</span></div>
      <div><b>${fl}</b><span>${fl === 1 ? 'Flash' : 'Flashes'}</span></div>
    </div>
    ${live.length ? `<div class="sprog">
      <div class="sp-top"><b>Aktuelle Wand</b><span>${done.length} von ${live.length} · ${pct} %</span></div>
      <div class="sp-bar">${Object.keys(GRADES).map(g => { const [n, d] = byG(g); return n ? `<i class="g-${g}" style="flex:${n}"><em style="width:${d / n * 100}%"></em></i>` : ''; }).join('')}</div>
      <div class="sp-leg">${Object.keys(GRADES).map(g => { const [n, d] = byG(g); return n ? `<span class="g-${g}">${GRADES[g].label} ${d}/${n}</span>` : ''; }).join('')}</div>
    </div>` : ''}
    ${groups.length ? groups.map(gr => `<h4 class="smonth">${gr.m}</h4><div class="slist">${gr.items.map(s => {
      const b = boulder(s.boulderId), g = GRADES[b.grade];
      return `<button class="srow" data-sb="${b.id}">
        <span class="th" style="background-image:url(${b.thumb})"></span>
        <span class="si"><b>${esc(b.name)}</b><span><span class="grade g-${b.grade}">${g.label}</span><span class="pp">+${ptsOf(s)} P</span>${b.retired ? '<span class="gone">Abgebaut</span>' : ''}</span></span>
        ${stampHtml(s.date, b.grade, 'sm', s.flash)}
      </button>`;
    }).join('')}</div>`).join('')
    : `<div class="empty"><h3>Noch keine Sends</h3><p>${mine ? 'Such dir an der Wand einen Boulder aus. Wenn du ihn geschafft hast, tipp auf „Geschafft“.' : `${esc(u.name)} hat noch nichts geschafft.`}</p></div>`}`;
  $$('[data-who]', v).forEach(b => b.onclick = () => { if (b.dataset.who !== uid_) go({ tab: 'sends', user: b.dataset.who }); });
  $$('[data-sb]', v).forEach(b => b.onclick = () => { history.pushState({ w: 1 }, ''); go({ tab: 'boulders', boulder: b.dataset.sb, back: { tab: 'sends', user: uid_ } }); });
  $('.who.on', v)?.scrollIntoView({ inline: 'center', block: 'nearest' });
}

// ---------- Crew ----------
function renderCrew(v) {
  v.innerHTML = `
    <div class="list-head"><div><h2>Crew</h2><p>${S.users.length} ${S.users.length === 1 ? "Person" : "Personen"}${isAcc() ? "" : " · kein Login nötig"}</p></div></div>
    <div class="crew">${S.users.map(u => {
      const n = S.sends.filter(s => s.userId === u.id).length, set = S.boulders.filter(b => b.setter === u.id).length;
      return `<button class="person" data-u="${u.id}">${avatar(u, 44)}<span class="n">${esc(u.name)}<span>${n} ${n === 1 ? "Send" : "Sends"} · ${set} geschraubt</span></span><span class="tags" data-t="${u.id}">${u.id === S.me ? '<span class="tag">Ich</span>' : ''}</span></button>`;
    }).join('')}
    ${!isAcc() || ACC.admin ? '<button class="btn ghost wide" id="add">+ Person hinzufügen</button>' : ''}</div>
    ${isAcc() && ACC.admin ? '<p class="crew-note">Personen ohne Login können sich mit dem Einladungslink registrieren und sich dabei auswählen.</p>' : ''}`;
  $$('[data-u]', v).forEach(b => b.onclick = async () => {
    const u = user(b.dataset.u);
    if (!canEditPerson(u)) return toast(`Das kann nur ${u.name} selbst oder der Admin ändern.`);
    await editPerson(u); renderMe(); render();
  });
  if (isAcc()) crewTags(v);
  $('#add', v)?.addEventListener('click', async () => { const u = await editPerson(); if (u && !S.me) { S.me = u.id; saveMe(); } renderMe(); render(); });
}
// ---------- Einstellungen ----------
function renderSettings(v) {
  v.innerHTML = `
    <div class="list-head"><div><h2>Einstellungen</h2><p>Farbe, Wand, Synchronisation &amp; Admin</p></div></div>
    <h3 style="margin:8px 0 10px;font-size:20px">Farbe der App</h3>
    <div class="box theme">
      <label class="check"><input type="checkbox" id="tsync" ${THEME.sync ? 'checked' : ''}><span>Mit meiner Avatarfarbe synchronisieren</span></label>
      <div class="swatches ${THEME.sync ? 'off' : ''}" id="tsw">${[THEME_DEFAULT, ...COLORS].map(c => `<button type="button" data-tc="${c}" style="background:${c}" class="${!THEME.sync && c === THEME.color ? 'on' : ''}" aria-label="Farbe ${c}"></button>`).join('')}<label class="cpick ${THEME.sync || [THEME_DEFAULT, ...COLORS].includes(THEME.color) ? '' : 'on'}" aria-label="Eigene Farbe" style="--c:${esc(THEME.color)}"><input type="color" id="tpc" value="${esc(THEME.color)}"></label></div>
      <p class="hint">Gilt nur auf diesem Gerät.</p>
    </div>
    <h3 style="margin:28px 0 10px;font-size:20px">Wand</h3>
    <div class="box"><img class="walltn" src="${W.img.src}" alt="Wandfoto">${isAcc() && !ACC.admin ? '<p>Das Wandfoto kann nur der Admin ersetzen.</p>' : '<button class="btn" id="wall">Wandfoto ersetzen</button>'}</div>
    <h3 style="margin:28px 0 10px;font-size:20px">Synchronisation</h3>
    <div class="box sync">
      <p class="syncline"><i class="dot ${SY.crew && SYNC_CFG ? 'on' : ''}"></i><span id="syncState"></span></p>
      ${isAcc() ? accSyncHtml() : !SYNC_CFG ? '' : SY.crew
        ? `<p>Alle Geräte in eurer Crew sehen dieselben Boulder, Personen und Stempel. Neue Leute holst du mit dem Einladungslink dazu.</p>
           <button class="btn pri" id="inv">Einladungslink teilen</button>
           <div class="row"><button class="btn ghost" id="snow">Jetzt abgleichen</button><button class="btn ghost" id="sleave">Crew verlassen</button></div>`
        : `<p>Starte eine Crew und schick den Einladungslink an alle. Danach gleichen sich eure Geräte automatisch ab. Hast du schon einen Link bekommen, tippe auf „Einladung eingeben“ und füge ihn ein.</p>
           <div class="row"><button class="btn pri" id="snew">Crew starten</button><button class="btn" id="sjoin">Einladung eingeben</button></div>`}
    </div>
    ${isAcc() ? accAdminHtml() : `    <h3 style="margin:28px 0 10px;font-size:20px">Admin</h3>
    <div class="box">
      <p>${S.cfg?.admin ? 'Ein Admin-Passwort ist gesetzt. Es wird vor dem Löschen einer Person abgefragt und wenn beim Ersetzen des Wandfotos Boulder abgebaut werden.' : 'Noch kein Admin-Passwort. Es wird beim ersten Mal festgelegt, wenn es gebraucht wird – oder hier.'}</p>
      <button class="btn" id="adm">${S.cfg?.admin ? 'Admin-Passwort ändern' : 'Admin-Passwort festlegen'}</button>
    </div>`}
    <h3 style="margin:28px 0 10px;font-size:20px">Backup</h3>
    <div class="box">
      <p>Sicherung als Datei. Beim Import werden die Daten zusammengeführt.</p>
      <div class="row"><button class="btn" id="exp">Exportieren</button>${!isAcc() || ACC.admin ? '<button class="btn" id="imp">Importieren</button>' : ''}</div>
    </div>
    <h3 style="margin:28px 0 10px;font-size:20px">Als App installieren</h3>
    <div class="box"><p><b style="color:var(--ink)">iPhone/iPad:</b> In Safari auf Teilen tippen, dann „Zum Home-Bildschirm“.<br><b style="color:var(--ink)">Android:</b> Im Chrome-Menü „App installieren“ wählen.<br><b style="color:var(--ink)">Computer:</b> Install-Symbol in der Adressleiste.</p></div>`;
  $('#wall', v)?.addEventListener('click', changeWall);
  const setTheme = (c, el) => {
    if (c) THEME.color = c;
    $$('[data-tc]', v).forEach(x => x.classList.toggle('on', !THEME.sync && x === el));
    const cp = $('.cpick', $('#tsw', v)); cp.classList.toggle('on', !THEME.sync && !el); cp.style.setProperty('--c', THEME.color);
    $('#tsw', v).classList.toggle('off', THEME.sync);
    saveTheme(); applyTheme();
  };
  $('#tsync', v).onchange = e => { THEME.sync = e.target.checked; const el = $$('[data-tc]', v).find(x => x.dataset.tc === THEME.color); setTheme(null, el || null); };
  $$('[data-tc]', v).forEach(b => b.onclick = () => setTheme(b.dataset.tc, b));
  $('#tpc', v).oninput = e => setTheme(e.target.value, null);
  $('#exp', v).onclick = exportData;
  $('#adm', v)?.addEventListener('click', async () => {
    if (S.cfg?.admin && !await checkAdmin('Gib zuerst das bisherige Admin-Passwort ein.')) return;
    if (await setAdminPassword(S.cfg?.admin ? 'Admin-Passwort ändern' : 'Admin-Passwort festlegen', 'Wird vor dem Löschen einer Person abgefragt und wenn beim Ersetzen des Wandfotos Boulder abgebaut werden, auf allen Geräten der Crew.')) render();
  });
  $('#areset', v)?.addEventListener('click', accMembers);
  $('#aout', v)?.addEventListener('click', accLogout);
  $('#apw', v)?.addEventListener('click', accChangePw);
  $('#imp', v)?.addEventListener('click', importData);
  syncStatus();
  $('#snew', v)?.addEventListener('click', async () => {
    await syncJoin(newCrewCode()); render();
    if (SY.err) return toast(SY.err);
    await shareInvite();
  });
  $('#inv', v)?.addEventListener('click', shareInvite);
  $('#sjoin', v)?.addEventListener('click', enterInvite);
  $('#snow', v)?.addEventListener('click', async () => { $('#syncState').textContent = 'Wird abgeglichen …'; await syncNow(); toast(SY.err || 'Alles synchron'); });
  $('#sleave', v)?.addEventListener('click', async () => {
    if (!await ask('Crew verlassen?', 'Dieses Gerät gleicht sich dann nicht mehr ab. Die Daten hier bleiben erhalten. Mit dem Einladungslink kommst du jederzeit wieder rein.', 'Verlassen', true)) return;
    await syncLeave(); render();
  });
}
function exportData() {
  const data = { app: 'wandbuch', version: 1, exported: Date.now(), wall: S.wall, boulders: S.boulders, users: S.users, sends: S.sends };
  const blob = new Blob([JSON.stringify(data)], { type: 'application/json' });
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob);
  a.download = `scheune-${new Date().toLocaleDateString('sv-SE')}.json`;
  document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 5000);
}
async function importData() {
  if (isAcc() && !ACC.admin) return toast('Importieren kann nur der Admin.');
  const f = await pickFile($('#jsonPick')); if (!f) return;
  let d; try { d = JSON.parse(await f.text()); } catch (e) { return toast('Datei konnte nicht gelesen werden'); }
  if (d?.app !== 'wandbuch') return toast('Das ist kein Scheune-Backup');
  const merge = (a, b, newer) => { const m = new Map(a.map(x => [x.id, x])); (b || []).forEach(x => { const o = m.get(x.id); if (!o || newer(x, o)) m.set(x.id, x); }); return [...m.values()]; };
  const byUpd = (x, o) => (x.updated || x.created || 0) >= (o.updated || o.created || 0);
  if (d.wall?.image && (!S.wall || (d.wall.updated || 0) > (S.wall.updated || 0))) { S.wall = d.wall; await kvSet('wall', S.wall); await setWallImage(S.wall.image); }
  S.users = merge(S.users, d.users, byUpd);
  S.boulders = merge(S.boulders, d.boulders, byUpd);
  // Sends: pro Person und Boulder nur einer, der frühere gewinnt
  const sm = new Map();
  [...S.sends, ...(d.sends || [])].forEach(s => { const k = s.userId + '|' + s.boulderId, o = sm.get(k); if (!o || s.date < o.date) sm.set(k, s); });
  S.sends = [...sm.values()];
  await saveData();
  if (!S.me && S.users.length) await chooseMe();
  toast('Import fertig'); renderMe(); render();
}

// ---------- Synchronisation ----------
// Alle Geräte einer Crew teilen sich einen Crew-Code (steht im Einladungslink).
// Jeder Datensatz (Person, Boulder, Send, Wandfoto) wird einzeln abgeglichen; die neuere Änderung gewinnt.
const SYNC_CFG = window.WANDBUCH_SYNC && window.WANDBUCH_SYNC.url && window.WANDBUCH_SYNC.key ? window.WANDBUCH_SYNC : null;
const SY = { crew: null, cursor: 0, snap: {}, busy: null, again: false, last: 0, err: '', timer: 0, renderLater: false };
const PART = 300000; // Wandfoto in Stücke à 300 kB

// gleiche Daten -> gleicher Text, egal in welcher Reihenfolge die Felder stehen (die Datenbank sortiert sie um)
function stableStr(v) {
  if (Array.isArray(v)) return '[' + v.map(stableStr).join(',') + ']';
  if (v && typeof v === 'object') return '{' + Object.keys(v).filter(k => v[k] !== undefined).sort().map(k => JSON.stringify(k) + ':' + stableStr(v[k])).join(',') + '}';
  return JSON.stringify(v ?? null);
}
function hashStr(s) { let h = 5381; for (let i = 0; i < s.length; i++) h = (h * 33 ^ s.charCodeAt(i)) >>> 0; return h.toString(36) + ':' + s.length; }

function syncRecords() {
  const m = new Map();
  for (const u of S.users) m.set('user:' + u.id, u);
  // abgebaute Boulder behalten ihr Vorschaubild der alten Wand → das muss mit
  for (const b of S.boulders) { const { thumb, ...rest } = b; m.set('boulder:' + b.id, b.retired ? b : rest); }
  for (const k in S.cfg || {}) m.set('cfg:' + k, S.cfg[k]);
  for (const s of S.sends) m.set('send:' + s.id, s);
  if (S.wall?.image) {
    const img = S.wall.image, n = Math.ceil(img.length / PART), u = S.wall.updated || 0;
    m.set('wall', { updated: u, parts: n });
    for (let i = 0; i < n; i++) m.set(`wallpart:${u}:${i}`, { s: img.slice(i * PART, (i + 1) * PART) });
  }
  return m;
}
const recHash = (k, d) => k.startsWith('wallpart:') ? k : hashStr(stableStr(d));

async function syncRpc(fn, body) {
  const h = { apikey: SYNC_CFG.key, 'Content-Type': 'application/json' };
  if (SYNC_CFG.key.startsWith('eyJ')) h.Authorization = 'Bearer ' + SYNC_CFG.key; // alte Supabase-Schlüssel (JWT)
  const r = await fetch(SYNC_CFG.url.replace(/\/$/, '') + '/rest/v1/rpc/' + fn, { method: 'POST', headers: h, body: JSON.stringify(body), cache: 'no-store' });
  if (!r.ok) {
    let m = ''; try { m = (await r.json()).message || ''; } catch (e) {}
    const err = new Error(m || 'Server antwortet mit ' + r.status); err.status = r.status; err.code = m; throw err;
  }
  return r.status === 204 ? null : r.json();
}
const saveSync = () => kvSet('sync', { crew: SY.crew, cursor: SY.cursor, snap: SY.snap });

async function syncPush() {
  const local = syncRecords(), out = [], now = Date.now();
  for (const [k, d] of local) {
    const h = recHash(k, d), o = SY.snap[k];
    if (!o || o.del || o.h !== h) out.push({ k, data: d, upd: Math.max(now, (o?.upd || 0) + 1), h });
  }
  const wallU = S.wall?.updated || 0;
  for (const k in SY.snap) if (!SY.snap[k].del && !local.has(k) && !(k.startsWith('wallpart:') && +k.split(':')[1] >= wallU)) out.push({ k, data: null, del: true, upd: Math.max(now, SY.snap[k].upd + 1) });
  // in Paketen bis ca. 900 kB hochladen
  let batch = [], size = 0;
  const acc = isAcc();
  const flush = async () => {
    if (!batch.length) return;
    const rows = batch.map(({ h, ...r }) => r);
    const rej = new Set(acc ? await syncRpc('wandbuch_push2', { p_token: ACC.token, p_rows: rows }) || [] : (await syncRpc('wandbuch_push', { p_crew: SY.crew, p_rows: rows }), []));
    for (const r of batch) if (!rej.has(r.k)) SY.snap[r.k] = r.del ? { del: true, upd: r.upd } : { h: r.h, upd: r.upd };
    if (rej.size) (SY.rejected ||= []).push(...rej); // keine Rechte → Stand vom Server holen
    batch = []; size = 0; await saveSync();
  };
  for (const r of out) {
    if (acc && !ACC.admin && (r.k === 'wall' || r.k.startsWith('wallpart:') || r.k.startsWith('cfg:'))) continue; // darf nur der Admin
    const len = r.data?.s ? r.data.s.length : 2000;
    if (size + len > 900000) await flush();
    batch.push(r); size += len;
  }
  await flush();
  return out.length;
}

async function syncPull() {
  const rows = [];
  for (;;) {
    const page = isAcc() ? await syncRpc('wandbuch_pull2', { p_token: ACC.token, p_since: SY.cursor, p_limit: 200 })
      : await syncRpc('wandbuch_pull', { p_crew: SY.crew, p_since: SY.cursor, p_limit: 200 });
    rows.push(...page);
    if (page.length) SY.cursor = page[page.length - 1].seq;
    if (page.length < 200) break;
  }
  if (!rows.length) return 0;
  const local = syncRecords();
  const unsynced = k => { const d = local.get(k), o = SY.snap[k]; return d ? !o || o.del || o.h !== recHash(k, d) : !!(o && !o.del); };
  let changed = 0, wallRow = null; const parts = new Map();
  for (const r of rows) {
    if (r.k.startsWith('wallpart:')) { if (!r.del) parts.set(r.k, r.data.s); SY.snap[r.k] = r.del ? { del: true, upd: r.upd } : { h: r.k, upd: r.upd }; continue; }
    if (unsynced(r.k)) continue; // lokale Änderung ist noch unterwegs und gewinnt
    const [kind, id] = r.k.split(/:(.*)/s);
    SY.snap[r.k] = r.del ? { del: true, upd: r.upd } : { h: recHash(r.k, r.data), upd: r.upd };
    if (kind === 'wall') { if (!r.del) wallRow = r.data; continue; }
    if (kind === 'cfg') { S.cfg ||= {}; if (r.del) delete S.cfg[id]; else S.cfg[id] = r.data; changed++; continue; }
    const list = kind === 'user' ? 'users' : kind === 'boulder' ? 'boulders' : kind === 'send' ? 'sends' : null;
    if (!list) continue;
    const i = S[list].findIndex(x => x.id === id);
    if (r.del) { if (i >= 0) { S[list].splice(i, 1); changed++; } continue; }
    const rec = { ...r.data };
    if (kind === 'boulder' && i >= 0) {
      const old = S[list][i];
      // Vorschau behalten, solange die Griffe gleich sind; abgebaute bringen ihre eigene mit
      if (!rec.thumb) rec.thumb = !rec.retired && stableStr(old.holds) !== stableStr(rec.holds) ? null : old.thumb;
    }
    if (i >= 0) S[list][i] = rec; else S[list].push(rec);
    changed++;
  }
  // neues Wandfoto zusammensetzen (Stücke können auch schon früher gekommen sein)
  if (wallRow && (wallRow.updated || 0) !== (S.wall?.updated || 0)) {
    const got = [];
    for (let i = 0; i < wallRow.parts; i++) got.push(parts.get(`wallpart:${wallRow.updated}:${i}`) ?? SY.parts?.get(`wallpart:${wallRow.updated}:${i}`));
    if (got.every(x => typeof x === 'string')) {
      S.wall = { image: got.join(''), updated: wallRow.updated };
      await kvSet('wall', S.wall);
      try { await setWallImage(S.wall.image); } catch (e) {}
      S.boulders.forEach(b => { if (!b.retired) b.thumb = null; }); changed++;
    } else { SY.parts = new Map([...(SY.parts || []), ...parts]); delete SY.snap.wall; } // beim nächsten Mal nochmal
  }
  if (W.img) S.boulders.forEach(b => { if (!b.thumb && !b.retired) b.thumb = makeThumb(b.holds); });
  // pro Person und Boulder nur ein Send (der frühere gewinnt)
  const seen = new Map();
  S.sends.sort((a, b) => a.date - b.date);
  S.sends = S.sends.filter(s => { const k = s.userId + '|' + s.boulderId; if (seen.has(k) || !user(s.userId) || !boulder(s.boulderId)) return false; seen.set(k, 1); return true; });
  if (S.me && !user(S.me)) { S.me = null; saveMe(); }
  await kvSet('data', { boulders: S.boulders, users: S.users, sends: S.sends, cfg: S.cfg });
  await saveSync();
  return changed;
}

function syncNow() {
  if (!SYNC_CFG || !SY.crew || needLogin()) return Promise.resolve();
  if (SY.busy) { SY.again = true; return SY.busy; }
  SY.busy = (async () => {
    let changed = 0;
    try {
      do {
        SY.again = false;
        await syncPush();
        changed += await syncPull();
        await syncPush(); // z. B. aufgeräumte doppelte Sends
        if (SY.rejected?.length) changed += await syncFix(SY.rejected.splice(0));
      } while (SY.again);
      SY.last = Date.now(); SY.err = '';
    } catch (e) {
      SY.detail = String(e.message || e); SY.err = navigator.onLine === false ? 'Offline – wird nachgeholt' : 'Keine Verbindung zum Server';
      if (isAcc() && e.code === 'auth') { SY.busy = null; SY.err = ''; accLoggedOut('Bitte melde dich neu an.'); return; }
      if (!isAcc() && (e.status === 401 || e.status === 404)) { // Server wurde auf Accounts umgestellt?
        SY.busy = null; await accDetect(); if (isAcc()) { SY.err = ''; renderMe(); render(); return; }
      }
    }
    SY.busy = null;
    if (changed) { renderMe(); if (route.edit || dlg.open || touching.size) SY.renderLater = true; else render(); if (!isAcc() && W.img && !S.me && S.users.length && !dlg.open) chooseMe(); }
    syncStatus();
  })();
  return SY.busy;
}
function syncSoon() { if (!SYNC_CFG || !SY.crew) return; clearTimeout(SY.timer); SY.timer = setTimeout(syncNow, 600); }

function syncStatusText() {
  if (!SYNC_CFG) return 'Synchronisation ist noch nicht eingerichtet.';
  if (!SY.crew) return 'Aus – Daten bleiben nur auf diesem Gerät.';
  if (SY.busy && !SY.last) return 'Wird abgeglichen …';
  if (SY.err) return SY.err;
  if (!SY.last) return 'Verbunden';
  const s = Math.round((Date.now() - SY.last) / 1000);
  return 'Synchron · ' + (s < 60 ? 'gerade eben' : s < 3600 ? `vor ${Math.round(s / 60)} min` : 'vor längerer Zeit');
}
function syncStatus() { const el = $('#syncState'); if (el) { el.textContent = syncStatusText(); el.classList.toggle('bad', !!SY.err); } }

const newCrewCode = () => [...crypto.getRandomValues(new Uint8Array(20))].map(b => 'abcdefghjkmnpqrstuvwxyz23456789'[b % 31]).join('');
const inviteLink = () => location.origin + location.pathname + '#crew=' + SY.crew;
async function syncJoin(code) {
  SY.crew = code; SY.cursor = 0; SY.snap = {}; SY.last = 0; SY.err = ''; delete SY.parts;
  await saveSync(); syncStatus();
  await syncNow();
}
async function syncLeave() {
  SY.crew = null; SY.cursor = 0; SY.snap = {}; SY.last = 0; delete SY.parts;
  await saveSync();
}
async function shareInvite() {
  const url = inviteLink();
  try { if (navigator.share) { await navigator.share({ title: 'Scheune', text: 'Komm in unsere Scheune-Crew! Link öffnen – oder in der installierten App unter Einstellungen → „Einladung eingeben“ einfügen:', url }); return; } } catch (e) { if (e.name === 'AbortError') return; }
  try { await navigator.clipboard.writeText(url); toast('Einladungslink kopiert'); }
  catch (e) { await openDialog(`<h3>Einladungslink</h3><p>Kopiere den Link und schick ihn an deine Crew:</p><input type="text" readonly value="${esc(url)}" style="width:100%"><div class="acts"><button type="button" class="btn pri" data-ok>Fertig</button></div>`, (d, done) => { $('input', d).select(); $('[data-ok]', d).onclick = () => done(true); }); }
}
// Einladungslink geöffnet (#crew=…)
// Einladungslink geöffnet (#crew=…)
async function syncFromLink() {
  const m = location.hash.match(/crew=([a-z0-9]{16,64})/);
  if (!m) return;
  history.replaceState(null, '', location.pathname + location.search);
  await syncJoinCode(m[1]);
}
const crewCodeFrom = t => { t = String(t || '').trim().toLowerCase(); return (t.match(/crew=([a-z0-9]{16,64})/) || t.match(/^([a-z0-9]{16,64})$/) || [])[1] || null; };
async function syncJoinCode(code) {
  if (!SYNC_CFG) return toast('Synchronisation ist in dieser Version nicht eingerichtet');
  if (isAcc()) {
    if (!ACC.token) { authView = { mode: 'register', crew: code, info: null }; return render(); }
    return toast(code === ACC.crew ? 'Du bist schon in dieser Crew' : 'Du bist schon in einer Crew angemeldet. Melde dich zuerst ab.');
  }
  if (SY.crew === code) { toast('Du bist schon in dieser Crew'); return syncNow(); }
  const has = S.boulders.length || S.users.length;
  const msg = SY.crew ? 'Dieses Gerät wechselt in die neue Crew. Deine Daten hier werden mit der Crew zusammengeführt.'
    : has ? 'Deine Boulder und Personen auf diesem Gerät werden mit der Crew zusammengeführt.' : 'Boulder, Personen und Stempel der Crew werden auf dieses Gerät geholt.';
  if (!await ask('Crew beitreten?', msg, 'Beitreten')) return;
  toast('Crew wird geladen …');
  await syncJoin(code);
  toast(SY.err ? SY.err : 'Du bist jetzt in der Crew');
  if (!SY.err && W.img && !S.me && S.users.length) chooseMe();
}
// Einladung in der installierten App eingeben (Links öffnen sich sonst im Browser)
async function enterInvite() {
  const code = await openDialog(`<h3>Einladung eingeben</h3>
    <p>Füge den Einladungslink ein, den du bekommen hast. Der Crew-Code allein geht auch.</p>
    <input type="text" id="ic" placeholder="https://…#crew=… oder Code" autocomplete="off" autocapitalize="off" spellcheck="false" style="width:100%">
    <p class="err" id="ie" hidden>Darin ist kein gültiger Einladungslink.</p>
    <div class="acts"><button type="button" class="btn ghost" id="ip" style="margin-right:auto">Einfügen</button><button type="button" class="btn ghost" data-x>Abbrechen</button><button type="button" class="btn pri" data-ok>Weiter</button></div>`,
    (d, done) => {
      const inp = $('#ic', d), err = $('#ie', d);
      const go_ = () => { const c = crewCodeFrom(inp.value); if (c) done(c); else { err.hidden = false; inp.focus(); } };
      inp.oninput = () => { err.hidden = true; if (crewCodeFrom(inp.value)) go_(); };
      $('#ip', d).onclick = async () => { try { inp.value = await navigator.clipboard.readText(); inp.oninput(); } catch (e) { inp.focus(); toast('Lange auf das Feld tippen und „Einsetzen“ wählen'); } };
      if (!navigator.clipboard?.readText) $('#ip', d).hidden = true;
      $('[data-x]', d).onclick = () => done(null);
      $('[data-ok]', d).onclick = go_;
      inp.onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); go_(); } };
      setTimeout(() => inp.focus(), 50);
    });
  if (code) { await syncJoinCode(code); render(); }
}
async function syncInit() {
  const st = await kvGet('sync');
  if (st?.crew) Object.assign(SY, { crew: st.crew, cursor: st.cursor || 0, snap: st.snap || {} });
  if (!SYNC_CFG) return;
  document.addEventListener('visibilitychange', () => { if (!document.hidden) syncNow(); });
  addEventListener('online', () => syncNow());
  addEventListener('hashchange', syncFromLink);
  setInterval(() => { if (!document.hidden) syncNow(); syncStatus(); }, 15000);
}

// ---------- Accounts (Name + Passwort) ----------
// Mit server/accounts.sql braucht jeder einen Account. Der Server prüft die Rechte:
// eigene Person, eigene Boulder, eigene Sends; Stempel verschieben darf jeder; der Admin darf alles.
const ACC_ERR = {
  login: 'Name oder Passwort stimmt nicht.', locked: 'Zu viele Fehlversuche. Probier es in 5 Minuten nochmal.',
  ambiguous: 'Diesen Namen gibt es in mehreren Crews. Öffne zuerst den Einladungslink deiner Crew.',
  name_taken: 'Diesen Login-Namen gibt es in der Crew schon.', person_taken: 'Diese Person hat schon einen Login.',
  pw: 'Das Passwort braucht mindestens 4 Zeichen.', name: 'Der Name braucht 2 bis 40 Zeichen.', crew: 'Der Einladungslink ist ungültig.',
  forbidden: 'Das darf nur der Admin.', self: 'Deinen eigenen Login kannst du nicht löschen.', auth: 'Bitte melde dich neu an.', unknown: 'Diesen Login gibt es nicht.',
  old_server: 'Dafür muss server/accounts.sql in Supabase noch einmal ausgeführt werden.',
};
const accErr = e => ACC_ERR[typeof e === 'string' ? e : e?.code] || (e?.status === 404 ? ACC_ERR.old_server : null) || (e?.status ? 'Der Server hat das abgelehnt.' : 'Keine Verbindung zum Server.');

async function accSave() {
  await kvSet('acc', { mode: ACC.mode, name: ACC.name, person: ACC.person, admin: ACC.admin, crew: ACC.crew, keep: ACC.keep, token: ACC.keep ? ACC.token : null });
  // „Angemeldet bleiben“ aus: Token nur für diese Sitzung (weg, sobald die App ganz geschlossen wird)
  try { if (!ACC.keep && ACC.token) sessionStorage.setItem('wb_tok', ACC.token); else sessionStorage.removeItem('wb_tok'); } catch (e) {}
}
async function accInit() {
  const st = await kvGet('acc');
  if (st) Object.assign(ACC, st);
  if (!ACC.token) try { ACC.token = sessionStorage.getItem('wb_tok'); } catch (e) {}
  if (!SYNC_CFG) { ACC.mode = 'local'; return; }
  await accDetect();
}
// Hat der Server schon Accounts (server/accounts.sql)?
async function accDetect() {
  try { ACC.mode = (await syncRpc('wandbuch_version', {})) >= 2 ? 'accounts' : 'legacy'; }
  catch (e) { if (e.status) ACC.mode = 'legacy'; else ACC.mode ||= 'legacy'; } // offline: letzten Stand behalten
  await accSave();
}
// Name/Admin vom Server auffrischen
async function accRefresh() {
  if (!isAcc() || !ACC.token) return;
  try {
    const me = await syncRpc('wandbuch_me', { p_token: ACC.token });
    const changed = me.admin !== ACC.admin || me.name !== ACC.name;
    Object.assign(ACC, { name: me.name, admin: !!me.admin, person: me.person, crew: me.crew }); S.me = me.person;
    await accSave(); if (changed) { renderMe(); render(); }
  } catch (e) { if (e.code === 'auth') accLoggedOut('Bitte melde dich neu an.'); }
}
async function accSet(res, keep) {
  Object.assign(ACC, { token: res.token, name: res.name, person: res.person, admin: !!res.admin, crew: res.crew, keep });
  if (SY.crew !== res.crew) { SY.crew = res.crew; SY.cursor = 0; SY.snap = {}; SY.last = 0; delete SY.parts; }
  S.me = res.person; saveMe();
  await accSave(); await saveSync();
}
async function accLoggedOut(msg) {
  ACC.token = null; ACC.admin = false; await accSave();
  if (msg) toast(msg);
  if (dlg.open) dlg.close();
  renderMe(); render();
}
async function accLogout() {
  if (!await ask('Abmelden?', 'Auf diesem Gerät musst du dich danach neu anmelden. Deine Boulder und Stempel bleiben in der Crew.', 'Abmelden')) return;
  const t = ACC.token;
  try { await syncNow(); } catch (e) {}
  syncRpc('wandbuch_logout', { p_token: t }).catch(() => {});
  authView = { mode: 'login', crew: null, info: null };
  accLoggedOut('Abgemeldet');
}

// Anmelde- und Registrierungsseite
let authView = { mode: 'login', crew: null, info: null, pick: null };
function renderLogin(v) {
  const reg = authView.mode === 'register';
  const brand = `<div class="auth-brand"><img src="icons/icon-192.png" alt=""><h1>Scheune</h1><p>Eure Wand. Eure Boulder.</p></div>`;
  if (!reg) {
    v.innerHTML = `<div class="auth">${brand}
      <form class="auth-card" id="af" method="post" action="#" autocomplete="on">
        <h2>Anmelden</h2>
        ${authView.note ? `<p class="hint first">${authView.note}</p>` : ''}
        <label class="field"><span>Name</span><input type="text" id="an" name="username" autocomplete="username" autocapitalize="none" autocorrect="off" spellcheck="false" value="${esc(ACC.name || '')}" required></label>
        <label class="field"><span>Passwort</span><input type="password" id="ap" name="password" autocomplete="current-password" required></label>
        <label class="check"><input type="checkbox" id="ak" ${ACC.keep !== false ? 'checked' : ''}><span>Angemeldet bleiben</span></label>
        <p class="err" id="ae" hidden></p>
        <button class="btn pri wide" id="ago" type="submit">Anmelden</button>
        <p class="hint">Nach dem ersten Anmelden bietet dein iPhone an, das Passwort zu sichern. Danach reicht Face ID.</p>
        <p class="hint">Passwort vergessen? Der Admin deiner Crew kann es zurücksetzen.</p>
      </form>
      <p class="auth-alt">Neu in der Crew? <button type="button" id="toreg">Mit Einladung registrieren</button></p>
    </div>`;
    $('#toreg', v).onclick = () => { authView = { mode: 'register', crew: SY.crew || null, info: null, pick: null }; render(); };
    $('#af', v).onsubmit = async e => {
      e.preventDefault();
      const name = $('#an', v).value.trim(), pw = $('#ap', v).value, keep = $('#ak', v).checked, err = $('#ae', v), btn = $('#ago', v);
      if (!name || !pw) return;
      btn.disabled = true; err.hidden = true;
      try {
        let res = await syncRpc('wandbuch_login', { p_name: name, p_pw: pw, p_long: keep, p_crew: null });
        if (res?.error === 'ambiguous' && SY.crew) res = await syncRpc('wandbuch_login', { p_name: name, p_pw: pw, p_long: keep, p_crew: SY.crew });
        if (res?.error) throw res.error;
        await accSet(res, keep);
        buzz(true); renderMe(); render(); toast(`Hallo ${user(res.person)?.name || res.name}!`);
        await syncNow(); renderMe(); render();
      } catch (x) { err.textContent = accErr(x); err.hidden = false; btn.disabled = false; buzz(true); }
    };
    if (!ACC.name) setTimeout(() => $('#an', v)?.focus(), 80);
    return;
  }
  // Registrieren: erst die Crew (Einladungslink), dann Name, Passwort und „Wer bist du?“
  if (!authView.crew) {
    v.innerHTML = `<div class="auth">${brand}
      <div class="auth-card"><h2>Registrieren</h2>
        <button type="button" class="btn ghost wide tolog" style="margin-bottom:14px">Ich hab schon einen Login – Anmelden</button>
        <p>Füge den Einladungslink ein, den du aus deiner Crew bekommen hast.</p>
        <label class="field"><span>Einladungslink</span><input type="text" id="ic" placeholder="https://…#crew=…" autocomplete="off" autocapitalize="none" spellcheck="false"></label>
        <p class="err" id="ie" hidden>Darin ist kein gültiger Einladungslink.</p>
        <button class="btn pri wide" id="igo" type="button">Weiter</button>
        <button class="btn ghost wide" id="inew" type="button">Neue Crew starten</button>
      </div>
      <p class="auth-alt">Schon einen Account? <button type="button" id="tolog">Anmelden</button></p>
    </div>`;
    const take = () => { const c = crewCodeFrom($('#ic', v).value); if (c) { authView.crew = c; render(); } else $('#ie', v).hidden = false; };
    $('#ic', v).oninput = () => { $('#ie', v).hidden = true; if (crewCodeFrom($('#ic', v).value)) take(); };
    $('#igo', v).onclick = take;
    $('#inew', v).onclick = async () => {
      if (!await ask('Neue Crew starten?', 'Du bekommst eine eigene, leere Crew und bist dort Admin. Willst du zu deinen Freunden, nimm stattdessen deren Einladungslink.', 'Neue Crew')) return;
      authView = { mode: 'register', crew: newCrewCode(), info: { exists: false, accounts: 0, persons: [] }, pick: null }; render();
    };
    $$('#tolog, .tolog', v).forEach(b => b.onclick = () => { authView = { mode: 'login' }; render(); });
    return;
  }
  if (!authView.info) {
    v.innerHTML = `<div class="auth">${brand}<div class="auth-card"><h2>Registrieren</h2><p>Crew wird geladen …</p></div></div>`;
    syncRpc('wandbuch_crew_info', { p_crew: authView.crew })
      .then(info => { authView.info = info; if (needLogin()) render(); })
      .catch(e => { toast(accErr(e)); authView = { mode: 'register', crew: null, info: null }; if (needLogin()) render(); });
    return;
  }
  const info = authView.info, persons = info.persons || [], taken = info.taken || [];
  if (authView.pick === null) authView.pick = persons.length || taken.length ? '' : 'new';
  v.innerHTML = `<div class="auth">${brand}
    <form class="auth-card" id="rf" method="post" action="#" autocomplete="on">
      <h2>Registrieren</h2>
      ${info.accounts ? '<button type="button" class="btn ghost wide tolog" style="margin-bottom:14px">Ich hab schon einen Login – Anmelden</button>' : ''}
      ${info.accounts ? '' : '<p class="hint first">Du bist der Erste in dieser Crew und wirst <b>Admin</b>.</p>'}
      ${persons.length || taken.length ? `<div class="field"><span>Wer bist du?</span>
        <div class="claim">${persons.map(p => `<button type="button" data-p="${esc(p.id)}" class="${authView.pick === p.id ? 'on' : ''}">${avatar(p, 44)}<span>${esc(p.name || '?')}</span></button>`).join('')}
          ${taken.map(p => `<button type="button" data-t="${esc(p.id)}" class="taken">${avatar(p, 44)}<span>${esc(p.name || '?')}</span><small>hat Login</small></button>`).join('')}
          <button type="button" data-p="new" class="${authView.pick === 'new' ? 'on' : ''}"><span class="av" style="--s:44px;background:var(--panel2);color:var(--ink)">+</span><span>Ich bin neu</span></button></div>
        <p class="hint">Wähl dich aus, dann gehören deine bisherigen Boulder und Stempel zu deinem Login.</p></div>` : ''}
      <label class="field"><span>Login-Name</span><input type="text" id="rn" name="username" autocomplete="username" autocapitalize="none" autocorrect="off" spellcheck="false" maxlength="40" required></label>
      <label class="field"><span>Passwort</span><input type="password" id="rp" name="password" autocomplete="new-password" required></label>
      <label class="field"><span>Passwort wiederholen</span><input type="password" id="rp2" autocomplete="new-password" required></label>
      <label class="check"><input type="checkbox" id="rk" checked><span>Angemeldet bleiben</span></label>
      <p class="err" id="re" hidden></p>
      <button class="btn pri wide" id="rgo" type="submit">Registrieren</button>
    </form>
    <p class="auth-alt">Schon einen Account? <button type="button" id="tolog">Anmelden</button></p>
  </div>`;
  const nameIn = $('#rn', v);
  $$('[data-p]', v).forEach(b => b.onclick = () => {
    authView.pick = b.dataset.p;
    $$('[data-p]', v).forEach(x => x.classList.toggle('on', x === b));
    const p = persons.find(x => x.id === authView.pick);
    if (p && (!nameIn.value || persons.some(x => x.name === nameIn.value))) nameIn.value = p.name || '';
    if (authView.pick === 'new' && persons.some(x => x.name === nameIn.value)) nameIn.value = '';
  });
  $$('[data-t]', v).forEach(b => b.onclick = () => {
    const p = taken.find(x => x.id === b.dataset.t);
    authView = { mode: 'login', note: `<b>${esc(p?.name || '')}</b> hat schon einen Login – melde dich damit an. Passwort vergessen? Der Admin kann es zurücksetzen oder den Login freigeben.` };
    render();
  });
  $$('#tolog, .tolog', v).forEach(b => b.onclick = () => { authView = { mode: 'login' }; render(); });
  $('#rf', v).onsubmit = async e => {
    e.preventDefault();
    const err = $('#re', v), btn = $('#rgo', v), name = nameIn.value.trim(), pw = $('#rp', v).value, keep = $('#rk', v).checked;
    const fail = m => { err.textContent = m; err.hidden = false; btn.disabled = false; buzz(true); };
    if (!authView.pick) return fail('Wähl aus, wer du bist – oder „Ich bin neu“.');
    if (name.length < 2) return fail(ACC_ERR.name);
    if (pw.length < 4) return fail(ACC_ERR.pw);
    if (pw !== $('#rp2', v).value) return fail('Die beiden Passwörter sind verschieden.');
    btn.disabled = true; err.hidden = true;
    const isNewP = authView.pick === 'new', pid = isNewP ? uid() : authView.pick;
    try {
      const res = await syncRpc('wandbuch_register', { p_crew: authView.crew, p_name: name, p_pw: pw, p_person: pid, p_long: keep });
      await accSet(res, keep);
      if (isNewP && !user(pid)) { S.users.push({ id: pid, name, color: COLORS[Math.floor(Math.random() * COLORS.length)], icon: ICON_KEYS[Math.floor(Math.random() * ICON_KEYS.length)], photo: null, created: Date.now() }); await saveData(); }
      authView = { mode: 'login' };
      buzz(true); renderMe(); render(); toast(res.admin ? 'Willkommen! Du bist Admin.' : 'Willkommen in der Crew!');
      await syncNow(); renderMe(); render();
      if (isNewP && user(pid)) { await editPerson(user(pid)); renderMe(); render(); }
    } catch (x) { fail(accErr(x)); }
  };
}

// Tipp auf den eigenen Avatar oben rechts
async function accountSheet() {
  const u = user(ACC.person);
  const r = await openDialog(`<div class="acc-head">${avatar(u || { name: ACC.name }, 56)}<div><h3>${esc(u?.name || ACC.name)}</h3><p>Angemeldet als <b>${esc(ACC.name)}</b>${ACC.admin ? ' · <span class="tag">Admin</span>' : ''}</p></div></div>
    <div class="acc-list">
      ${u ? '<button type="button" class="btn wide" data-a="prof">Profil &amp; Avatar</button>' : ''}
      <button type="button" class="btn wide" data-a="pw">Passwort ändern</button>
      <button type="button" class="btn ghost wide" data-a="out">Abmelden</button>
    </div>
    <div class="acts"><button type="button" class="btn ghost" data-x>Schließen</button></div>`,
    (d, done) => { $$('[data-a]', d).forEach(b => b.onclick = () => done(b.dataset.a)); $('[data-x]', d).onclick = () => done(null); });
  if (r === 'prof') { await editPerson(u); renderMe(); render(); }
  if (r === 'pw') await accChangePw();
  if (r === 'out') await accLogout();
}
async function accChangePw() {
  const r = await pwDialog('Passwort ändern', 'Gilt danach auf all deinen Geräten.', ['Bisheriges Passwort', 'Neues Passwort', 'Neues Passwort nochmal'], async ([o, n, n2]) => {
    if (n.length < 4) return 'Mindestens 4 Zeichen';
    if (n !== n2) return 'Die beiden neuen Passwörter sind verschieden';
    try { await syncRpc('wandbuch_password', { p_token: ACC.token, p_old: o, p_new: n }); return null; }
    catch (e) { return e.code === 'login' ? 'Das bisherige Passwort stimmt nicht' : accErr(e); }
  });
  if (r) toast('Passwort geändert');
}
const seenText = m => !m.devices ? 'nicht angemeldet' : `${m.devices === 1 ? '1 Gerät' : m.devices + ' Geräte'}${m.seen ? ' · zuletzt ' + ago(m.seen) : ''}`;
function ago(t) {
  const m = Math.round((Date.now() - t) / 60000);
  if (m < 60) return 'gerade eben';
  if (m < 60 * 24) return `vor ${Math.round(m / 60)} Std.`;
  const d = Math.round(m / 1440); return d === 1 ? 'gestern' : `vor ${d} Tagen`;
}
// nur Admin: alle Logins der Crew
async function accMembers() {
  let members; try { members = await syncRpc('wandbuch_members', { p_token: ACC.token }); } catch (e) { return toast(accErr(e)); }
  const others = members.filter(m => m.person !== ACC.person);
  if (!others.length) return toast('Noch niemand sonst hat einen Login');
  const pick = await openDialog(`<h3>Logins verwalten</h3><p>Wähl jemanden aus, um ihn abzumelden, sein Passwort zurückzusetzen oder seinen Login freizugeben.</p>
    <div class="crew">${others.map(m => { const u = user(m.person); return `<button type="button" class="person" data-m="${esc(m.person)}">${avatar(u || { name: m.name }, 40)}<span class="n">${esc(u?.name || m.name)}<span>Login: ${esc(m.name)}${m.devices !== undefined ? ' · ' + esc(seenText(m)) : ''}</span></span></button>`; }).join('')}</div>
    <div class="acts"><button type="button" class="btn ghost" data-x>Schließen</button></div>`,
    (d, done) => { $$('[data-m]', d).forEach(b => b.onclick = () => done(b.dataset.m)); $('[data-x]', d).onclick = () => done(null); });
  if (pick) await accMember(pick, members);
}
// nur Admin: Login einer Person verwalten
async function accMember(pid, members) {
  if (!members) try { members = await syncRpc('wandbuch_members', { p_token: ACC.token }); } catch (e) { return toast(accErr(e)); }
  const m = members.find(x => x.person === pid), u = user(pid), nm = u?.name || m?.name || '?';
  if (!m) return toast(`${nm} hat noch keinen Login. Schick ${nm} den Einladungslink.`);
  const r = await openDialog(`<div class="acc-head">${avatar(u || { name: m.name }, 56)}<div><h3>${esc(nm)}</h3><p>Login: <b>${esc(m.name)}</b>${m.devices !== undefined ? '<br>' + esc(seenText(m)) : ''}</p></div></div>
    <div class="acc-list">
      <button type="button" class="btn wide" data-a="out">Überall abmelden</button>
      <button type="button" class="btn wide" data-a="pw">Passwort zurücksetzen</button>
      <button type="button" class="btn danger wide" data-a="free">Login freigeben</button>
    </div>
    <p class="hint">Abmelden: ${esc(nm)} meldet sich mit Name und Passwort wieder an.<br>Login freigeben: Der Login wird gelöscht, ${esc(nm)} mit allen Bouldern und Stempeln bleibt. ${esc(nm)} kann sich danach neu registrieren und sich wieder auswählen.</p>
    <div class="acts"><button type="button" class="btn ghost" data-x>Schließen</button></div>`,
    (d, done) => { $$('[data-a]', d).forEach(b => b.onclick = () => done(b.dataset.a)); $('[data-x]', d).onclick = () => done(null); });
  if (r === 'out') {
    if (!await ask(`${nm} abmelden?`, `${nm} wird auf allen Geräten abgemeldet und muss sich neu anmelden.`, 'Abmelden', true)) return;
    try { await syncRpc('wandbuch_admin_logout', { p_token: ACC.token, p_person: pid }); toast(`${nm} ist überall abgemeldet`); } catch (e) { toast(accErr(e)); }
  }
  if (r === 'pw') {
    const ok = await pwDialog('Neues Passwort', `Für ${m.name}. Gib es danach weiter. Alle Geräte von ${nm} werden abgemeldet.`, ['Neues Passwort', 'Nochmal eingeben'], async ([a, b]) => {
      if (a.length < 4) return 'Mindestens 4 Zeichen';
      if (a !== b) return 'Die beiden Eingaben sind verschieden';
      try { await syncRpc('wandbuch_admin_reset', { p_token: ACC.token, p_person: pid, p_new: a }); return null; } catch (e) { return accErr(e); }
    });
    if (ok) toast(`Passwort für ${nm} gesetzt`);
  }
  if (r === 'free') {
    if (!await ask(`Login von ${nm} freigeben?`, `Der Login „${m.name}“ wird gelöscht und ${nm} überall abgemeldet. ${nm} selbst, die Boulder und die Stempel bleiben. Danach kann sich ${nm} über den Einladungslink neu registrieren.`, 'Freigeben', true)) return;
    try { await syncRpc('wandbuch_admin_unlink', { p_token: ACC.token, p_person: pid }); toast(`Login von ${nm} freigegeben`); render(); } catch (e) { toast(accErr(e)); }
  }
}
// Einstellungen im Account-Modus
function accSyncHtml() {
  return `<p>Angemeldet als <b style="color:var(--ink)">${esc(ACC.name)}</b>${ACC.admin ? ' · Admin' : ''}. Alle in eurer Crew sehen dieselben Boulder, Personen und Stempel. Neue Leute holst du mit dem Einladungslink dazu.</p>
    <button class="btn pri" id="inv">Einladungslink teilen</button>
    <div class="row"><button class="btn ghost" id="snow">Jetzt abgleichen</button><button class="btn ghost" id="apw">Passwort ändern</button></div>
    <button class="btn ghost" id="aout">Abmelden</button>`;
}
function accAdminHtml() {
  return `<h3 style="margin:28px 0 10px;font-size:20px">Admin</h3>
    <div class="box">${ACC.admin
      ? `<p>Du bist Admin: Du kannst alle Boulder und Personen bearbeiten, Personen löschen, das Wandfoto ersetzen und andere abmelden, ihr Passwort zurücksetzen oder ihren Login freigeben.</p>
         <button class="btn" id="areset">Logins verwalten</button>`
      : '<p>Wandfoto ersetzen, Personen löschen und Passwörter zurücksetzen kann nur der Admin.</p>'}</div>`;
}
// Crew-Liste: wer ist Admin, wer hat noch keinen Login?
async function crewTags(v) {
  let members; try { members = await syncRpc('wandbuch_members', { p_token: ACC.token }); } catch (e) { return; }
  const by = new Map(members.map(m => [m.person, m]));
  $$('[data-t]', v).forEach(el => {
    const m = by.get(el.dataset.t);
    if (m?.admin) el.insertAdjacentHTML('beforeend', '<span class="tag adm">Admin</span>');
    if (!m) el.insertAdjacentHTML('beforeend', '<span class="tag off">ohne Login</span>');
    else if (ACC.admin && m.devices === 0) el.insertAdjacentHTML('beforeend', '<span class="tag off">abgemeldet</span>');
  });
}
// Änderungen, die der Server abgelehnt hat (fehlende Rechte): Stand vom Server übernehmen
async function syncFix(keys) {
  keys = [...new Set(keys)];
  const rows = await syncRpc('wandbuch_get', { p_token: ACC.token, p_keys: keys });
  const got = new Map(rows.map(x => [x.k, x])), local = syncRecords();
  for (const k of keys) {
    const [kind, id] = k.split(/:(.*)/s);
    const list = kind === 'user' ? 'users' : kind === 'boulder' ? 'boulders' : kind === 'send' ? 'sends' : null;
    if (!list) { const d = local.get(k); if (d) SY.snap[k] = { h: recHash(k, d), upd: Date.now() }; continue; } // Wand o. Ä.: nicht nochmal schicken
    const x = got.get(k), i = S[list].findIndex(o => o.id === id);
    if (!x || x.del) { if (i >= 0) S[list].splice(i, 1); if (x) SY.snap[k] = { del: true, upd: x.upd }; else delete SY.snap[k]; continue; }
    const rec = { ...x.data };
    if (kind === 'boulder' && !rec.thumb && W.img) rec.thumb = makeThumb(rec.holds);
    if (i >= 0) S[list][i] = rec; else S[list].push(rec);
    SY.snap[k] = { h: recHash(k, x.data), upd: x.upd };
  }
  await kvSet('data', { boulders: S.boulders, users: S.users, sends: S.sends, cfg: S.cfg });
  await saveSync();
  toast('Manches darf nur der Besitzer oder der Admin ändern');
  return keys.length;
}

// ---------- Start ----------
if (location.search.includes('debug')) { Object.assign(window, { __ACC: ACC, __S: S, __W: W, __SY: SY, __syncNow: syncNow, __saveData: saveData, __invite: inviteLink }); window.__wv = () => active; window.__detect = detectHold; window.__sam = samDetect; window.__samS = SAM; }
(async () => {
  idb = await openDB();
  const [wall, data, me, theme, seen] = await Promise.all([kvGet('wall'), kvGet('data'), kvGet('me'), kvGet('theme'), kvGet('seen')]);
  if (theme) Object.assign(THEME, theme);
  if (seen) { SEEN.since = seen.since || 0; SEEN.ids = new Set(seen.ids || []); } else { SEEN.since = Date.now(); saveSeen(); }
  if (data) Object.assign(S, { boulders: data.boulders || [], users: data.users || [], sends: data.sends || [], cfg: data.cfg || {} });
  S.me = me && S.users.some(u => u.id === me) ? me : null;
  if (wall?.image) { S.wall = wall; try { await setWallImage(wall.image); } catch (e) { S.wall = null; } }
  await syncInit();
  await accInit();
  if (isAcc() && ACC.token) S.me = ACC.person;
  renderMe(); render();
  if (location.hash.includes('crew=')) await syncFromLink(); else syncNow();
  if (isAcc()) { accRefresh(); return; }
  if (W.img && !S.users.length) { const u = await editPerson(); if (u) { S.me = u.id; saveMe(); renderMe(); render(); } }
  else if (W.img && !S.me && !dlg.open) chooseMe();
})();

if ('serviceWorker' in navigator && location.protocol !== 'file:') {
  try {
    // Updates: beim Zurückkehren in die App nach neuer Version schauen und sie dann direkt laden
    navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }).then(reg => {
      document.addEventListener('visibilitychange', () => { if (!document.hidden) reg.update().catch(() => {}); });
    }).catch(() => {});
    let had = !!navigator.serviceWorker.controller;
    const reload = () => { if (route.edit) { updateReady = true; return; } location.reload(); }; // nie mitten im Editor neu laden
    navigator.serviceWorker.addEventListener('controllerchange', () => { if (had) reload(); had = true; });
  } catch (e) {}
}
}
