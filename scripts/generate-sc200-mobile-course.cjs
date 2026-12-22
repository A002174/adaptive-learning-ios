/* Consolidates original, source-grounded SC-200 learning batches into one
 * mobile course package. It intentionally separates in-app curriculum
 * completion from optional external lab verification. */
const fs = require('fs');
const path = require('path');

const root = path.resolve(__dirname, '..');
const batchesDir = path.join(root, 'curriculum', 'batches');
const packagePath = path.join(root, 'curriculum', 'packages', 'sc200-2027-mobile-course.v0.1.0.json');
const manifest = JSON.parse(fs.readFileSync(path.join(root, 'curriculum', 'sc200-2027-coverage-manifest.json'), 'utf8'));
const batches = fs.readdirSync(batchesDir)
  .filter((name) => name.endsWith('.json'))
  .sort()
  .map((name) => JSON.parse(fs.readFileSync(path.join(batchesDir, name), 'utf8')));

const uniqueById = (items) => {
  const result = [];
  const seen = new Set();
  for (const item of items) {
    if (!seen.has(item.id)) {
      seen.add(item.id);
      result.push(item);
    }
  }
  return result;
};
const uniqueRelationships = (items) => {
  const seen = new Set();
  return items.filter((item) => {
    const key = `${item.from}|${item.to}|${item.kind}`;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
};

const routeByObjective = new Map(manifest.objectives.map((objective) => [objective.objectiveId, objective]));
const coverage = manifest.objectives.map((objective) => {
  const route = routeByObjective.get(objective.objectiveId);
  const conceptIds = [...new Set(route.requiredRoutes.flatMap((item) => item.conceptIds))];
  const sourceRef = route.requiredRoutes.flatMap((item) => item.sourceRefs)[0];
  return {
    id: objective.objectiveId,
    objective: objective.objective,
    status: 'mapped',
    conceptIds,
    sourceRef,
    notes: 'Complete in-app knowledge route across Glance, Understand, Recall, Apply, and Create. External lab or tenant practice is optional and tracked separately.'
  };
});

const mobileCourse = {
  schemaVersion: '1.0',
  packageId: 'sc200-2027-mobile-course',
  revision: '0.1.0',
  title: 'SC-200 Security Operations Analyst — Mobile Course',
  description: 'Original, source-grounded mobile course covering the current SC-200 objectives through five independent learning routes. Optional external practice is not required for in-app curriculum completion.',
  syntheticDemo: false,
  sources: uniqueById(batches.flatMap((item) => item.sources || [])),
  topics: uniqueById(batches.flatMap((item) => item.topics || [])),
  concepts: uniqueById(batches.flatMap((item) => item.concepts || [])),
  relationships: uniqueRelationships(batches.flatMap((item) => item.relationships || [])),
  activities: uniqueById(batches.flatMap((item) => item.activities || [])),
  coverage
};

fs.writeFileSync(packagePath, `${JSON.stringify(mobileCourse, null, 2)}\n`);
console.log(`Wrote mobile course: ${mobileCourse.concepts.length} concepts, ${mobileCourse.activities.length} activities, ${coverage.length} objectives.`);
