# Changelog

## 0.2.0

- Click on every key press is now off by default, with an on/off switch in Settings → Sound
  (when on: same click for all keys, or a different tone per cell type).
- Count sounds as rules in Settings → Sound: "Every N cells" (e.g. every 10 or every 50) or
  "Only at N", each with its own sound; quick-add buttons and a preview of the counts that will
  sound. The warning before the end moved there too.

## 0.1.0

- First release: keyboard cell counting with per-cell keys, total and per-cell limits,
  milestone, warning, completion, undo and error sounds, optional speech, focus-loss alarm,
  WBC/NRBC results, CSV/print/copy, local history, profile editor with import/export,
  offline support.
- Settings → Cells & keys: Record a key per cell (swaps on conflict), per-cell click tone,
  key test mode, autosave with validation. Settings → Sound: sound tour, separate click and
  alert volumes, keep-headphones-awake signal. Header sound indicator, start chime, audio-loss notice.
- Lab user accounts (username + password): profiles, keyboard mapping and settings saved per
  account and synced across computers, with offline fallback. Admin console in the HA sidebar
  (HA administrators only): list accounts, view saved mapping and settings, reset password,
  sign out everywhere, delete. Options: allow_signup, signup_code, max_users, session_days.
