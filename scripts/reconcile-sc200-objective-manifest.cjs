/* Reconcile every source batch into the consolidated objective ledger.
 * A batch's declared coverage is the only authority for objective linkage;
 * this prevents concepts from being silently present in the mobile package
 * while absent from the objective route that is meant to teach them. */
const fs = require('fs');
const path = require('path');
const root = path.resolve(__dirname, '..');
const curriculum = path.join(root, 'curriculum');
const manifestPath = path.join(curriculum, 'sc200-2027-coverage-manifest.json');
const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
const batchesDir = path.join(curriculum, 'batches');
const add = (items, item) => items.some((candidate) => JSON.stringify(candidate) === JSON.stringify(item)) ? items : [...items, item];
const batches = fs.readdirSync(batchesDir).filter((file) => file.endsWith('.json')).sort().map((file) => ({ file, value: JSON.parse(fs.readFileSync(path.join(batchesDir, file), 'utf8')) }));
let linked = 0;
for (const { file, value: batch } of batches) {
  const concepts = new Map((batch.concepts || []).map((concept) => [concept.id, concept]));
  for (const item of batch.coverage || []) {
    const objective = manifest.objectives.find((candidate) => candidate.objectiveId === item.id);
    if (!objective) continue; // Batches may carry a non-blueprint trace only.
    for (const conceptId of item.conceptIds || []) {
      const concept = concepts.get(conceptId);
      if (!concept) throw new Error(`${file}: coverage references missing concept ${conceptId}`);
      for (const route of objective.requiredRoutes) {
        route.conceptIds = add(route.conceptIds, conceptId);
        for (const activity of (batch.activities || []).filter((candidate) => candidate.architecture === route.architecture && candidate.conceptIds.includes(conceptId))) {
          route.activityIds = add(route.activityIds, activity.id);
          route.assessmentTargetIds = add(route.assessmentTargetIds, activity.id);
        }
        for (const sourceRef of concept.sourceRefs || []) route.sourceRefs = add(route.sourceRefs, sourceRef);
        const note = `Source-batch reconciliation: ${file}; objective remains partial pending atomic fact review.`;
        if (!route.gap.includes(note)) route.gap = `${route.gap} ${note}`.trim();
      }
      linked += 1;
    }
  }
}
fs.writeFileSync(manifestPath, `${JSON.stringify(manifest, null, 2)}\n`);
console.log(`Reconciled ${linked} declared concept-to-objective links from ${batches.length} batches.`);
