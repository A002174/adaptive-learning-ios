# M1 technical decisions

1. **Expo + React Native + TypeScript**: iPhone-first, reversible, and compatible with Expo Go for owner review.
2. **SQLite-only persistence**: M1 is offline and intentionally has no login, cloud sync, API key, or paid dependency.
3. **Portable JSON package as canonical curriculum**: learner evidence remains separate from source content.
4. **Manual semantic validation alongside the supplied schema**: validates references, unique IDs, answer keys, prerequisite cycles, and reports per-architecture coverage gaps.
5. **Evidence model**: exposure, self-report, and demonstrated evidence are distinct. Only demonstrated objective checks affect verified radar coverage.
6. **No AI generation in M1**: AI ingestion is explicitly deferred. It must preserve source locators, relationships, and complete coverage at every granularity when introduced.
