# Cell Counter

A keyboard cell counter for manual differentials, made to be used with your eyes on the
microscope. Each cell type has a key; every press clicks (optionally a different pitch per cell),
milestones and the end of the count have their own sounds, and keys pressed after the end are
refused, so you cannot over-count.

## Language

English or Estonian: Settings → General → Language, or the switch on the sign-in page. Each user's
choice is saved to their account. Estonian browsers start in Estonian.

## Setting up keys (Settings → Cells & keys)

1. Pick a profile at the top: WBC differential (100 or 200) or bone marrow (500), or add your own.
2. For each cell type click **Record** in its row, then press the key you want. If another cell
   already had that key, the two swap, so one key never counts two cells. Keys are physical
   positions: they work the same with Num Lock on or off.
3. If key clicks are on with a different tone per cell (Settings → Sound), choose each cell's
   **click tone** (▶ plays it).
4. Click **Test keys** and press every key: the screen shows the cell type, each key plays its cell
   type's own tone, and the name is spoken (switch "Say the cell name"). Nothing is counted. Esc
   stops the test.

**Counted as**: *Total* counts toward the limit; *Extra /100* is counted alongside and reported
per 100 counted cells (e.g. smudge cells); *NRBC* is like extra and reported per 100 white cells.
Own limit, click tone and order are under ⋯ in each row.

**Restore defaults** puts the cell types, keys and undo keys back to the profile's preset.

