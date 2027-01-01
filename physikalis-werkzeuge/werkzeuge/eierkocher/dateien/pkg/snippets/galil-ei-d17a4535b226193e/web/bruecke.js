// Galil-Ei im Browser: Brücke zwischen der App (WebAssembly, src/web.rs) und dem Browser.
// Gleiche Befehle wie die Android-Activity (MainActivity.java), soweit ein Browser sie kann.
// Ziel: Safari auf iPad und iPhone, Firefox; Chrome und Edge laufen mit.
//
// Grenzen des Browsers (bewusst so):
// - Kein Wecker: Im Hintergrund oder bei gesperrtem Bildschirm hält der Browser die Seite an.
//   Solange ein Ei kocht, hält die Seite den Bildschirm wach (Screen Wake Lock).
// - Ton erst nach der ersten Berührung: Safari spielt Ton und Sprache nur, wenn die Seite
//   einmal durch Tippen „freigeschaltet“ wurde. Das passiert beim ersten Tipp auf die Seite.
// - Keine Sprachpakete, keine eigenen Aufnahmen, keine eigenen Motive (kein Dateisystem).

const SPEICHER = "galil-ei/";
const STIMMEN = ["de", "en", "es"]; // mitgelieferte KI-Stimmen (Ordner in stimme/)
let liste = null; // stimme/liste.json: vorhandene Aufnahmen je Ordner

const url = new URL(location.href);
const warteschlange = [];
function post(name, wert) {
  // galilPost setzt index.html, sobald die App geladen ist; bis dahin sammeln.
  if (window.galilPost) window.galilPost(name, String(wert));
  else warteschlange.push([name, String(wert)]);
}
window.galilBereit = () => {
  while (warteschlange.length) window.galilPost(...warteschlange.shift());
};

export function galil_log(text) {
  console.error(text);
}

export function galil_lesen(key) {
  let wert = "";
  try { wert = localStorage.getItem(SPEICHER + key) || ""; } catch (e) { return ""; }
  if (key === STAND) uhr = kennung(wert);
  // Die Sprache bestimmt die Seite (physikalis.de übergibt ?sprache=de|en|es, seine Vorgabe
  // 25.12.2026): eine früher in der App gewählte Sprache gilt dann nicht.
  if (key === "einstellungen.json" && wert && new URL(location.href).searchParams.has("sprache")) {
    try { const m = JSON.parse(wert); delete m.settings_app_language_v1; wert = JSON.stringify(m); } catch (e) {}
  }
  return wert;
}

export function galil_schreiben(key, wert) {
  try {
    localStorage.setItem(SPEICHER + key, wert);
    if (key === STAND) uhr = kennung(wert);
  } catch (e) {
    console.warn("Speichern nicht möglich", e);
    if (key === STAND) uhr = null; // nichts zum Vergleichen: abgleichen() lässt die Seite in Ruhe
  }
}

// ---------------------------------------------------------------- Laufende Uhr über Seitenwechsel

// Die App sichert ihren Stand (app.rs, stand_sichern) und setzt eine laufende Uhr nach dem
// Neuladen fort. Bleibt eine Seite daneben am Leben (Zurück-Taste, zweiter Tab), kann dort noch
// eine Uhr laufen, die auf der anderen Seite schon gestoppt ist, oder umgekehrt. Deshalb beim
// Sichtbarwerden vergleichen und bei Abweichung neu laden; der gesicherte Stand gilt.
const STAND = "stand.json";
let uhr = null; // Kennung der Uhr, die diese Seite zuletzt gelesen oder gesichert hat
function kennung(text) {
  try { return JSON.parse(text).kennung || ""; } catch (e) { return ""; }
}
function abgleichen() {
  if (uhr === null) return;
  let text = null;
  try { text = localStorage.getItem(SPEICHER + STAND); } catch (e) { return; }
  // Leerer Speicher (vom Nutzer gelöscht) ist kein Grund, eine laufende Uhr anzuhalten.
  if (text !== null && kennung(text) !== uhr) location.reload();
}
window.addEventListener("pageshow", (e) => { if (e.persisted) abgleichen(); });
window.addEventListener("storage", (e) => { if (e.key === SPEICHER + STAND && document.hidden) abgleichen(); });

