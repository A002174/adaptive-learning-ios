import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import seedJson from '../fixtures/networking-demo.json';
import { activityFingerprint, chooseNext, coverageMatrix, dueReviewActivityIds, freshState, isRetainedAttempt, personalRouteProgress, radar, recordEvent, reviewStatusForActivity, upgradeLearnerHistory } from '../src/domain/engine';
import { evaluateObjective } from '../src/domain/assessment';
import { LearningPackage } from '../src/domain/types';
import { validatePackage } from '../src/domain/validation';

const pkg = seedJson as unknown as LearningPackage;
const requiredArchitectures = ['acquisition', 'comprehension', 'consolidation', 'application', 'creation'];

assert.equal(validatePackage(pkg).valid, true, 'seed package must pass semantic validation');
assert.deepEqual([...new Set(pkg.activities.map((activity) => activity.architecture))].sort(), requiredArchitectures.sort(), 'seed must provide all five architectures');
assert.ok(coverageMatrix(pkg).every((row) => row.missing.length === 0), 'every architecture must carry the complete in-scope concept set');

const invalid = structuredClone(pkg);
invalid.activities[0].conceptIds = ['missing-concept'];
assert.equal(validatePackage(invalid).valid, false, 'dangling concept references must reject import');

const invalidActivitySource = structuredClone(pkg);
invalidActivitySource.activities[0].sourceRefs = [{ sourceId: 'missing-source', locator: 'unavailable' }];
assert.equal(validatePackage(invalidActivitySource).valid, false, 'dangling activity source references must reject import');

const invalidRenderer = structuredClone(pkg);
(invalidRenderer.activities[0] as unknown as { format: string }).format = 'invented_renderer';
assert.equal(validatePackage(invalidRenderer).valid, false, 'unknown renderer aliases must fail the strict portable schema');

const missingRelationships = structuredClone(pkg);
delete (missingRelationships as Partial<LearningPackage>).relationships;
assert.equal(validatePackage(missingRelationships).valid, false, 'missing relationships must reject cleanly instead of throwing');

const emptyModes = structuredClone(pkg);
emptyModes.concepts[0].applicableModes = [];
assert.equal(validatePackage(emptyModes).valid, false, 'empty applicable modes must reject schema validation');

const emptySourceRefs = structuredClone(pkg);
emptySourceRefs.activities[0].sourceRefs = [];
assert.equal(validatePackage(emptySourceRefs).valid, false, 'activities without source references must reject schema validation');

const cyclic = structuredClone(pkg);
cyclic.relationships.push({ from: 'a', to: 'dns', kind: 'prerequisite', strength: 1, explanation: 'Intentional test cycle' });
assert.equal(validatePackage(cyclic).valid, false, 'prerequisite cycles must reject import');

let state = freshState();
state.settings.seconds = 30;
state.settings.effort = 1;
state.settings.architecture = 'acquisition';
const first = chooseNext(pkg, state);
assert.equal(first.activityId, 'g-ip', 'minimal session must choose a two-second glance');

const glance = pkg.activities.find((activity) => activity.id === first.activityId)!;
const declared = { id: 'declaration-1', activityId: glance.id, conceptIds: glance.conceptIds, type: 'declared' as const, declaredLevel: 5, timestamp: new Date().toISOString() };
state = recordEvent(state, declared);
assert.equal(state.declarations.ip, 5, 'self-report must be stored');
assert.equal(radar(pkg, state).find((row) => row.architecture === 'acquisition')?.verifiedCoverage, 0, 'self-report must not increase verified coverage');

