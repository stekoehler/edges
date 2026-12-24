#!/usr/bin/env python3
"""CI gate: modularity checks + engine smoke tests."""

from __future__ import annotations

import os
import re
import shutil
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


def run_cmd(
    label: str,
    cmd: list[str],
    cwd: Path | None = None,
    env_extra: dict[str, str] | None = None,
) -> int:
    print(f"\n[CI]: {label}")
    env = {**os.environ, **env_extra} if env_extra else None
    result = subprocess.run(cmd, cwd=cwd or ROOT, env=env)
    if result.returncode != 0:
        print(f"[ERROR]: {label} failed (exit {result.returncode})")
    else:
        print(f"[OK]: {label}")
    return result.returncode


def run_desktop_checks() -> int:
    """Desktop shell checks — skipped, not failed, when the Rust toolchain is absent.

    Only 0.17% of the app is desktop-specific, so parity is nearly free. What is *not* free is
    noticing when the desktop build breaks: the steps above build the web flavour only, so a
    change could break the Tauri build and nobody would find out until they built it by hand.

    Skipping when cargo is missing is deliberate. A fresh clone, a web-only contributor, or CI
    that never touches desktop should not be blocked on installing Rust to run the gate. On a
    machine that has it, breakage surfaces the same day.
    """
    desktop = ROOT / "desktop"
    if not (desktop / "src-tauri" / "Cargo.toml").is_file():
        print("\n[CI]: desktop shell — skipped (no desktop/ project)")
        return 0

    # rustup installs to ~/.cargo/bin and only edits interactive shell profiles, so PATH lookup
    # alone reports "not installed" on a machine that has it — and the gate would then print a
    # green skip forever. A skip that hides breakage is worse than no check at all.
    cargo_path = shutil.which("cargo")
    if cargo_path is None:
        fallback = Path.home() / ".cargo" / "bin" / "cargo"
        cargo_path = str(fallback) if fallback.is_file() else None
    if cargo_path is None:
        print("\n[CI]: desktop shell — skipped (no Rust toolchain; see docs/PLAN.md §10)")
        return 0
    cargo = cargo_path

    # The frontend flavour is plain Vite and builds anywhere, so it always runs — and it is the
    # half that catches most breakage, since nearly all desktop-specific code is TypeScript.
    code = run_cmd(
        "desktop frontend flavour",
        ["npm", "run", "build"],
        cwd=ROOT / "app",
        env_extra={"EDGES_TARGET": "desktop"},
    )

    # The Rust half only runs where the app is actually built. Tauri links against the host's
    # native webview: on Linux that is webkit2gtk, and glib-sys/gio-sys/gobject-sys fail their
    # build scripts without the GTK dev packages. GitHub's ubuntu runner ships cargo but not
    # those, so the cargo check above passes and the build then dies on a platform EDGES does not
    # ship to at all (the bundle is macOS-only: app + dmg, minimumSystemVersion 10.15).
    #
    # Installing GTK on the runner would buy nothing but minutes. Skipping is honest here in a way
    # a silent skip would not be — it is narrow (this step, this platform) and it is loud.
    if sys.platform != "darwin":
        print(
            f"\n[CI]: desktop rust tests — skipped on {sys.platform} "
            "(Tauri needs the host webview's dev libraries; the desktop app is macOS-only). "
            "They run on macOS, which is where the bundle is built."
        )
        return code

    code |= run_cmd("desktop rust tests", [cargo, "test", "--lib"], cwd=desktop / "src-tauri")
    return code