// ---------------------------------------------------------------- Ton freischalten

const audio = new Audio(); // ein Element für alle Ansagen: einmal freigeschaltet, darf es später spielen
audio.preload = "auto";
let ctx = null; // WebAudio für Glocke und Wecker
let freigeschaltet = false;
const STILLE = "data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQAAAAA=";

function audioKontext() {
  if (!ctx) {
    try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { return null; }
  }
  if (ctx.state === "suspended") ctx.resume().catch(() => {});
  return ctx;
}

// Vom Browser gesperrte Ansage (nach dem Neuladen gab es noch keine Berührung): Die letzte wird
// bei der ersten Berührung nachgeholt, wenn sie höchstens 2 Minuten alt ist.
let gesperrt = false;
let verpasst = null;
let spielt = false;

function freischalten() {
  if (freigeschaltet || spielt) return;
  if (wachGewuenscht) wach(true);
  // Erst als freigeschaltet merken, wenn der Browser wirklich spielt: „pointerdown“ gilt beim
  // Tippen mit dem Finger noch nicht als Berührung, erst „touchend“.
  const frei = () => {
    if (freigeschaltet) return;
    freigeschaltet = true;
    const v = verpasst;
    verpasst = null;
    if (v && Date.now() - v.zeit < 120000) play(v.json);
  };
  try {
    audio.src = STILLE;
    audio.play().then(frei, (e) => { if (e.name !== "NotAllowedError" && e.name !== "AbortError") frei(); });
  } catch (e) {}
  audioKontext();
  try {
    // Safari: die erste Sprachausgabe muss aus einer Berührung kommen.
    const u = new SpeechSynthesisUtterance(" ");
    u.volume = 0;
    speechSynthesis.speak(u);
  } catch (e) {}
}
for (const ev of ["pointerdown", "touchend", "keydown"]) {
  window.addEventListener(ev, freischalten, { capture: true, passive: true });
}

// ---------------------------------------------------------------- Ansagen

let generation = 0;
// Beendet die laufende Ansage sofort. Ein angehaltener Ton meldet kein „ended“; ohne das hier
// wartete die nächste Ansage bis zu 90 s („Kocht schon“ oder STOP mitten im Satz, 28.12.2026).
let abbrechen = null;

function format() {
  // Opus in Ogg (Firefox, Chrome, neueres Safari), sonst Opus in WebM (Safari ab iOS 17.5), sonst MP3.
  const a = document.createElement("audio");
  if (a.canPlayType('audio/ogg; codecs="opus"')) return "ogg";
  if (a.canPlayType('audio/webm; codecs="opus"')) return "webm";
  return "mp3";
}
const ENDUNG = format();

async function stimmenListe() {
  if (liste) return liste;
  try {
    liste = await (await fetch("stimme/liste.json", { cache: "no-cache" })).json();
  } catch (e) {
    liste = {};
  }
  return liste;
}
stimmenListe();

function datei(lang, key) {
  const l = liste || {};
  if (l[lang] && l[lang].includes(key)) return `stimme/${lang}/${key}.${ENDUNG}`;
  if (lang.includes("_")) {
    const base = lang.split("_")[0];
    if (l[base] && l[base].includes(key)) return `stimme/${base}/${key}.${ENDUNG}`;
  }
  return null;
}

