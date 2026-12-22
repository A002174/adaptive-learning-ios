/* Link authored procedure units to the consolidated objective ledger. This is
 * idempotent and preserves each route's partial status and explicit gap. */
const fs = require('fs');
const path = require('path');
const root = path.resolve(__dirname, '..');
const manifestPath = path.join(root, 'curriculum', 'sc200-2027-coverage-manifest.json');
const batchPath = path.join(root, 'curriculum', 'batches', process.argv[2] || 'sc200-2027-official-procedure-depth.v0.1.0.json');
const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
const batch = JSON.parse(fs.readFileSync(batchPath, 'utf8'));
const objectiveByConcept = new Map(batch.coverage.flatMap((item) => item.conceptIds.map((conceptId) => [conceptId, item.id])));
const add = (items, item) => items.some((candidate) => JSON.stringify(candidate) === JSON.stringify(item)) ? items : [...items, item];
// Correct a previous mapping if a procedure unit is revised to the objective
// that actually owns its exam skill. This preserves unrelated route evidence.
for (const concept of batch.concepts) {
  const owner = objectiveByConcept.get(concept.id);
  for (const objective of manifest.objectives.filter((candidate) => candidate.objectiveId !== owner)) {
    for (const route of objective.requiredRoutes) {
      route.conceptIds = route.conceptIds.filter((id) => id !== concept.id);
      route.activityIds = route.activityIds.filter((id) => !id.includes(concept.id));
      route.assessmentTargetIds = route.assessmentTargetIds.filter((id) => !id.includes(concept.id));
    }
  }
}
for (const concept of batch.concepts) {
  const objectiveId = objectiveByConcept.get(concept.id);
  const objective = manifest.objectives.find((item) => item.objectiveId === objectiveId);
  if (!objective) throw new Error(`Missing objective ${objectiveId} for ${concept.id}`);
  for (const route of objective.requiredRoutes) {
    route.conceptIds = add(route.conceptIds, concept.id);
    const activities = batch.activities.filter((activity) => activity.architecture === route.architecture && activity.conceptIds.includes(concept.id));
    for (const activity of activities) {
      route.activityIds = add(route.activityIds, activity.id);
      route.assessmentTargetIds = add(route.assessmentTargetIds, activity.id);
    }
    for (const sourceRef of concept.sourceRefs) route.sourceRefs = add(route.sourceRefs, sourceRef);
    const note = 'Adds authored official-source procedure depth; objective remains partial pending full semantic review.';
    if (!route.gap.includes(note)) route.gap = `${route.gap} ${note}`;
  }
}
fs.writeFileSync(manifestPath, `${JSON.stringify(manifest, null, 2)}\n`);
console.log(`Linked ${batch.concepts.length} authored procedure concepts into the 270-route manifest.`);