Changes are saved at once (the header shows "Saved" briefly). Problems (a cell without a key, a limit below a cell's own limit) are
listed in red and that change is not saved until they are fixed.

## Sound (Settings → Sound)

Sound is the main feedback channel, because you count with your eyes on the microscope.

- **Count sounds**: rules for when a sound plays, per profile. "Every 10 cells", "Every 50 cells"
  or "Only at 75", each with its own sound (▶ plays it). Quick buttons add every 10/25/50/100.
  A preview shows the counts that will sound, e.g. 10 · 20 · … · 100 (end). An "only at" rule
  wins over an "every" rule at the same count; of two "every" rules the larger interval wins.
  The last cell always plays the completion sound. Optional warning N cells before the end.
- **Sound on every key press**: off by default. Switch it on for a click on every press, either
  the same click for all keys or a different tone per cell type (tones are chosen in Cells & keys).
- **Play sound tour** plays every sound of the profile in order with its name.
- Volumes for clicks and for count sounds/alarms; **Keep headphones awake** (on by default) stops
  wireless and USB headsets from switching off between sounds.
- The **Sound** button in the header is an on/off switch: green **Sound on**, grey **Muted**, or red
  **Sound off** until the browser allows sound (one click). Start plays a short chime to prove sound
  works. If the audio output stops during a count, counting is interrupted with a notice.

| Event | Default sound |
| --- | --- |
| Each key | Nothing (optional click) |
| Every 50 | Two beeps |
| Every 100 | Three rising beeps (wins over 50) |
| Count complete | Fanfare |
| Key after completion / cell at its own limit | Error buzz |
| Undo | Falling two-note, plus spoken cell name |
| Unassigned key | Low blip |
| Window lost focus during a count | Alarm, and counting pauses |

## Counting

1. Open **Cell Counter** in the sidebar, or the public address.
2. Click **Start** and keep the window in front. Press the keys; **Backspace** or **Num −** undoes.
3. When the count completes, enter the WBC (×10⁹/L) from the analyser or flow cytometry for
   absolute counts, then copy, save as PDF or print.

Cells marked "not in total" (NRBC, smudge cells) are counted alongside and reported per 100
counted cells. The WBC entered is used as it is: analysers and flow cytometry already exclude NRBC.
Only if your WBC still includes NRBC, switch on **WBC includes NRBC** in Settings → Results to also
see the NRBC-corrected WBC = WBC × 100 / (100 + NRBC per 100 WBC).

## PC buzzer

A web page cannot drive the motherboard beeper: browsers give no access to it, and most current
PCs have none fitted. **Settings → Tone → Buzzer style** plays the same square-wave beep through
the speakers or headphones instead.

## Correcting a count

**Undo** (Backspace, Num −) removes the last press. To fix a mistake from earlier, press
**Correct** (Num Enter in the blood profiles, Num / in the red cell profiles), then the key of the
cell type counted by mistake: one is removed from it, however long ago it was counted. Then press
the right key. Any other key cancels. With the mouse, use **−** and **+** on a tile (shown on
hover). A correction that takes the total below the limit reopens the count. Set or remove the
Correct key in Settings → Cells & keys → Correct.

## Comment

A **Comment** box under the results holds a short note (up to 500 characters), for example about
sample quality. It is stored with the result in the browser only and is part of Copy, the PDF,
the CSV export and Print. Do not write patient names or other identifiers.

## Results and units

Settings → Results sets the WBC unit — a quick choice (×10⁹/L, ×10⁶/L, ×10³/µL, ×10⁶/mL, /µL, /mm³),
a power of ten plus a volume (e.g. 6 and mL → ×10⁶/mL), or any text — and the number of decimals.
The unit can also be changed next to the WBC box in a result. Enter the analyser's WBC after a count: absolute counts are WBC × % / 100
in the same unit as the WBC entered. The WBC is not corrected for NRBC unless **WBC includes NRBC**
is switched on (off by default, because the WBC from an analyser or flow cytometry already excludes
NRBC); then the result also shows the NRBC-corrected WBC = WBC × 100 / (100 + NRBC per 100 WBC). Each
result keeps whether the setting was on when it was counted; older results are shown uncorrected. Finished results keep the unit they were counted with; CSV exports have a unit column.

**Sum rows** follow common haematology reporting and are shown in addition to the individual
cells, with count, percentage and absolute count: *Total neutrophils* (segmented + band), *Total
lymphocytes* (with reactive lymphocytes) and *Immature granulocytes (IG)* (promyelocytes +
myelocytes + metamyelocytes; blasts and bands are reported separately). The bone marrow profile
adds the granulocytic (myeloid) series, the erythroid precursors and the **M:E ratio**. Edit them
in Settings → Cells & keys → Sum rows in the results; only cell types counted in the total can be
added up.

## Red cells and platelets

**Morphology checklist.** While counting a blood film, the panel *Red cell and platelet morphology*
under the tiles lets you record findings as you see them; after the count the same checklist is
under the results. Under the results of a blood film count (not bone marrow) is a list of
red cell and platelet findings. Click a finding to grade it, click again to change or clear it;
hovering shows the percentage bands. Grading follows the ICSH 2015 recommendations: 2+ (moderate)
and 3+ (many), schistocytes also 1+, and rouleaux, agglutination, platelet clumps, satellitism and
hypogranular platelets as "present"; the platelet estimate is decreased / normal / increased.
What is recorded appears as a summary line, in Copy, in the PDF, in Print and in the Results
page's CSV export (rows with `row_type` `morphology`). Switch the checklist off in Settings → Results.

**Counts per 1000 red cells.** Two profiles, *Schistocyte count (1000 RBC)* and *Reticulocyte count
(1000 RBC)*: `Num 0` counts one red cell, `Num .` counts ten at once, `Num Enter` counts the
schistocyte or reticulocyte. The result is the percentage of all red cells counted. For
reticulocytes, enter the RBC count (×10¹²/L) to get the absolute count in ×10⁹/L. Existing
accounts add these profiles with Settings → Cells & keys → Manage profiles → Add preset.

Any cell type can get such a **second key** (⋯ in its row) that counts several per press, and
each profile sets **Absolute counts from**: WBC, RBC or none.

## Training interpretation

Under the result table is a collapsed section **Training: possible interpretation**. It applies
simple, published rules to the finished count and lists what the findings may suggest and which
investigations usually follow, each marked *Urgent review*, *Abnormal* or *Note*. Absolute counts
are used when a WBC is entered (any recognised unit is converted to ×10⁹/L); otherwise only
percentages, with a warning. A precision note shows how uncertain percentages are for the number
of cells counted.

It is **for teaching only**: it is not a diagnosis, is not intended for patient care, and is never
part of Copy, CSV or Print. It works with the built-in cell types (recognised by their ids), uses
adult reference intervals (Dacie & Lewis) and thresholds from WHO 5th ed. (2022), ICC 2022, ELN,
iwCLL 2018 and IMWG 2014; the rules are in `static/interpret.js` with tests in
`tests/interpret.test.mjs`. Switch it off in Settings → Results. Software that proposes diagnoses
from patient results can fall under the EU IVDR (2017/746); keep this section a training aid.

## PDF report

**PDF** next to a result saves an A4 report as a file, made in the browser (nothing is sent to the
server): profile, sample ID, date and time, who counted, cells counted, WBC or RBC (and the NRBC-corrected
WBC only when "WBC includes NRBC" was on), the cell table with percentages and absolute counts, sum rows with their composition, ratios,
and the red cell and platelet morphology. The training interpretation is never part of it. The
Results page still exports all saved results as one CSV file.

## Feedback

The **Feedback** button in the header sends a message to the administrator with the username, the
page and the profile in use. In the admin console (Feedback tab) messages can be marked done or
deleted, and **Copy LLM prompt** copies the selected (or all open) messages as a ready prompt for
an LLM to propose improvements; user text is fenced in `<feedback>` tags and marked as data.

## Accounts

Lab users open the public address and **create an account** (username and password). Their cell
types, keyboard mapping, sounds and settings are saved to the account, so they follow the user to
any computer. While signed in, every change is saved automatically (the header shows
"✓ Saved to your account"). Without a connection the app keeps working with the copy on that
computer and uploads the changes when the server is reachable again.

The count in progress and finished results stay in the browser of the computer used; they are
not stored in Home Assistant. Use slide or accession numbers, not patient names, and copy results
into the laboratory information system.

Users change their own password under the account button (👤) in the header. Changing it signs
them out on their other computers.

## Admin console (Home Assistant sidebar)

The **Cell Counter users** panel is visible to Home Assistant administrators only; the app also
checks with Home Assistant that the person is an administrator before showing anything. It lists
every account with its creation date, last sign-in, last save and number of signed-in devices.
Open an account to see its saved profiles (cells, keys, limits, tones, milestones) and settings.
You can **reset the password** (the user is signed out everywhere), **sign the user out
everywhere**, or **delete the account** with all its saved data.

The admin console is not reachable through the public address.

## Options

| Option | Meaning |
| --- | --- |
| `allow_signup` | Lab users may create accounts. Turn off once everyone has one. |
| `signup_code` | If set, creating an account needs this lab code. **Recommended** while sign-up is on, since the address is public. |
| `max_users` | Sign-up stops at this number of accounts (default 100). |
| `session_days` | How long a sign-in lasts after its last use (default 30). |
| `public_url` | Link shown in the admin console. |
| `log_level` | Server log detail. Passwords and saved settings are never logged. |

## Security

- Passwords are stored only as scrypt hashes. Sign-ins use an HttpOnly, SameSite=Strict cookie
  (Secure over HTTPS); the server keeps only a hash of each session token.
- Repeated wrong passwords are throttled per user and per address; account creation is limited
  per address. Changes require a header that other websites cannot send.
- Account data is in the app's `/data` folder, written atomically, and included in Home
  Assistant backups. Each account's saved settings are limited to 512 KB.

## Public access through Cloudflared

The app listens on port 8099 inside the Supervisor network, with no host port. Add to the
Cloudflared app's `additional_hosts`:

```yaml
- hostname: cellcounter.bitosome.eu
  service: http://89775bfc-cellcounter:8099
```

Optionally add a Cloudflare Access policy in front of the hostname as a second layer.
