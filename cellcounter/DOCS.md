# Cell Counter

A keyboard cell counter for manual differentials, made to be used with your eyes on the
microscope. Each cell type has a key; every press clicks (optionally a different pitch per cell),
milestones and the end of the count have their own sounds, and keys pressed after the end are
refused, so you cannot over-count.

## Setting up keys (Settings → Cells & keys)

1. Pick a profile at the top: WBC differential (100 or 200) or bone marrow (500), or add your own.
2. For each cell type click **Record** in its row, then press the key you want. If another cell
   already had that key, the two swap, so one key never counts two cells. Keys are physical
   positions: they work the same with Num Lock on or off.
3. Choose each cell's **click tone** (▶ plays it) so you can tell keys apart by ear.
4. Click **Start key test** and press every key: the screen shows and the speakers play what each
   key does, and nothing is counted. Esc stops the test.

Changes are saved at once. Problems (a cell without a key, a limit below a cell's own limit) are
listed in red and that change is not saved until they are fixed.

## Sound (Settings → Sound)

Sound is the main feedback channel, because you count with your eyes on the microscope.

- **Play sound tour** plays every sound of the profile in order with its name; do it once with the
  headphones you count with.
- Separate volumes for key clicks and for milestones, the end of the count and alarms.
- **Keep headphones awake** (on by default): wireless and USB headsets switch off during silence
  and cut off the next clicks; an inaudible signal keeps them on.
- The header shows **Sound on** (green) or **Sound off** (red). Start plays a short chime to prove
  sound works. If the audio output stops during a count, counting is interrupted with a notice.

| Event | Default sound |
| --- | --- |
| Each key | Short click in the cell's own tone |
| Every 50 | Two beeps (replaces the click) |
| Every 100 | Three rising beeps (wins over 50) |
| Count complete | Fanfare |
| Key after completion / cell at its own limit | Error buzz |
| Undo | Falling two-note, plus spoken cell name |
| Unassigned key | Low blip |
| Window lost focus during a count | Alarm, and counting pauses |

## Counting

1. Open **Cell Counter** in the sidebar, or the public address.
2. Click **Start** and keep the window in front. Press the keys; **Backspace** or **Num −** undoes.
3. When the count completes, enter the WBC (×10⁹/L) for absolute counts and the NRBC-corrected
   WBC, then copy, export as CSV or print.

Cells marked "not in total" (NRBC, smudge cells) are counted alongside and reported per 100
counted cells. NRBC give the corrected WBC: WBC × 100 / (100 + NRBC per 100 WBC).

## PC buzzer

A web page cannot drive the motherboard beeper: browsers give no access to it, and most current
PCs have none fitted. **Settings → Tone → Buzzer style** plays the same square-wave beep through
the speakers or headphones instead.

## Data and privacy

The server only serves the app's files. Profiles, settings, the count in progress and results are
stored in the browser (localStorage) of the computer used; nothing is sent to Home Assistant or
anywhere else. Use slide or accession numbers, not patient names. Copy results into the
laboratory information system; the local list is a convenience, not a record.

## Options

| Option | Meaning |
| --- | --- |
| `log_level` | Server log detail. |

## Public access through Cloudflared

The app listens on port 8099 inside the Supervisor network, with no host port. Add to the
Cloudflared app's `additional_hosts`:

```yaml
- hostname: cellcounter.bitosome.eu
  service: http://89775bfc-cellcounter:8099
```

The app has no login of its own. It stores no data, but anyone with the address can use it; to
limit it to the lab, put a Cloudflare Access policy (for example one-time PIN to lab email
addresses) on the hostname.
