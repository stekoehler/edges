# Send a program to another coach

This is the workflow EDGES is built for: you finish (or pause) planning, send one file, the other
coach opens it without re-entering everything.

## Before you send

1. **Save or export** your program as `.edges` from Studio (File → Export, or save to your vault).
2. Confirm the package includes what the receiver needs:
   - Program layout and timeline
   - Notes and annotations
   - Ruleset / compliance context
   - Music (optional — only if you embedded audio in the package)

## Send the file

Use whatever you already use to share files with coaches:

- Email attachment
- AirDrop / nearby share
- Google Drive, iCloud, Dropbox, club shared folder
- USB stick at the boards

EDGES does not host your program. The `.edges` file is the faithful artifact.

## PDF handoff sheet (no software required)

If the other coach will not install or open EDGES:

1. In Studio, open **File → Download handoff sheet (PDF)**.
2. Optional: toggle **Direction arrows on paths** (on by default) to show glide direction on the map.
3. Send the PDF like any other document (email, AirDrop, print at the boards).

The PDF is a **portrait document**: EDGES header, athlete and program name, then **per-chapter sections**
(chapter title and time range). Short chapters **share a page** when they fit; a chapter only continues on the
next page when its table is too tall for the remaining space. Each section has a **linked pane** — sequence
table on the left (55mm, wrapped element names), chapter rink map on the right (~130mm). Table and rink share
the same height; short chapters use a minimum pane height with a cropped map zoom. Footer on every page:
`EDGES | Athlete` left, page number right. It is lossy — use `.edges` when the receiver can open EDGES.

## Receiver opens `.edges` (full fidelity)

1. Open EDGES in a browser (the deployed app URL).
2. On the Library screen, click **Open .edges…** (or use the menu).
3. Select the file you sent.

They get your program — elements, timing, notes, paths, compliance snapshot — not a PDF
reconstruction.

## Verify the handoff (recommended)

After your first real send:

1. Export on machine A.
2. Open on machine B in a **different browser** (or a colleague's laptop).
3. Spot-check: element order, times, notes, map paths, compliance badge.

If something didn't survive, that's a bug — the whole thesis is faithful transmission.

## Screenshot

*Add a screenshot of the Library "Open .edges…" flow once the deployed URL is live (D4 smoke test).*

## Troubleshooting

| Issue | What to try |
|-------|-------------|
| Browser won't save to disk | Use download fallback; Safari/Firefox show honest "not saved to file" states |
| File won't open | Confirm extension is `.edges` and file isn't corrupted |
| Music missing | Audio is optional in the package; receiver may need the track separately |

## Related

- [What is EDGES?](WHAT_IS_EDGES.md)
- [Privacy and licensing](PRIVACY_AND_LICENSE.md)
- Technical format: [../PACKAGE.md](../PACKAGE.md)