const demonstrated = { id: 'demonstrated-1', activityId: 'q-recognize-a', conceptIds: ['a'], type: 'demonstrated' as const, credit: 1, dimension: 'recognition' as const, timestamp: new Date().toISOString() };
state = recordEvent(state, demonstrated);
state = recordEvent(state, demonstrated);
assert.equal(state.events.filter((event) => event.id === demonstrated.id).length, 1, 'duplicate event must be idempotent');
const acquisition = radar(pkg, state).find((row) => row.architecture === 'acquisition')!;
assert.equal(acquisition.assessedCount, 1, 'objective assessment marks exactly one concept assessed');
assert.equal(acquisition.verifiedCoverage, 20, 'one of five equally weighted concepts earns 20% lower-bound coverage');
const delayedState = recordEvent(freshState(), { id: 'prior-correct', activityId: 'q-recognize-a', conceptIds: ['a'], architecture: 'acquisition', type: 'demonstrated', credit: 1, dimension: 'recognition', timestamp: '2026-12-20T00:00:00.000Z' });
assert.equal(isRetainedAttempt(delayedState, 'q-recognize-a', new Date('2026-12-22T00:00:01.000Z')), true, 'a correct objective reattempt after one day is retained evidence');
assert.equal(isRetainedAttempt(delayedState, 'q-recognize-a', new Date('2026-12-20T12:00:00.000Z')), false, 'same-day repetitions cannot be retained evidence');
assert.ok(dueReviewActivityIds(pkg, delayedState, new Date('2026-12-22T00:00:01.000Z')).has('q-recognize-a'), 'a verified check becomes due after its first spaced-review interval');
const failedDueReview = recordEvent(delayedState, { id: 'failed-due-review', activityId: 'q-recognize-a', conceptIds: ['a'], architecture: 'acquisition', type: 'demonstrated', credit: 0, dimension: 'recognition', timestamp: '2026-12-22T00:00:02.000Z' });
assert.equal(reviewStatusForActivity(failedDueReview, 'q-recognize-a', new Date('2026-12-22T00:01:00.000Z')), 'cooldown', 'a failed review must not immediately loop back as due');
assert.equal(isRetainedAttempt(failedDueReview, 'q-recognize-a', new Date('2026-12-22T00:01:00.000Z')), false, 'a failed review cannot create premature retained credit');
const skippedDueReview = recordEvent(delayedState, { id: 'skipped-due-review', activityId: 'q-recognize-a', conceptIds: ['a'], architecture: 'acquisition', type: 'skipped', timestamp: '2026-12-22T00:00:02.000Z' });
assert.equal(reviewStatusForActivity(skippedDueReview, 'q-recognize-a', new Date('2026-12-22T00:01:00.000Z')), 'cooldown', 'a skipped review must not immediately loop back as due');
const outOfOrderReview = recordEvent(recordEvent(freshState(), { id: 'later-failure-imported-first', activityId: 'q-recognize-a', conceptIds: ['a'], architecture: 'acquisition', type: 'demonstrated', credit: 0, dimension: 'recognition', timestamp: '2026-12-22T00:00:02.000Z' }), { id: 'earlier-success-imported-second', activityId: 'q-recognize-a', conceptIds: ['a'], architecture: 'acquisition', type: 'demonstrated', credit: 1, dimension: 'recognition', timestamp: '2026-12-20T00:00:00.000Z' });
assert.equal(reviewStatusForActivity(outOfOrderReview, 'q-recognize-a', new Date('2026-12-22T00:01:00.000Z')), 'cooldown', 'review eligibility must use chronological event order after offline/imported history merges');

const batchDirectory = path.join(process.cwd(), 'curriculum', 'batches');
const batchFiles = fs.readdirSync(batchDirectory).filter((file) => file.endsWith('.json'));
const dossierDirectory = path.join(process.cwd(), 'curriculum', 'reviews');
const latestDossiers = new Map<string, { status: string; explicitGaps: string[] }>();
for (const file of fs.readdirSync(dossierDirectory).filter((name) => /atomic-fact-dossier.*\.json$/.test(name)).sort()) {
  const dossier = JSON.parse(fs.readFileSync(path.join(dossierDirectory, file), 'utf8')) as { objectiveId: string; status: string; explicitGaps: string[] };
  latestDossiers.set(dossier.objectiveId, dossier);
}
const completedDossierObjectives = new Set([...latestDossiers.entries()].filter(([, dossier]) => dossier.status === 'source_semantic_review_complete' && dossier.explicitGaps.length === 0).map(([objectiveId]) => objectiveId));
assert.ok(batchFiles.length >= 4, 'SC-200 intake must retain every generated batch');
for (const file of batchFiles) {
  const batch = JSON.parse(fs.readFileSync(path.join(batchDirectory, file), 'utf8')) as LearningPackage;
  const report = validatePackage(batch);
  assert.equal(report.valid, true, file + ' must satisfy package semantic validation: ' + report.errors.join('; '));
  assert.ok(coverageMatrix(batch).every((row) => row.missing.length === 0), file + ' must cover every in-scope concept in every architecture');
  assert.ok(batch.concepts.every((concept) => concept.sourceRefs.length > 0), file + ' concepts need source locators');
  assert.ok(batch.activities.every((activity) => activity.sourceRefs.length > 0), file + ' activities need source locators');
  assert.ok(batch.coverage.every((item) => item.status === 'partial' || (item.status === 'mapped' && completedDossierObjectives.has(item.id))), file + ' may promote only an objective with a complete source-semantic dossier');
  for (const concept of batch.concepts) {
    const glanceCount = batch.activities.filter((activity) => activity.architecture === 'acquisition' && activity.conceptIds.includes(concept.id)).length;
    assert.ok(glanceCount >= 1, file + ' must retain at least one source-grounded Glance entry for ' + concept.id);
  }
}