function spielen(src, gen) {
  return new Promise((fertig) => {
    if (gen !== generation) return fertig();
    let ende = false;
    let t = 0;
    spielt = true;
    const schluss = () => {
      if (ende) return;
      ende = true;
      spielt = false;
      if (abbrechen === schluss) abbrechen = null;
      audio.onended = audio.onerror = null;
      clearTimeout(t);
      fertig();
    };
    abbrechen = schluss;
    audio.onended = schluss;
    audio.onerror = schluss;
    t = setTimeout(schluss, 90000);
    audio.src = src;
    audio.play().then(() => { freigeschaltet = true; }, (e) => {
      if (e.name === "NotAllowedError") gesperrt = true;
      console.warn("Ton nicht abspielbar", src, e);
      schluss();
    });
  });
}

function stimmeFuer(bcp47) {
  if (!window.speechSynthesis || !bcp47) return null;
  const alle = speechSynthesis.getVoices();
  if (!alle.length) return null;
  const t = bcp47.toLowerCase().replace("_", "-");
  return alle.find((v) => v.lang.toLowerCase().replace("_", "-") === t)
    || alle.find((v) => v.lang.toLowerCase().startsWith(t.split("-")[0])) || null;
}
try { speechSynthesis.getVoices(); } catch (e) {}

function sprechen(text, bcp47, gen) {
  return new Promise((fertig) => {
    if (!text || !text.trim() || gen !== generation || !window.speechSynthesis) return fertig();
    const u = new SpeechSynthesisUtterance(text);
    if (bcp47) u.lang = bcp47;
    const v = stimmeFuer(bcp47);
    if (v) u.voice = v;
    let ende = false;
    let t = 0;
    const schluss = () => {
      if (ende) return;
      ende = true;
      if (abbrechen === schluss) abbrechen = null;
      clearTimeout(t);
      fertig();
    };
    abbrechen = schluss;
    u.onend = schluss;
    u.onerror = (e) => { if (e.error === "not-allowed") gesperrt = true; schluss(); };
    // Wie Android: höchstens so lange warten, wie der Text dauert.
    t = setTimeout(schluss, Math.max(4000, Math.min(60000, 4000 + 110 * text.length)));
    speechSynthesis.cancel();
    speechSynthesis.speak(u);
  });
}

function stoppen() {
  generation++;
  verpasst = null;
  try { audio.pause(); } catch (e) {}
  try { speechSynthesis.cancel(); } catch (e) {}
  if (abbrechen) abbrechen();
}

let kette = Promise.resolve();
function play(json) {
  let o;
  try { o = JSON.parse(json); } catch (e) { return; }
  const gen = generation;
  kette = kette.then(async () => {
    gesperrt = false;
    await abspielen(o, gen);
    if (gesperrt && gen === generation) verpasst = { json, zeit: Date.now() };
  }).catch((e) => console.warn(e));
}

async function abspielen(o, gen) {
  if (gen !== generation) return;
  await stimmenListe();
  const items = o.items || [];
  const lang = o.lang || "de";
  const bcp47 = o.bcp47 || null;
  switch (o.type || "tts") {
    case "silent":
      return;
    case "tts":
      for (const i of items) { if (gen !== generation) return; await sprechen(i.text, bcp47, gen); }
      return;
    case "natural":
    case "states":
    case "voice": // eigene Aufnahmen gibt es im Browser nicht: wie natürliche Stimme
      try { speechSynthesis.cancel(); } catch (e) {}
      for (const i of items) {
        if (gen !== generation) return;
        const f = datei(lang, i.key);
        if (f) await spielen(f, gen);
        else await sprechen(i.text, bcp47, gen);
      }
      return;
    case "rooster":
      await spielen(`sounds/${o.prewarn ? "hahn_kurz" : "hahn"}.${ENDUNG}`, gen);
      return;
    case "notification":
      glocke();
      return;
    case "alarm":
      wecker();
      return;
  }
}

// ---------------------------------------------------------------- Glocke und Wecker (WebAudio)

