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

**Trigger:** Chapters lane **`+`** → anchored popover below the button (**Add** / **Cancel**). `Enter` / `Escape` dismiss. Start/End use `DecimalStepper` with **M:SS.cc** timecode (same as chapter right-click menu).

| Field | Default | Notes |
|-------|---------|-------|
| **Name** | `Chapter N` | Optional — empty → `Chapter N` on commit |
| **Start** | Playhead **when `+` is pressed** | Fixed for this dialog session — does not follow transport afterward |
| **End** | `defaultChapterEnd(...)`, capped to program duration | Same logic as today’s instant add; min span **3 s** |

Same field shape as the chapter edit menu (Start + End, not duration).

**After Add:** focus the new chapter (`activeChapterId`) — timeline lanes filter, Protocol filters, placement constrained to bracket.

**Rink marker rings:** with 2+ chapters and **Settings → Personalization → Chapter colors on markers**, element
markers show an outer ring from the theme progress ladder (pale → deep). Overlap at element start → later
chapter; gaps → nearest preceding chapter. Chapter focus (hide others) is unchanged.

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

1. ~~`ChapterCreateDialog.svelte`~~ — shipped (anchored popover, timecode steppers)
2. ~~`TrackTimeline` — `+` opens dialog~~ — shipped
3. ~~`addChapter({ label, startSec, endSec })`~~ — shipped
4. ~~`ChapterContextMenu` — Start/End steppers~~ — shipped
5. ~~Test: `chapter-create-test.ts`~~ — in `ci_gate.py`

**Out of scope v1:** export seam linter, auto-abut warnings.