const mobileCoursePath = path.join(process.cwd(), 'curriculum', 'packages', 'sc200-2027-mobile-course.v0.1.0.json');
assert.ok(fs.existsSync(mobileCoursePath), 'mobile SC-200 course package must be generated');
const mobileCourse = JSON.parse(fs.readFileSync(mobileCoursePath, 'utf8')) as LearningPackage;
const mobileReport = validatePackage(mobileCourse);
assert.equal(mobileReport.valid, true, 'mobile SC-200 course package must satisfy package validation: ' + mobileReport.errors.join('; '));
assert.ok(coverageMatrix(mobileCourse).every((row) => row.missing.length === 0), 'each single learning architecture must cover the full in-app SC-200 concept set');
assert.equal(mobileCourse.coverage.filter((item) => item.status === 'mapped').length, completedDossierObjectives.size, 'only independently reviewed objective dossiers may be promoted separately from structural coverage');
assert.ok([...completedDossierObjectives].every((objectiveId) => mobileCourse.coverage.find((item) => item.id === objectiveId)?.status === 'mapped'), 'each completed dossier must expose source-semantic completion');
assert.ok(mobileCourse.coverage.filter((item) => !completedDossierObjectives.has(item.id)).every((item) => item.status === 'partial'), 'unreviewed objectives must remain partial rather than inherit a completion claim');
assert.ok(mobileCourse.activities.some((activity) => activity.assessment?.method === 'objective'), 'SC-200 course must include deterministic optional objective checks');
for (const id of ['check-application-connector-acceptance', 'check-application-rule-window', 'check-application-automation-boundary', 'check-application-kql-order', 'check-application-xdr-scope']) {
  assert.equal(mobileCourse.activities.find((activity) => activity.id === id)?.assessment?.method, 'objective', `${id} must remain a deterministic source-grounded scenario assessment`);
}
const objectiveCheck = mobileCourse.activities.find((activity) => activity.assessment?.method === 'objective')!;
const knownCorrectAnswer = objectiveCheck.assessment!.correctOptionIds[0] || objectiveCheck.assessment!.acceptedAnswers[0];
const correctObjective = evaluateObjective(objectiveCheck, knownCorrectAnswer);
const incorrectObjective = evaluateObjective(objectiveCheck, 'not-an-answer');
assert.equal(correctObjective.correct, true, 'a correct SC-200 objective response must be scored deterministically');
assert.equal(incorrectObjective.correct, false, 'an incorrect SC-200 objective response must not receive verified credit');
assert.ok(correctObjective.expected.length > 0, 'objective feedback must expose the expected answer after a response');
const optionBasedChecks = mobileCourse.activities.filter((activity) => activity.assessment?.method === 'objective' && activity.options.length > 0);
const alwaysFirstScore = optionBasedChecks.filter((activity) => evaluateObjective(activity, activity.options[0].id).correct).length;
assert.ok(alwaysFirstScore < optionBasedChecks.length, 'always selecting the first answer must not yield perfect verified mastery');
assert.equal(mobileCourse.activities.filter((activity) => activity.architecture === 'creation' && activity.assessment?.method === 'objective').length, 0, 'creation mastery must not be awarded by a recognition check');
assert.ok(mobileCourse.activities.filter((activity) => activity.architecture === 'application' && activity.assessment?.method === 'objective').every((activity) => activity.format === 'scenario_choice'), 'application evidence must use scenario-based checks');
const shippedGlances = mobileCourse.activities.filter((activity) => activity.architecture === 'acquisition' && activity.format === 'glance');
assert.ok(shippedGlances.filter((activity) => activity.estimatedSeconds <= 2).length >= Math.floor(shippedGlances.length * 0.45), 'a substantial share of Glance units must be genuinely short; complex clauses may remain intact rather than become fragments');
assert.ok(new Set(shippedGlances.map((activity) => activity.content.join('\n'))).size >= shippedGlances.length - 2, 'shipped Glance payloads must not be duplicate-only coverage');
const deviceProcessConcept = mobileCourse.concepts.find((concept) => concept.id === 'xdr-deviceprocessevents-time-scope')!;
assert.match(deviceProcessConcept.statement, /Timestamp > ago\(7d\)/, 'DeviceProcessEvents must use the Advanced Hunting Timestamp column');
assert.doesNotMatch(deviceProcessConcept.statement, /TimeGenerated/, 'DeviceProcessEvents must not claim Log Analytics TimeGenerated semantics');
const summarizeCheck = mobileCourse.activities.find((activity) => activity.id === 'check-application-kql-order')!;
assert.match(summarizeCheck.options.find((option) => option.id === 'filter-group-project')!.text, /summarize\s+FailureCount=count\(\)\s+by\s+AccountUpn,\s*Country/, 'KQL summarize teaching must use valid comma-separated grouping keys');
for (const architecture of requiredArchitectures as LearningPackage['activities'][number]['architecture'][]) {
  const singleModeState = freshState();
  singleModeState.settings = { ...singleModeState.settings, architecture, seconds: 900, effort: 5 };
  const selection = chooseNext(mobileCourse, singleModeState);
  const selected = mobileCourse.activities.find((activity) => activity.id === selection.activityId);
  assert.ok(selected, `${architecture} must provide a launchable activity in the consolidated mobile course`);
  assert.equal(selected?.architecture, architecture, `${architecture} must remain in the learner's selected architecture`);
}

