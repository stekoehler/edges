"""EDGES program package (.edges) — pack, unpack, validate."""

from __future__ import annotations

import hashlib
import io
import json
import wave
import zipfile
from datetime import datetime, timezone
from pathlib import Path
from typing import Any

from format_version import (
    APP_VERSION,
    EXPORTED_BY_PACK,
    PACKAGE_VERSION,
    PROGRAM_FORMAT_VERSION,
    compare_format_versions,
)
from local_author import local_author_marker

PROGRAM_FILENAME = "program.json"
MANIFEST_FILENAME = "manifest.json"
ATHLETE_FILENAME = "athlete.json"
EXPORTED_BY = EXPORTED_BY_PACK

MIME_EXT = {
    "audio/wav": ".wav",
    "audio/wave": ".wav",
    "audio/x-wav": ".wav",
    "audio/mpeg": ".mp3",
    "audio/mp3": ".mp3",
    "audio/mp4": ".m4a",
    "audio/x-m4a": ".m4a",
    "audio/aac": ".aac",
}


def sha256_bytes(data: bytes) -> str:
    return hashlib.sha256(data).hexdigest()


def sha256_ref(digest: str) -> str:
    return f"sha256:{digest}"


def extension_for_mime(mime: str) -> str:
    return MIME_EXT.get(mime.lower(), ".bin")


def music_asset_path(mime: str) -> str:
    return f"assets/audio{extension_for_mime(mime)}"


def make_silent_wav(duration_sec: float = 1.0, sample_rate: int = 22050) -> bytes:
    """Minimal silent WAV for packages without a real music file."""
    n_frames = int(duration_sec * sample_rate)
    buf = io.BytesIO()
    with wave.open(buf, "wb") as wf:
        wf.setnchannels(1)
        wf.setsampwidth(2)
        wf.setframerate(sample_rate)
        wf.writeframes(b"\x00\x00" * n_frames)
    return buf.getvalue()


def infer_ruleset_meta(program: dict[str, Any]) -> dict[str, Any]:
    ruleset = program.get("ruleset") or {}
    rid = ruleset.get("id", "")
    catalogues: dict[str, str] = {
        "elements": "catalogue.elements.2026-27.json",
        "turns": "catalogue.turns-steps.2026-27.json",
    }
    if program.get("discipline") == "pairs":
        catalogues["pairs"] = "catalogue.pairs.2026-27.json"
    profile_id = rid
    return {
        "id": rid,
        "profileId": profile_id,
        "sovTableId": ruleset.get("sovTableId"),
        "catalogues": catalogues,
    }


def manifest_program_summary(program: dict[str, Any]) -> dict[str, Any]:
    """Cheap-to-read mirrors of program.json for vault listing (WP-02)."""
    meta = program.get("meta") or {}
    competition = program.get("competition") or {}
    season = competition.get("season") or "2026-27"
    return {
        "filename": PROGRAM_FILENAME,
        "formatVersion": program.get("formatVersion", PROGRAM_FORMAT_VERSION),
        "title": meta.get("title"),
        "documentId": program.get("documentId"),
        "skater": meta.get("skater"),
        "season": season,
        "athleteId": meta.get("athleteId"),
    }


_CATEGORY_LABELS: dict[str, str] = {
    "grassroots": "Grassroots",
    "juvenile": "Juvenile",
    "pre-novice": "Pre-novice",
    "novice": "Novice",
    "basic-novice": "Basic Novice",
    "advanced-novice": "Advanced Novice",
    "intermediate-novice": "Intermediate Novice",
    "junior": "Junior",
    "senior": "Senior",
}

_GENDER_LABELS: dict[str, str] = {
    "ladies": "Women",
    "men": "Men",
    "pairs": "Pairs",
    "ice_dance": "Ice Dance",
}

_SEGMENT_LABELS: dict[str, str] = {
    "short": "Short Program",
    "free": "Free Skate",
    "show": "Show",
}


def _format_season_short(season: str) -> str:
    parts = season.split("-")
    if len(parts) == 2 and len(parts[0]) == 4 and len(parts[1]) == 2:
        return f"{parts[0][2:]}/{parts[1]}"
    return season


def friendly_requirements_profile_label(profile_id: str | None) -> str | None:
    if not profile_id or not str(profile_id).strip():
        return None
    try:
        from data_loader import load_profile

        profile = load_profile(profile_id)
    except ValueError:
        return profile_id.split(".")[-1].replace("-", " ")
    category = _CATEGORY_LABELS.get(profile.get("category", ""), profile.get("category", ""))
    gender = _GENDER_LABELS.get(profile.get("gender", ""), profile.get("gender", ""))
    segment = _SEGMENT_LABELS.get(profile.get("segment", ""), profile.get("segment", ""))
    season = _format_season_short(profile.get("season", "")) if profile.get("season") else ""
    return " · ".join(x for x in (category, gender, segment, season) if x)


