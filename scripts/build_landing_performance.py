"""Build the data behind the landing page's skate-through from the bundled demo program.

The landing page performs the actual `example.junior-ladies-fs` program: where the skater is at
each second, what each element is worth, and the shape of the music underneath. All of it comes
from the document, the scoring engine and the bundled audio, so the page can't drift from what
Studio shows for the same file.

Run:  uv run python scripts/build_landing_performance.py   (needs ffmpeg for the waveform)
Output is generated — never hand-edit it, fix this script instead.
"""

from __future__ import annotations

import json
import re
import subprocess
import zipfile
from array import array

from build_landing_trace import REPO, SOURCE, curve_length, path_d, to_svg
from data_loader import (
    load_elements_catalogue_for_document,
    load_profile_for_document,
    load_turns_catalogue,
)
from program_score import score_program

PACKAGE = SOURCE.with_suffix(".edges")
OUTPUT = REPO / "app/src/landing/generated/program-performance.json"

PEAKS = 260
SAMPLE_RATE = 8000
FFMPEG_TIMEOUT_S = 60

# The sample leaves some poses with next to no time to reach the following one. A pose like a spiral
# travels anyway, so the skater sets off early enough to keep to a speed a person can skate.
TOP_SPEED_MPS = 9.0

def waveform(duration: float) -> list[int]:
    """Loudness of the bundled track in PEAKS buckets, 0–100."""
    with zipfile.ZipFile(PACKAGE) as package:
        audio = package.read("assets/audio.mp3")
    raw = subprocess.run(
        ["ffmpeg", "-v", "error", "-i", "pipe:0", "-ac", "1", "-ar", str(SAMPLE_RATE), "-f", "s16le", "pipe:1"],
        input=audio,
        capture_output=True,
        check=True,
        timeout=FFMPEG_TIMEOUT_S,
    ).stdout
    samples = array("h")
    samples.frombytes(raw[: len(raw) // 2 * 2])
    size = duration * SAMPLE_RATE / PEAKS
    levels = []
    for i in range(PEAKS):
        bucket = samples[int(i * size) : int((i + 1) * size)]
        levels.append((sum(s * s for s in bucket) / len(bucket)) ** 0.5 if bucket else 0.0)
    top = max(levels)
    # A square root lifts the quiet passages enough to be seen at strip height.
    return [round(100 * (level / top) ** 0.5) for level in levels]


def names_in(catalogue: dict, *groups: str) -> dict[str, str]:
    return {
        # Everything after the first comma or bracket is rulebook detail, too long for a caption.
        entry["code"]: re.split(r",| \(", entry["name"])[0]
        for group in groups
        for entry in catalogue[group]
    }


def spell_out(code: str, names: dict[str, str]) -> str:
    legs = []
    for leg in code.split("+"):
        name = names.get(leg) or names.get(re.sub(r"\d$", "", leg))
        if not name:
            raise SystemExit(f"[ERROR]: no catalogue name for {leg}")
        legs.append(name)
    return " + ".join(legs)


def element_kind(element_type: str) -> str:
    if element_type.startswith("jump"):
        return "jump"
    return "spin" if element_type == "spin" else "choreo"


def build() -> dict:
    doc = json.loads(SOURCE.read_text(encoding="utf-8"))
    duration = doc["music"]["durationSec"]
    names = names_in(load_elements_catalogue_for_document(doc), "jumps", "spins", "sequences")
    turn_names = names_in(load_turns_catalogue(), "turns", "steps")
    events = sorted(doc["events"], key=lambda e: e["time"]["startSec"])
    by_id = {e["id"]: e for e in events}
    # The components saved with the program, which is what Studio scores it with.
    forecast = score_program(doc, {"pcsBaseline": doc["meta"]["pcs"]})
    profile = load_profile_for_document(doc)

    def end_of(event: dict) -> float:
        return event["time"]["startSec"] + event["time"]["durationSec"]

    elements = []
    for line in forecast["elements"]:
        event = by_id[line["eventId"]]
        table_value = event["element"]["plannedBaseValue"]
        elements.append(
            {
                "code": line["code"],
                "name": spell_out(line["code"], names),
                "kind": element_kind(line["elementType"]),
                "value": line["total"],
                "secondHalf": line["baseValue"] > table_value,
                "start": event["time"]["startSec"],
                "end": end_of(event),
            }
        )

    # A choreographic sequence is a wrapper around its moves: the skater visits the moves.
    wrappers = {e.get("choreoSequenceRef") for e in events}
    stops_src = [e for e in events if e["id"] not in wrappers]
    drawable = [e for e in events if path_d(e)]

    def leg_between(a: dict, b: dict) -> int | None:
        """Index of the drawn path from one stop to the next (same order as the trace SVG)."""
        for order, event in enumerate(drawable):
            segments = event["pathCurve"]["segments"]
            if segments[0]["p0"] == a["entry"]["pos"] and segments[-1]["p3"] == b["entry"]["pos"]:
                return order
        return None

    stops = []
    for i, event in enumerate(stops_src):
        element = event.get("element") or {}
        code = element.get("code")
        kind = event["kind"]
        if kind == "element":
            kind, name = element_kind(element["type"]), spell_out(code, names)
        elif kind == "step":
            name = turn_names[code]
        else:
            name = event["label"]
        x, y = to_svg(event["entry"]["pos"]["x"], event["entry"]["pos"]["y"])
        following = stops_src[i + 1] if i + 1 < len(stops_src) else None
        leg = leg_between(event, following) if following else None
        if following and leg is None:
            raise SystemExit(f"[ERROR]: no path from {event['id']} to {following['id']}")
        leave = end_of(event)
        if following and kind not in ("jump", "spin"):
            needed = curve_length(drawable[leg]) / TOP_SPEED_MPS
            leave = max(event["time"]["startSec"], min(leave, following["time"]["startSec"] - needed))
        stops.append(
            {
                "kind": kind,
                "code": code,
                "name": name,
                "x": round(x, 2),
                "y": round(y, 2),
                "start": event["time"]["startSec"],
                "end": end_of(event),
                "leave": round(leave, 3),
                "leg": leg,
            }
        )

    return {
        "duration": duration,
        "tes": forecast["tes"],
        "pcs": forecast["pcs"],
        "tss": forecast["tss"],
        "limits": {
            "jump": profile["jumps"]["passes"],
            "spin": profile["spins"]["count"],
            "choreo": profile["sequences"]["choreoSequence"]["count"],
        },
        "chapters": [
            {"label": c["label"], "start": c["startSec"], "end": c["endSec"]} for c in doc["chapters"]
        ],
        "elements": elements,
        "stops": stops,
        "peaks": waveform(duration),
    }


def main() -> None:
    print(f"[START]: Reading demo program from {SOURCE.relative_to(REPO)}...")
    data = build()
    OUTPUT.write_text(json.dumps(data, ensure_ascii=False, separators=(",", ":")) + "\n", encoding="utf-8")
    print(f"[PROGRESS]: {len(data['stops'])} stops, {len(data['elements'])} elements, TSS {data['tss']}.")
    print(f"[SUCCESS]: Wrote {OUTPUT.relative_to(REPO)} ({OUTPUT.stat().st_size:,} bytes).")


if __name__ == "__main__":
    main()
