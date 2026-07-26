# Keystone verification — manual checklist (Safari / Firefox)

Run once on each non-Chromium browser before static deploy. These steps complement automated tests in `storage-fsaa-fallback-test.ts`; they cannot fully replace a real browser session.

**Prerequisite:** EDGES built or served locally (`cd app && npm run dev`).

---

## 1. Honest durability on open

1. Open EDGES in Safari or Firefox.
2. Open a sample program (File → Open sample, or load any `.edges` via Share if FSAA unavailable).
3. **Expected:** Status does **not** say “Saved to your file”. Acceptable states include idle, “Recovery copy in browser only”, or “Not saved to your file yet”.
4. **Fail if:** Any copy implies the bound file on disk was written when FSAA is unavailable.

---

## 2. Edit without false “saved”

1. Make a small edit (rename program title or move an element).
2. Wait a few seconds for recovery autosave.
3. **Expected:** Status remains recovery-only or not-saved-to-file — never “Saved to your file”.
4. **Fail if:** Legacy “Saved” shim appears without a real file binding and FSAA write.

---

## 3. Share → Download handoff

1. File → Share → Download (or equivalent export menu).
2. Save the downloaded `.edges` file.
3. Re-open that file in EDGES (same or other browser).
4. **Expected:** Program opens intact; title and edits match.
5. **Fail if:** Download is empty, corrupt, or missing the edit.

---

## 4. Optional — Chrome / Edge nudge (not shipped)

The keystone spec mentions a gentle nudge on Chrome/Edge when FSAA is available but no file is linked. **This UI is not implemented** (out of scope for keystone closure). No action required; do not treat absence as a regression.

---

## 5. Optional — real file move (Chromium only)

Automated tests cover `file_missing` mapping and relocate rebind with mocks. Once per release on Chrome:

1. Open a program and link a `.edges` file (consent + save).
2. In Finder, move or delete that file while EDGES stays open.
3. Trigger autosave (edit and wait) or reload.
4. **Expected:** “File not found — choose again”; relocate dialog; after re-pick, write-through resumes.
5. **Fail if:** Silent data loss, white screen, or “Saved to your file” while the file is gone.

---

## Sign-off

| Browser | Date | Tester | Pass |
|---------|------|--------|------|
| Safari  |      |        |      |
| Firefox |      |        |      |
| Chrome (move test) | |   |      |
