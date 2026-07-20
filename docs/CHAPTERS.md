# Program chapters — model & create dialog

*Planning note (2026-07-20). Complements timeline chrome in `docs/STUDIO_CHROME.md`.*

## Concept

Chapters **bracket** a section of the program for focused editing.

| Idea | Behaviour |
|------|-----------|
| **Bracket** | `[startSec, endSec)` defines the working window |
| **Handover** | One element can sit on the boundary between two chapters (margin overlap) |
| **Export seam** *(future)* | Chapterized export assumes seamless joins: `chapter[i].endSec === chapter[i+1].startSec` |
| **Overlap** | Allowed while authoring; no hard reject in create dialog |

---

## Create dialog — locked

**Trigger:** Chapters lane **`+`** → modal (**Add** / **Cancel**). `Enter` / `Escape` same as other modals.

| Field | Default | Notes |
|-------|---------|-------|
| **Name** | `Chapter N` | Optional — empty → `Chapter N` on commit |
| **Start** | Playhead **when `+` is pressed** | Fixed for this dialog session — does not follow transport afterward |
| **End** | `defaultChapterEnd(...)`, capped to program duration | Same logic as today’s instant add; min span **3 s** |

Same field shape as the chapter edit menu (Start + End, not duration).

**After Add:** focus the new chapter (`activeChapterId`) — timeline lanes filter, Protocol filters, placement constrained to bracket.

**On cancel:** no changes.

---

## `addChapter` — keep it simple

Extend the existing store function; schema unchanged (`startSec`, `endSec`):

```ts
addChapter({ label?, startSec?, endSec? })
```

Omitted fields use the same defaults as today (playhead start, `defaultChapterEnd` for end). Dialog is a confirmation layer before commit.

---

## Implementation sketch

1. `ChapterCreateDialog.svelte` — Name, Start, End; modal chrome like `MusicBeatPanel`
2. `TrackTimeline` — `+` opens dialog with draft `{ start: playhead, end: defaultChapterEnd(...) }`
3. `addChapter({ label, startSec, endSec })` — optional args only
4. Test: `chapter-create-test.ts` — defaults, cap, min duration, empty name, focus id set

**Out of scope v1:** export seam linter, auto-abut warnings.
