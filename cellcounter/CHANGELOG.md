# Changelog

## 0.8.0

- Correct a cell type's count at any time: press the Correct key (Num Enter in the blood profiles,
  Num / in the red cell profiles), then the cell type's key, and one is removed from it however
  long ago it was counted (own sound; the voice says e.g. "Monocyte minus one"). Any other key
  cancels. With the mouse: − and + on each tile. A correction below the limit reopens the count.
  Existing profiles get the Correct key when it is free; set it in Settings → Cells & keys.
- The red cell and platelet checklist is also on the count screen (folding panel under the
  tiles), so findings can be recorded while counting; they carry over into the result.
- Comment field under the results: saved with the result on this computer, included in Copy,
  PDF, CSV (`comment` column) and Print.
- The WBC is no longer corrected for NRBC by default (lab feedback: the WBC entered comes from
  flow cytometry or the analyser and already excludes NRBC). NRBC are still reported per 100
  white cells. New switch Settings → Results → **WBC includes NRBC** (off) shows the
  NRBC-corrected WBC for labs whose WBC still includes them. Results saved earlier are also shown
  uncorrected.

## 0.7.1

- PDF instead of CSV next to each result: one click saves an A4 PDF report made on the computer
  (profile, sample ID, date, who counted, cells counted, WBC/RBC, NRBC-corrected WBC, the cell
  table with absolute counts, sum rows with their composition, ratios and the morphology). The
  training interpretation is never included. "Export all as CSV" on the Results page stays.

## 0.7.0

- Red cell and platelet morphology checklist under the results of blood film counts: click a
  finding to grade it (ICSH 2015: 2+/3+, schistocytes also 1+, some "present"). 22 red cell
  findings and platelets (estimate, clumps, giant platelets, satellitism, hypogranular). Recorded
  findings are added to Copy, CSV (`row_type` morphology) and Print, and can be switched off in
  Settings → Results.
- New profiles: Schistocyte count (1000 RBC) and Reticulocyte count (1000 RBC). Existing accounts
  add them with Settings → Cells & keys → Manage profiles → Add preset.
- A cell type can have a second key that counts several at once (e.g. 10 red cells); undo removes
  the same amount and count sounds are not skipped.
- Profiles have "Absolute counts from": WBC, RBC (reticulocytes, ×10⁹/L from RBC ×10¹²/L) or none.
- Training interpretation covers the morphology checklist, schistocyte percentage and
  reticulocytes.

## 0.6.0

- Training aid under the results: a collapsed section "Training: possible interpretation" that
  lists what the findings may suggest and the usual next steps (blood: blasts, left shift,
  leukoerythroblastic picture, CML pattern, neutrophils, lymphocytes, reactive lymphocytes,
  monocytes, eosinophils, basophils, NRBC, smudge cells; marrow: blast bands, plasma cells, M:E
  ratio, erythroid predominance, promyelocytes). Uses absolute counts when a WBC is entered.
  Based on WHO 2022, ICC 2022, ELN, iwCLL, IMWG and adult reference intervals in ×10⁹/L.
  For teaching only: marked as such, never copied, exported or printed, and can be switched off
  in Settings → Results. English and Estonian.

## 0.5.2

- Short names ("Lühend") are short key labels that fit keypad stickers: mostly one letter, two
  where letters clash. Estonian: S K L Mo E Ba Mt Mü P Bl R X N G (marrow: N, Pl, Ev, Eh);
  English: S Bd L Mo E Ba Mt My P Bl R X N G (marrow: N, Pl, Ee, El). Built-in cell types still
  using an old default short name switch over automatically; names typed by users stay.

## 0.5.1

- Results show what each sum row adds up (e.g. "Pro + Müelo + Meta" under IG), and an ⓘ next to
  each sum row, ratio and live total explains it in full ("Sum of: Promyelocyte + Myelocyte +
  Metamyelocyte. Percentage of all 200 counted cells."); opens on hover, focus or tap.
- Profiles with the same name are numbered in the profile pickers ("… (2)"); adding a preset,
  importing or duplicating gives a new, unused name.

## 0.5.0

- Sum rows in the results, in addition to the individual cells, with count, percentage and
  absolute count; also in Copy, CSV (`row_type` column) and Print, and live under the progress
  bar while counting. WBC profiles: Total neutrophils (segmented + band), Total lymphocytes
  (incl. reactive), Immature granulocytes (promyelocytes + myelocytes + metamyelocytes). Bone
  marrow: granulocytic series, erythroid precursors, IG and the M:E ratio.
- Edit sum rows and ratios per profile in Settings → Cells & keys; Restore defaults includes them.
  Profiles saved before 0.5.0 that came from a preset get its sum rows, in the profile's language.
- Copied text is in the interface language and uses the chosen decimals.
- Fix: a stray "null" under the result heading when there was no NRBC-corrected WBC.

## 0.4.1

- Test keys (Settings → Cells & keys) always plays each cell type's own tone, also when key clicks
  are off, and says the cell name (switch "Say the cell name").
- Tone previews (▶) are clearly audible: a longer note at the alert volume; cell tones start at
  C5 instead of G4, which small speakers reproduce better. A ▶ pressed while muted says so.
- The "Ready to count" panel no longer covers the top bar, so Settings, Help and Feedback work
  before Start.

## 0.4.0

- Header: Count and Results centred on the screen; Settings moved to the right next to Feedback
  and Help.
- Sound button is an on/off switch (Sound on / Muted; red Sound off until the browser allows
  sound).
- "Saved" appears only briefly after a save; Offline and Not saved stay visible.
- WBC unit: quick choices, or build it from a power of ten (e.g. 6 → ×10⁶) and a volume
  (L, mL, µL, mm³), or type your own; the unit can also be changed next to the WBC box in a result.
- Cells & keys: Restore defaults (cell types, keys and undo keys back to the profile's preset).
- Help rewritten as a complete plain-language guide (11 sections, English and Estonian).
- Dropdowns: arrow drawn with proper spacing from the edge.

## 0.3.0

- New minimal interface: Count · Results · Settings, with sound, save status, Feedback, Help and
  account in the header; the profile picker is on the Count page; Settings has a side menu
  (Cells & keys, Sounds, Results, General) with simple rows, switches and segmented choices.
- Cells & keys: one "Counted as" choice (Total / Extra /100 / NRBC) replaces two checkboxes;
  own limit, click tone and reordering fold away under ⋯.
- Results: WBC unit setting (×10⁹/L, ×10³/µL, ×10⁶/L, ×10⁶/mL, /µL, /mm³ or custom) and decimals;
  results and CSV carry the unit.
- Interface in English and Estonian (Settings → General → Language; also on the sign-in page).
  Estonian presets for new accounts.
- Feedback: users send a message from the header; the admin console lists it and copies it as a
  prompt for an LLM.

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
