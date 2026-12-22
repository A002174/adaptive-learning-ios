const fs = require('fs');
const path = require('path');

const root = path.resolve(__dirname, '..');
const course = JSON.parse(fs.readFileSync(path.join(root, 'curriculum', 'packages', 'sc200-2027-mobile-course.v0.1.0.json'), 'utf8'));
const objectives = JSON.parse(fs.readFileSync(path.join(root, 'curriculum', 'sc200-2027-objectives.json'), 'utf8'));
const expected = objectives.domains.flatMap((domain) => domain.groups.flatMap((group) => group.objectives.map(([id]) => id)));
const errors = [];
const ids = (items, label) => {
  const seen = new Set();
  for (const item of items) {
    if (!item.id || seen.has(item.id)) errors.push(`Duplicate or empty ${label} ID: ${item.id || '(empty)'}`);
    seen.add(item.id);
  }
  return seen;
};
const sourceIds = ids(course.sources, 'source');
const topicIds = ids(course.topics, 'topic');
const conceptIds = ids(course.concepts, 'concept');
ids(course.activities, 'activity');
for (const concept of course.concepts) {
  if (!concept.topicIds.every((id) => topicIds.has(id))) errors.push(`Unknown topic for concept ${concept.id}`);
  if (!concept.sourceRefs.every((ref) => sourceIds.has(ref.sourceId) && ref.locator)) errors.push(`Invalid source for concept ${concept.id}`);
}
for (const activity of course.activities) {
  if (!activity.conceptIds.every((id) => conceptIds.has(id))) errors.push(`Unknown concept for activity ${activity.id}`);
  if (!activity.sourceRefs.every((ref) => sourceIds.has(ref.sourceId) && ref.locator)) errors.push(`Invalid source for activity ${activity.id}`);
}
let partialObjectives = 0;
let completeObjectives = 0;
for (const objectiveId of expected) {
  const item = course.coverage.find((candidate) => candidate.id === objectiveId);
  if (!item || !item.conceptIds.length || !sourceIds.has(item?.sourceRef?.sourceId)) errors.push(`Missing structural mobile route: ${objectiveId}`);
  if (item && item.status === 'mapped') completeObjectives += 1;
  else partialObjectives += 1;
}
for (const architecture of ['acquisition', 'comprehension', 'consolidation', 'application', 'creation']) {
  const delivered = new Set(course.activities.filter((activity) => activity.architecture === architecture).flatMap((activity) => activity.conceptIds));
  const missing = course.concepts.filter((concept) => concept.applicableModes.includes(architecture) && !delivered.has(concept.id));
  if (missing.length) errors.push(`${architecture} misses ${missing.length} in-scope concepts`);
}
const report = {
  generatedAt: '2026-12-22', curriculumRevision: 'SC200-2027-01', packageId: course.packageId,
  objectives: course.coverage.length, concepts: course.concepts.length, activities: course.activities.length,
  inAppRouteCoverageComplete: errors.length === 0,
  sourceSemanticObjectivesComplete: completeObjectives,
  sourceSemanticObjectivesPartial: partialObjectives,
  externalPracticeRequired: false,
  errors,
  note: 'Structural route presence is distinct from source-semantic status. Only objectives promoted by a complete atomic-fact dossier count as source-semantic complete; external labs are optional practice verification.'
};
fs.writeFileSync(path.join(root, 'curriculum', 'sc200-2027-mobile-course-audit.json'), `${JSON.stringify(report, null, 2)}\n`);
if (errors.length) { console.error(errors.join('\n')); process.exit(1); }
console.log(JSON.stringify(report, null, 2));
