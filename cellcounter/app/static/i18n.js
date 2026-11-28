// Interface language. The English text is the key; a missing translation falls
// back to English. Placeholders: {name}. Add a language by adding a dictionary.

export const LANGS = [["en", "English"], ["et", "Eesti"]];

const ET = {
  // header and pages
  "Count": "Loendus", "Results": "Tulemused", "Settings": "Seaded", "Help": "Abi", "Feedback": "Tagasiside",
  "Sound": "Heli", "Sound off": "Heli väljas", "Account": "Konto", "Account: {name}": "Konto: {name}",
  "Sound is on. Click for a test chime.": "Heli on sees. Klõpsa proovisignaaliks.",
  "Click to turn sound on (browsers need a click first)": "Klõpsa heli sisselülitamiseks (brauser vajab esmalt klõpsu)",
  "Saved": "Salvestatud", "Saving…": "Salvestan…", "Offline": "Võrguühenduseta", "Not saved": "Salvestamata",
  "Profiles and settings are saved to your account": "Profiilid ja seaded on salvestatud sinu kontole",
  "Saving to your account": "Salvestan sinu kontole",
  "Kept on this computer; uploads when the server is reachable": "Hoitud selles arvutis; laaditakse üles, kui server on kättesaadav",
  "Sign in again to save": "Salvestamiseks logi uuesti sisse", "Could not save": "Salvestamine ebaõnnestus",

  // count page
  "Profile": "Profiil", "Sample ID": "Proovi ID", "Sample or slide ID (no patient names)": "Proovi või preparaadi ID (mitte patsiendi nimi)",
  "Undo": "Võta tagasi", "Stop": "Lõpeta", "Finish": "Lõpeta", "Reset": "Alusta uuesti", "New count": "Uus loendus",
  "Stop this count before reaching the limit?": "Lõpetada loendus enne piiri saavutamist?",
  "Discard the current count?": "Loobuda praegusest loendusest?",
  "Ready": "Valmis", "Counting": "Loendan", "Complete": "Valmis", "Stopped early": "Lõpetatud enne piiri",
  "{n} to go": "jäänud {n}", "Last: {name}": "Viimane: {name}", "Cell types": "Rakutüübid",
  "extra": "lisa", "Ready to count": "Valmis loendama", "Start": "Alusta", "Resume": "Jätka", "Turn sound on": "Lülita heli sisse",
  "Start turns on sound; you will hear a short chime. Keep this window in front.": "Alusta lülitab heli sisse; kuuled lühikest signaali. Hoia see aken ees.",
  "Counting paused": "Loendus peatatud", "The window lost focus. Keys pressed meanwhile were not counted.": "Aken kaotas fookuse. Vahepeal vajutatud klahve ei loendatud.",
  "Sound stopped": "Heli peatus", "The audio output paused (for example headphones unplugged). Counts are kept.": "Heliväljund peatus (näiteks kõrvaklapid eemaldati). Loendus on alles.",
  "Switching profile discards the current count. Continue?": "Profiili vahetamine tühistab praeguse loenduse. Jätkata?",
  "This discards the current count. Continue?": "See tühistab praeguse loenduse. Jätkata?",
  "{n} counted": "loendatud {n}", "{n} left": "jäänud {n}", "Count complete, {n} cells": "Loendus valmis, {n} rakku",
  "{name} limit": "{name} piir", "{name} is at its limit": "{name} on jõudnud oma piirini", "Undo {name}": "Tagasi: {name}",
  "Count complete": "Loendus valmis",

  // results
  "Cell": "Rakk", "Total": "Kokku", "NRBC-corrected WBC": "NRBC-ga korrigeeritud WBC", "WBC": "WBC", "WBC in {unit}": "WBC ühikus {unit}",
  "Copy": "Kopeeri", "CSV": "CSV", "Print": "Prindi", "Copied": "Kopeeritud", "early": "enne piiri",
  "Finished counts on this computer (latest {n}). Copy them into your lab system.": "Selles arvutis lõpetatud loendused (viimased {n}). Kanna need laborisüsteemi.",
  "Export CSV": "Ekspordi CSV", "Delete all": "Kustuta kõik", "Finished": "Lõpetatud", "Sample": "Proov",
  "No finished counts yet.": "Lõpetatud loendusi veel pole.", "Delete result": "Kustuta tulemus", "Delete this result?": "Kustutada see tulemus?",
  "Delete all {n} results from this computer? This cannot be undone.": "Kustutada sellest arvutist kõik {n} tulemust? Seda ei saa tagasi võtta.",
  "← All results": "← Kõik tulemused",

  // settings: navigation
  "Cells & keys": "Rakud ja klahvid", "Sounds": "Helid", "General": "Üldine",
  "Not saved until fixed": "Ei salvestata enne parandamist",

  // settings: cells & keys
  "Name": "Nimi", "Profile name": "Profiili nimi", "Total limit": "Koguarvu piir", "Counting stops at this many cells.": "Loendus peatub selle rakkude arvu juures.",
  "none": "puudub", "Manage profiles": "Profiilide haldus", "Duplicate": "Tee koopia", "Export": "Ekspordi", "Export all": "Ekspordi kõik",
  "Import…": "Impordi…", "Delete": "Kustuta", "Preset": "Eelseadistus", "Add preset": "Lisa eelseadistus", "Copy created": "Koopia loodud",
  "Copy of {name}": "{name} (koopia)", "Delete the profile \"{name}\"? Saved results keep their own copy.": "Kustutada profiil „{name}”? Salvestatud tulemused jäävad alles.",
  "Imported: {n}": "Imporditud: {n}", "skipped": "vahele jäetud", "That file is not valid JSON": "See fail ei ole korrektne JSON",
  "Cells and keys": "Rakud ja klahvid", "Click a key, then press the key to use. A key already in use swaps.": "Klõpsa klahvil ja vajuta siis soovitud klahvi. Juba kasutusel olev klahv vahetatakse.",
  "Test keys": "Testi klahve", "Stop test": "Lõpeta test", "Cell type": "Rakutüüp", "Short": "Lühend", "Key": "Klahv", "Counted as": "Arvestus",
  "Colour": "Värv", "Short name": "Lühinimi", "More options": "Rohkem valikuid", "Set key": "Määra klahv", "Press a key…": "Vajuta klahvi…",
  "Press the key now (Esc cancels)": "Vajuta nüüd klahvi (Esc tühistab)", "Press the key to assign, Esc to cancel": "Vajuta määratavat klahvi, Esc tühistab",
  "Click, then press a key": "Klõpsa ja vajuta siis klahvi", "Key {key}. Click to change": "Klahv {key}. Klõpsa muutmiseks",
  "Total: counts toward the limit. Extra: reported per 100 counted cells. NRBC: extra, and corrects the WBC.": "Kokku: arvestatakse piiri sisse. Lisa: esitatakse 100 loendatud raku kohta. NRBC: lisa, mis korrigeerib WBC-d.",
  "Extra /100": "Lisa /100", "extra /100": "lisa /100", "Own limit": "Oma piir", "Click tone": "Kliki toon", "Auto": "Automaatne", "Play": "Esita",
  "shared tone": "jagatud toon", "↑ Up": "↑ Üles", "↓ Down": "↓ Alla", "Remove": "Eemalda", "Remove {name}?": "Eemaldada {name}?", "this cell type": "see rakutüüp",
  "+ Add cell type": "+ Lisa rakutüüp", "Press the key for the new cell type, then type its name": "Vajuta uue rakutüübi klahvi ja kirjuta siis selle nimi",
  "NRBC moved from {name}": "NRBC tõsteti üle tüübilt {name}",
  "Counted as — Total: counts toward the limit. Extra /100: counted alongside, reported per 100 counted cells (e.g. smudge cells). NRBC: like extra, and gives the NRBC-corrected WBC in the results.":
    "Arvestus — Kokku: arvestatakse piiri sisse. Lisa /100: loendatakse kõrvale ja esitatakse 100 loendatud raku kohta (nt purunenud rakud). NRBC: nagu lisa, ning annab tulemustes NRBC-ga korrigeeritud WBC.",
  "Removes the last counted cell.": "Eemaldab viimati loendatud raku.", "Remove undo key": "Eemalda tagasivõtu klahv", "+ Add": "+ Lisa",
  "Press any key. Nothing is counted. Esc stops.": "Vajuta suvalist klahvi. Midagi ei loendata. Esc lõpetab.",
  "Undo last cell": "Võta viimane rakk tagasi", "Not assigned": "Määramata", "cell": "rakk", "no key": "klahvita",
  "{name} moved to {key}": "{name} → {key}", "{key} is reserved. Choose another key.": "{key} on reserveeritud. Vali teine klahv.",

  // settings: sounds
  "Count sounds": "Loendushelid", "When a sound plays while counting with \"{name}\".": "Millal heli kõlab profiiliga „{name}” loendades.",
  "When": "Millal", "Every": "Iga", "Only at": "Ainult", "Every {n}": "Iga {n}", "At {n}": "Täpselt {n}", "{rule} cells": "{rule} rakku",
  "cells": "rakku", "Remove this count sound": "Eemalda see loendusheli", "+ Only at…": "+ Ainult…",
  "No count sounds. Only the end of the count makes a sound.": "Loendushelisid pole. Heli kõlab ainult loenduse lõpus.",
  "{rule} is already there": "{rule} on juba olemas", "Sounds while counting to {n}:": "Helid loendades kuni {n}:", "Sounds at:": "Helid:",
  "end": "lõpp", "warning": "hoiatus", "Warning before the end": "Hoiatus enne lõppu", "Cells left when the warning sounds.": "Mitu rakku on jäänud, kui hoiatus kõlab.",
  "off": "väljas", "Key clicks": "Klahviklikid", "Click on every key press": "Klikk igal klahvivajutusel",
  "Off: only count sounds, the end and errors.": "Väljas: ainult loendushelid, lõpp ja vead.", "Click": "Klikk", "Same for all": "Kõigile sama",
  "Tone per cell": "Igal rakul oma toon", "Click volume": "Kliki helitugevus", "Output": "Väljund", "Volume": "Helitugevus", "Tone": "Toon",
  "Soft": "Pehme", "Buzzer": "Piiks", "Buzzer imitates a PC beeper through your speakers; a web page cannot use the motherboard buzzer itself.":
    "Piiks jäljendab arvuti sisemist piiksujat kõlarite kaudu; veebileht ei saa emaplaadi piiksujat ise kasutada.",
  "Keep headphones awake": "Hoia kõrvaklapid ärkvel", "Stops wireless headsets cutting off the first sound after silence.": "Takistab juhtmeta kõrvaklappidel vaikuse järel esimest heli ära lõikamast.",
  "Voice": "Hääl", "Say which cell an undo removed": "Ütle, milline rakk tagasi võeti", "Say the total at count sounds": "Ütle loendushelide juures koguarv",
  "Say the total": "Ütle koguarv", "Say \"Count complete\"": "Ütle „Loendus valmis”", "Say count complete": "Ütle loendus valmis",
  "Learn the sounds": "Õpi helisid", "Plays every sound of this profile in order, with its name.": "Esitab selle profiili kõik helid järjest koos nimega.",
  "▶ Sound tour": "▶ Heliülevaade", "Event sounds": "Sündmuste helid", "Key refused": "Klahv keelduti", "Cell reaches its own limit": "Rakk jõuab oma piirini",
  "Key with no cell": "Määramata klahv", "A cell reached its own limit": "Rakk jõudis oma piirini", "Key refused after the end": "Klahv keelduti pärast lõppu",
  "Window lost focus": "Aken kaotas fookuse", "{n} cells left": "jäänud {n} rakku", "Done.": "Valmis.", "Play sound": "Esita heli",

  // settings: results
  "Enter the WBC from the analyser after a count to get absolute counts and the NRBC-corrected WBC.": "Sisesta pärast loendust analüsaatori WBC, et saada absoluutarvud ja NRBC-ga korrigeeritud WBC.",
  "WBC unit": "WBC ühik", "Absolute counts use the same unit as the WBC you enter; the formula is the same for every unit.": "Absoluutarvud on samas ühikus kui sisestatud WBC; valem on kõigi ühikute puhul sama.",
  "Custom…": "Muu…", "Custom unit": "Oma ühik", "e.g. ×10⁹/L": "nt ×10⁹/L", "Decimals": "Komakohad", "For absolute counts and the corrected WBC.": "Absoluutarvude ja korrigeeritud WBC jaoks.",
  "Example: WBC {wbc} {unit}, neutrophils 60% → {abs} {unit}": "Näide: WBC {wbc} {unit}, neutrofiile 60% → {abs} {unit}",
  "Finished results keep the unit they were counted with.": "Lõpetatud tulemused säilitavad ühiku, millega need loendati.",

  // settings: general
  "Keys": "Klahvid", "Count a held key once": "All hoitud klahv loeb ühe korra", "Recommended.": "Soovitatav.",
  "Ignore double presses within": "Eira topeltvajutusi vahemikus", "Milliseconds; helps with a worn keyboard. 0 = off.": "Millisekundid; aitab kulunud klaviatuuri puhul. 0 = väljas.",
  "Debounce in milliseconds": "Põrketõrje millisekundites", "Alarm if the window loses focus": "Häire, kui aken kaotab fookuse",
  "Keys pressed while another window is in front are not counted.": "Kui ees on teine aken, klahvivajutusi ei loendata.",
  "Appearance": "Välimus", "Theme": "Teema", "Dark": "Tume", "Light": "Hele", "Language": "Keel",
  "Restore presets": "Taasta eelseadistused", "Replaces your profiles and settings in your account.": "Asendab sinu kontol profiilid ja seaded.",
  "Restore": "Taasta", "Replace all your profiles and settings with the presets?": "Asendada kõik profiilid ja seaded eelseadistustega?", "Presets restored": "Eelseadistused taastatud",

  // help
  "Counting without looking": "Loendamine ekraani vaatamata",
  "Settings → Cells & keys: click each cell's key and press the key to use. Test keys checks them by ear.": "Seaded → Rakud ja klahvid: klõpsa iga raku klahvil ja vajuta soovitud klahvi. „Testi klahve” kontrollib neid kõrva järgi.",
  "Settings → Sounds: choose when sounds play (every 10, every 50, only at 75…), then play the sound tour with your headphones.": "Seaded → Helid: vali, millal helid kõlavad (iga 10, iga 50, ainult 75…), ja kuula kõrvaklappidega heliülevaade.",
  "Count: click Start (a chime confirms sound) and keep the window in front.": "Loendus: klõpsa Alusta (signaal kinnitab heli) ja hoia aken ees.",
  "Press a key per cell. Keys after the end are refused with a buzz, so you cannot over-count. Undo removes the last cell.": "Vajuta iga raku kohta klahvi. Pärast lõppu vajutatud klahvid lükatakse sumina saatel tagasi, nii et üle loendada ei saa. Tagasivõtt eemaldab viimase raku.",
  "At the end, enter the analyser's WBC for absolute counts and the NRBC-corrected WBC, then copy, export or print.": "Lõpus sisesta analüsaatori WBC absoluutarvude ja NRBC-ga korrigeeritud WBC jaoks ning kopeeri, ekspordi või prindi.",
  "Undo last": "Võta viimane tagasi", "{n} left ": "jäänud {n} ", "Good practice": "Hea tava",
  "Use slide or accession numbers, never patient names.": "Kasuta preparaadi- või proovinumbreid, mitte kunagi patsiendi nimesid.",
  "The result in the laboratory information system is the record.": "Ametlik tulemus on laborisüsteemis.",
  "Use headphones in a shared lab.": "Ühises laboris kasuta kõrvaklappe.",

  // sign-in and account
  "Username": "Kasutajanimi", "Password": "Parool", "Password (8+ characters)": "Parool (vähemalt 8 märki)", "Repeat password": "Korda parooli",
  "Lab code": "Labori kood", "Create account": "Loo konto", "Sign in": "Logi sisse", "Create your account": "Loo oma konto",
  "Sign in to Cell Counter": "Logi sisse rakuloendurisse", "Have an account? ": "On konto olemas? ", "New here? ": "Uus kasutaja? ",
  "Create an account": "Loo konto", "The two passwords are different.": "Paroolid ei kattu.", "The two new passwords are different.": "Uued paroolid ei kattu.",
  "Your keys, sounds and settings follow you to any computer. Results stay on the computer where you count.": "Sinu klahvid, helid ja seaded on kättesaadavad igas arvutis. Tulemused jäävad arvutisse, kus loendad.",
  "Cannot reach the server. Check the connection.": "Server ei ole kättesaadav. Kontrolli ühendust.", "Cannot reach the server.": "Server ei ole kättesaadav.",
  "Cannot reach the server. Check the connection and reload the page.": "Server ei ole kättesaadav. Kontrolli ühendust ja laadi leht uuesti.",
  "Welcome, {name}. Your settings are saved to your account.": "Tere tulemast, {name}! Sinu seaded salvestatakse kontole.",
  "Your sign-in has expired. Sign in again; your changes are kept and will be saved.": "Sisselogimine aegus. Logi uuesti sisse; muudatused on alles ja salvestatakse.",
  "Offline: using the copy on this computer. Changes upload later.": "Võrguühenduseta: kasutan selle arvuti koopiat. Muudatused laaditakse üles hiljem.",
  "Change password": "Muuda parooli", "Current password": "Praegune parool", "New password (8+)": "Uus parool (vähemalt 8)", "Repeat new password": "Korda uut parooli",
  "New password": "Uus parool", "Close": "Sulge", "Sign out": "Logi välja",
  "Password changed. Other computers were signed out.": "Parool muudetud. Teistes arvutites logiti välja.",
  "A count is in progress. It stays on this computer for your next sign-in. Sign out?": "Loendus on pooleli. See jääb sellesse arvutisse järgmiseks sisselogimiseks. Logida välja?",
  "Some changes are not saved to your account yet. They stay on this computer. Sign out anyway?": "Mõned muudatused pole veel kontole salvestatud. Need jäävad sellesse arvutisse. Logida ikkagi välja?",
  "This browser cannot play sounds; use a current Chrome, Edge or Firefox.": "See brauser ei saa helisid esitada; kasuta värsket Chrome'i, Edge'i või Firefoxi.",

  // feedback
  "Send feedback": "Saada tagasiside", "What could be better?": "Mida võiks paremini teha?",
  "Describe a problem or an idea. Your message goes to the administrator with your username and the page you are on.": "Kirjelda probleemi või ideed. Sõnum läheb administraatorile koos sinu kasutajanime ja avatud lehega.",
  "Send": "Saada", "Cancel": "Tühista", "Thank you! Your feedback was sent.": "Aitäh! Tagasiside on saadetud.",
  "Your message": "Sinu sõnum", "{n} characters left": "jäänud {n} märki",

  // sounds
  "No sound": "Heli puudub", "Tick": "Tiks", "Blip": "Piiks", "Two beeps": "Kaks piiksu", "Three rising beeps": "Kolm tõusvat piiksu",
  "Four beeps": "Neli piiksu", "Long tone": "Pikk toon", "Warble": "Värelev toon", "Chord": "Akord", "Completion fanfare": "Lõpufanfaar",
  "Error buzz": "Veasumin", "Falling two-note (undo)": "Langev kahekõla (tagasi)", "Low blip": "Madal piiks", "Alarm": "Häire", "Ready chime": "Valmisoleku signaal",

  // validation (core.js)
  "The profile needs a name.": "Profiil vajab nime.", "The total limit must be a whole number from 1 to {max}, or empty for no limit.": "Koguarvu piir peab olema täisarv 1 kuni {max} või tühi (piiranguta).",
  "Add at least one cell type.": "Lisa vähemalt üks rakutüüp.", "At least one cell type must count toward the total.": "Vähemalt üks rakutüüp peab arvestuma koguarvu.",
  "Only one cell type can be marked as NRBC.": "NRBC-ks saab märkida ainult ühe rakutüübi.", "{name}: {key} is reserved and cannot be used.": "{name}: {key} on reserveeritud ja seda ei saa kasutada.",
  "{key} is assigned to both {a} and {b}.": "{key} on määratud nii tüübile {a} kui ka {b}.", "Every cell type needs a name.": "Igal rakutüübil peab olema nimi.",
  "{name} has no key assigned.": "Tüübil {name} pole klahvi.", "A cell": "Rakk",
  "{name}: NRBC are reported per 100 WBC, so they must not count toward the total.": "{name}: NRBC esitatakse 100 WBC kohta, seega ei tohi see arvestuda koguarvu.",
  "{name}: its own limit is above the total limit.": "{name}: oma piir on suurem kui koguarvu piir.", "Assign at least one undo key.": "Määra vähemalt üks tagasivõtu klahv.",
  "\"Only at\" counts must be whole numbers of 1 or more.": "„Ainult” väärtus peab olema täisarv 1 või rohkem.",
  "\"Every\" intervals must be whole numbers of 2 or more.": "„Iga” vahemik peab olema täisarv 2 või rohkem.",
  "There are two count sounds for \"{rule}\".": "Reegli „{rule}” jaoks on kaks loendusheli.", "The warning must come before the end of the count.": "Hoiatus peab kõlama enne loenduse lõppu.",

  // server messages
  "Wrong username or password.": "Vale kasutajanimi või parool.", "That username is taken.": "See kasutajanimi on juba võetud.",
  "Usernames are 3–32 characters: letters, digits, dot, dash or underscore, starting with a letter or digit.": "Kasutajanimi on 3–32 märki: tähed, numbrid, punkt, sidekriips või alakriips, algab tähe või numbriga.",
  "The password must be 8 to 128 characters long.": "Parool peab olema 8–128 märki pikk.", "Wrong lab code.": "Vale labori kood.",
  "Creating accounts is turned off. Ask the administrator.": "Kontode loomine on välja lülitatud. Pöördu administraatori poole.",
  "No more accounts can be created. Ask the administrator.": "Rohkem kontosid luua ei saa. Pöördu administraatori poole.",
  "The current password is wrong.": "Praegune parool on vale.", "Not signed in.": "Pole sisse logitud.",
  "Feedback must be 3 to 4000 characters.": "Tagasiside peab olema 3–4000 märki.",
};

const DICTS = { et: ET };
let current = "en";

/** Language from the saved setting, else the browser (Estonian browsers get Estonian). */
export function detectLang(saved) {
  if (saved === "en" || saved === "et") return saved;
  const nav = (typeof navigator !== "undefined" && (navigator.languages || [navigator.language])) || [];
  return nav.some((l) => String(l).toLowerCase().startsWith("et")) ? "et" : "en";
}

export function setLang(lang) {
  current = DICTS[lang] ? lang : "en";
  if (typeof document !== "undefined") document.documentElement.lang = current;
  return current;
}

export const getLang = () => current;

export function t(key, vars) {
  const dict = DICTS[current];
  let out = (dict && dict[key]) || key;
  if (vars) out = out.replace(/\{(\w+)\}/g, (m, k) => (k in vars ? String(vars[k]) : m));
  return out;
}

/** Translate static text marked with data-i18n (and data-i18n-title) in the page. */
export function translatePage(root = document) {
  for (const el of root.querySelectorAll("[data-i18n]")) el.textContent = t(el.dataset.i18n);
  for (const el of root.querySelectorAll("[data-i18n-title]")) el.title = t(el.dataset.i18nTitle);
}

export const _dictionaries = DICTS; // for tests