let laufend = [];
function ton(frequenz, start, dauer, laut = 0.25) {
  const c = audioKontext();
  if (!c) return;
  const o = c.createOscillator();
  const g = c.createGain();
  o.type = "sine";
  o.frequency.value = frequenz;
  const t0 = c.currentTime + start;
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.exponentialRampToValueAtTime(laut, t0 + 0.01);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dauer);
  o.connect(g).connect(c.destination);
  o.start(t0);
  o.stop(t0 + dauer + 0.05);
  laufend.push(o);
}
function glocke() {
  ton(1318.5, 0, 1.2);
  ton(1046.5, 0.25, 1.4);
}
function wecker() {
  for (let i = 0; i < 6; i++) { ton(880, i * 0.5, 0.2, 0.3); ton(880, i * 0.5 + 0.22, 0.2, 0.3); }
}
function tonStoppen() {
  for (const o of laufend) try { o.stop(); } catch (e) {}
  laufend = [];
}

// ---------------------------------------------------------------- Bildschirm wach halten

let sperre = null;
let wachGewuenscht = false;
async function wach(an) {
  wachGewuenscht = an;
  try {
    if (an && !sperre && navigator.wakeLock && document.visibilityState === "visible") {
      sperre = await navigator.wakeLock.request("screen");
      sperre.addEventListener("release", () => { sperre = null; });
    } else if (!an && sperre) {
      await sperre.release();
      sperre = null;
    }
  } catch (e) {
    console.warn("Bildschirm wach halten nicht möglich", e);
  }
}
document.addEventListener("visibilitychange", () => {
  if (document.visibilityState === "visible") {
    abgleichen();
    if (wachGewuenscht) wach(true);
    post("resumed", "");
  }
});

// ---------------------------------------------------------------- Höhe (Geolocation)

function hoehe() {
  if (!navigator.geolocation) return post("altitude", "");
  let gemeldet = false;
  const melden = (wert) => { if (!gemeldet) { gemeldet = true; clearTimeout(notbremse); post("altitude", wert); } };
  // Die timeout-Angabe zählt erst nach der Erlaubnis. Firefox ruft beim Wegklicken seiner
  // Standortfrage gar nichts zurück; dann nach 30 s ohne GPS weiter (die App fragt die Höhe).
  const notbremse = setTimeout(() => melden(""), 30000);
  if (navigator.permissions && navigator.permissions.query) {
    navigator.permissions.query({ name: "geolocation" }).then((s) => { if (s.state === "denied") melden(""); }, () => {});
  }
  navigator.geolocation.getCurrentPosition(
    // Nur GPS-Höhe (wie Android, seine Wahl 25.12.2026). Safari auf dem iPhone gibt sie weiter,
    // sobald iOS eine Höhengenauigkeit hat; ohne Höhe fragt die App wie bisher von Hand.
    (p) => melden(p.coords.altitude == null ? "" : String(p.coords.altitude)),
    () => melden(""),
    { enableHighAccuracy: true, timeout: 20000, maximumAge: 600000 },
  );
}

// ---------------------------------------------------------------- Sprache und Land

function sprache() {
  return url.searchParams.get("sprache") || (navigator.languages && navigator.languages[0]) || navigator.language || "de-DE";
}

const ZONE_LAND = {
  "America/Lima": "PE", "Europe/Berlin": "DE", "Europe/Vienna": "AT", "Europe/Zurich": "CH", "Europe/Madrid": "ES",
  "Europe/London": "GB", "America/Mexico_City": "MX", "America/Bogota": "CO", "America/Santiago": "CL",
  "America/Argentina/Buenos_Aires": "AR", "America/New_York": "US", "America/Chicago": "US", "America/Denver": "US",
  "America/Los_Angeles": "US", "America/Caracas": "VE", "America/Guayaquil": "EC", "America/La_Paz": "BO",
  "America/Montevideo": "UY", "America/Asuncion": "PY",
};
function land() {
  const p = url.searchParams.get("land");
  if (p) return p.toUpperCase();
  try {
    const z = Intl.DateTimeFormat().resolvedOptions().timeZone;
    if (ZONE_LAND[z]) return ZONE_LAND[z];
  } catch (e) {}
  const t = sprache().split(/[-_]/);
  return t.length > 1 && t[1].length === 2 ? t[1].toUpperCase() : "";
}

