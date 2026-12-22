# ATLAS — Adaptive Learning (M1)

An iPhone-first, offline adaptive-learning vertical slice. This project is separate from the SOC app.

## M1 scope

- Imports the supplied synthetic networking package locally.
- Preserves canonical concepts, sources, relationships, activities, and coverage metadata.
- Supports five learning architectures: Acquisition, Comprehension, Consolidation, Application, and Creation.
- Keeps time and effort controls independent.
- Records exposure, self-reported confidence, and demonstrated evidence separately.
- Persists package and learner state in local SQLite.
- Shows coverage gaps per architecture and an evidence-only radar.

The core invariant is enforced in the coverage matrix: a mode is not complete if any applicable concept is missing. Selecting a glance changes presentation and sequence; it does not reduce curriculum scope.

## Run on iPhone

1. Install **Expo Go** from the App Store.
2. On this Mac: `npm start`
3. Scan the QR code from Expo Go while both devices are on the same trusted Wi-Fi network.

No account, cloud sync, API key, or paid service is used in M1.

## Verify

```bash
npm run typecheck
npm test
npx expo export --platform ios --output-dir /tmp/adaptive-learning-ios-export
```

## Deliberately deferred after M1 owner review

- File picker and general package-import UI.
- Real user learning material import and source-fidelity review.
- AI-assisted package generation (must be permissioned and preserve source coverage).
- Retention scheduling, cross-device sync, accounts, and paid services.
- M2 richer activity formats and final visual design pass.