def build_library_stamp(
    program: dict[str, Any],
    athlete_profile: dict[str, Any] | None = None,
) -> dict[str, Any]:
    """Coach-facing glance fields stamped into manifest.library on pack/save."""
    from compliance import check
    from data_loader import load_profile_for_document
    from optimizer import _program_elements_placement_complete
    from program_score import score_program

    ruleset = program.get("ruleset") or {}
    ruleset_id = ruleset.get("id")
    overlay = ruleset.get("overlay") or {}
    overlay_label = str(overlay.get("label") or "").strip() or None
    ruleset_label = friendly_requirements_profile_label(ruleset_id) if ruleset_id else None

    elements = [
        e for e in program.get("events", []) if e.get("kind") == "element" and e.get("element")
    ]
    compliance_status = "unknown"
    compliance_fail_count = 0
    compliance_warn_count = 0
    top_findings: list[str] = []

    if not elements:
        compliance_status = "unknown"
    elif not _program_elements_placement_complete(program):
        compliance_status = "deferred"
    elif not ruleset_id:
        compliance_status = "unknown"
    else:
        profile = load_profile_for_document(program)
        findings = check(program, profile)
        compliance_fail_count = sum(1 for status, _ in findings if status == "FAIL")
        compliance_warn_count = sum(1 for status, _ in findings if status == "WARN")
        top_findings = [msg for status, msg in findings if status != "PASS"][:3]
        if compliance_fail_count > 0:
            compliance_status = "fail"
        elif compliance_warn_count > 0:
            compliance_status = "warn"
        else:
            compliance_status = "pass"

    try:
        forecast = score_program(program, athlete_profile)
    except KeyError:
        forecast = {"tss": 0.0, "tes": 0.0, "pcs": 0.0}
    return {
        "tss": forecast["tss"],
        "tes": forecast["tes"],
        "pcs": forecast["pcs"],
        "rulesetId": ruleset_id,
        "rulesetLabel": ruleset_label,
        "overlayLabel": overlay_label,
        "complianceStatus": compliance_status,
        "complianceFailCount": compliance_fail_count,
        "complianceWarnCount": compliance_warn_count,
        "topFindings": top_findings,
        "stampedAt": datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ"),
    }


def read_manifest_from_package(data: bytes) -> dict[str, Any]:
    """Manifest-only read for vault listing — no program.json parse."""
    with zipfile.ZipFile(io.BytesIO(data), "r") as zf:
        names = set(zf.namelist())
        if MANIFEST_FILENAME not in names:
            raise ValueError(f"missing {MANIFEST_FILENAME}")
        manifest = json.loads(zf.read(MANIFEST_FILENAME))

    # Older/equal packageVersion is fine and silent (E6: older files must always keep opening) —
    # only a version newer than this app understands is genuinely unreadable for a summary.
    if compare_format_versions(manifest.get("packageVersion") or "0", PACKAGE_VERSION) > 0:
        raise ValueError(f"unsupported packageVersion: {manifest.get('packageVersion')}")
    if manifest.get("format") != "edges":
        raise ValueError(f"unsupported format: {manifest.get('format')}")

    summary = manifest.get("program") or {}
    needs_full_parse = not (
        summary.get("skater") or summary.get("season") or summary.get("title")
    )
    return {"manifest": manifest, "needsFullParse": needs_full_parse}


def apply_athlete_meta_to_program(
    program: dict[str, Any], athlete: dict[str, Any]
) -> dict[str, Any]:
    meta = dict(program.get("meta") or {})
    meta["athleteId"] = athlete["athleteId"]
    if not str(meta.get("skater") or "").strip():
        meta["skater"] = athlete.get("label")
    program["meta"] = meta
    return program


def build_manifest(
    program: dict[str, Any],
    assets: list[dict[str, Any]],
    *,
    exported_by: str = EXPORTED_BY,
    created_by: str | None = None,
    athlete: dict[str, Any] | None = None,
    athlete_profile: dict[str, Any] | None = None,
) -> dict[str, Any]:
    author = local_author_marker()
    manifest: dict[str, Any] = {
        "packageVersion": PACKAGE_VERSION,
        "format": "edges",
        "createdUtc": datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ"),
        "exportedBy": exported_by,
        "createdBy": created_by or author,
        "lastModifiedBy": author,
        "writerAppVersion": APP_VERSION,
        "program": manifest_program_summary(program),
        "ruleset": infer_ruleset_meta(program),
        "assets": assets,
        "library": build_library_stamp(program, athlete_profile),
    }
    if athlete:
        manifest["athlete"] = athlete
    return manifest


