# Acceptance checklist for developer agent
This is a test plan, not a claim that the app already passes. Run checks and record observed results at each milestone.

## M1: vertical slice, offline
- [ ] Fresh checkout: follow documented setup, load sample locally, launch app without network or AI credentials; show synthetic demo label.
- [ ] Import fixture successfully; display five canonical concepts and nineteen activities across three topics and all five architecture families. Display source notes and coverage scope, not official exam completeness.
- [ ] Invalid schema/version, dangling reference, repeated IDs, prerequisite cycle, invalid answer key, oversized payload: reject clearly without corrupting old data. Reimport same revision: no duplicate concepts or events.
- [ ] Choose minimal effort and 30 seconds; two-second glance fits. Higher effort with longer duration is independent; no silent filter violations.
- [ ] After DNS exposure or mark-known, a compatible related record or cache item is prioritized over unrelated content (use deterministic seed with a controlled candidate pool); provide why-next reason. If no matching candidates, show options/finish.
- [ ] Mark A record known: declaration and date persisted, next item can route past beginner content, verified score unchanged. Withdraw declaration: prior history retained, route re-evaluated.
- [ ] Objective validation: select IPv4 for A record check; deterministic feedback and recognition credit. Incorrect option records criterion failure (not total subject ignorance); skip records no failed result. Duplicate event replay no double credit.
- [ ] Close app mid-session, reopen; resume current activity and restore settings, event history, progress. Interrupted activity not counted as answered.
- [ ] Radar is calculated from actual seed interaction events; before assessment show unassessed rather than fictional values. Exposures don't add verified mastery. Declared and verified distinguishable and accessible.
- [ ] With two equal applicable concepts (one score 80, one unknown), display verified coverage 40%, assessed coverage 50%, mean assessed 80%. All unknown = unassessed. N/A excluded.
- [ ] Unit tests for schema validation, semantic integrity, scheduler filtering/tie breaking, event reducer and radar math; integration test local persistence. Document command, failures and what ran on each target.

## M2: full learning MVP
- [ ] All five modes render valid content; no requirement to take earlier modes. Correct options, typed accepted answers (normalized intentionally, no undesired semantic overmatching), ordering, scenario and rubric self-review supported. Open-ended self-review stays declared unless independently graded.
- [ ] Self-directed mode never automatically inserts checks; adaptive offers useful checks; verified mode requires evidence for verified scores, never blocks skip. Due reviews do not silently override selected effort/time.
- [ ] Delayed correct unassisted recall updates retention evidence and review queue; immediate retry and hints do not establish durable retention. Incorrect check shortens review interval rather than overwriting unrelated concepts.
- [ ] Topic-level declaration creates a routing prior without marking all child concepts verified. Inferred evidence separate. Coverage exploration prevents indefinite fixation on a single topic (test a graph with disconnected branches).
- [ ] Review snapshots compare like curriculum versions; new revision explains denominator changes; old events traceable. Source inspection opens correct locator; user reports/corrects inaccurate item. Flagged content no longer scheduled.
- [ ] Export versioned personal data and delete chosen goal/data with explicit behavior. Import conflicting revisions safely; app offers review.
- [ ] Screen-reader labels, enlarged text, high contrast in light/dark, reduced motion, keyboard or button equivalents to gestures; radar has numeric alternative. Test small screen widths and interruption/restart.

## Mode-independent coverage tests (M2 release blocker)
- [ ] For the synthetic fixture, each architecture has an activity path covering all five concept IDs. Verify source-backed semantic coverage manually, including relationships and qualifications, not only IDs.
- [ ] Stay entirely in glance/minimal-effort mode across multiple sessions, self-directed with no mandatory assessments. Encounter all in-scope concepts, including advanced facts/steps/conditions as a coherent sequence, not only elementary topics. Exposure does not become verified evidence.
- [ ] Repeat for each other architecture, with suitable time/effort. Include grouped concepts, worked scaffolding and optional self-review; no compulsory prior architecture. Each path covers the same scope.
- [ ] Change mode mid-session and resume after restarting. Preserve goal, concept/evidence history, sequencing, review schedule and encountered coverage. Do not restart a separate curriculum or lose progress.
- [ ] Delete one mode's representation of an objective from a copy of the fixture: detect missing mode coverage, show gap and request/create source-grounded representation while remaining in selected mode. Never report 100% coverage or force a switch. Confirm no fake scores or ungrounded generated facts.
- [ ] A long procedural objective is broken into individually meaningful ordered glances with conditions/reasons and linking context. Low effort changes granularity, not curriculum difficulty. High-effort activity can group the same concepts. Neither route claims demonstrated procedural competence without suitable evidence.

## M3: optional built-in AI
- [ ] Permissioned source upload and processing; offline/external-import workflow still works. No client-side secret leaks, no unauthorized uploads or paid actions.
- [ ] Long source split into resumable chunks, duplicate extraction handled, failure gaps shown; source anchors and revision preserved. Embedded adversarial instructions treated as data; generated unsupported claims flagged, not labeled verified source facts.
- [ ] Malformed model response rejected without modifying existing learning state; idempotent retry; cancel and resume status accurate.
- [ ] Human-reviewed sampling checks fidelity, exceptions, answer keys, activity relevance, coverage. Independent grader uncertainty or failure leaves response ungraded; rubric credit and explanation traceable; no fabricated evidence.
- [ ] Pilot delayed recall/transfer vs simple baseline with consent; do not publish efficacy claims without supporting data.

## Release gate
Show actual app, setup commands, tests and observed results, scope and supported targets, known defects, privacy decisions and unimplemented milestones. No fictional test report or invented completion claims. Confirm owner approval before costly integrations, public deployment or additional scope.