// ---------------------------------------------------------------- Herdprofile (.eggstoves)

// Der Browser legt die Datei in den Downloads ab oder fragt nach dem Ort.
function textSpeichern(json) {
  const o = JSON.parse(json);
  const adresse = URL.createObjectURL(new Blob([o.text], { type: "application/octet-stream" }));
  const a = document.createElement("a");
  a.href = adresse;
  a.download = o.name;
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(adresse), 60000);
  post(o.event, "1");
}

function textLaden(ereignis) {
  const f = document.createElement("input");
  f.type = "file"; // ohne „accept“: iOS graut unbekannte Endungen sonst aus
  f.style.display = "none";
  f.onchange = async () => {
    const d = f.files[0];
    f.remove();
    if (!d) return;
    let text = "";
    try { if (d.size <= 262144) text = await d.text(); } catch (e) {}
    post(ereignis, text);
  };
  f.oncancel = () => f.remove();
  document.body.append(f);
  f.click();
}

// ---------------------------------------------------------------- Befehle

const PROTOKOLL = url.searchParams.has("protokoll"); // ?protokoll: jeden Befehl in der Konsole zeigen

export function galil_cmd(name, arg) {
  if (PROTOKOLL) console.info("Befehl", name, String(arg).slice(0, 400));
  switch (name) {
    case "locale": return sprache();
    case "land": return land();
    case "landName":
    case "sprachName": return "";
    case "zeitraffer": return url.searchParams.get("zeitraffer") || "";
    case "datum": return url.searchParams.get("datum") || "";
    case "leistungstest": return "";
    case "anzeige": return `${devicePixelRatio},0,0,${Math.round(screen.width * devicePixelRatio)},${Math.round(screen.height * devicePixelRatio)}`;
    case "play": play(arg); return "";
    case "interrupt": stoppen(); return "";
    case "wake": wach(arg === "1"); return "";
    case "vibrate": try { navigator.vibrate && navigator.vibrate(arg === "heavy" ? 30 : 10); } catch (e) {} return "";
    case "altitude": hoehe(); return "";
    // Beim App-Start: Standort gleich erfragen und die Höhe holen (wie Android, sein Wunsch
    // 12.12.2026); „ort“ fehlt, wenn die Höhe fest eingestellt ist.
    case "requestPermissions": if (arg === "ort") hoehe(); return "";
    case "playTone": glocke(); return "";
    case "stopTone": tonStoppen(); return "";
    case "hasSystemPicker": return "0";
    case "listTones": return "[]";
    case "toneTitle": return "";
    case "voiceDir": return "/galil-ei/stimme";
    case "motifDir": return "/galil-ei/motive";
    case "exportText": textSpeichern(arg); return "";
    case "importText": textLaden(arg); return "";
    case "naturalInfo": {
      const base = arg.split("_")[0];
      return STIMMEN.includes(arg) || STIMMEN.includes(base) ? "app" : "";
    }
    case "ttsInfo": {
      if (!window.speechSynthesis) return "0";
      if (!speechSynthesis.getVoices().length) return "1"; // noch nicht geladen: nicht ausschließen
      return stimmeFuer(arg) ? "1" : "0";
    }
    case "startRecording":
    case "stopRecording":
    case "removeKiPack": return "0";
    // Ohne Gegenstück im Browser: Benachrichtigungen, Vordergrunddienst, Dateien, Mikrofon.
    case "cancelAll":
    case "schedule":
    case "fg":
    case "channels":
    case "requestMic":
    case "playFile":
    case "pickTone":
    case "exportPack":
    case "importPack":
    case "exportMotifs":
    case "importMotifs":
    case "moveTaskToBack":
      return "";
    default:
      console.info("Befehl ohne Browser-Gegenstück:", name, arg);
      return "";
  }
}
