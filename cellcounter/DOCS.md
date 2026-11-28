# Cell Counter

A keyboard cell counter for manual differentials, made to be used with your eyes on the
microscope. Each cell type has a key; every press clicks (optionally a different pitch per cell),
milestones and the end of the count have their own sounds, and keys pressed after the end are
refused, so you cannot over-count.

## Using it

1. Open **Cell Counter** in the sidebar, or the public address (for example `https://cellcounter.bitosome.eu`).
2. Pick a profile at the top: WBC differential (100 or 200) or bone marrow (500). Change keys,
   limits and sounds under **Profiles**.
3. Click **Start** once (browsers only play sound after a click or key press) and keep the window in front.
4. Press the keys. **Backspace** or **Num −** undoes the last cell.
5. When the count completes, enter the WBC (×10⁹/L) for absolute counts and the NRBC-corrected
   WBC, then copy, export as CSV or print.

| Event | Default sound |
| --- | --- |
| Each key | Short click, pitch per cell type |
| Every 50 | Two beeps |
| Every 100 | Three rising beeps (wins over 50) |
| Count complete | Fanfare |
| Key after completion / cell at its own limit | Error buzz |
| Undo | Falling two-note, plus spoken cell name |
| Unassigned key | Low blip |
| Window lost focus during a count | Alarm |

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
