// Everything is kept in this browser's localStorage. Nothing is sent to the server.
import { normalizeProfile, presetProfiles, SCHEMA_VERSION } from "./core.js";

const PREFIX = "cellcounter.v1.";
export const HISTORY_MAX = 200;

export const DEFAULT_SETTINGS = Object.freeze({
  volume: 0.8,             // master
  clickVolume: 0.6,        // key clicks
  alertVolume: 1,          // milestones, completion, errors, alarm
  keepAwake: true,         // keep Bluetooth/USB headsets from sleeping between sounds
  timbre: "soft",          // soft | buzzer
  keyTick: "pitch",        // pitch | same | off
  voiceMilestones: false,  // speak the total at each milestone
  voiceUndo: true,         // speak which cell an undo removed
  voiceComplete: false,
  ignoreRepeat: true,      // a key held down counts once
  debounceMs: 0,           // ignore a second press of the same key within this time
  focusAlarm: true,        // alarm when the page stops receiving keys during a count
  theme: "auto",           // auto | dark | light
  activeProfile: "wbc100",
  settingsTab: "cells",     // cells | sound | general
});

function read(key, fallback) {
  try {
    const raw = localStorage.getItem(PREFIX + key);
    return raw === null ? fallback : JSON.parse(raw);
  } catch {
    return fallback;
  }
}

function write(key, value) {
  try {
    localStorage.setItem(PREFIX + key, JSON.stringify(value));
    return true;
  } catch {
    return false; // private mode or full storage: the app still works for this visit
  }
}

export function loadProfiles() {
  const stored = read("profiles", null);
  if (!Array.isArray(stored) || !stored.length) return presetProfiles();
  return stored.map((p, i) => normalizeProfile(p, i));
}
export const saveProfiles = (profiles) => write("profiles", profiles);

export function loadSettings() {
  const s = read("settings", {});
  return { ...DEFAULT_SETTINGS, ...(s && typeof s === "object" ? s : {}) };
}
export const saveSettings = (s) => write("settings", s);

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
