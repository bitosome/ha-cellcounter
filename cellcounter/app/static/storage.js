// Browser storage, kept separately for each signed-in user on this computer.
// Profiles (keyboard mapping) and settings are also saved to the user's account
// on the server (see app.js sync); this copy lets counting continue offline.
// The count in progress and finished results stay only in this browser.
import { normalizeProfile, presetProfiles, SCHEMA_VERSION } from "./core.js";

const ROOT = "cellcounter.v1.";
export const HISTORY_MAX = 200;

export const DEFAULT_SETTINGS = Object.freeze({
  volume: 0.8,             // master
  clickVolume: 0.6,        // key clicks
  alertVolume: 1,          // milestones, completion, errors, alarm
  keepAwake: true,         // keep Bluetooth/USB headsets from sleeping between sounds
  muted: false,            // header Sound button
  testSpeak: true,         // Test keys says the cell name
  timbre: "soft",          // soft | buzzer
  keyTick: "off",          // off | same | pitch: click on every key press (off by default)
  voiceMilestones: false,  // speak the total at each milestone
  voiceUndo: true,         // speak which cell an undo removed
  voiceComplete: false,
  ignoreRepeat: true,      // a key held down counts once
  debounceMs: 0,           // ignore a second press of the same key within this time
  focusAlarm: true,        // alarm when the page stops receiving keys during a count
  theme: "auto",           // auto | dark | light
  lang: "",                // "" = from the browser; "en" | "et"
  wbcUnit: "×10⁹/L",       // label for the WBC and absolute counts
  wbcDecimals: 2,          // decimals for absolute counts
  nrbcCorrection: false,   // the entered WBC still includes NRBC (normally excluded by the analyser)
  training: true,          // collapsed training interpretation under results
  morphology: true,        // red cell and platelet checklist under results
  morphOpen: false,        // the checklist panel on the count screen is open
  activeProfile: "wbc100",
  settingsTab: "cells",    // cells | sound | results | general
});

let prefix = null; // set by setUser()

export function setUser(username) {
  prefix = `${ROOT}u.${username}.`;
  write(`${ROOT}lastUser`, username, true);
}

export const lastUser = () => read(`${ROOT}lastUser`, null, true);

/** Interface language last used on this computer (for the sign-in screen). */
export const deviceLang = () => read(`${ROOT}lang`, "", true);
export const setDeviceLang = (lang) => write(`${ROOT}lang`, lang, true);

function read(key, fallback, absolute = false) {
  try {
    const raw = localStorage.getItem(absolute ? key : prefix + key);
    return raw === null ? fallback : JSON.parse(raw);
  } catch {
    return fallback;
  }
}

function write(key, value, absolute = false) {
  try {
    localStorage.setItem(absolute ? key : prefix + key, JSON.stringify(value));
    return true;
  } catch {
    return false; // private mode or full storage: the app still works for this visit
  }
}

function remove(key) {
  try { localStorage.removeItem(prefix + key); } catch { /* ignore */ }
}

export function cleanProfiles(list) {
  return Array.isArray(list) && list.length ? list.map((p, i) => normalizeProfile(p, i)) : null;
}

export function cleanSettings(s) {
  return { ...DEFAULT_SETTINGS, ...(s && typeof s === "object" && !Array.isArray(s) ? s : {}) };
}

/** This user's cached profiles, or null when there is no local copy. */
export const loadProfiles = () => cleanProfiles(read("profiles", null));
export const saveProfiles = (profiles) => write("profiles", profiles);
export const loadSettings = () => cleanSettings(read("settings", {}));
export const hasLocalCopy = () => read("profiles", null) !== null;
export const saveSettings = (s) => write("settings", s);

/** True while local changes have not reached the server yet. */
export const isDirty = () => read("dirty", false) === true;
export const setDirty = (v) => (v ? write("dirty", true) : remove("dirty"));

/**
 * Profiles and settings saved in this browser before accounts existed, used once
 * to seed a new account so nobody loses a mapping they already made.
 */
export function legacyData() {
  const profiles = cleanProfiles(read(`${ROOT}profiles`, null, true));
  const settings = read(`${ROOT}settings`, null, true);
  return profiles ? { profiles, settings: cleanSettings(settings) } : null;
}

export const defaultData = (lang = "en") => ({ profiles: presetProfiles(lang), settings: { ...DEFAULT_SETTINGS, lang } });

export function loadSession() {
  const s = read("session", null);
  if (!s || s.v !== SCHEMA_VERSION || typeof s.counts !== "object" || !Array.isArray(s.log)) return null;
  return s;
}
export const saveSession = (s) => write("session", s);

export function loadHistory() {
  const h = read("history", []);
  return Array.isArray(h) ? h.filter((e) => e && e.profile && e.counts) : [];
}
export const saveHistory = (h) => write("history", h.slice(0, HISTORY_MAX));
