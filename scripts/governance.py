"""Governance gate — consent status and personalized-feature refusal (Python mirror)."""

from __future__ import annotations

from typing import Any


class ConsentRequiredError(RuntimeError):
  def __init__(self, feature: str, athlete_label: str) -> None:
    super().__init__(f"Consent required for {athlete_label}")
    self.feature = feature
    self.athlete_label = athlete_label


FEATURE_CLASS: dict[str, str] = {
  "PROGRAM_SCORE": "construction",
  "COMPLIANCE": "construction",
  "PATH_PHYSICS": "construction",
  "ICE_COVERAGE": "construction",
  "ROSTER_GREYOUT": "construction",
  "PCS_BASELINE": "construction",
  "ATHLETE_IDENTITY": "personalized",
  "ROSTER_REPERTOIRE": "personalized",
  "ROSTER_SUCCESS_RATES": "personalized",
  "OPTIMIZER": "personalized",
  "TRAJECTORY": "personalized",
  "STRETCH_FLOORS": "personalized",
}


def consent_status(athlete: dict[str, Any] | None) -> str:
  if not athlete:
    return "none"
  provenance = athlete.get("provenance") or {}
  consent = provenance.get("consent") or {}
  return consent.get("status") or "none"


def has_personalization_consent(athlete: dict[str, Any] | None) -> bool:
  return consent_status(athlete) == "granted"


def check_feature_gate(feature: str, athlete: dict[str, Any] | None) -> dict[str, Any]:
  if FEATURE_CLASS.get(feature) == "construction":
    return {"allowed": True}
  if not has_personalization_consent(athlete):
    label = (athlete or {}).get("label") or "athlete"
    return {
      "allowed": False,
      "feature": feature,
      "reason": f"Consent required for {label}",
    }
  return {"allowed": True}


def require_personalization(feature: str, athlete: dict[str, Any] | None) -> None:
  result = check_feature_gate(feature, athlete)
  if not result["allowed"]:
    label = (athlete or {}).get("label") or "athlete"
    raise ConsentRequiredError(feature, label)


def validate_athlete_consent(athlete: dict[str, Any]) -> list[str]:
  errors: list[str] = []
  provenance = athlete.get("provenance") or {}
  consent = provenance.get("consent")
  if not consent:
    return errors
  status = consent.get("status")
  if status not in ("granted", "none", None):
    errors.append(f"invalid consent.status: {status!r}")
  if status == "granted" and not consent.get("attestation"):
    errors.append("consent.status granted requires attestation")
  if consent.get("attestation") and status != "granted":
    errors.append("consent.attestation present but status is not granted")
  return errors
