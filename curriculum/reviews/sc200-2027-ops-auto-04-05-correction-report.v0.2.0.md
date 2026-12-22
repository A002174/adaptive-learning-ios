# Correction report — OPS-AUTO-04 and OPS-AUTO-05

**Course revision:** 0.9.0  
**Status:** reopened; both objectives are source-semantic **partial**.

## Corrections

- `OPS-AUTO-04` now uses [Manage endpoint security policies in Defender for Endpoint](https://learn.microsoft.com/en-us/defender-endpoint/endpoint-security-policies-configure). It covers the Intune/Defender security-settings-management boundary, all-device policy-inventory access, platform/template selection, wizard sequence, assignment-object constraints, and a documented device-control limitation.
- `OPS-AUTO-05` now uses [Custom data collection](https://learn.microsoft.com/en-us/defender-endpoint/custom-data-collection) and [Create and manage custom data collection rules](https://learn.microsoft.com/en-us/defender-endpoint/create-custom-data-collection-rules). It distinguishes recurring custom event collection to Sentinel from one-time file acquisition; it covers workspace/dynamic-tag prerequisites, rule creation, scope, rate limits, deployment timing, and advanced-hunting verification.
- The current AIR wording now states that, since September 1, 2026, AIR is no longer a separate/manual investigation experience in Defender; current response behavior is handled through the default protection stack and current device-group/Action Center workflows.

## Promotion boundary

Neither objective is promoted. Remaining review includes full policy-template/platform coverage and all custom event-table/schema/version constraints. The fact-level source, objective-relevance, and five-architecture instructional-equivalence metadata is now required by dossier validation for current and future objectives.
