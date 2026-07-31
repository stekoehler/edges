#!/usr/bin/env python3
"""CI gate: modularity checks + engine smoke tests."""

from __future__ import annotations

import re
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SCRIPTS = ROOT / "scripts"
APP_ENGINE = ROOT / "app" / "src" / "lib" / "engine"

# Engine modules must resolve data through registry/loader — not embed edition-specific paths.
ENGINE_FILES = [
    SCRIPTS / "compliance.py",
    SCRIPTS / "scoring.py",
    SCRIPTS / "score_engine.py",
    APP_ENGINE / "compliance.ts",
    APP_ENGINE / "score.ts",
]

BANNED_PATTERNS = [
    (r"profile\.junior-ladies", "hardcoded profile filename"),
    (r"juniorLadiesSpProfile", "hardcoded TS profile export"),
    (r"catalogue\.elements\.20\d\d-20\d\d", "hardcoded catalogue filename in engine"),
    (r"PROFILES\s*/\s*[\"']profile\.", "hardcoded profile path in engine code"),
]

# Allowed to reference data paths directly (loaders, builders, CLIs, tests).
ALLOWLIST = {
    "data_loader.py",
    "paths.py",
    "build_catalogue.py",
    "build_turns.py",
    "build_pairs.py",
    "build_physics.py",
    "package_lib.py",
    "pack_program.py",
    "unpack_program.py",
    "validate_package.py",
    "roundtrip_package.py",
    "scratch_export_test.py",
    "optimizer.py",
    "compliance_checker.py",
    "level_stsq.py",
    "step_sequence.py",
    "scoring.py",
    "check_modularity.py",
    "ci_gate.py",
    "validate_requirements_profiles.py",
    "parity_check.py",
}


def scan_engine_modularity() -> list[str]:
    errors: list[str] = []
    for path in ENGINE_FILES:
        if not path.is_file():
            errors.append(f"missing engine file: {path.relative_to(ROOT)}")
            continue
        text = path.read_text()
        for pattern, reason in BANNED_PATTERNS:
            if re.search(pattern, text):
                errors.append(f"{path.relative_to(ROOT)}: {reason} ({pattern})")
    return errors


def scan_script_opens() -> list[str]:
    """Scripts outside allowlist should not open() data files directly."""
    errors: list[str] = []
    for path in SCRIPTS.glob("*.py"):
        if path.name in ALLOWLIST:
            continue
        text = path.read_text()
        if re.search(r'open\([^)]*(?:catalogue|profile)\.', text):
            errors.append(
                f"{path.name}: opens catalogue/profile directly — use data_loader.py"
            )
    return errors


def run_cmd(label: str, cmd: list[str], cwd: Path | None = None) -> int:
    print(f"\n[CI]: {label}")
    result = subprocess.run(cmd, cwd=cwd or ROOT)
    if result.returncode != 0:
        print(f"[ERROR]: {label} failed (exit {result.returncode})")
    else:
        print(f"[OK]: {label}")
    return result.returncode


