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

  // sound button, units, restore (0.4)
  "Muted": "Vaigistatud", "Sound on": "Heli sees", "Sound muted": "Heli vaigistatud",
  "Sound is muted. Click to turn it on.": "Heli on vaigistatud. Klõpsa sisselülitamiseks.",
  "Sound is on. Click to mute.": "Heli on sees. Klõpsa vaigistamiseks.",
  "Sound is muted. Click Muted in the top bar to turn it on.": "Heli on vaigistatud. Klõpsa ülaribal „Vaigistatud”, et see sisse lülitada.",
  "Restore defaults": "Taasta vaikeväärtused", "Cell types and keys restored": "Rakutüübid ja klahvid taastatud",
  "Restore the cell types, keys and undo keys of \"{name}\" to the defaults of \"{preset}\"? Your changes to them are lost.":
    "Taastada profiili „{name}” rakutüübid, klahvid ja tagasivõtu klahvid eelseadistuse „{preset}” järgi? Sinu muudatused neis lähevad kaotsi.",
  "Power of ten": "Kümne aste", "Quick choice": "Kiirvalik", "Per volume": "Ruumala kohta",
  "For example 9 for ×10⁹, 6 for ×10⁶, 0 for none.": "Näiteks 9 tähendab ×10⁹, 6 tähendab ×10⁶, 0 – astmeta.",
  "Or type your own unit": "Või kirjuta oma ühik",
  "Finished results keep the unit they were counted with. You can also change the unit next to the WBC box in a result.":
    "Lõpetatud tulemused säilitavad ühiku, millega need loendati. Ühikut saab muuta ka tulemuses WBC lahtri kõrval.",

  "Each key plays its cell type's own tone.": "Iga klahv esitab oma rakutüübi tooni.", "Say the cell name": "Ütle raku nimi",
  "Used by Test keys, and by key clicks when \"Tone per cell\" is on.": "Kasutatakse klahvide testimisel ja klahviklikkides, kui „Igal rakul oma toon” on sees.",
  // help (0.4)
  "Contents": "Sisukord", "Everything about Cell Counter, step by step.": "Kõik rakuloendurist samm-sammult.",
  "What is Cell Counter?": "Mis on rakuloendur?",
  "Cell Counter helps you count cells under the microscope without looking at the screen. You press one key on the keyboard for every cell you see. The computer counts for you and plays sounds, so you always know how far you are.":
    "Rakuloendur aitab loendada rakke mikroskoobi all ekraanile vaatamata. Iga nähtud raku kohta vajutad klaviatuuril ühte klahvi. Arvuti loendab sinu eest ja annab helidega märku, nii et tead alati, kui kaugel sa oled.",
  "It works in a web browser (Chrome, Edge or Firefox). Your keys and settings are saved in your own account, so they are the same on every computer you use.":
    "See töötab veebibrauseris (Chrome, Edge või Firefox). Sinu klahvid ja seaded salvestatakse sinu kontole, seega on need igas arvutis samad.",
  "Getting started (the first time)": "Alustamine (esimene kord)",
  "Open the Cell Counter address in Chrome, Edge or Firefox.": "Ava rakuloenduri aadress Chrome'is, Edge'is või Firefoxis.",
  "Click \"Create account\". Choose a username and a password (at least 8 characters) and keep them somewhere safe. If the screen asks for a lab code, ask your administrator.":
    "Klõpsa „Loo konto”. Vali kasutajanimi ja parool (vähemalt 8 märki) ning hoia need kindlas kohas. Kui küsitakse labori koodi, küsi seda administraatorilt.",
  "Choose your language at the bottom of the sign-in screen, or later in Settings → General.": "Vali keel sisselogimisekraani allosas või hiljem menüüs Seaded → Üldine.",
  "Open Settings → Cells & keys and check which key belongs to which cell type (see \"Settings, one by one\" below).":
    "Ava Seaded → Rakud ja klahvid ja vaata, milline klahv kuulub millisele rakutüübile (vt allpool „Seaded ükshaaval”).",
  "Open Settings → Sounds and press \"Sound tour\" to hear every sound once. Use the headphones you will count with.":
    "Ava Seaded → Helid ja vajuta „Heliülevaade”, et kõiki helisid üks kord kuulata. Kasuta neid kõrvaklappe, millega hakkad loendama.",
  "The top bar": "Ülariba",
  "Count — the counting page.": "Loendus – loendamise leht.",
  "Results — the counts you have finished on this computer.": "Tulemused – selles arvutis lõpetatud loendused.",
  "Sound — shows whether you will hear the sounds. Green \"Sound on\": sound works; click it to mute. Red \"Sound off\": click it once to turn sound on (a browser needs one click first). Grey \"Muted\": you muted it; click to turn sound on again.":
    "Heli – näitab, kas helid on kuulda. Roheline „Heli sees”: heli töötab; klõpsa vaigistamiseks. Punane „Heli väljas”: klõpsa üks kord heli sisselülitamiseks (brauser vajab esmalt ühte klõpsu). Hall „Vaigistatud”: sina vaigistasid heli; klõpsa, et see uuesti sisse lülitada.",
  "Feedback — write to the administrator about a problem or an idea.": "Tagasiside – kirjuta administraatorile probleemist või ideest.",
  "Help — this page.": "Abi – see leht.",
  "Settings — keys, sounds, units, language and more.": "Seaded – klahvid, helid, ühikud, keel ja muu.",
  "The round letter — your account: change your password or sign out.": "Ümmargune täht – sinu konto: muuda parooli või logi välja.",
  "A short message sometimes appears at the left of these buttons. \"Saved\" means your changes were saved to your account; it disappears after a moment. \"Offline\" means there is no internet connection: you can keep working and the changes are saved later. \"Not saved\" means something went wrong; click it to try again.":
    "Nende nuppude vasakule ilmub vahel lühike teade. „Salvestatud” tähendab, et muudatused salvestati sinu kontole; teade kaob hetke pärast. „Võrguühenduseta” tähendab, et internetiühendus puudub: võid edasi töötada ja muudatused salvestatakse hiljem. „Salvestamata” tähendab, et midagi läks valesti; klõpsa sellel uuesti proovimiseks.",
  "Counting a slide, step by step": "Preparaadi loendamine samm-sammult",
  "Click Count in the top bar.": "Klõpsa ülaribal „Loendus”.",
  "At the top left, choose the profile (for example \"WBC differential (100)\"). The profile decides the cell types, the keys and when the count ends.":
    "Vali üleval vasakul profiil (näiteks „Leukogramm (100)”). Profiil määrab rakutüübid, klahvid ja selle, millal loendus lõpeb.",
  "If you like, type the slide or sample number in \"Sample ID\". Never type a patient's name.": "Soovi korral kirjuta preparaadi või proovi number lahtrisse „Proovi ID”. Ära kunagi kirjuta patsiendi nime.",
  "Click Start. You hear a short chime: sound is working.": "Klõpsa „Alusta”. Kuuled lühikest signaali – heli töötab.",
  "Look into the microscope and press the key of each cell you see. The big number shows how many cells you have counted so far.":
    "Vaata mikroskoopi ja vajuta iga nähtud raku klahvi. Suur number näitab, mitu rakku oled seni loendanud.",
  "Listen: a sound plays at the counts you chose (for example every 50 cells), and a special melody plays when the count is complete.":
    "Kuula: valitud kohtades (näiteks iga 50 raku järel) kõlab heli ja loenduse lõppedes kõlab eriline meloodia.",
  "Pressed a wrong key? Press Undo (the Backspace key). The last cell is removed. You can undo as many times as you need.":
    "Vajutasid vale klahvi? Vajuta „Võta tagasi” (Backspace-klahv). Viimane rakk eemaldatakse. Tagasi võtta võib nii mitu korda, kui vaja.",
  "When the limit is reached, counting stops by itself. Further key presses only give a low buzz, so you cannot count too many.":
    "Kui piir on täis, peatub loendus ise. Edasised klahvivajutused annavad ainult madala sumina, nii et liiga palju loendada ei saa.",
  "To count the next slide, click \"New count\".": "Järgmise preparaadi loendamiseks klõpsa „Uus loendus”.",
  "The buttons on the Count page": "Loenduslehe nupud",
  "Undo — removes the last counted cell.": "Võta tagasi – eemaldab viimati loendatud raku.",
  "Stop — ends the count before the limit (it asks first).": "Lõpeta – lõpetab loenduse enne piiri (küsib enne kinnitust).",
  "Reset — throws the current count away and starts again from zero (it asks first).": "Alusta uuesti – tühistab praeguse loenduse ja alustab nullist (küsib enne kinnitust).",
  "Important": "Oluline",
  "Keep the Cell Counter window in front while you count. If you click another program, the app plays an alarm and pauses, because the key presses no longer reach it. Click Resume to continue, and check the number, because keys pressed meanwhile were not counted.":
    "Hoia loendamise ajal rakuloenduri aken ees. Kui klõpsad mõnes teises programmis, annab rakuloendur häire ja peatub, sest klahvivajutused ei jõua enam temani. Jätkamiseks klõpsa „Jätka” ja kontrolli arvu, sest vahepeal vajutatud klahve ei loendatud.",
  "Your keys": "Sinu klahvid",
  "These are the keys of the profile you use now. Change them in Settings → Cells & keys.": "Need on praegu kasutatava profiili klahvid. Muuda neid menüüs Seaded → Rakud ja klahvid.",
  "What the sounds mean": "Mida helid tähendavad",
  "Click ▶ to hear a sound.": "Heli kuulamiseks klõpsa ▶.",
  "If you also want a short click on every key press, switch on \"Click on every key press\" in Settings → Sounds.":
    "Kui soovid kuulda ka lühikest klikki iga klahvivajutuse peale, lülita menüüs Seaded → Helid sisse „Klikk igal klahvivajutusel”.",
  "Results after a count": "Tulemused pärast loendust",
  "When the count is complete, a table appears under the cells: how many of each cell type, and the percentage.":
    "Kui loendus on valmis, ilmub rakkude alla tabel: iga rakutüübi arv ja protsent.",
  "Type the white blood cell count (WBC) from the analyser into the WBC box. The app then shows the absolute number of each cell type, in the same unit. The unit (for example ×10⁹/L or ×10⁶/L) can be changed right next to the box.":
    "Kirjuta analüsaatori leukotsüütide arv (WBC) WBC lahtrisse. Seejärel näitab rakuloendur iga rakutüübi absoluutarvu samas ühikus. Ühikut (näiteks ×10⁹/L või ×10⁶/L) saab muuta otse lahtri kõrval.",
  "If you counted nucleated red blood cells (NRBC), the app also shows the NRBC-corrected WBC.": "Kui loendasid tuumaga erütrotsüüte (NRBC), näitab rakuloendur ka NRBC-ga korrigeeritud WBC-d.",
  "Copy copies the result as text, to paste into the laboratory system. PDF saves the result as a PDF file, with the profile, sample, date, who counted, the table, the sum rows and the morphology. Print prints the result.":
    "„Kopeeri” kopeerib tulemuse tekstina, et see laborisüsteemi kleepida. „PDF” salvestab tulemuse PDF-failina koos profiili, proovi, kuupäeva, loendaja, tabeli, kokkuvõteridade ja morfoloogiaga. „Prindi” prindib tulemuse.",
  "The Results page lists the counts finished on this computer. Click a row to open it again. These results are kept only on this computer, so always copy them into the laboratory information system.":
    "Tulemuste lehel on selles arvutis lõpetatud loendused. Rea uuesti avamiseks klõpsa sellel. Need tulemused on ainult selles arvutis, seega kanna need alati laborisüsteemi.",
  "Settings, one by one": "Seaded ükshaaval",
  "Profile, Name and Total limit: which profile you are changing, its name, and the number of cells at which counting stops.":
    "Profiil, Nimi ja Koguarvu piir: millist profiili muudad, selle nimi ja rakkude arv, mille juures loendus peatub.",
  "Each row is one cell type: colour, name, short name, key and \"Counted as\".": "Iga rida on üks rakutüüp: värv, nimi, lühinimi, klahv ja „Arvestus”.",
  "To change a key: click the key button (it then says \"Press a key…\") and press the key you want. If another cell type already had that key, the two swap.":
    "Klahvi muutmiseks klõpsa klahvinupul (sellele ilmub „Vajuta klahvi…”) ja vajuta soovitud klahvi. Kui see klahv oli juba teisel rakutüübil, vahetavad need kaks klahvid.",
  "Counted as: \"Total\" counts toward the limit (the normal white cells). \"Extra /100\" is counted separately and shown per 100 cells, for example smudge cells. \"NRBC\" is like Extra and is also used for the corrected WBC.":
    "Arvestus: „Kokku” arvestatakse piiri sisse (tavalised valgelibled). „Lisa /100” loendatakse eraldi ja näidatakse 100 raku kohta, näiteks purunenud rakud. „NRBC” on nagu „Lisa” ja seda kasutatakse ka korrigeeritud WBC jaoks.",
  "The ⋯ button at the end of a row opens more options: the cell type's own limit, its click tone, moving it up or down, or removing it.":
    "Rea lõpus olev nupp ⋯ avab rohkem valikuid: rakutüübi oma piir, selle kliki toon, üles või alla liigutamine või eemaldamine.",
  "\"+ Add cell type\" adds a new row: press its key, then type its name.": "„+ Lisa rakutüüp” lisab uue rea: vajuta selle klahvi ja kirjuta siis nimi.",
  "\"Test keys\": press any key to see and hear what it does. Nothing is counted. Press Esc to stop.":
    "„Testi klahve”: vajuta suvalist klahvi, et näha ja kuulda, mida see teeb. Midagi ei loendata. Lõpetamiseks vajuta Esc.",
  "Undo: the keys that remove the last cell (Backspace and Num − at first).": "Võta tagasi: klahvid, mis eemaldavad viimase raku (algul Backspace ja Num −).",
  "Manage profiles: copy, export or import a profile (to share it with a colleague), add a ready-made profile, or delete one.":
    "Profiilide haldus: tee profiilist koopia, ekspordi või impordi see (et jagada kolleegiga), lisa valmis profiil või kustuta profiil.",
  "Count sounds: when a sound plays. \"Every 50\" plays at 50, 100, 150…; \"Only at 75\" plays once at 75. The + buttons add common choices. The line underneath shows exactly at which counts you will hear something.":
    "Loendushelid: millal heli kõlab. „Iga 50” kõlab 50, 100, 150… juures; „Ainult 75” kõlab üks kord 75 juures. Nupud + lisavad levinud valikuid. Allolev rida näitab täpselt, mis arvude juures midagi kuuled.",
  "Warning before the end: a sound when only this many cells are left.": "Hoiatus enne lõppu: heli, kui jäänud on vaid nii palju rakke.",
  "Key clicks: switch on to hear a short click on every key press — the same click for all keys, or a different tone for each cell type.":
    "Klahviklikid: lülita sisse, et kuulda iga klahvivajutuse peale lühikest klikki – kõigile klahvidele sama või igale rakutüübile oma toon.",
  "Output: the volume, the kind of tone (Soft or Buzzer), and \"Keep headphones awake\", which stops wireless headphones from cutting off the first sound.":
    "Väljund: helitugevus, tooni liik (Pehme või Piiks) ja „Hoia kõrvaklapid ärkvel”, mis takistab juhtmeta kõrvaklappidel esimest heli ära lõikamast.",
  "Voice: the computer can say which cell you removed with Undo, the count at each count sound, or \"Count complete\".":
    "Hääl: arvuti võib öelda, millise raku tagasi võtsid, arvu iga loendusheli juures või „Loendus valmis”.",
  "Learn the sounds: \"Sound tour\" plays every sound with its name. \"Event sounds\" lets you choose the sounds for the end, Undo and mistakes.":
    "Õpi helisid: „Heliülevaade” esitab kõik helid koos nimega. „Sündmuste helid” lubab valida helid lõpu, tagasivõtu ja vigade jaoks.",
  "WBC unit: the unit of the WBC you type. Click a quick choice, or build it yourself: the power of ten (for example 9 for ×10⁹ or 6 for ×10⁶) and the volume (L, mL, µL or mm³). You can also type any unit yourself.":
    "WBC ühik: sisestatava WBC ühik. Klõpsa kiirvalikul või pane see ise kokku: kümne aste (näiteks 9 tähendab ×10⁹ ja 6 tähendab ×10⁶) ja ruumala (L, mL, µL või mm³). Võid kirjutada ka mis tahes oma ühiku.",
  "Decimals: how many decimals the absolute numbers and the corrected WBC have.": "Komakohad: mitu komakohta on absoluutarvudel ja korrigeeritud WBC-l.",
  "Count a held key once: holding a key down counts only one cell.": "All hoitud klahv loeb ühe korra: klahvi all hoidmine loendab ainult ühe raku.",
  "Ignore double presses: helps when an old keyboard sometimes registers one press twice.": "Eira topeltvajutusi: aitab, kui vana klaviatuur registreerib vahel ühe vajutuse kaks korda.",
  "Alarm if the window loses focus: warns you when the key presses stop reaching the app.": "Häire, kui aken kaotab fookuse: hoiatab, kui klahvivajutused ei jõua enam rakuloendurini.",
  "Language: English or Estonian. Theme: light, dark, or the same as the computer.": "Keel: inglise või eesti. Teema: hele, tume või sama mis arvutil.",
  "Restore presets: puts back the original profiles and settings. Your own changes are lost.": "Taasta eelseadistused: paneb tagasi algsed profiilid ja seaded. Sinu enda muudatused lähevad kaotsi.",
  "Words used": "Kasutatud sõnad",
  "Profile — a set of cell types, keys and sounds for one kind of count, for example a WBC differential of 100 cells.":
    "Profiil – ühe loendusliigi rakutüübid, klahvid ja helid, näiteks 100 rakuga leukogramm.",
  "Limit — the number of cells at which counting stops, for example 100.": "Piir – rakkude arv, mille juures loendus peatub, näiteks 100.",
  "WBC — white blood cell count, from the analyser.": "WBC – leukotsüütide arv analüsaatorist.",
  "NRBC — nucleated red blood cells. They are counted alongside but not in the 100 white cells.": "NRBC – tuumaga erütrotsüüdid. Neid loendatakse kõrvale, kuid mitte 100 valgelible hulka.",
  "Extra /100 — a cell type counted alongside the others and shown per 100 counted cells.": "Lisa /100 – rakutüüp, mida loendatakse teiste kõrval ja näidatakse 100 loendatud raku kohta.",
  "Absolute count — WBC × percentage ÷ 100: how many of that cell type there are in the blood.": "Absoluutarv – WBC × protsent ÷ 100: kui palju seda rakutüüpi on veres.",
  "Sample ID — the slide or sample number. Never a patient's name.": "Proovi ID – preparaadi või proovi number. Mitte kunagi patsiendi nimi.",
  "If something does not work": "Kui midagi ei tööta",
  "I hear nothing: look at the Sound button in the top bar. If it is red or says Muted, click it. Check that the headphones are plugged in and that the computer's own volume is up.":
    "Ma ei kuule midagi: vaata ülariba nuppu „Heli”. Kui see on punane või näitab „Vaigistatud”, klõpsa sellel. Kontrolli, et kõrvaklapid on ühendatud ja arvuti enda helitugevus on üleval.",
  "Keys do not count: click once anywhere on the Cell Counter page so that it is in front, and try again. Settings → Cells & keys → Test keys shows what each key does.":
    "Klahvid ei loenda: klõpsa üks kord kuskil rakuloenduri lehel, et see oleks ees, ja proovi uuesti. Seaded → Rakud ja klahvid → Testi klahve näitab, mida iga klahv teeb.",
  "The screen says \"Counting paused\": another program took the keyboard. Click Resume. Keys pressed meanwhile were not counted, so check the number.":
    "Ekraanil on „Loendus peatatud”: teine programm võttis klaviatuuri endale. Klõpsa „Jätka”. Vahepeal vajutatud klahve ei loendatud, seega kontrolli arvu.",
  "I counted a wrong cell: press Undo.": "Loendasin vale raku: vajuta „Võta tagasi”.",
  "I forgot my password: ask the administrator to set a new one. Then change it yourself: round letter → Change password.":
    "Unustasin parooli: palu administraatoril määrata uus. Seejärel muuda see ise: ümmargune täht → Muuda parooli.",
  "It says \"Offline\": you can keep counting. Your settings are saved when the connection is back.": "Kuvatakse „Võrguühenduseta”: võid edasi loendada. Seaded salvestatakse, kui ühendus taastub.",
  "Anything else: tell us with Feedback in the top bar.": "Muu mure: anna teada ülariba nupuga „Tagasiside”.",
  "Privacy and good practice": "Privaatsus ja hea tava",
  "Never type patient names. Use the slide or sample number.": "Ära kunagi kirjuta patsiendi nime. Kasuta preparaadi või proovi numbrit.",
  "The result in the laboratory information system is the official record.": "Ametlik tulemus on laborisüsteemis.",
  "On a shared computer, sign out when you finish (round letter → Sign out).": "Ühises arvutis logi lõpetades välja (ümmargune täht → Logi välja).",
  "Use headphones in a shared lab so that the sounds are clear and do not disturb others.": "Ühises laboris kasuta kõrvaklappe, et helid oleksid selged ega segaks teisi.",

  // sum rows (0.5)
  "Restore the cell types, keys, undo keys and sum rows of \"{name}\" to the defaults of \"{preset}\"? Your changes to them are lost.":
    "Taastada profiili „{name}” rakutüübid, klahvid, tagasivõtu klahvid ja kokkuvõtteread eelseadistuse „{preset}” järgi? Sinu muudatused neis lähevad kaotsi.",
  "Sum rows in the results": "Kokkuvõtteread tulemustes",
  "Added up and shown in the results in addition to the separate rows, with percentage and absolute count. Only cell types counted in the total can be added up.":
    "Liidetakse kokku ja näidatakse tulemustes lisaks eraldi ridadele, koos protsendi ja absoluutarvuga. Kokku saab liita ainult koguarvu arvestatavaid rakutüüpe.",
  "Name, e.g. Total neutrophils": "Nimi, nt Neutrofiilid kokku", "Sum row name": "Kokkuvõtterea nimi", "Remove this sum row": "Eemalda see kokkuvõtterida",
  "+ Add sum row": "+ Lisa kokkuvõtterida", "Ratios": "Suhted", "Name, e.g. M:E ratio": "Nimi, nt M:E suhe", "Ratio name": "Suhte nimi",
  "Numerator": "Lugeja", "Denominator": "Nimetaja", "Remove this ratio": "Eemalda see suhe", "+ Add ratio": "+ Lisa suhe",
  "Every sum row needs a name.": "Igal kokkuvõttereal peab olema nimi.", "{name}: choose at least one cell type.": "{name}: vali vähemalt üks rakutüüp.",
  "Sum row": "Kokkuvõtterida", "{name}: only cell types counted in the total can be added up ({cell} is not).": "{name}: kokku saab liita ainult koguarvu arvestatavaid rakutüüpe ({cell} ei ole selline).",
  "Every ratio needs a name.": "Igal suhtel peab olema nimi.", "{name}: choose two different sum rows.": "{name}: vali kaks erinevat kokkuvõtterida.", "Ratio": "Suhe",
  "sample": "proov", "Counted": "Loendatud", "stopped early": "lõpetatud enne piiri", "counted": "loendatud",
  "Below the cell rows come the sum rows, for example Total neutrophils (segmented + band), Total lymphocytes (with reactive lymphocytes) and Immature granulocytes (promyelocytes + myelocytes + metamyelocytes). The bone marrow profile also shows the granulocytic and erythroid series and the M:E ratio. The same totals are shown live under the progress bar while you count.":
    "Rakuridade all on kokkuvõtteread, näiteks Neutrofiilid kokku (segmenttuumsed + kepptuumsed), Lümfotsüüdid kokku (koos reaktiivsete lümfotsüütidega) ja Ebaküpsed granulotsüüdid (promüelotsüüdid + müelotsüüdid + metamüelotsüüdid). Luuüdi profiil näitab ka granulopoeesi, erütropoeesi ja M:E suhet. Samad summad on loendamise ajal näha edenemisriba all.",
  "Sum rows in the results: give a row a name and tick the cell types to add up. Only cell types counted in the total can be added. With two or more sum rows you can also add a ratio, such as the M:E ratio.":
    "Kokkuvõtteread tulemustes: anna reale nimi ja märgi rakutüübid, mis liidetakse. Liita saab ainult koguarvu arvestatavaid rakutüüpe. Kui kokkuvõtteridu on vähemalt kaks, saab lisada ka suhte, näiteks M:E suhte.",
  "Immature granulocytes (IG) — promyelocytes, myelocytes and metamyelocytes together. Blasts and band cells are not included.":
    "Ebaküpsed granulotsüüdid (IG) – promüelotsüüdid, müelotsüüdid ja metamüelotsüüdid kokku. Blaste ja kepptuumseid ei arvestata.",
  "M:E ratio — in bone marrow, the granulocytic (myeloid) cells divided by the erythroid precursors.": "M:E suhe – luuüdis granulotsütaarse (müeloidse) rea rakud jagatud erütroidsete eellastega.",
  "Added as \"{name}\" because a profile with that name already exists.": "Lisatud nimega „{name}”, sest sama nimega profiil on juba olemas.",
  "Sum of: {cells}": "Summa: {cells}.", "Percentage of all {n} counted cells.": "Protsent kõigist {n} loendatud rakust.",
  "{a} divided by {b}.": "Suhe: {a} ÷ {b}.",
  // training interpretation (0.6)
  "Training: possible interpretation": "Õppeotstarbeline: võimalik tõlgendus", "training only": "ainult õppeks",
  "Urgent review": "Kiire ülevaatus", "Abnormal": "Kõrvalekalle", "Note": "Märkus", "relative": "suhteline",
  "For training only. This is not a diagnosis and must not be used for patient care or in reports. A differential count alone cannot establish a diagnosis: that needs the clinical picture, the full blood count, expert morphology and, where indicated, flow cytometry, genetics and histology.":
    "Ainult õppeotstarbeks. See ei ole diagnoos ja seda ei tohi kasutada patsiendi ravis ega vastustes. Ainuüksi leukogrammi põhjal diagnoosi panna ei saa: selleks on vaja kliinilist pilti, hemogrammi, kogenud morfoloogi hinnangut ning vajaduse korral voolutsütomeetriat, geneetilisi uuringuid ja histoloogiat.",
  "Based on: WHO classification of haematolymphoid tumours, 5th edition (2022), ICC 2022, ELN 2022 (AML) and ELN 2020 (CML), iwCLL 2018, IMWG 2014, ICSH recommendations, and Dacie & Lewis Practical Haematology.":
    "Alused: WHO hematolümfoidsete kasvajate klassifikatsioon, 5. väljaanne (2022), ICC 2022, ELN 2022 (ÄML) ja ELN 2020 (KML), iwCLL 2018, IMWG 2014, ICSH soovitused ning Dacie & Lewis „Practical Haematology”.",
  "The training interpretation works with the built-in cell types of the WBC differential and bone marrow profiles.":
    "Õppeotstarbeline tõlgendus töötab leukogrammi ja luuüdi profiilide sisseehitatud rakutüüpidega.",
  "Training interpretation under results": "Õppeotstarbeline tõlgendus tulemuste all",
  "A collapsed section listing what the findings may suggest. For learning only; never part of copied, exported or printed results.":
    "Kokkupandud jaotis, mis loetleb, millele leiud võivad viidata. Ainult õppimiseks; seda ei lisata kunagi kopeeritud, eksporditud ega prinditud tulemustele.",
  "Under the table is a closed section \"Training: possible interpretation\". Open it to read what the findings may suggest and which tests usually follow. It is for learning only: it is not a diagnosis, and it is never copied, exported or printed. It can be switched off in Settings → Results.":
    "Tabeli all on suletud jaotis „Õppeotstarbeline: võimalik tõlgendus”. Ava see, et lugeda, millele leiud võivad viidata ja millised uuringud tavaliselt järgnevad. See on ainult õppimiseks: see ei ole diagnoos ning seda ei kopeerita, ekspordita ega prindita. Selle saab välja lülitada menüüs Seaded → Tulemused.",
  "If these are abnormal promyelocytes (heavy granulation, Auer rods, faggot cells, bilobed nuclei), suspect acute promyelocytic leukaemia (APL): a medical emergency because of bleeding from DIC. ELN: start ATRA on suspicion and confirm PML::RARA urgently.":
    "Kui need on ebanormaalsed promüelotsüüdid (rohke granulatsioon, Aueri kepikesed, kepikeste kimpudega rakud, kahesagaralised tuumad), kahtlusta ägedat promüelotsütaarset leukeemiat (APL): DIK-ist tingitud veritsusohu tõttu on see erakorraline seisund. ELN: alusta ATRA-ravi juba kahtluse korral ja kinnita PML::RARA kiiresti.",
  "Allergy and atopy (asthma, eczema), drugs, parasitic infection, skin disease; less often vasculitis, lymphoma or adrenal insufficiency.":
    "Allergia ja atoopia (astma, ekseem), ravimid, parasitaarne infektsioon, nahahaigused; harvem vaskuliit, lümfoom või neerupealiste puudulikkus.",
  "Blasts {pct}% (≥20%)": "Blaste {pct}% (≥20%)",
  "Meets the blast threshold for acute leukaemia (WHO 2022 and ICC 2022: ≥20%; fewer with certain defining genetic abnormalities). Urgent: senior morphology review, flow cytometry, cytogenetics and molecular tests. Look for Auer rods and abnormal promyelocytes (APL).":
    "Vastab ägeda leukeemia blastide piirile (WHO 2022 ja ICC 2022: ≥20%; teatud määratlevate geneetiliste muutuste korral piisab vähemast). Kiiresti: kogenud morfoloogi hinnang, voolutsütomeetria, tsütogeneetika ja molekulaaruuringud. Otsi Aueri kepikesi ja ebanormaalseid promüelotsüüte (APL).",
  "Blasts in peripheral blood ({pct}%)": "Blastid perifeerses veres ({pct}%)",
  "Blasts are not normally seen in adult blood. Consider acute leukaemia, MDS, a myeloproliferative neoplasm (CML, myelofibrosis), marrow infiltration, or regeneration and G-CSF effect. Needs prompt review by a haematologist and usually a bone marrow examination.":
    "Täiskasvanu veres blaste tavaliselt ei ole. Mõtle ägedale leukeemiale, MDS-ile, müeloproliferatiivsele kasvajale (KML, müelofibroos), luuüdi infiltratsioonile või regeneratsioonile ja G-CSF-i toimele. Vajab kiiret hematoloogi hinnangut ja enamasti luuüdi uuringut.",
  "Many promyelocytes ({pct}%)": "Palju promüelotsüüte ({pct}%)",
  "Leukoerythroblastic picture": "Leukoerütroblastne verepilt",
  "Immature granulocytes together with nucleated red cells: marrow infiltration (metastatic carcinoma, lymphoma, leukaemia), primary myelofibrosis (look for teardrop cells), severe sepsis, haemolysis or hypoxia. A bone marrow examination is often needed.":
    "Ebaküpsed granulotsüüdid koos tuumaga erütrotsüütidega: luuüdi infiltratsioon (kartsinoomi metastaasid, lümfoom, leukeemia), primaarne müelofibroos (otsi pisarakujulisi erütrotsüüte), raske sepsis, hemolüüs või hüpoksia. Sageli on vaja luuüdi uuringut.",
  "Pattern compatible with CML": "KML-ile sobiv leid",
  "Marked left shift with basophilia (often with a myelocyte and neutrophil peak and eosinophilia) suggests chronic myeloid leukaemia. Confirm with BCR::ABL1 by FISH or RT-PCR (ELN 2020). Basophils ≥20% or blasts ≥20% indicate advanced disease.":
    "Väljendunud vasakule nihe koos basofiiliaga (sageli müelotsüütide ja neutrofiilide ülekaalu ning eosinofiiliaga) viitab kroonilisele müeloidleukeemiale. Kinnita BCR::ABL1 määramisega FISH- või RT-PCR-meetodil (ELN 2020). Basofiile ≥20% või blaste ≥20% viitab kaugelearenenud haigusele.",
  "Left shift (bands {band}%, immature granulocytes {ig}%)": "Vasakule nihe (kepptuumseid {band}%, ebaküpseid granulotsüüte {ig}%)",
  "Most often bacterial infection or inflammation (look for toxic granulation, Döhle bodies and vacuoles); also G-CSF, corticosteroids, pregnancy and marrow recovery. If marked or persistent, exclude a myeloproliferative neoplasm.":
    "Enamasti bakteriaalne infektsioon või põletik (otsi toksilist granulatsiooni, Döhle kehakesi ja vakuoole); samuti G-CSF, kortikosteroidid, rasedus ja luuüdi taastumine. Väljendunud või püsiva leiu korral välista müeloproliferatiivne kasvaja.",
  "Neutrophilia ({value})": "Neutrofiilia ({value})",
  "Bacterial infection, inflammation, tissue damage, corticosteroids, stress, smoking, G-CSF. If persistent without a cause, consider a myeloproliferative neoplasm.":
    "Bakteriaalne infektsioon, põletik, koekahjustus, kortikosteroidid, stress, suitsetamine, G-CSF. Kui püsib ilma selge põhjuseta, mõtle müeloproliferatiivsele kasvajale.",
  "Neutropenia ({value})": "Neutropeenia ({value})",
  "Grades (×10⁹/L): under 1.5 mild, under 1.0 moderate, under 0.5 severe, where fever is an emergency. Causes: drugs (chemotherapy, antithyroid drugs, clozapine, metamizole), viral infection, autoimmune disease, B12 or folate deficiency, marrow failure or infiltration. Benign ethnic neutropenia (Duffy-null phenotype) is a normal variant.":
    "Raskusastmed (×10⁹/L): alla 1,5 kerge, alla 1,0 mõõdukas, alla 0,5 raske – siis on palavik erakorraline seisund. Põhjused: ravimid (keemiaravi, türeostaatikumid, klosapiin, metamisool), viirusinfektsioon, autoimmuunhaigus, B12-vitamiini või folaadi puudus, luuüdi puudulikkus või infiltratsioon. Healoomuline etniline neutropeenia (Duffy-null fenotüüp) on normi variant.",
  "Lymphocytosis ({value})": "Lümfotsütoos ({value})",
  "Viral infection (with reactive lymphocytes: EBV, CMV), pertussis, stress, smoking. If persistent in an adult, exclude a lymphoproliferative disorder: CLL needs ≥5 ×10⁹/L clonal B lymphocytes (iwCLL 2018), confirmed by flow cytometry. Look for smudge cells.":
    "Viirusinfektsioon (reaktiivsete lümfotsüütidega: EBV, CMV), läkaköha, stress, suitsetamine. Kui täiskasvanul püsib, välista lümfoproliferatiivne haigus: KLL-i diagnoosiks on vaja ≥5 ×10⁹/L kloonseid B-lümfotsüüte (iwCLL 2018), mida kinnitab voolutsütomeetria. Otsi purunenud rakke (Gumprechti varje).",
  "Lymphopenia ({value})": "Lümfopeenia ({value})",
  "Acute illness, corticosteroids, chemotherapy or radiotherapy, HIV, autoimmune disease (SLE), immunodeficiency.":
    "Äge haigus, kortikosteroidid, keemia- või kiiritusravi, HIV, autoimmuunhaigus (SLE), immuunpuudulikkus.",
  "Many reactive lymphocytes ({pct}%)": "Palju reaktiivseid lümfotsüüte ({pct}%)",
  "Infectious mononucleosis picture: EBV (heterophile antibody test or EBV serology), CMV, acute HIV, toxoplasmosis, viral hepatitis, drug reactions. Reactive cells vary in appearance; a uniform population suggests lymphoma or leukaemia, so use flow cytometry if in doubt.":
    "Nakkusliku mononukleoosi pilt: EBV (heterofiilsete antikehade test või EBV seroloogia), CMV, äge HIV-infektsioon, toksoplasmoos, viirushepatiit, ravimireaktsioonid. Reaktiivsed rakud on eri kujuga; ühetaoline rakupopulatsioon viitab lümfoomile või leukeemiale, seega kasuta kahtluse korral voolutsütomeetriat.",
  "Many smudge cells ({n} per 100 leukocytes)": "Palju purunenud rakke ({n} 100 leukotsüüdi kohta)",
  "Typical of CLL (fragile lymphocytes), but not specific and partly a smear artefact. An albumin-treated smear gives an accurate differential; flow cytometry confirms CLL.":
    "Iseloomulik KLL-ile (haprad lümfotsüüdid), kuid mittespetsiifiline ja osalt äigepreparaadi artefakt. Albumiiniga töödeldud äigepreparaat annab täpse leukogrammi; KLL-i kinnitab voolutsütomeetria.",
  "Monocytosis ({value})": "Monotsütoos ({value})",
  "Chronic infection (tuberculosis, endocarditis), inflammatory disease, recovery after neutropenia. Persistent monocytosis ≥0.5 ×10⁹/L with monocytes ≥10% of leukocytes is the starting criterion for CMML (WHO 2022): look for dysplasia and promonocytes.":
    "Krooniline infektsioon (tuberkuloos, endokardiit), põletikuline haigus, taastumine pärast neutropeeniat. Püsiv monotsütoos ≥0,5 ×10⁹/L, kui monotsüüte on ≥10% leukotsüütidest, on KMML-i lähtekriteerium (WHO 2022): otsi düsplaasiat ja promonotsüüte.",
  "Hypereosinophilia ({value})": "Hüpereosinofiilia ({value})",
  "≥1.5 ×10⁹/L. If persistent, look for organ damage and a cause: parasites (Strongyloides), drugs (DRESS), allergy, vasculitis (EGPA), lymphoma. Exclude clonal disease (FIP1L1::PDGFRA and related rearrangements).":
    "≥1,5 ×10⁹/L. Kui püsib, otsi elundikahjustust ja põhjust: parasiidid (Strongyloides), ravimid (DRESS), allergia, vaskuliit (EGPA), lümfoom. Välista kloonne haigus (FIP1L1::PDGFRA ja sarnased ümberkorraldused).",
  "Eosinophilia ({value})": "Eosinofiilia ({value})",
  "Basophilia ({value})": "Basofiilia ({value})",
  "Uncommon as a reactive change (allergy, hypothyroidism, ulcerative colitis). Persistent basophilia suggests a myeloproliferative neoplasm, especially CML: test for BCR::ABL1.":
    "Reaktiivse muutusena harv (allergia, hüpotüreoos, haavandiline koliit). Püsiv basofiilia viitab müeloproliferatiivsele kasvajale, eriti KML-ile: määra BCR::ABL1.",
  "Nucleated red cells ({n} per 100 leukocytes)": "Tuumaga erütrotsüüdid ({n} 100 leukotsüüdi kohta)",
  "Abnormal in adults (normal in newborns): severe haemolysis or bleeding, hypoxia, sepsis, marrow infiltration, myelofibrosis, thalassaemia major, after splenectomy. The analyser's WBC may need NRBC correction.":
    "Täiskasvanul ebanormaalne (vastsündinul normaalne): raske hemolüüs või verejooks, hüpoksia, sepsis, luuüdi infiltratsioon, müelofibroos, suur talasseemia, splenektoomia järgne seisund. Analüsaatori WBC võib vajada NRBC-korrektsiooni.",
  "Unclassified cells ({pct}%)": "Klassifitseerimata rakud ({pct}%)",
  "Cells counted as “other” need morphological review, for example plasma cells, lymphoma cells or hairy cells.":
    "„Muu” alla loendatud rakud vajavad morfoloogilist ülevaatust, näiteks plasmarakud, lümfoomirakud või karvrakud.",
  "No abnormality by these rules": "Nende reeglite järgi kõrvalekaldeid ei ole",
  "The differential is within typical adult reference intervals. A normal differential does not exclude disease.":
    "Leukogramm on täiskasvanute tüüpiliste referentsvahemike piires. Normaalne leukogramm ei välista haigust.",
  "Adult reference intervals used (×10⁹/L): neutrophils 2.0–7.0, lymphocytes 1.0–3.0, monocytes 0.2–1.0, eosinophils 0.02–0.5, basophils up to 0.1 (Dacie & Lewis). Children, pregnancy and your own laboratory's intervals differ.":
    "Kasutatud täiskasvanute referentsvahemikud (×10⁹/L): neutrofiilid 2,0–7,0, lümfotsüüdid 1,0–3,0, monotsüüdid 0,2–1,0, eosinofiilid 0,02–0,5, basofiilid kuni 0,1 (Dacie & Lewis). Laste, rasedate ja sinu labori enda vahemikud erinevad.",
  "No WBC in a recognised unit: only percentages were assessed. Relative changes can mislead; enter the WBC to assess absolute counts.":
    "WBC puudub või on tundmatus ühikus: hinnati ainult protsente. Suhtelised muutused võivad eksitada; absoluutarvude hindamiseks sisesta WBC.",
  "Meets the marrow threshold for acute leukaemia (WHO 2022 and ICC 2022; AML with defining genetic abnormalities can be diagnosed with fewer). Lineage by flow cytometry; cytogenetics and molecular genetics for classification and risk (ELN 2022). Promonocytes and, in APL, abnormal promyelocytes count as blast equivalents.":
    "Vastab ägeda leukeemia luuüdi piirile (WHO 2022 ja ICC 2022; määratlevate geneetiliste muutustega ÄML-i saab diagnoosida ka väiksema blastide arvuga). Rakuliin määratakse voolutsütomeetriaga; klassifitseerimiseks ja riski hindamiseks tsütogeneetika ja molekulaargeneetika (ELN 2022). Promonotsüüdid ja APL-i korral ebanormaalsed promüelotsüüdid arvestatakse blastide ekvivalentidena.",
  "Blasts {pct}% (10–19%)": "Blaste {pct}% (10–19%)",
  "MDS with increased blasts 2 (WHO 2022) or MDS/AML (ICC 2022). Exclude regenerating marrow and growth-factor effect; genetic testing is essential.":
    "MDS suurenenud blastide arvuga 2 (MDS-IB2, WHO 2022) või MDS/ÄML (ICC 2022). Välista taastuv luuüdi ja kasvufaktorite toime; geneetilised uuringud on hädavajalikud.",
  "Blasts {pct}% (5–9%)": "Blaste {pct}% (5–9%)",
  "Increased. MDS with increased blasts 1 (WHO 2022) if dysplasia or a clonal marker is present; also regenerating marrow, G-CSF, or residual leukaemia after treatment.":
    "Suurenenud. MDS suurenenud blastide arvuga 1 (MDS-IB1, WHO 2022), kui esineb düsplaasia või kloonsuse marker; samuti taastuv luuüdi, G-CSF või ravijärgne jääkleukeemia.",
  "Plasma cells {pct}% (≥10%)": "Plasmarakke {pct}% (≥10%)",
  "Meets the marrow criterion for multiple myeloma if the plasma cells are clonal (IMWG 2014: ≥10% clonal plasma cells plus a myeloma-defining event such as CRAB features; ≥60% is itself myeloma-defining). Smouldering myeloma has 10–59% without such events. Confirm clonality (kappa/lambda) by flow cytometry or immunohistochemistry; the trephine biopsy may show more.":
    "Vastab hulgimüeloomi luuüdi kriteeriumile, kui plasmarakud on kloonsed (IMWG 2014: ≥10% kloonseid plasmarakke koos müeloomi määratleva sündmusega, näiteks CRAB-tunnused; ≥60% on juba ise müeloomi määratlev). Suitseva müeloomi korral on 10–59% ilma selliste sündmusteta. Kinnita kloonsus (kapa/lambda) voolutsütomeetria või immuunhistokeemiaga; trepanobiopsia võib näidata suuremat osakaalu.",
  "Plasma cells increased ({pct}%)": "Plasmarakkude arv suurenenud ({pct}%)",
  "Reactive plasmacytosis (infection, autoimmune or liver disease) or a plasma cell neoplasm: with an M-protein and under 10% clonal plasma cells this fits MGUS (IMWG). Check serum protein electrophoresis and free light chains.":
    "Reaktiivne plasmatsütoos (infektsioon, autoimmuun- või maksahaigus) või plasmarakuline kasvaja: M-valgu ja alla 10% kloonsete plasmarakkude korral sobib MGUS (IMWG). Kontrolli seerumi valkude elektroforeesi ja vabu kergeid ahelaid.",
  "Erythroid precursors {pct}% (≥50%)": "Erütroidseid eellasi {pct}% (≥50%)",
  "Marked erythroid hyperplasia: megaloblastic anaemia, haemolysis, MDS. Acute erythroid leukaemia (WHO 2022) usually has ≥80% erythroid cells with ≥30% proerythroblasts. Blasts are counted as a percentage of all nucleated cells.":
    "Väljendunud erütroidne hüperplaasia: megaloblastne aneemia, hemolüüs, MDS. Ägeda erütroidleukeemia (WHO 2022) korral on tavaliselt ≥80% erütroidseid rakke ja ≥30% proerütroblaste. Blastide osakaal arvutatakse kõigist tuumaga rakkudest.",
  "M:E ratio high ({ratio} : 1)": "M:E suhe suur ({ratio} : 1)",
  "The typical adult range is about 2:1 to 4:1. Granulocytic hyperplasia (infection, inflammation, G-CSF, CML) or reduced erythropoiesis (pure red cell aplasia, chronic kidney disease, after chemotherapy).":
    "Täiskasvanu tüüpiline vahemik on umbes 2:1 kuni 4:1. Granulotsütaarne hüperplaasia (infektsioon, põletik, G-CSF, KML) või vähenenud erütropoees (puhas punaliblede aplaasia, krooniline neeruhaigus, keemiaravi järgne seisund).",
  "M:E ratio low ({ratio} : 1)": "M:E suhe väike ({ratio} : 1)",
  "The typical adult range is about 2:1 to 4:1. Erythroid hyperplasia (haemolysis, blood loss, megaloblastic anaemia from B12 or folate deficiency, MDS, erythropoietin) or reduced granulopoiesis (for example drug-induced agranulocytosis).":
    "Täiskasvanu tüüpiline vahemik on umbes 2:1 kuni 4:1. Erütroidne hüperplaasia (hemolüüs, verekaotus, B12-vitamiini või folaadi puudusest tingitud megaloblastne aneemia, MDS, erütropoetiin) või vähenenud granulopoees (näiteks ravimitest tingitud agranulotsütoos).",
  "Lymphocytes increased ({pct}%)": "Lümfotsüütide arv suurenenud ({pct}%)",
  "Adult marrow usually has under 20%. Consider infiltration by lymphoma or CLL (flow cytometry, trephine biopsy), reactive lymphocytosis, or dilution with peripheral blood. Children normally have more.":
    "Täiskasvanu luuüdis on neid tavaliselt alla 20%. Mõtle lümfoomi või KLL-i infiltratsioonile (voolutsütomeetria, trepanobiopsia), reaktiivsele lümfotsütoosile või lahjenemisele perifeerse verega. Lastel on neid normaalselt rohkem.",
  "Marrow eosinophilia ({pct}%)": "Luuüdi eosinofiilia ({pct}%)",
  "Blasts under 5%, plasma cells under 5% and an M:E ratio in the typical range. Cellularity, megakaryocytes, dysplasia and iron stores must be assessed on the slides.":
    "Blaste alla 5%, plasmarakke alla 5% ja M:E suhe tüüpilises vahemikus. Rakulisust, megakarüotsüüte, düsplaasiat ja rauavarusid tuleb hinnata preparaatidelt.",
  "Precision: with {n} cells counted, a cell type found at 5% has a 95% range of about {lo}–{hi}% (Rümke). Count more cells when a result is close to a decision limit.":
    "Täpsus: {n} loendatud raku korral on 5% osakaaluga rakutüübi 95% usaldusvahemik umbes {lo}–{hi}% (Rümke). Loenda rohkem rakke, kui tulemus on otsustuspiiri lähedal.",
  // red cells and platelets (0.7)
  "Red cells": "Erütrotsüüdid", "Platelets": "Trombotsüüdid", "present": "esineb", "decreased": "vähenenud", "normal": "normaalne", "increased": "suurenenud",
  "Anisocytosis": "Anisotsütoos", "Microcytes": "Mikrotsüüdid", "Macrocytes": "Makrotsüüdid", "Oval macrocytes": "Ovaalsed makrotsüüdid",
  "Hypochromic cells": "Hüpokroomsed rakud", "Polychromasia": "Polükromaasia", "Schistocytes": "Skistotsüüdid", "Spherocytes": "Sferotsüüdid",
  "Target cells": "Märklaudrakud", "Teardrop cells": "Pisarakujulised rakud", "Elliptocytes / ovalocytes": "Elliptotsüüdid / ovalotsüüdid", "Sickle cells": "Sirprakud",
  "Acanthocytes": "Akantotsüüdid", "Echinocytes": "Ehhinotsüüdid", "Stomatocytes": "Stomatotsüüdid", "Bite / blister cells": "Hammustus- / villrakud",
  "Irregularly contracted cells": "Ebakorrapäraselt kontraheerunud rakud", "Basophilic stippling": "Basofiilne täpilisus", "Howell–Jolly bodies": "Howelli–Jolly kehakesed",
  "Pappenheimer bodies": "Pappenheimeri kehakesed", "Rouleaux": "Mündirullid", "Agglutination": "Aglutinatsioon", "Platelet estimate": "Trombotsüütide hinnang",
  "Platelet clumps": "Trombotsüütide agregaadid", "Giant platelets": "Hiidtrombotsüüdid", "Platelet satellitism": "Trombotsüütide satellitism", "Hypogranular platelets": "Hüpogranulaarsed trombotsüüdid",
  "Red cell and platelet morphology": "Erütrotsüütide ja trombotsüütide morfoloogia",
  "Click a finding to grade it: 2+ moderate, 3+ many (ICSH 2015). Click again to change or clear it. Hover to see the percentages.":
    "Klõpsa leiul, et seda hinnata: 2+ mõõdukalt, 3+ palju (ICSH 2015). Klõpsa uuesti, et muuta või tühistada. Protsentide nägemiseks hoia kursorit leiu kohal.",
  "RBC count in {unit}": "RBC ühikus {unit}", "Absolute counts from": "Absoluutarvude alus", "None": "Puudub",
  "WBC for a leukocyte differential, RBC for reticulocytes, or none for percentages only.": "WBC leukogrammi jaoks, RBC retikulotsüütide jaoks või puudub, kui piisab protsentidest.",
  "An extra key that counts several cells with one press, for example 10 red cells.": "Lisaklahv, mis loendab ühe vajutusega mitu rakku, näiteks 10 erütrotsüüti.",
  "Second key": "Teine klahv", "Cells per press": "Rakke vajutuse kohta", "Remove the second key": "Eemalda teine klahv",
  "Morphology checklist under results": "Morfoloogia kontroll-loend tulemuste all",
  "Red cell and platelet findings to click after a count (not shown for bone marrow profiles).": "Erütrotsüütide ja trombotsüütide leiud, mida saab pärast loendust klõpsata (luuüdi profiilide puhul ei kuvata).",
  "Second key (under ⋯): an extra key for the same cell type that counts several at once, for example 10 red cells per press.":
    "Teine klahv (nupu ⋯ all): sama rakutüübi lisaklahv, mis loendab korraga mitu rakku, näiteks 10 erütrotsüüti ühe vajutusega.",
  "Under the table of a blood film count is the red cell and platelet checklist. Click a finding, for example Target cells, Schistocytes, Platelet clumps or Giant platelets, to grade it 2+ or 3+ (schistocytes also 1+; some findings are only \"present\"). Click again to change or clear it. What you record is added to Copy, PDF and Print.":
    "Vereäige loenduse tabeli all on erütrotsüütide ja trombotsüütide kontroll-loend. Klõpsa leiul, näiteks Märklaudrakud, Skistotsüüdid, Trombotsüütide agregaadid või Hiidtrombotsüüdid, et hinnata seda 2+ või 3+ (skistotsüüte ka 1+; mõne leiu puhul märgitakse ainult „esineb”). Klõpsa uuesti, et muuta või tühistada. Märgitu lisatakse kopeeritud tekstile, PDF-failile ja väljatrükile.",
  "Two more profiles count per 1000 red cells: the schistocyte count and the reticulocyte count. One key counts one red cell, a second key counts 10 red cells at once, and another key counts the schistocyte or reticulocyte. For reticulocytes, enter the RBC count to get the absolute number. Add these profiles in Settings → Cells & keys → Manage profiles → Add preset.":
    "Kaks lisaprofiili loendavad 1000 erütrotsüüdi kohta: skistotsüütide loendus ja retikulotsüütide loendus. Üks klahv loendab ühe erütrotsüüdi, teine klahv 10 erütrotsüüti korraga ning kolmas klahv skistotsüüdi või retikulotsüüdi. Retikulotsüütide absoluutarvu saamiseks sisesta RBC. Lisa need profiilid: Seaded → Rakud ja klahvid → Profiilide haldus → Lisa eelseadistus.",
  "Schistocytes {pct}% (≥1%)": "Skistotsüüte {pct}% (≥1%)", "Schistocytes present ({pct}%, under 1%)": "Skistotsüüdid esinevad ({pct}%, alla 1%)",
  "No schistocytes in {n} red cells": "{n} erütrotsüüdi hulgas skistotsüüte ei leitud",
  "ICSH: schistocytes at 1% or more, when they are the main red cell abnormality, support thrombotic microangiopathy in adults. Urgent: platelet count, LDH, haptoglobin, bilirubin, creatinine, coagulation screen and a direct antiglobulin test. If TTP is possible, send ADAMTS13 before plasma exchange and treat as an emergency.":
    "ICSH: kui skistotsüüte on 1% või rohkem ja need on peamine erütrotsüütide muutus, toetab see täiskasvanul trombootilist mikroangiopaatiat. Kiiresti: trombotsüütide arv, LDH, haptoglobiin, bilirubiin, kreatiniin, hüübimisanalüüsid ja otsene antiglobuliintest. Kui TTP on võimalik, saada ADAMTS13 analüüs enne plasmavahetust ja käsitle seisundit erakorralisena.",
  "Small numbers occur with prosthetic heart valves, renal disease, pre-eclampsia, burns and in newborns; under 0.5% can be seen in healthy adults. Repeat and review if thrombotic microangiopathy is suspected.":
    "Väikest hulka esineb südame klapiproteeside, neeruhaiguse, preeklampsia ja põletuste korral ning vastsündinutel; alla 0,5% võib leida ka tervetel täiskasvanutel. Trombootilise mikroangiopaatia kahtluse korral korda uuringut ja hinda uuesti.",
  "This makes an active thrombotic microangiopathy less likely but does not exclude it. Repeat if clinical suspicion remains.":
    "See muudab aktiivse trombootilise mikroangiopaatia vähem tõenäoliseks, kuid ei välista seda. Kliinilise kahtluse püsimisel korda uuringut.",
  "Reticulocytosis ({value})": "Retikulotsütoos ({value})", "Low reticulocytes ({value})": "Retikulotsüüte vähe ({value})",
  "Reticulocytes within the reference interval ({value})": "Retikulotsüüdid referentsvahemikus ({value})",
  "The marrow is responding: haemolysis, recent bleeding, treatment of iron, B12 or folate deficiency, recovery after chemotherapy. Check haemoglobin, bilirubin, LDH, haptoglobin and the direct antiglobulin test.":
    "Luuüdi reageerib: hemolüüs, hiljutine verejooks, raua-, B12-vitamiini või folaadipuuduse ravi, taastumine pärast keemiaravi. Kontrolli hemoglobiini, bilirubiini, LDH-d, haptoglobiini ja otsest antiglobuliintesti.",
  "With anaemia this means too little red cell production: iron, B12 or folate deficiency, anaemia of chronic disease or kidney disease, marrow failure (aplastic anaemia, pure red cell aplasia, parvovirus B19), chemotherapy. Always read the result together with the haemoglobin.":
    "Aneemia korral tähendab see erütrotsüütide ebapiisavat tootmist: raua-, B12-vitamiini või folaadipuudus, kroonilise haiguse või neeruhaiguse aneemia, luuüdi puudulikkus (aplastiline aneemia, puhas punaliblede aplaasia, parvoviirus B19), keemiaravi. Hinda tulemust alati koos hemoglobiiniga.",
  "Adult interval 0.5–2.5%, about 50–100 ×10⁹/L (Dacie & Lewis). In an anaemic patient a normal count is an inadequate response.":
    "Täiskasvanute vahemik 0,5–2,5%, umbes 50–100 ×10⁹/L (Dacie & Lewis). Aneemilisel patsiendil on normaalne arv ebapiisav vastus.",
  "No RBC count entered: only the percentage was assessed. The absolute reticulocyte count (RBC × %) is preferred.":
    "RBC on sisestamata: hinnati ainult protsenti. Eelistatud on retikulotsüütide absoluutarv (RBC × %).",
  "Schistocytes with a low platelet estimate": "Skistotsüüdid koos vähenenud trombotsüütide hinnanguga",
  "This combination means thrombotic microangiopathy (TTP, HUS) or DIC until proven otherwise: urgent clinical review.":
    "See kombinatsioon tähendab trombootilist mikroangiopaatiat (TTP, HUS) või DIK-i, kuni pole tõestatud vastupidist: vajalik on kiire kliiniline hinnang.",
  "Sickle cell disease (HbSS, HbSC, HbS/β-thalassaemia): confirm with haemoglobin analysis (HPLC or electrophoresis). Sickle cells are not seen in sickle cell trait.":
    "Sirprakuline haigus (HbSS, HbSC, HbS/β-talasseemia): kinnita hemoglobiini analüüsiga (HPLC või elektroforees). Sirprakulise kandluse korral sirprakke ei näe.",
  "Hereditary spherocytosis or autoimmune haemolytic anaemia (the direct antiglobulin test separates them); also burns, ABO-incompatible transfusion and Clostridium sepsis. Look for polychromasia.":
    "Pärilik sferotsütoos või autoimmuunne hemolüütiline aneemia (neid eristab otsene antiglobuliintest); samuti põletused, ABO-sobimatu vereülekanne ja Clostridium'i sepsis. Otsi polükromaasiat.",
  "Oxidative haemolysis: G6PD deficiency (test after the acute episode), oxidant drugs such as dapsone, unstable haemoglobins. A Heinz body preparation can help.":
    "Oksüdatiivne hemolüüs: G6PD puudulikkus (määra pärast ägedat episoodi), oksüdeerivad ravimid, näiteks dapsoon, ebastabiilsed hemoglobiinid. Abi võib olla Heinzi kehakeste värvingust.",
  "Primary myelofibrosis and other marrow infiltration (look for a leukoerythroblastic picture), thalassaemia, megaloblastic anaemia.":
    "Primaarne müelofibroos ja muu luuüdi infiltratsioon (otsi leukoerütroblastset verepilti), talasseemia, megaloblastne aneemia.",
  "Liver disease (obstructive jaundice), thalassaemia, haemoglobin C or E, iron deficiency, hyposplenism.":
    "Maksahaigus (obstruktiivne ikterus), talasseemia, hemoglobiin C või E, rauapuudus, hüposplenism.",
  "Hereditary elliptocytosis when numerous; pencil cells in iron deficiency; also thalassaemia and megaloblastic anaemia.":
    "Rohkel esinemisel pärilik elliptotsütoos; rauapuuduse korral pliiatsrakud; samuti talasseemia ja megaloblastne aneemia.",
  "Severe liver disease (spur cell anaemia), hyposplenism, abetalipoproteinaemia, neuroacanthocytosis, McLeod phenotype.":
    "Raske maksahaigus (kannusrakuline aneemia), hüposplenism, abetalipoproteineemia, neuroakantotsütoos, McLeodi fenotüüp.",
  "Often a storage or drying artefact: check a fresh film. True causes: uraemia, pyruvate kinase deficiency, liver disease.":
    "Sageli säilitamise või kuivamise artefakt: kontrolli värsket äigepreparaati. Tõelised põhjused: ureemia, püruvaadi kinaasi puudulikkus, maksahaigus.",
  "Alcohol and liver disease, hereditary stomatocytosis; a few can be an artefact.": "Alkohol ja maksahaigus, pärilik stomatotsütoos; üksikud võivad olla artefakt.",
  "Iron deficiency (check ferritin), thalassaemia trait (red cell count, HbA2), anaemia of chronic disease, sideroblastic anaemia, lead poisoning.":
    "Rauapuudus (kontrolli ferritiini), talasseemia kandlus (erütrotsüütide arv, HbA2), kroonilise haiguse aneemia, sideroblastne aneemia, pliimürgistus.",
  "B12 or folate deficiency (oval macrocytes, hypersegmented neutrophils), alcohol, liver disease, hypothyroidism, MDS, drugs such as hydroxycarbamide and methotrexate, reticulocytosis.":
    "B12-vitamiini või folaadi puudus (ovaalsed makrotsüüdid, hüpersegmenteeritud neutrofiilid), alkohol, maksahaigus, hüpotüreoos, MDS, ravimid nagu hüdroksükarbamiid ja metotreksaat, retikulotsütoos.",
  "Non-specific variation in red cell size (raised RDW): iron, B12 or folate deficiency, recent transfusion, MDS.":
    "Erütrotsüütide suuruse mittespetsiifiline varieeruvus (suurenenud RDW): raua-, B12-vitamiini või folaadipuudus, hiljutine vereülekanne, MDS.",
  "Raised reticulocytes: haemolysis, bleeding or marrow recovery. A reticulocyte count measures it.":
    "Retikulotsüütide arv on suurenenud: hemolüüs, verejooks või luuüdi taastumine. Seda mõõdab retikulotsüütide loendus.",
  "Coarse stippling: lead poisoning, thalassaemia, MDS, pyrimidine 5′-nucleotidase deficiency, megaloblastic anaemia.":
    "Jäme täpilisus: pliimürgistus, talasseemia, MDS, pürimidiin-5′-nukleotidaasi puudulikkus, megaloblastne aneemia.",
  "Absent or poorly functioning spleen (splenectomy, coeliac disease, sickle cell disease); also megaloblastic and sideroblastic anaemia.":
    "Põrn puudub või talitleb halvasti (splenektoomia, tsöliaakia, sirprakuline haigus); samuti megaloblastne ja sideroblastne aneemia.",
  "Raised plasma proteins: myeloma and other paraproteins (serum protein electrophoresis), chronic inflammation, raised fibrinogen. Assess in the thin part of the film.":
    "Plasmavalkude sisaldus on suurenenud: müeloom ja muud paraproteiinid (seerumi valkude elektroforees), krooniline põletik, suurenenud fibrinogeen. Hinda äigepreparaadi õhukeses osas.",
  "Cold agglutinins (Mycoplasma, EBV, lymphoma): warm the sample to 37 °C and repeat. The analyser's MCV and MCHC are unreliable.":
    "Külmaaglutiniinid (Mycoplasma, EBV, lümfoom): soojenda proov 37 °C-ni ja korda analüüsi. Analüsaatori MCV ja MCHC ei ole usaldusväärsed.",
  "The analyser's platelet count is falsely low (pseudothrombocytopenia), usually EDTA-dependent and harmless. Check the film edges and tail, and repeat with a citrate or fresh sample before a low count is reported.":
    "Analüsaatori trombotsüütide arv on ekslikult väike (pseudotrombotsütopeenia), enamasti EDTA-st sõltuv ja ohutu. Kontrolli äigepreparaadi servi ja lõpuosa ning korda analüüsi tsitraadi- või värske prooviga, enne kui väljastad väikese arvu.",
  "Increased platelet turnover (immune thrombocytopenia), myeloproliferative neoplasms and MDS, or inherited macrothrombocytopenia (MYH9-related disease with Döhle-like inclusions, Bernard–Soulier syndrome). Analysers can undercount giant platelets.":
    "Trombotsüütide kiirenenud käive (immuunne trombotsütopeenia), müeloproliferatiivsed kasvajad ja MDS või pärilik makrotrombotsütopeenia (MYH9-ga seotud haigus Döhle-sarnaste inklusioonidega, Bernard'i–Soulier' sündroom). Analüsaatorid võivad hiidtrombotsüüte alahinnata.",
  "Seen in MDS and grey platelet syndrome; can also be an artefact of platelet activation in the tube.":
    "Esineb MDS-i ja hallide trombotsüütide sündroomi korral; võib olla ka katsutis toimunud trombotsüütide aktivatsiooni artefakt.",
  "Platelet estimate decreased": "Trombotsüütide hinnang vähenenud", "Platelet estimate increased": "Trombotsüütide hinnang suurenenud",
  "First exclude clumps and a clotted sample. Then consider immune thrombocytopenia, drugs (including heparin), infection, DIC and thrombotic microangiopathy, liver disease and hypersplenism, marrow failure or infiltration.":
    "Esmalt välista agregaadid ja hüübinud proov. Seejärel mõtle immuunsele trombotsütopeeniale, ravimitele (sh hepariin), infektsioonile, DIK-ile ja trombootilisele mikroangiopaatiale, maksahaigusele ja hüpersplenismile ning luuüdi puudulikkusele või infiltratsioonile.",
  "Usually reactive: iron deficiency, infection, inflammation, bleeding, after splenectomy. If persistent without a cause, consider a myeloproliferative neoplasm (JAK2, CALR, MPL).":
    "Enamasti reaktiivne: rauapuudus, infektsioon, põletik, verejooks, splenektoomia järgne seisund. Kui püsib ilma põhjuseta, mõtle müeloproliferatiivsele kasvajale (JAK2, CALR, MPL).",
  "Morphology is taken from the checklist as recorded (ICSH 2015 grading); the percentages behind the grades are estimates.":
    "Morfoloogia põhineb kontroll-loendis märgitul (ICSH 2015 astmed); astmete aluseks olevad protsendid on hinnangulised.",
  // PDF report (0.7.1)
  "PDF": "PDF", "Cell count report": "Rakuloenduse aruanne", "Counted by": "Loendaja", "Cells counted": "Loendatud rakke",
  "Created with Cell Counter on {date}": "Koostatud rakuloenduriga {date}", "Page {n} of {m}": "Lk {n}/{m}",
  // correction, live morphology, comment (0.8)
  "{name} minus one": "{name} miinus üks", "Correct": "Paranda",
  "Correct: then press a cell type's key to remove one": "Paranda: vajuta seejärel rakutüübi klahvi, et sellest üks eemaldada",
  "Correction: press the key of the cell type to remove one": "Parandus: vajuta selle rakutüübi klahvi, millest üks eemaldada",
  "Correction: press the cell's key": "Parandus: vajuta raku klahvi",
  "Remove one": "Eemalda üks", "Remove one {name}": "Eemalda üks: {name}", "Add one": "Lisa üks", "Add one {name}": "Lisa üks: {name}",
  "{n} recorded": "märgitud {n}", "Record findings while you count; they are kept with the result.": "Märgi leiud loendamise ajal; need salvestatakse koos tulemusega.",
  "Comment": "Kommentaar",
  "For example sample quality or a note for the doctor. No patient names or other identifiers.": "Näiteks proovi kvaliteet või märkus arstile. Ära kirjuta patsiendi nime ega muid isikuandmeid.",
  "Press the Correct key, then the key of a cell type: one is removed from that cell type, however long ago it was counted. The − and + on each tile do the same with the mouse.":
    "Vajuta parandusklahvi ja seejärel rakutüübi klahvi: sellest rakutüübist eemaldatakse üks, ükskõik kui ammu see loendati. Iga ruudu nupud − ja + teevad sama hiirega.",
  "Remove the Correct key": "Eemalda parandusklahv",
  "Noticed a mistake from earlier? Press Correct (Num Enter in the blood profiles), then the key of the cell type you counted by mistake: one is removed from it. Then press the right key. With the mouse, use − and + on the tile.":
    "Märkasid varasemat viga? Vajuta „Paranda” (vereprofiilides Num Enter) ja seejärel selle rakutüübi klahvi, mille loendasid ekslikult: sellest eemaldatakse üks. Seejärel vajuta õiget klahvi. Hiirega kasuta ruudu nuppe − ja +.",
  "Correct — removes one of a chosen cell type, however long ago it was counted.": "Paranda – eemaldab valitud rakutüübist ühe, ükskõik kui ammu see loendati.",
  "Comment: write a short note under the results, for example about sample quality. It is added to Copy, PDF, CSV and Print and stays on this computer. Do not write patient names.":
    "Kommentaar: kirjuta tulemuste alla lühike märkus, näiteks proovi kvaliteedi kohta. See lisatakse kopeeritud tekstile, PDF-ile, CSV-le ja väljatrükile ning jääb sellesse arvutisse. Ära kirjuta patsiendi nime.",
  "While counting a blood film, open \"Red cell and platelet morphology\" under the cell tiles to record findings as you see them; they carry over into the result.":
    "Vereäige loendamise ajal ava rakuruutude all „Erütrotsüütide ja trombotsüütide morfoloogia”, et märkida leiud kohe, kui neid näed; need jõuavad tulemusse.",
  "Correct: the key that, followed by a cell type's key, removes one of that cell type (Num Enter in the blood profiles, Num / in the red cell profiles).":
    "Paranda: klahv, mis koos järgneva rakutüübi klahviga eemaldab sellest rakutüübist ühe (vereprofiilides Num Enter, erütrotsüütide profiilides Num /).",
  // NRBC correction optional (0.8.1)
  "Total: counts toward the limit. Extra: reported per 100 counted cells. NRBC: like extra, reported per 100 white cells.":
    "Kokku: arvestatakse piiri sisse. Lisa: esitatakse 100 loendatud raku kohta. NRBC: nagu lisa, esitatakse 100 valgelible kohta.",
  "Counted as — Total: counts toward the limit. Extra /100: counted alongside, reported per 100 counted cells (e.g. smudge cells). NRBC: nucleated red cells, counted alongside and reported per 100 white cells.":
    "Arvestus — Kokku: arvestatakse piiri sisse. Lisa /100: loendatakse kõrvale ja esitatakse 100 loendatud raku kohta (nt purunenud rakud). NRBC: tuumaga erütrotsüüdid, loendatakse kõrvale ja esitatakse 100 valgelible kohta.",
  "Enter the WBC from the analyser or flow cytometry after a count to get absolute counts.":
    "Sisesta pärast loendust analüsaatori või voolutsütomeetria WBC, et saada absoluutarvud.",
  "WBC includes NRBC": "WBC sisaldab NRBC-d",
  "Off (usual): the WBC from the analyser or flow cytometry already excludes NRBC and is used as entered. On: the results also show the NRBC-corrected WBC = WBC × 100 / (100 + NRBC per 100 WBC).":
    "Väljas (tavaline): analüsaatori või voolutsütomeetria WBC ei sisalda juba NRBC-d ja seda kasutatakse sisestatud kujul. Sees: tulemustes näidatakse ka NRBC-ga korrigeeritud WBC-d = WBC × 100 / (100 + NRBC 100 WBC kohta).",
  "For absolute counts.": "Absoluutarvude jaoks.",
  "Abnormal in adults (normal in newborns): severe haemolysis or bleeding, hypoxia, sepsis, marrow infiltration, myelofibrosis, thalassaemia major, after splenectomy. Analysers and flow cytometry normally exclude NRBC from the WBC; check that yours does.":
    "Täiskasvanul ebanormaalne (vastsündinul normaalne): raske hemolüüs või verejooks, hüpoksia, sepsis, luuüdi infiltratsioon, müelofibroos, suur talasseemia, splenektoomia järgne seisund. Analüsaatorid ja voolutsütomeetria jätavad NRBC tavaliselt WBC-st välja; kontrolli, kas sinu oma teeb seda.",
  "Nucleated red blood cells (NRBC) are shown per 100 white cells. The WBC you enter is used as it is, because analysers and flow cytometry already exclude NRBC. Only if your WBC still includes NRBC, switch on \"WBC includes NRBC\" in Settings → Results to see the NRBC-corrected WBC.":
    "Tuumaga erütrotsüüdid (NRBC) esitatakse 100 valgelible kohta. Sisestatud WBC-d kasutatakse sellisena, nagu see on, sest analüsaatorid ja voolutsütomeetria jätavad NRBC juba välja. Ainult siis, kui sinu WBC sisaldab veel NRBC-d, lülita menüüs Seaded → Tulemused sisse „WBC sisaldab NRBC-d”, et näha NRBC-ga korrigeeritud WBC-d.",
  "Counted as: \"Total\" counts toward the limit (the normal white cells). \"Extra /100\" is counted separately and shown per 100 cells, for example smudge cells. \"NRBC\" is for nucleated red cells: counted alongside and shown per 100 white cells.":
    "Arvestus: „Kokku” arvestatakse piiri sisse (tavalised valgelibled). „Lisa /100” loendatakse eraldi ja näidatakse 100 raku kohta, näiteks purunenud rakud. „NRBC” on tuumaga erütrotsüütide jaoks: loendatakse kõrvale ja näidatakse 100 valgelible kohta.",
  "Decimals: how many decimals the absolute numbers have.": "Komakohad: mitu komakohta on absoluutarvudel.",
  "WBC includes NRBC: leave it off when the WBC comes from an analyser or flow cytometry that already excludes NRBC (the usual case).":
    "WBC sisaldab NRBC-d: jäta see välja lülitatuks, kui WBC pärineb analüsaatorist või voolutsütomeetriast, mis jätab NRBC juba välja (tavaline olukord).",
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