def pack_program(
    program: dict[str, Any],
    audio_bytes: bytes | None = None,
    *,
    audio_mime: str = "audio/wav",
    embed_audio: bool = True,
    exported_by: str = EXPORTED_BY,
    created_by: str | None = None,
    embed_athlete: bool = False,
    athlete_profile: dict[str, Any] | None = None,
) -> bytes:
    """Return .edges zip bytes. Updates program.music.audioRef when audio is hashed."""
    program_out = json.loads(json.dumps(program))
    music = dict(program_out.get("music") or {})
    assets: list[dict[str, Any]] = []
    files: dict[str, bytes] = {}
    athlete_manifest: dict[str, Any] | None = None

    if embed_athlete and athlete_profile:
        program_out = apply_athlete_meta_to_program(program_out, athlete_profile)
        files[ATHLETE_FILENAME] = json.dumps(athlete_profile, indent=2, ensure_ascii=False).encode(
            "utf-8"
        )
        athlete_manifest = {
            "filename": ATHLETE_FILENAME,
            "athleteId": athlete_profile["athleteId"],
            "label": athlete_profile.get("label"),
        }

    if embed_audio:
        if audio_bytes is None:
            dur = float(music.get("durationSec") or 2.0)
            audio_bytes = make_silent_wav(max(0.5, dur))
            audio_mime = "audio/wav"
        digest = sha256_bytes(audio_bytes)
        asset_path = music_asset_path(audio_mime)
        music["audioRef"] = sha256_ref(digest)
        assets.append(
            {
                "filename": asset_path,
                "role": "music",
                "sha256": digest,
                "mimeType": audio_mime,
            }
        )
        files[asset_path] = audio_bytes
    elif audio_bytes is not None:
        digest = sha256_bytes(audio_bytes)
        music["audioRef"] = sha256_ref(digest)

    program_out["music"] = music
    manifest = build_manifest(
        program_out,
        assets,
        exported_by=exported_by,
        created_by=created_by,
        athlete=athlete_manifest,
        athlete_profile=athlete_profile if embed_athlete else None,
    )
    program_json = json.dumps(program_out, indent=2, ensure_ascii=False).encode("utf-8")

    buf = io.BytesIO()
    with zipfile.ZipFile(buf, "w", compression=zipfile.ZIP_DEFLATED) as zf:
        zf.writestr(MANIFEST_FILENAME, json.dumps(manifest, indent=2))
        zf.writestr(PROGRAM_FILENAME, program_json)
        if ATHLETE_FILENAME in files:
            zf.writestr(ATHLETE_FILENAME, files[ATHLETE_FILENAME])
        for path, payload in files.items():
            if path == ATHLETE_FILENAME:
                continue
            zf.writestr(path, payload)
    return buf.getvalue()


def _find_music_asset(manifest: dict[str, Any], names: set[str]) -> str | None:
    for asset in manifest.get("assets", []):
        if asset.get("role") == "music" and asset.get("filename") in names:
            return asset["filename"]
    for name in names:
        if name.startswith("assets/audio"):
            return name
    return None


def unpack_package(data: bytes) -> dict[str, Any]:
    """Unpack .edges zip; verify hashes; return manifest, program, assets."""
    with zipfile.ZipFile(io.BytesIO(data), "r") as zf:
        names = set(zf.namelist())
        if MANIFEST_FILENAME not in names:
            raise ValueError(f"missing {MANIFEST_FILENAME}")
        if PROGRAM_FILENAME not in names:
            raise ValueError(f"missing {PROGRAM_FILENAME}")

        manifest = json.loads(zf.read(MANIFEST_FILENAME))
        program = json.loads(zf.read(PROGRAM_FILENAME))
        assets: dict[str, bytes] = {}
        for asset in manifest.get("assets", []):
            fn = asset["filename"]
            if fn not in names:
                raise ValueError(f"manifest asset missing from zip: {fn}")
            raw = zf.read(fn)
            expected = asset["sha256"]
            actual = sha256_bytes(raw)
            if actual != expected:
                raise ValueError(f"hash mismatch for {fn}: expected {expected}, got {actual}")
            assets[fn] = raw

        audio_ref = (program.get("music") or {}).get("audioRef", "")
        if audio_ref.startswith("sha256:"):
            expected_ref = audio_ref.split(":", 1)[1]
            music_path = _find_music_asset(manifest, names)
            if music_path:
                music_asset = assets.get(music_path)
                if music_asset and sha256_bytes(music_asset) != expected_ref:
                    raise ValueError("program.music.audioRef does not match bundled audio")

        athlete_profile = None
        athlete_fn = (manifest.get("athlete") or {}).get("filename", ATHLETE_FILENAME)
        if athlete_fn in names:
            athlete_profile = json.loads(zf.read(athlete_fn))

        return {
            "manifest": manifest,
            "program": program,
            "assets": assets,
            "athleteProfile": athlete_profile,
        }


def validate_package(data: bytes) -> list[str]:
    """Return list of errors; empty means valid."""
    errors: list[str] = []
    try:
        result = unpack_package(data)
    except (zipfile.BadZipFile, ValueError, json.JSONDecodeError) as exc:
        return [str(exc)]

    manifest = result["manifest"]
    # Older/equal packageVersion is fine (E6: older files must always keep opening) — only a
    # version newer than this app understands is genuinely a problem.
    if compare_format_versions(manifest.get("packageVersion") or "0", PACKAGE_VERSION) > 0:
        errors.append(f"unsupported packageVersion: {manifest.get('packageVersion')}")
    if manifest.get("format") != "edges":
        errors.append(f"unsupported format: {manifest.get('format')}")

    program = result["program"]
    for key in ("formatVersion", "discipline", "rink", "music", "events"):
        if key not in program:
            errors.append(f"program missing required key: {key}")

    return errors