// Regression for QA-02: finish a route, switch modes, and ensure newly
// selected route units are scheduled rather than globally starved by exposure.
let acquisitionState = freshState();
acquisitionState.settings = { ...acquisitionState.settings, architecture: 'acquisition', seconds: 30, effort: 1 };
const acquisitionIds = new Set(mobileCourse.activities.filter((activity) => activity.architecture === 'acquisition').map((activity) => activity.id));
for (let step = 0; step < acquisitionIds.size; step += 1) {
  const selection = chooseNext(mobileCourse, acquisitionState);
  assert.ok(selection.activityId, 'an acquisition route unit must remain selectable until it is encountered');
  const selected = mobileCourse.activities.find((activity) => activity.id === selection.activityId)!;
  acquisitionState = recordEvent(acquisitionState, { id: `acquisition-${step}`, activityId: selected.id, conceptIds: selected.conceptIds, architecture: selected.architecture, type: 'exposure', timestamp: new Date().toISOString() });
}
const seenAcquisition = new Set(acquisitionState.events.filter((event) => event.architecture === 'acquisition').map((event) => event.activityId));
assert.equal(seenAcquisition.size, acquisitionIds.size, 'every acquisition activity must eventually be scheduled, even with a short time preference');
acquisitionState.settings = { ...acquisitionState.settings, architecture: 'comprehension', seconds: 30, effort: 1 };
const comprehensionIds = new Set(mobileCourse.activities.filter((activity) => activity.architecture === 'comprehension').map((activity) => activity.id));
for (let step = 0; step < comprehensionIds.size; step += 1) {
  const selection = chooseNext(mobileCourse, acquisitionState);
  assert.ok(selection.activityId, 'switching architecture must expose a new comprehension unit rather than cycle old activity IDs');
  const selected = mobileCourse.activities.find((activity) => activity.id === selection.activityId)!;
  acquisitionState = recordEvent(acquisitionState, { id: `comprehension-${step}`, activityId: selected.id, conceptIds: selected.conceptIds, architecture: selected.architecture, type: 'exposure', timestamp: new Date().toISOString() });
}
const seenComprehension = new Set(acquisitionState.events.filter((event) => event.architecture === 'comprehension').map((event) => event.activityId));
assert.equal(seenComprehension.size, comprehensionIds.size, 'all comprehension units must be reachable after completing acquisition');

