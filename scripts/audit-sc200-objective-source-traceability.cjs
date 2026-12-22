/*
 * Conservative source-traceability audit for the SC-200 2027 curriculum.
 *
 * This audit does not promote objectives or routes. It identifies the exact
 * official source locators currently used by generated concepts/activities and
 * records candidate SC-200T00 modules by objective family. A candidate module
 * is an inventory aid, not a semantic unit-level verification.
 */
const fs = require('fs');
const path = require('path');

const root = path.resolve(__dirname, '..');
const curriculum = path.join(root, 'curriculum');
const ledger = JSON.parse(fs.readFileSync(path.join(curriculum, 'sc200-2027-coverage-manifest.json'), 'utf8'));
const course = JSON.parse(fs.readFileSync(path.join(curriculum, 'sc200-2027-course-modules.json'), 'utf8'));
const batchesDir = path.join(curriculum, 'batches');

// The curriculum course inventory is path/module-level. Keep this mapping
// deliberately broad and label it as a candidate until each relevant unit is
// semantically reviewed against the objective.
const pathsByGroup = {
  'OPS-AUTO': ['PATH-ENDPOINT', 'PATH-DETECT'],
  'OPS-PLATFORM': ['PATH-SENTINEL-ENV', 'PATH-DETECT'],
  'OPS-INGEST': ['PATH-CONNECT'],
  'OPS-DETECT': ['PATH-DETECT', 'PATH-KQL'],
  'IR-XDR': ['PATH-XDR', 'PATH-CLOUD', 'PATH-COPILOT'],
  'IR-ENDPOINT': ['PATH-ENDPOINT'],
  'IR-M365': ['PATH-PURVIEW', 'PATH-XDR'],
  'HUNT-XDR': ['PATH-KQL', 'PATH-HUNT', 'PATH-XDR'],
  'HUNT-SENTINEL': ['PATH-HUNT', 'PATH-KQL', 'PATH-DETECT'],
};

const concepts = new Map();
const activities = new Map();
const sourcesById = new Map();
for (const filename of fs.readdirSync(batchesDir).filter((name) => name.endsWith('.json'))) {
  const batch = JSON.parse(fs.readFileSync(path.join(batchesDir, filename), 'utf8'));
  const batchSources = new Map((batch.sources || []).map((source) => [source.id, source]));
  for (const source of batch.sources || []) {
    const existing = sourcesById.get(source.id);
    if (!existing) sourcesById.set(source.id, source);
  }
  for (const concept of batch.concepts || []) {
    const existing = concepts.get(concept.id) || [];
    existing.push({ ...concept, batchId: batch.packageId, batchSources });
    concepts.set(concept.id, existing);
  }
  for (const activity of batch.activities || []) {
    const existing = activities.get(activity.id) || [];
    existing.push({ ...activity, batchId: batch.packageId, batchSources });
    activities.set(activity.id, existing);
  }
}

function officialSourceEvidence(records) {
  const seen = new Set();
  const evidence = [];
  for (const record of records) {
    for (const ref of record.sourceRefs || []) {
      const source = record.batchSources?.get(ref.sourceId) || sourcesById.get(ref.sourceId);
      const key = `${ref.sourceId}|${ref.locator || ''}|${source?.reference || ''}`;
      if (seen.has(key)) continue;
      seen.add(key);
      evidence.push({
        sourceId: ref.sourceId,
        title: source?.title || 'Source metadata not resolved',
        reference: source?.reference || null,
        locator: ref.locator || null,
      });
    }
  }
  return evidence.sort((a, b) => a.sourceId.localeCompare(b.sourceId) || String(a.locator).localeCompare(String(b.locator)));
}

const objectives = ledger.objectives.map((objective) => {
  const conceptRecords = objective.requiredRoutes.flatMap((route) =>
    route.conceptIds.flatMap((id) => concepts.get(id) || []));
  const activityRecords = objective.requiredRoutes.flatMap((route) =>
    route.activityIds.flatMap((id) => activities.get(id) || []));
  const evidence = officialSourceEvidence([...conceptRecords, ...activityRecords]);
  const candidatePaths = pathsByGroup[objective.groupId] || [];
  const candidateModules = candidatePaths.flatMap((pathId) => (course.paths[pathId] || []).map((slug) => ({
    pathId,
    slug,
    reference: course.moduleUrlTemplate.replace('{slug}', slug),
  })));
  const problems = [];
  if (!evidence.length) problems.push('no generated concept/activity source locator');
  if (!evidence.some((item) => item.sourceId !== 'A01')) problems.push('only blueprint locator; no secondary official product/course source located');
  problems.push('candidate course modules are path-level only; unit-level semantic mapping is not independently validated');
  problems.push('authorized hands-on or synthetic deterministic validation is pending where applicable');
  return {
    objectiveId: objective.objectiveId,
    objective: objective.objective,
    groupId: objective.groupId,
    state: 'partial_source_grounded_batch',
    generatedEvidence: {
      concepts: new Set(conceptRecords.map((item) => item.id)).size,
      activities: new Set(activityRecords.map((item) => item.id)).size,
      officialSourceLocators: evidence,
    },
    candidateCourseModules: candidateModules,
    candidateModuleMappingStatus: 'path_level_candidate_only',
    labs: {
      status: 'not_evaluated_for_objective',
      note: 'Lab applicability and authorized execution are tracked separately from conceptual source evidence.',
    },
    completionEligible: false,
    problems,
  };
});

const summary = {
  generatedAt: '2026-12-22',
  curriculumRevision: ledger.curriculumRevision,
  totalObjectives: objectives.length,
  objectivesWithGeneratedOfficialLocators: objectives.filter((item) => item.generatedEvidence.officialSourceLocators.length).length,
  objectivesWithSecondaryOfficialLocator: objectives.filter((item) => item.generatedEvidence.officialSourceLocators.some((source) => source.sourceId !== 'A01')).length,
  objectivesWithOnlyBlueprintLocator: objectives.filter((item) => item.problems.includes('only blueprint locator; no secondary official product/course source located')).length,
  objectivesWithUnitLevelSemanticMappingValidated: 0,
  completionEligible: 0,
  rule: 'This audit is traceability evidence only. It never promotes an objective; source semantics, mode coverage, assessment review, and authorized hands-on checks must be independently validated.',
};

const report = { summary, objectives };
fs.writeFileSync(path.join(curriculum, 'sc200-2027-objective-source-traceability-audit.json'), `${JSON.stringify(report, null, 2)}\n`);
console.log(JSON.stringify(summary, null, 2));