def main() -> int:
    from scan_document_modularity import scan_document_modularity
    from data_loader import validate_manifest

    code = 0

    print("[CI]: manifest validation")
    manifest_errors = validate_manifest()
    if manifest_errors:
        for err in manifest_errors:
            print(f"[ERROR]: manifest: {err}")
        code |= 1
    else:
        print("[OK]: manifest")

    code |= run_cmd("license inventory", ["uv", "run", "python", "scripts/license_inventory.py"])

    notices = ROOT / "THIRD_PARTY_NOTICES"
    license_file = ROOT / "LICENSE"
    if not notices.is_file():
        print("[ERROR]: missing THIRD_PARTY_NOTICES")
        code |= 1
    if not license_file.is_file():
        print("[ERROR]: missing LICENSE")
        code |= 1

    for label, errs in [
        ("engine modularity", scan_engine_modularity()),
        ("document modularity", scan_document_modularity()),
        ("script data access", scan_script_opens()),
    ]:
        print(f"\n[CI]: {label}")
        if errs:
            for err in errs:
                print(f"[ERROR]: {err}")
            code |= 1
        else:
            print(f"[OK]: {label}")

    from scan_rinkside_imports import scan_rinkside_imports

    print("\n[CI]: rinkside import boundary")
    rinkside_errors = scan_rinkside_imports()
    if rinkside_errors:
        for err in rinkside_errors:
            print(f"[ERROR]: {err}")
        code |= 1
    else:
        print("[OK]: rinkside import boundary")

    code |= run_cmd(
        "rinkside import boundary self-test",
        ["uv", "run", "python", "scripts/scan_rinkside_imports.py", "--self-test"],
    )

    code |= run_cmd("score engine", ["uv", "run", "python", "scripts/score_engine.py"])
    code |= run_cmd("compliance reference", [
        "uv", "run", "python", "scripts/compliance_checker.py",
        "data/fixtures/example.junior-ladies-sp.json",
    ])
    code |= run_cmd("compliance adversarial", [
        "uv", "run", "python", "scripts/compliance_checker.py", "--adversarial",
    ])
    code |= run_cmd("package round-trip", ["uv", "run", "python", "scripts/roundtrip_package.py"])
    code |= run_cmd("format version py", ["uv", "run", "python", "scripts/format_version_test.py"])
    code |= run_cmd("manifest mirror py", ["uv", "run", "python", "scripts/manifest_mirror_test.py"])
    code |= run_cmd("manifest identity py", ["uv", "run", "python", "scripts/manifest_identity_test.py"])
    code |= run_cmd("manifest read py", ["uv", "run", "python", "scripts/manifest_read_test.py"])
    code |= run_cmd(
        "library manifest stamp py",
        ["uv", "run", "python", "scripts/library_manifest_stamp_test.py"],
    )
    code |= run_cmd("athlete pack py", ["uv", "run", "python", "scripts/athlete_pack_test.py"])
    code |= run_cmd("format roundtrip py", ["uv", "run", "python", "scripts/format_roundtrip_test.py"])
    code |= run_cmd("music pack", ["uv", "run", "python", "scripts/music_pack_test.py"])
    code |= run_cmd("scratch export round-trip", ["uv", "run", "python", "scripts/scratch_export_test.py"])
    code |= run_cmd("ice coverage parity", ["uv", "run", "python", "scripts/ice_coverage_parity_test.py"])
    code |= run_cmd("placement physics", ["uv", "run", "python", "scripts/placement_physics_test.py"])
    code |= run_cmd("step sequence", ["uv", "run", "python", "scripts/step_sequence_test.py"])
    code |= run_cmd("choreo sequence", ["uv", "run", "python", "scripts/choreo_sequence_test.py"])
    code |= run_cmd("staging position", ["uv", "run", "python", "scripts/staging_position_test.py"])
    code |= run_cmd("rink viewport", ["uv", "run", "python", "scripts/rink_viewport_test.py"])
    code |= run_cmd("auto-path placement", ["uv", "run", "python", "scripts/auto_path_placement_test.py"])
    code |= run_cmd("path glide refit", ["uv", "run", "python", "scripts/path_glide_refit_test.py"])
    code |= run_cmd(
        "path draw roles ts",
        ["npx", "vite-node", "scripts/path-draw-roles-test.ts"],
        cwd=ROOT / "app",
    )
    code |= run_cmd(
        "timeline ripple ts",
        ["npx", "vite-node", "scripts/timeline-ripple-test.ts"],
        cwd=ROOT / "app",
    )
    code |= run_cmd("path preserve", ["uv", "run", "python", "scripts/path_preserve_test.py"])
    code |= run_cmd(
        "path legs ts",
        ["npx", "vite-node", "scripts/path-legs-test.ts"],
        cwd=ROOT / "app",
    )
    code |= run_cmd(
        "path delete cleanup ts",
        ["npx", "vite-node", "scripts/path-delete-cleanup-test.ts"],
        cwd=ROOT / "app",
    )
    code |= run_cmd(
        "path draw cancel ts",
        ["npx", "vite-node", "scripts/path-draw-cancel-test.ts"],
        cwd=ROOT / "app",
    )
    code |= run_cmd("roster inference", ["uv", "run", "python", "scripts/roster_inference_test.py"])
    code |= run_cmd("governance gate", ["uv", "run", "python", "scripts/governance_gate_test.py"])
    code |= run_cmd("optimizer parity", ["uv", "run", "python", "scripts/optimizer_parity_test.py"])
    code |= run_cmd(
        "optimizer turn-aware",
        ["uv", "run", "python", "scripts/optimizer_turn_aware_test.py"],
    )
    code |= run_cmd(
        "age groups resolver",
        ["uv", "run", "python", "scripts/age_groups_resolver_test.py"],
    )
    code |= run_cmd(
        "age groups resolver ts",
        ["npx", "vite-node", "scripts/age-groups-resolver-test.ts"],
        cwd=ROOT / "app",
    )
    code |= run_cmd(
        "program score",
        ["uv", "run", "python", "scripts/program_score_test.py"],
    )
    code |= run_cmd(
        "program score ts",
        ["npx", "vite-node", "scripts/program-score-test.ts"],
        cwd=ROOT / "app",
    )
    code |= run_cmd(
        "variety bonus",
        ["uv", "run", "python", "scripts/variety_bonus_test.py"],
    )
    code |= run_cmd(
        "variety bonus ts",
        ["npx", "vite-node", "scripts/variety-bonus-test.ts"],
        cwd=ROOT / "app",
    )
    code |= run_cmd(
        "jump combo",
        ["uv", "run", "python", "scripts/compliance_jump_combo_test.py"],
    )
    code |= run_cmd(
        "jump combo ts",
        ["npx", "vite-node", "scripts/compliance-jump-combo-test.ts"],
        cwd=ROOT / "app",
    )
    code |= run_cmd(
        "stsq requirements",
        ["uv", "run", "python", "scripts/compliance_stsq_requirements_test.py"],
    )
    code |= run_cmd(
        "stsq requirements ts",
        ["npx", "vite-node", "scripts/compliance-stsq-requirements-test.ts"],
        cwd=ROOT / "app",
    )
    code |= run_cmd(
        "age eligibility",
        ["uv", "run", "python", "scripts/compliance_age_eligibility_test.py"],
    )
    code |= run_cmd(
        "age eligibility ts",
        ["npx", "vite-node", "scripts/compliance-age-eligibility-test.ts"],
        cwd=ROOT / "app",
    )
    code |= run_cmd(
        "jump layout",
        ["uv", "run", "python", "scripts/compliance_jump_layout_test.py"],
    )
    code |= run_cmd(
        "jump layout ts",
        ["npx", "vite-node", "scripts/compliance-jump-layout-test.ts"],
        cwd=ROOT / "app",
    )
    code |= run_cmd(
        "jump sequence ts",
        ["npx", "vite-node", "scripts/compliance-jump-sequence-test.ts"],
        cwd=ROOT / "app",
    )
    code |= run_cmd(
        "jump repeat caps",
        ["uv", "run", "python", "scripts/compliance_jump_repeat_caps_test.py"],
    )
    code |= run_cmd(
        "jump repeat caps ts",
        ["npx", "vite-node", "scripts/compliance-jump-repeat-caps-test.ts"],
        cwd=ROOT / "app",
    )
    code |= run_cmd(
        "achievement bonus",
        ["uv", "run", "python", "scripts/achievement_bonus_test.py"],
    )
    code |= run_cmd(
        "achievement bonus ts",
        ["npx", "vite-node", "scripts/achievement-bonus-test.ts"],
        cwd=ROOT / "app",
    )
    code |= run_cmd(
        "canvas grid + pane snap ts",
        ["npx", "vite-node", "scripts/canvas-grid-test.ts"],
        cwd=ROOT / "app",
    )
    code |= run_cmd(
        "rink marker zoom ts",
        ["npx", "vite-node", "scripts/rink-marker-zoom-test.ts"],
        cwd=ROOT / "app",
    )
    code |= run_cmd(
        "rink markings ts",
        ["npx", "vite-node", "scripts/rink-markings-test.ts"],
        cwd=ROOT / "app",
    )
    code |= run_cmd(
        "dock layout ts",
        ["npx", "vite-node", "scripts/dock-layout-test.ts"],
        cwd=ROOT / "app",
    )
    code |= run_cmd(
        "float pane rail ts",
        ["npx", "vite-node", "scripts/float-pane-rail-test.ts"],
        cwd=ROOT / "app",
    )
    code |= run_cmd(
        "float pane motion ts",
        ["npx", "vite-node", "scripts/float-pane-motion-test.ts"],
        cwd=ROOT / "app",
    )
    code |= run_cmd(
        "status announcement ts",
        ["npx", "vite-node", "scripts/status-announcement-test.ts"],
        cwd=ROOT / "app",
    )
    code |= run_cmd(
        "menu position ts",
        ["npx", "vite-node", "scripts/menu-position-test.ts"],
        cwd=ROOT / "app",
    )
    code |= run_cmd(
        "document spine ts",
        ["npx", "vite-node", "scripts/document-spine-test.ts"],
        cwd=ROOT / "app",
    )
    code |= run_cmd(
        "document set-package ts",
        ["npx", "vite-node", "scripts/document-set-package-test.ts"],
        cwd=ROOT / "app",
    )
    code |= run_cmd(
        "document restore-version ts",
        ["npx", "vite-node", "scripts/document-restore-version-test.ts"],
        cwd=ROOT / "app",
    )
    code |= run_cmd(
        "document storage delegate ts",
        ["npx", "vite-node", "scripts/document-storage-delegate-test.ts"],
        cwd=ROOT / "app",
    )
    code |= run_cmd(
        "storage recovery cache ts",
        ["npx", "vite-node", "scripts/storage-recovery-cache-test.ts"],
        cwd=ROOT / "app",
    )
    code |= run_cmd(
        "storage native file ts",
        ["npx", "vite-node", "scripts/storage-native-file-test.ts"],
        cwd=ROOT / "app",
    )
    code |= run_cmd(
        "storage write-through ts",
        ["npx", "vite-node", "scripts/storage-write-through-test.ts"],
        cwd=ROOT / "app",
    )
    code |= run_cmd(
        "storage share isolation ts",
        ["npx", "vite-node", "scripts/storage-share-isolation-test.ts"],
        cwd=ROOT / "app",
    )
    code |= run_cmd(
        "storage tab lock ts",
        ["npx", "vite-node", "scripts/storage-tab-lock-test.ts"],
        cwd=ROOT / "app",
    )
    code |= run_cmd(
        "storage file durability ts",
        ["npx", "vite-node", "scripts/storage-file-durability-test.ts"],
        cwd=ROOT / "app",
    )
    code |= run_cmd(
        "storage write crash injection ts",
        ["npx", "vite-node", "scripts/storage-write-crash-injection-test.ts"],
        cwd=ROOT / "app",
    )
    code |= run_cmd(
        "storage file relocate ts",
        ["npx", "vite-node", "scripts/storage-file-relocate-test.ts"],
        cwd=ROOT / "app",
    )
    code |= run_cmd(
        "storage fsaa fallback ts",
        ["npx", "vite-node", "scripts/storage-fsaa-fallback-test.ts"],
        cwd=ROOT / "app",
    )
    code |= run_cmd(
        "reset registry ts",
        ["npx", "vite-node", "scripts/reset-registry-test.ts"],
        cwd=ROOT / "app",
    )
    code |= run_cmd(
        "athlete store ts",
        ["npx", "vite-node", "scripts/athlete-store-test.ts"],
        cwd=ROOT / "app",
    )
    code |= run_cmd(
        "program factory ts",
        ["npx", "vite-node", "scripts/program-factory-test.ts"],
        cwd=ROOT / "app",
    )
    code |= run_cmd(
        "design input speed ts",
        ["npx", "vite-node", "scripts/design-input-speed-test.ts"],
        cwd=ROOT / "app",
    )
    code |= run_cmd(
        "settings shell ts",
        ["npx", "vite-node", "scripts/settings-shell-test.ts"],
        cwd=ROOT / "app",
    )
    code |= run_cmd(
        "settings button vocabulary ts",
        ["npx", "vite-node", "scripts/settings-button-vocabulary-test.ts"],
        cwd=ROOT / "app",
    )
    code |= run_cmd(
        "preferences coach prefs ts",
        ["npx", "vite-node", "scripts/preferences-coach-prefs-test.ts"],
        cwd=ROOT / "app",
    )
    code |= run_cmd(
        "coach local sections ts",
        ["npx", "vite-node", "scripts/coach-local-sections-test.ts"],
        cwd=ROOT / "app",
    )
    code |= run_cmd(
        "coach settings parse ts",
        ["npx", "vite-node", "scripts/coach-settings-parse-test.ts"],
        cwd=ROOT / "app",
    )
    code |= run_cmd(
        "coach settings roundtrip ts",
        ["npx", "vite-node", "scripts/coach-settings-roundtrip-test.ts"],
        cwd=ROOT / "app",
    )
    code |= run_cmd(
        "duration defaults ts",
        ["npx", "vite-node", "scripts/duration-defaults-test.ts"],
        cwd=ROOT / "app",
    )
    code |= run_cmd(
        "glyph registry ts",
        ["npx", "vite-node", "scripts/glyph-registry-test.ts"],
        cwd=ROOT / "app",
    )
    code |= run_cmd(
        "format version ts",
        ["npx", "vite-node", "scripts/format-version-test.ts"],
        cwd=ROOT / "app",
    )
    code |= run_cmd(
        "format normalize ts",
        ["npx", "vite-node", "scripts/format-normalize-test.ts"],
        cwd=ROOT / "app",
    )
    code |= run_cmd(
        "manifest mirror ts",
        ["npx", "vite-node", "scripts/manifest-mirror-test.ts"],
        cwd=ROOT / "app",
    )
    code |= run_cmd(
        "manifest identity ts",
        ["npx", "vite-node", "scripts/manifest-identity-test.ts"],
        cwd=ROOT / "app",
    )
    code |= run_cmd(
        "manifest read ts",
        ["npx", "vite-node", "scripts/manifest-read-test.ts"],
        cwd=ROOT / "app",
    )
    code |= run_cmd(
        "library manifest stamp ts",
        ["npx", "vite-node", "scripts/library-manifest-stamp-test.ts"],
        cwd=ROOT / "app",
    )
    code |= run_cmd(
        "library recents ts",
        ["npx", "vite-node", "scripts/library-recents-test.ts"],
        cwd=ROOT / "app",
    )
    code |= run_cmd(
        "library continue ts",
        ["npx", "vite-node", "scripts/library-continue-test.ts"],
        cwd=ROOT / "app",
    )
    code |= run_cmd(
        "library demo ts",
        ["npx", "vite-node", "scripts/library-demo-test.ts"],
        cwd=ROOT / "app",
    )
    code |= run_cmd(
        "library forecast ts",
        ["npx", "vite-node", "scripts/library-forecast-test.ts"],
        cwd=ROOT / "app",
    )
    code |= run_cmd(
        "surface handoff ts",
        ["npx", "vite-node", "scripts/surface-handoff-test.ts"],
        cwd=ROOT / "app",
    )
    code |= run_cmd(
        "file open consent ts",
        ["npx", "vite-node", "scripts/file-open-consent-test.ts"],
        cwd=ROOT / "app",
    )
    code |= run_cmd(
        "vault permission ts",
        ["npx", "vite-node", "scripts/vault-permission-test.ts"],
        cwd=ROOT / "app",
    )
    code |= run_cmd(
        "rinkside projection ts",
        ["npx", "vite-node", "scripts/rinkside-projection-test.ts"],
        cwd=ROOT / "app",
    )
    code |= run_cmd(
        "rinkside layout prefs ts",
        ["npx", "vite-node", "scripts/rinkside-layout-prefs-test.ts"],
        cwd=ROOT / "app",
    )
    code |= run_cmd(
        "rinkside boards notes ts",
        ["npx", "vite-node", "scripts/rinkside-boards-notes-test.ts"],
        cwd=ROOT / "app",
    )
    code |= run_cmd(
        "coach handoff sheet ts",
        ["npx", "vite-node", "scripts/coach-handoff-sheet-test.ts"],
        cwd=ROOT / "app",
    )
    code |= run_cmd(
        "athlete pack ts",
        ["npx", "vite-node", "scripts/athlete-pack-test.ts"],
        cwd=ROOT / "app",
    )
    code |= run_cmd(
        "package notice ts",
        ["npx", "vite-node", "scripts/package-notice-test.ts"],
        cwd=ROOT / "app",
    )
    code |= run_cmd(
        "format roundtrip ts",
        ["npx", "vite-node", "scripts/format-roundtrip-test.ts"],
        cwd=ROOT / "app",
    )
    code |= run_cmd(
        "timeline zoom ts",
        ["npx", "vite-node", "scripts/timeline-zoom-test.ts"],
        cwd=ROOT / "app",
    )
    code |= run_cmd(
        "waveform ts",
        ["npx", "vite-node", "scripts/waveform-test.ts"],
        cwd=ROOT / "app",
    )
    code |= run_cmd(
        "timeline clip labels ts",
        ["npx", "vite-node", "scripts/timeline-clip-labels-test.ts"],
        cwd=ROOT / "app",
    )
    code |= run_cmd(
        "turn display ts",
        ["npx", "vite-node", "scripts/turn-display-test.ts"],
        cwd=ROOT / "app",
    )
    code |= run_cmd(
        "keyboard shortcuts ts",
        ["npx", "vite-node", "scripts/keyboard-shortcuts-test.ts"],
        cwd=ROOT / "app",
    )
    code |= run_cmd(
        "chapter create ts",
        ["npx", "vite-node", "scripts/chapter-create-test.ts"],
        cwd=ROOT / "app",
    )
    code |= run_cmd(
        "chapter ui store ts",
        ["npx", "vite-node", "scripts/chapter-ui-store-test.ts"],
        cwd=ROOT / "app",
    )
    code |= run_cmd(
        "chapter marker colors ts",
        ["npx", "vite-node", "scripts/chapter-marker-colors-test.ts"],
        cwd=ROOT / "app",
    )
    code |= run_cmd(
        "note create ts",
        ["npx", "vite-node", "scripts/note-create-test.ts"],
        cwd=ROOT / "app",
    )
    code |= run_cmd(
        "jump combo connector ts",
        ["npx", "vite-node", "scripts/jump-combo-connector-test.ts"],
        cwd=ROOT / "app",
    )
    code |= run_cmd(
        "context menu store ts",
        ["npx", "vite-node", "scripts/context-menu-store-test.ts"],
        cwd=ROOT / "app",
    )
    code |= run_cmd(
        "clipboard store ts",
        ["npx", "vite-node", "scripts/clipboard-store-test.ts"],
        cwd=ROOT / "app",
    )
    code |= run_cmd(
        "music transport store ts",
        ["npx", "vite-node", "scripts/music-transport-store-test.ts"],
        cwd=ROOT / "app",
    )
    code |= run_cmd(
        "annotation store ts",
        ["npx", "vite-node", "scripts/annotation-store-test.ts"],
        cwd=ROOT / "app",
    )
    code |= run_cmd(
        "placement store ts",
        ["npx", "vite-node", "scripts/placement-store-test.ts"],
        cwd=ROOT / "app",
    )
    code |= run_cmd(
        "path draw store ts",
        ["npx", "vite-node", "scripts/path-draw-store-test.ts"],
        cwd=ROOT / "app",
    )
    code |= run_cmd(
        "selection store ts",
        ["npx", "vite-node", "scripts/selection-store-test.ts"],
        cwd=ROOT / "app",
    )
    code |= run_cmd(
        "event store ts",
        ["npx", "vite-node", "scripts/event-store-test.ts"],
        cwd=ROOT / "app",
    )
    code |= run_cmd(
        "program notes ts",
        ["npx", "vite-node", "scripts/program-notes-test.ts"],
        cwd=ROOT / "app",
    )
    code |= run_cmd(
        "studio session ts",
        ["npx", "vite-node", "scripts/studio-session-test.ts"],
        cwd=ROOT / "app",
    )
    code |= run_cmd(
        "document read ts",
        ["npx", "vite-node", "scripts/document-read-test.ts"],
        cwd=ROOT / "app",
    )
    code |= run_cmd(
        "sequence compile store ts",
        ["npx", "vite-node", "scripts/sequence-compile-store-test.ts"],
        cwd=ROOT / "app",
    )
    code |= run_cmd(
        "theme build",
        ["npm", "run", "theme:build"],
        cwd=ROOT / "app",
    )
    code |= run_cmd(
        "theme parity ts",
        ["npx", "vite-node", "scripts/theme-parity-test.ts"],
        cwd=ROOT / "app",
    )
    code |= run_cmd(
        "theme derivation ts",
        ["npx", "vite-node", "scripts/theme-derivation-test.ts"],
        cwd=ROOT / "app",
    )
    code |= run_cmd(
        "studio theme ts",
        ["npx", "vite-node", "scripts/studio-theme-test.ts"],
        cwd=ROOT / "app",
    )
    code |= run_cmd(
        "theme catalog ts",
        ["npx", "vite-node", "scripts/theme-catalog-test.ts"],
        cwd=ROOT / "app",
    )
    code |= run_cmd(
        "liquid glass ts",
        ["npx", "vite-node", "scripts/liquid-glass-test.ts"],
        cwd=ROOT / "app",
    )
    code |= run_cmd(
        "user theme ts",
        ["npx", "vite-node", "scripts/user-theme-test.ts"],
        cwd=ROOT / "app",
    )
    code |= run_cmd(
        "surface class ts",
        ["npx", "vite-node", "scripts/surface-class-test.ts"],
        cwd=ROOT / "app",
    )
    code |= run_cmd(
        "material snapshot ts",
        ["npx", "vite-node", "scripts/material-snapshot-test.ts"],
        cwd=ROOT / "app",
    )
    code |= run_cmd(
        "material token schema ts",
        ["npx", "vite-node", "scripts/material-token-schema-test.ts"],
        cwd=ROOT / "app",
    )
    code |= run_cmd(
        "material layers ts",
        ["npx", "vite-node", "scripts/material-layers-test.ts"],
        cwd=ROOT / "app",
    )
    code |= run_cmd(
        "material runtime position ts",
        ["npx", "vite-node", "scripts/material-runtime-position-test.ts"],
        cwd=ROOT / "app",
    )
    code |= run_cmd(
        "material header glint ts",
        ["npx", "vite-node", "scripts/material-header-glint-test.ts"],
        cwd=ROOT / "app",
    )
    code |= run_cmd(
        "material token guard ts",
        ["npx", "vite-node", "scripts/material-token-guard.ts"],
        cwd=ROOT / "app",
    )
    code |= run_cmd(
        "showcase presets ts",
        ["npx", "vite-node", "scripts/showcase-presets-test.ts"],
        cwd=ROOT / "app",
    )
    code |= run_cmd(
        "color literals guard ts",
        ["npx", "vite-node", "scripts/color-literals-guard.ts"],
        cwd=ROOT / "app",
    )
    code |= run_cmd(
        "font size literals guard ts",
        ["npx", "vite-node", "scripts/font-size-literals-guard.ts"],
        cwd=ROOT / "app",
    )
    code |= run_cmd(
        "annotation duration ts",
        ["npx", "vite-node", "scripts/annotation-duration-test.ts"],
        cwd=ROOT / "app",
    )
    code |= run_cmd(
        "placement glyph ts",
        ["npx", "vite-node", "scripts/placement-glyph-test.ts"],
        cwd=ROOT / "app",
    )
    code |= run_cmd(
        "choreo sequence ts",
        ["npx", "vite-node", "scripts/choreo-sequence-test.ts"],
        cwd=ROOT / "app",
    )
    code |= run_cmd(
        "expressions catalogue ts",
        ["npx", "vite-node", "scripts/expressions-catalogue-test.ts"],
        cwd=ROOT / "app",
    )
    code |= run_cmd(
        "expression groups ts",
        ["npx", "vite-node", "scripts/expression-groups-test.ts"],
        cwd=ROOT / "app",
    )
    code |= run_cmd(
        "format number ts",
        ["npx", "vite-node", "scripts/format-number-test.ts"],
        cwd=ROOT / "app",
    )
    code |= run_cmd(
        "design edit grammar ts",
        ["npx", "vite-node", "scripts/design-edit-grammar-test.ts"],
        cwd=ROOT / "app",
    )
    code |= run_cmd(
        "goe edit ts",
        ["npx", "vite-node", "scripts/goe-edit-test.ts"],
        cwd=ROOT / "app",
    )
    code |= run_cmd(
        "builder replace handoff ts",
        ["npx", "vite-node", "scripts/builder-replace-handoff-test.ts"],
        cwd=ROOT / "app",
    )
    code |= run_cmd(
        "ruleset resolver ts",
        ["npx", "vite-node", "scripts/ruleset-resolver-test.ts"],
        cwd=ROOT / "app",
    )
    code |= run_cmd(
        "requirements profile schema py",
        ["uv", "run", "python", "scripts/validate_requirements_profiles.py"],
    )
    code |= run_cmd(
        "compliance overlay schema py",
        ["uv", "run", "python", "scripts/validate_compliance_overlay_schema.py"],
    )
    code |= run_cmd(
        "compliance overlay py",
        ["uv", "run", "python", "scripts/compliance_overlay_test.py"],
    )
    code |= run_cmd(
        "profiles pack ts",
        ["npx", "vite-node", "scripts/profiles-pack-test.ts"],
        cwd=ROOT / "app",
    )
    code |= run_cmd(
        "novice profiles pack ts",
        ["npx", "vite-node", "scripts/novice-profiles-pack-test.ts"],
        cwd=ROOT / "app",
    )
    code |= run_cmd(
        "requirements profile schema ts",
        ["npx", "vite-node", "scripts/requirements-profile-schema-test.ts"],
        cwd=ROOT / "app",
    )
    code |= run_cmd(
        "compliance overlay schema ts",
        ["npx", "vite-node", "scripts/compliance-overlay-schema-test.ts"],
        cwd=ROOT / "app",
    )
    code |= run_cmd(
        "compliance overlay ts",
        ["npx", "vite-node", "scripts/compliance-overlay-test.ts"],
        cwd=ROOT / "app",
    )
    code |= run_cmd(
        "profile review ts",
        ["npx", "vite-node", "scripts/profile-review-test.ts"],
        cwd=ROOT / "app",
    )
    code |= run_cmd(
        "custom profiles ts",
        ["npx", "vite-node", "scripts/custom-profiles-test.ts"],
        cwd=ROOT / "app",
    )
    code |= run_cmd(
        "custom profile rules ts",
        ["npx", "vite-node", "scripts/custom-profile-rules-test.ts"],
        cwd=ROOT / "app",
    )
    code |= run_cmd(
        "custom profile migrate ts",
        ["npx", "vite-node", "scripts/custom-profile-migrate-test.ts"],
        cwd=ROOT / "app",
    )
    code |= run_cmd(
        "custom profile rules py",
        ["uv", "run", "python", "scripts/custom_profile_rules_test.py"],
    )
    code |= run_cmd(
        "package validate ts",
        ["npx", "vite-node", "scripts/package-validate-test.ts"],
        cwd=ROOT / "app",
    )
    code |= run_cmd(
        "program schema validate ts",
        ["npx", "vite-node", "scripts/program-schema-validate-test.ts"],
        cwd=ROOT / "app",
    )
    code |= run_cmd(
        "error boundary ts",
        ["npx", "vite-node", "scripts/error-boundary-test.ts"],
        cwd=ROOT / "app",
    )
    code |= run_cmd(
        "fsaa nudge ts",
        ["npx", "vite-node", "scripts/fsaa-nudge-test.ts"],
        cwd=ROOT / "app",
    )
    code |= run_cmd(
        "storage persist ts",
        ["npx", "vite-node", "scripts/storage-persist-test.ts"],
        cwd=ROOT / "app",
    )
    code |= run_cmd(
        "music audio resolve ts",
        ["npx", "vite-node", "scripts/music-audio-resolve-test.ts"],
        cwd=ROOT / "app",
    )
    code |= run_cmd(
        "music pack ts",
        ["npx", "vite-node", "scripts/music-pack-test.ts"],
        cwd=ROOT / "app",
    )
    code |= run_cmd(
        "music playback ts",
        ["npx", "vite-node", "scripts/music-playback-test.ts"],
        cwd=ROOT / "app",
    )
    code |= run_cmd(
        "beat map tier1 ts",
        ["npx", "vite-node", "scripts/beat-map-tier1-test.ts"],
        cwd=ROOT / "app",
    )
    code |= run_cmd(
        "skater trajectory ts",
        ["npx", "vite-node", "scripts/skater-trajectory-test.ts"],
        cwd=ROOT / "app",
    )
    code |= run_cmd(
        "skater marker ts",
        ["npx", "vite-node", "scripts/skater-marker-test.ts"],
        cwd=ROOT / "app",
    )
    code |= run_cmd(
        "skater marker motion ts",
        ["npx", "vite-node", "scripts/skater-marker-motion-test.ts"],
        cwd=ROOT / "app",
    )
    code |= run_cmd(
        "path time conflict ts",
        ["npx", "vite-node", "scripts/path-time-conflict-test.ts"],
        cwd=ROOT / "app",
    )
    code |= run_cmd(
        "optimizer turn-aware ts",
        ["npx", "vite-node", "scripts/optimizer-turn-aware-test.ts"],
        cwd=ROOT / "app",
    )
    code |= run_cmd("python ↔ typescript parity", ["uv", "run", "python", "scripts/parity_check.py"])
    code |= run_cmd(
        "app typecheck",
        ["npm", "run", "check"],
        cwd=ROOT / "app",
    )
    code |= run_cmd(
        "app production build",
        ["npm", "run", "build"],
        cwd=ROOT / "app",
    )

    if code:
        print("\n[ERROR]: CI gate failed")
    else:
        print("\n[SUCCESS]: CI gate passed")
    return min(code, 1)


if __name__ == "__main__":
    sys.exit(main())