const selfDirectedState = freshState();
selfDirectedState.settings = { ...selfDirectedState.settings, architecture: 'application', seconds: 900, effort: 5, validation: 'self_directed' };
const selfDirectedSelection = chooseNext(mobileCourse, selfDirectedState);
assert.notEqual(mobileCourse.activities.find((activity) => activity.id === selfDirectedSelection.activityId)?.assessment?.method, 'objective', 'self-directed mode must not force an objective check');
for (const architecture of requiredArchitectures as LearningPackage['activities'][number]['architecture'][]) {
  let routeState = freshState();
  routeState.settings = { ...routeState.settings, architecture, seconds: 30, effort: 1, validation: 'self_directed' };
  const encountered = new Set<string>();
  for (let step = 0; step < mobileCourse.concepts.length * 3; step += 1) {
    const selection = chooseNext(mobileCourse, routeState);
    if (!selection.activityId) break;
    const selected = mobileCourse.activities.find((item) => item.id === selection.activityId)!;
    routeState = recordEvent(routeState, { id: `self-${architecture}-${step}`, activityId: selected.id, conceptIds: selected.conceptIds, architecture, type: 'exposure', timestamp: new Date().toISOString() });
    selected.conceptIds.forEach((id) => encountered.add(id));
    if (encountered.size === mobileCourse.concepts.filter((concept) => concept.applicableModes.includes(architecture)).length) break;
  }
  assert.equal(encountered.size, mobileCourse.concepts.filter((concept) => concept.applicableModes.includes(architecture)).length, `${architecture} self-directed route must reach every applicable concept without objective checks`);
}
const consolidationQuick = mobileCourse.activities.filter((activity) => activity.architecture === 'consolidation' && activity.estimatedSeconds <= 30 && activity.effort === 1);
assert.ok(consolidationQuick.length >= mobileCourse.concepts.length, 'every concept needs a low-effort consolidation alternative');
const upgradeBase = structuredClone(pkg);
upgradeBase.revision = '1.0.0';
const upgraded = structuredClone(pkg);
upgraded.revision = '1.1.0';
const upgradedQuestion = upgraded.activities.find((activity) => activity.id === 'q-recognize-a')!;
const oldFingerprint = activityFingerprint(upgradedQuestion);
upgradedQuestion.prompt = 'Materially changed prompt for upgrade regression';
const oldHistory = recordEvent(freshState(), { id: 'historical-correct', activityId: upgradedQuestion.id, conceptIds: upgradedQuestion.conceptIds, architecture: upgradedQuestion.architecture, type: 'demonstrated', credit: 1, dimension: 'recognition', activityFingerprint: oldFingerprint, timestamp: '2026-12-20T00:00:00.000Z' });
const upgradedHistory = upgradeLearnerHistory(upgradeBase, upgraded, oldHistory);
assert.equal(upgradedHistory.events.length, 1, 'course upgrades preserve historical events');
assert.equal(upgradedHistory.events[0].validForCurrentRevision, false, 'materially changed questions retire old verified evidence without deleting it');
const exposure = personalRouteProgress(mobileCourse, freshState());
assert.ok(exposure.every((row) => row.exposure === 0 && row.confidence === 0 && row.verified === 0 && row.retained === 0), 'personal completion dimensions begin independently at zero');
const latestWrong = recordEvent(recordEvent(freshState(), { id: 'first-right', activityId: 'q-recognize-a', conceptIds: ['a'], architecture: 'acquisition', type: 'demonstrated', credit: 1, dimension: 'recognition', timestamp: '2026-12-20T00:00:00.000Z' }), { id: 'later-wrong', activityId: 'q-recognize-a', conceptIds: ['a'], architecture: 'acquisition', type: 'demonstrated', credit: 0, dimension: 'recognition', timestamp: '2026-12-21T00:00:00.000Z' });
const unifiedRadar = radar(pkg, latestWrong).find((row) => row.architecture === 'acquisition')!;
const unifiedProgress = personalRouteProgress(pkg, latestWrong).find((row) => row.architecture === 'acquisition')!;
assert.equal(unifiedRadar.verifiedCoverage, unifiedProgress.verified, 'radar and personal completion must share the same latest-assessment mastery calculation');
const outOfOrderMastery = recordEvent(recordEvent(freshState(), { id: 'out-of-order-later-wrong-added-first', activityId: 'q-recognize-a', conceptIds: ['a'], architecture: 'acquisition', type: 'demonstrated', credit: 0, dimension: 'recognition', timestamp: '2026-12-21T00:00:00.000Z' }), { id: 'out-of-order-earlier-right-added-second', activityId: 'q-recognize-a', conceptIds: ['a'], architecture: 'acquisition', type: 'demonstrated', credit: 1, dimension: 'recognition', timestamp: '2026-12-20T00:00:00.000Z' });
assert.equal(radar(pkg, outOfOrderMastery).find((row) => row.architecture === 'acquisition')?.verifiedCoverage, 0, 'radar mastery must use chronological latest evidence rather than append order');
const multiUnitConceptId = mobileCourse.concepts.find((concept) => mobileCourse.activities.filter((activity) => activity.architecture === 'acquisition' && activity.format === 'glance' && activity.conceptIds.includes(concept.id)).length > 1)?.id!;
const twoGlanceUnits = mobileCourse.activities.filter((activity) => activity.architecture === 'acquisition' && activity.format === 'glance' && activity.conceptIds.includes(multiUnitConceptId));
let unitState = freshState();
unitState = recordEvent(unitState, { id: 'one-glance-unit', activityId: twoGlanceUnits[0].id, conceptIds: [multiUnitConceptId], architecture: 'acquisition', type: 'exposure', timestamp: new Date().toISOString() });
const unitProgress = personalRouteProgress(mobileCourse, unitState).find((row) => row.architecture === 'acquisition')!;
assert.equal(unitProgress.exposure, 1, 'one concept can be encountered after its first unit');
assert.ok(unitProgress.completedUnits < unitProgress.totalUnits, 'unit completion remains incomplete when a multi-card concept has only one encountered unit');
let optionalAssessmentFreeState = freshState();
optionalAssessmentFreeState.settings = { ...optionalAssessmentFreeState.settings, architecture: 'application', seconds: 900, effort: 5, validation: 'self_directed' };
const requiredApplicationUnits = mobileCourse.activities.filter((activity) => activity.architecture === 'application' && activity.assessment?.method !== 'objective');
for (let step = 0; step < requiredApplicationUnits.length; step += 1) {
  const selection = chooseNext(mobileCourse, optionalAssessmentFreeState);
  assert.ok(selection.activityId, 'a self-directed learner must keep receiving instructional application units');
  const selected = mobileCourse.activities.find((activity) => activity.id === selection.activityId)!;
  assert.notEqual(selected.assessment?.method, 'objective', 'self-directed route must not be forced into an optional assessment');
  optionalAssessmentFreeState = recordEvent(optionalAssessmentFreeState, { id: `optional-free-${step}`, activityId: selected.id, conceptIds: selected.conceptIds, architecture: 'application', type: 'exposure', timestamp: new Date().toISOString() });
}
const optionalFreeProgress = personalRouteProgress(mobileCourse, optionalAssessmentFreeState).find((row) => row.architecture === 'application')!;
assert.equal(optionalFreeProgress.completedUnits, optionalFreeProgress.totalUnits, 'optional objective checks cannot prevent self-directed unit completion');
assert.ok(optionalFreeProgress.optionalAssessmentsAvailable > 0 && optionalFreeProgress.optionalAssessmentsCompleted === 0, 'optional checks remain separately visible when self-directed completion is complete');

