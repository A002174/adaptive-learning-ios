/* Static integrity check for objective-by-objective source dossiers. Network
 * reachability is intentionally not a build dependency; URL status is
 * recorded during source review and the package validates source references. */
const fs = require('fs');
const path = require('path');
const root = path.resolve(__dirname, '..');
const dossierDir = path.join(root, 'curriculum', 'reviews');
const course = JSON.parse(fs.readFileSync(path.join(root, 'curriculum', 'packages', 'sc200-2027-mobile-course.v0.1.0.json'), 'utf8'));
const sourceIds = new Set(course.sources.map((source) => source.id));
const sources = new Map(course.sources.map((source) => [source.id, source]));
const dossierByObjective = new Map();
for (const file of fs.readdirSync(dossierDir).filter((name) => /atomic-fact-dossier.*\.json$/.test(name)).sort()) {
  const dossier = JSON.parse(fs.readFileSync(path.join(dossierDir, file), 'utf8'));
  dossierByObjective.set(dossier.objectiveId, { file, dossier });
}
const dossierFiles = [...dossierByObjective.values()];
if (!dossierFiles.length) throw new Error('No atomic-fact dossier found.');
for (const { file, dossier } of dossierFiles) {
  if (!dossier.objectiveId || !['partial_source_semantic_review', 'source_semantic_review_complete'].includes(dossier.status)) throw new Error(`${file}: dossier must identify a recognized review status.`);
  if (!dossier.sourceReview?.statementAccuracy || !dossier.sourceReview?.objectiveRelevance || !dossier.sourceReview?.instructionalEquivalence) throw new Error(`${file}: source statement accuracy, objective relevance, and instructional-equivalence review are required.`);
  if (!Array.isArray(dossier.explicitGaps)) throw new Error(`${file}: dossier must declare remaining gaps, even when none remain.`);
  if (dossier.status === 'partial_source_semantic_review' && !dossier.explicitGaps.length) throw new Error(`${file}: partial dossier must disclose remaining gaps.`);
  if (dossier.status === 'source_semantic_review_complete' && dossier.explicitGaps.length) throw new Error(`${file}: complete dossier cannot retain explicit gaps.`);
  const requiredArchitectures = new Set(['acquisition', 'comprehension', 'consolidation', 'application', 'creation']);
  for (const fact of dossier.atomicFacts || []) {
    if (!fact.sourceReview?.sourceStatementAccuracy || !fact.sourceReview?.objectiveRelevance || !fact.sourceReview?.instructionalEquivalence) throw new Error(`${file}: ${fact.id} lacks fact-level semantic quality review.`);
    if (!sourceIds.has(fact.source.sourceId)) throw new Error(`${file}: ${fact.id} references source not shipped with the mobile course.`);
    const source = sources.get(fact.source.sourceId);
    if (!source?.reference || !/^https:\/\/learn\.microsoft\.com\//.test(source.reference)) throw new Error(`${file}: ${fact.id} source must resolve to an official Microsoft Learn HTTPS URL.`);
    const factArchitectures = new Set((fact.activities || []).map((route) => route.architecture));
    for (const architecture of requiredArchitectures) if (!factArchitectures.has(architecture)) throw new Error(`${file}: ${fact.id} lacks ${architecture} instructional mapping.`);
    for (const route of fact.activities || []) {
      if (!route.activityIds.length) throw new Error(`${file}: ${fact.id}/${route.architecture} lacks route units.`);
      for (const id of route.activityIds) {
        const activity = course.activities.find((candidate) => candidate.id === id);
        if (!activity || activity.architecture !== route.architecture || !activity.conceptIds.includes(fact.id)) throw new Error(`${file}: ${fact.id}/${route.architecture} activity mapping is invalid: ${id}`);
      }
    }
    const glances = course.activities.filter((activity) => activity.architecture === 'acquisition' && activity.conceptIds.includes(fact.id));
    if (!glances.length || glances.some((activity) => activity.assessment?.method === 'objective')) throw new Error(`${file}: ${fact.id} must have non-assessment Glance exposure.`);
    const selfDirectedScenario = course.activities.find((activity) => activity.architecture === 'application' && activity.conceptIds.includes(fact.id) && activity.assessment === null && /Scenario walkthrough:/.test(activity.prompt));
    if (!selfDirectedScenario) throw new Error(`${file}: ${fact.id} must include a non-assessment instructional application scenario walkthrough.`);
  }
}
console.log(`Validated ${dossierFiles.length} objective-by-objective source dossier(s).`);