def run_ts_script_tests() -> int:
    """Run every app/scripts/*-test.ts via vite-node.

    Auto-discovered, not hand-registered: a new *-test.ts file is picked up with no
    edit here. Legacy style — each script asserts by throwing. Vitest specs
    (*.spec.ts) are a separate runner; see run_cmd("vitest", ...) below.
    """
    app = ROOT / "app"
    tests = sorted(app.glob("scripts/*-test.ts"))
    if not tests:
        print("[ERROR]: no *-test.ts scripts discovered — glob is wrong")
        return 1
    print(f"\n[CI]: typescript script tests ({len(tests)} discovered)")
    # Node has no working localStorage under vite-node (absent, or a stub missing methods,
    # depending on version) — preload a real one (happy-dom-backed) so localStorage-backed
    # persistence modules (preferences/*, athletePrefs.ts, etc.) actually round-trip in tests
    # instead of silently no-op'ing behind their own try/catch (see testSupport/localStoragePolyfill.mjs).
    # Same story for indexedDB, which Node has no built-in for at all — recoveryCache.ts's
    # workspace/version/audio storage layer needs it (see testSupport/idbPolyfill.mjs).
    local_storage_polyfill = app / "scripts" / "testSupport" / "localStoragePolyfill.mjs"
    idb_polyfill = app / "scripts" / "testSupport" / "idbPolyfill.mjs"
    imports = f"--import={local_storage_polyfill.as_posix()} --import={idb_polyfill.as_posix()}"
    env = {
        **os.environ,
        "NODE_OPTIONS": f"{imports} {os.environ.get('NODE_OPTIONS', '')}".strip(),
    }
    code = 0
    failed: list[str] = []
    for path in tests:
        rel = path.relative_to(app).as_posix()
        result = subprocess.run(["npx", "vite-node", rel], cwd=app, env=env)
        if result.returncode != 0:
            failed.append(rel)
            code = 1
    if failed:
        print(f"[ERROR]: {len(failed)}/{len(tests)} ts script tests failed:")
        for rel in failed:
            print(f"[ERROR]:   {rel}")
    else:
        print(f"[OK]: typescript script tests ({len(tests)} passed)")
    return code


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
    code |= run_cmd("path preserve", ["uv", "run", "python", "scripts/path_preserve_test.py"])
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
        "program score",
        ["uv", "run", "python", "scripts/program_score_test.py"],
    )
    code |= run_cmd(
        "jump credits",
        ["uv", "run", "python", "scripts/jump_credits_test.py"],
    )
    code |= run_cmd(
        "variety bonus",
        ["uv", "run", "python", "scripts/variety_bonus_test.py"],
    )
    code |= run_cmd(
        "isu singles rules",
        ["uv", "run", "python", "scripts/compliance_isu_rules_test.py"],
    )
    code |= run_cmd(
        "jump combo",
        ["uv", "run", "python", "scripts/compliance_jump_combo_test.py"],
    )
    code |= run_cmd(
        "stsq requirements",
        ["uv", "run", "python", "scripts/compliance_stsq_requirements_test.py"],
    )
    code |= run_cmd(
        "age eligibility",
        ["uv", "run", "python", "scripts/compliance_age_eligibility_test.py"],
    )
    code |= run_cmd(
        "jump layout",
        ["uv", "run", "python", "scripts/compliance_jump_layout_test.py"],
    )
    code |= run_cmd(
        "jump repeat caps",
        ["uv", "run", "python", "scripts/compliance_jump_repeat_caps_test.py"],
    )
    code |= run_cmd(
        "achievement bonus",
        ["uv", "run", "python", "scripts/achievement_bonus_test.py"],
    )
    code |= run_cmd(
        "theme build",
        ["npm", "run", "theme:build"],
        cwd=ROOT / "app",
    )
    code |= run_cmd(
        "material token guard ts",
        ["npx", "vite-node", "scripts/material-token-guard.ts"],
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
        "height literals guard ts",
        ["npx", "vite-node", "scripts/height-literals-guard.ts"],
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
        "expressions catalogue schema py",
        ["uv", "run", "python", "scripts/validate_expressions_schema.py"],
    )
    code |= run_cmd(
        "compliance overlay py",
        ["uv", "run", "python", "scripts/compliance_overlay_test.py"],
    )
    code |= run_cmd(
        "custom profile rules py",
        ["uv", "run", "python", "scripts/custom_profile_rules_test.py"],
    )
    code |= run_ts_script_tests()
    code |= run_cmd(
        "vitest specs",
        ["npx", "vitest", "run"],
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

    code |= run_desktop_checks()

    if code:
        print("\n[ERROR]: CI gate failed")
    else:
        print("\n[SUCCESS]: CI gate passed")
    return min(code, 1)


if __name__ == "__main__":
    sys.exit(main())