const coverageManifest = JSON.parse(fs.readFileSync(path.join(process.cwd(), 'curriculum', 'sc200-2027-coverage-manifest.json'), 'utf8')) as {
  summary: { coveredRouteMappings: number; partialRouteMappings: number };
  objectives: { objectiveId: string; requiredRoutes: { architecture: string; state: string; conceptIds: string[]; activityIds: string[]; sourceRefs: { sourceId: string; locator: string }[] }[] }[];
};
assert.equal(coverageManifest.summary.coveredRouteMappings, completedDossierObjectives.size * 5, 'only completed dossiers may contribute complete route mappings');
assert.ok(coverageManifest.summary.partialRouteMappings > 0, 'source-grounded batches must be represented as partial coverage in the ledger');
for (const objective of coverageManifest.objectives) {
  for (const route of objective.requiredRoutes.filter((candidate) => candidate.state.startsWith('partial_'))) {
    assert.ok(route.conceptIds.length > 0 && route.activityIds.length > 0, `${objective.objectiveId}/${route.architecture} partial route needs concepts and activities`);
    assert.ok(route.sourceRefs.length > 1, `${objective.objectiveId}/${route.architecture} partial route needs a non-objective source locator`);
  }
}
for (const [objectiveId, conceptId] of [['OPS-INGEST-01', 'sentinel-connector-acceptance'], ['OPS-DETECT-03', 'sentinel-scheduled-rule-window'], ['OPS-AUTO-10', 'sentinel-automation-authority'], ['HUNT-SENTINEL-02', 'kql-filter-project-summarize'], ['IR-XDR-09', 'xdr-incident-scope-entities']] as const) {
  const objective = coverageManifest.objectives.find((item) => item.objectiveId === objectiveId)!;
  assert.ok(objective.requiredRoutes.every((route) => route.conceptIds.includes(conceptId) && route.activityIds.some((id) => id.includes(conceptId))), `${conceptId} must be linked to every architecture route for ${objectiveId} in the consolidated manifest`);
}
const operationalBatch = JSON.parse(fs.readFileSync(path.join(batchDirectory, 'sc200-2027-official-operational-depth.v0.1.0.json'), 'utf8')) as LearningPackage;
for (const item of operationalBatch.coverage) {
  const objective = coverageManifest.objectives.find((candidate) => candidate.objectiveId === item.id)!;
  for (const conceptId of item.conceptIds) {
    assert.ok(objective.requiredRoutes.every((route) => route.conceptIds.includes(conceptId) && route.activityIds.some((id) => id.includes(conceptId))), `${conceptId} must link every architecture route to ${item.id}`);
  }
}
const allBatchConcepts = new Set(batchFiles.flatMap((file) => (JSON.parse(fs.readFileSync(path.join(batchDirectory, file), 'utf8')) as LearningPackage).concepts.map((concept) => concept.id)));
const manifestConcepts = new Set(coverageManifest.objectives.flatMap((objective) => objective.requiredRoutes.flatMap((route) => route.conceptIds)));
assert.deepEqual([...allBatchConcepts].filter((conceptId) => !manifestConcepts.has(conceptId)), [], 'every source-batch concept must be traceable to at least one consolidated exam objective route');
const notificationDossierPath = path.join(process.cwd(), 'curriculum', 'reviews', 'sc200-2027-OPS-AUTO-01-atomic-fact-dossier.v0.1.0.json');
const notificationDossier = JSON.parse(fs.readFileSync(notificationDossierPath, 'utf8')) as { objectiveId: string; status: string; atomicFacts: { id: string; source: { sourceId: string }; activities: { architecture: string; activityIds: string[] }[] }[]; explicitGaps: string[] };
assert.equal(notificationDossier.objectiveId, 'OPS-AUTO-01', 'first objective dossier must identify the exact exam objective');
assert.equal(notificationDossier.status, 'source_semantic_review_complete', 'OPS-AUTO-01 can be promoted only after its complete source-semantic dossier is present');
assert.equal(notificationDossier.explicitGaps.length, 0, 'a complete objective dossier cannot retain undisclosed source-semantic gaps');
for (const fact of notificationDossier.atomicFacts) {
  assert.ok(fact.source.sourceId, `${fact.id} needs a source locator`);
  assert.equal(fact.activities.length, 5, `${fact.id} needs a route in every architecture`);
  assert.ok(fact.activities.every((route) => route.activityIds.length > 0), `${fact.id} needs traceable route units`);
}

console.log('M1 domain acceptance checks passed.');
