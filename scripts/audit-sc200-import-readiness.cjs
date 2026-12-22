/* Reports whether generated SC-200 batches can safely replace the learner app's
 * package. This is deliberately release-conservative: valid partial batches
 * are allowed as evidence artifacts, but are not an importable full course. */
const fs = require('fs');
const path = require('path');
const root = path.resolve(__dirname, '..');
const batchesDir = path.join(root, 'curriculum', 'batches');
const mobileCoursePath = path.join(root, 'curriculum', 'packages', 'sc200-2027-mobile-course.v0.1.0.json');
const manifest = JSON.parse(fs.readFileSync(path.join(root, 'curriculum', 'sc200-2027-coverage-manifest.json'), 'utf8'));
const files = fs.readdirSync(batchesDir).filter((name) => name.endsWith('.json')).sort();
const batches = files.map((filename) => ({ filename, package: JSON.parse(fs.readFileSync(path.join(batchesDir, filename), 'utf8')) }));
const duplicateIds = (items) => {
  const counts = new Map();
  for (const item of items) counts.set(item.id, (counts.get(item.id) || 0) + 1);
  return [...counts.entries()].filter(([, count]) => count > 1).map(([id]) => id).sort();
};
const conceptDuplicates = duplicateIds(batches.flatMap(({ package: item }) => item.concepts || []));
const activityDuplicates = duplicateIds(batches.flatMap(({ package: item }) => item.activities || []));
const nonPartialCoverage = batches.flatMap(({ filename, package: item }) => (item.coverage || []).filter((coverage) => coverage.status !== 'partial').map((coverage) => ({ filename, id: coverage.id, status: coverage.status })));
const routeStates = manifest.objectives.flatMap((objective) => objective.requiredRoutes.map((route) => route.state));
const mobileCourse = fs.existsSync(mobileCoursePath) ? JSON.parse(fs.readFileSync(mobileCoursePath, 'utf8')) : null;
const mobileCourseMappedObjectives = mobileCourse?.coverage?.filter((item) => item.status === 'mapped').length || 0;
const mobileCourseRouteCoverage = mobileCourse?.coverage?.length || 0;
const appImportAllowed = Boolean(
  mobileCourse
  && mobileCourse.packageId === 'sc200-2027-mobile-course'
  && mobileCourseMappedObjectives === manifest.objectives.length
  && mobileCourseRouteCoverage === manifest.objectives.length
  && !conceptDuplicates.length
  && !activityDuplicates.length
);
const report = {
  generatedAt: '2026-12-22',
  curriculumRevision: 'SC200-2027-01',
  batchCount: batches.length,
  partialRouteMappings: routeStates.filter((state) => state === 'partial_source_grounded_batch').length,
  unexpectedRouteStates: [...new Set(routeStates.filter((state) => state !== 'partial_source_grounded_batch'))].sort(),
  duplicateConceptIdsAcrossBatches: conceptDuplicates,
  duplicateActivityIdsAcrossBatches: activityDuplicates,
  nonPartialCoverage,
  mobileCourseMappedObjectives,
  mobileCourseRouteCoverage,
  appImportAllowed,
  reason: appImportAllowed
    ? 'A consolidated mobile course covers all current objectives in every learning architecture. External labs remain optional practice verification.'
    : 'A consolidated mobile course with every objective mapped is required before learner-library import.',
  nextSafeAction: appImportAllowed
    ? 'Validate the consolidated package with the app importer and end-to-end single-architecture learning paths.'
    : 'Generate and independently validate the versioned mobile course package.'
};
fs.writeFileSync(path.join(root, 'curriculum', 'sc200-2027-import-readiness-audit.json'), `${JSON.stringify(report, null, 2)}\n`);
console.log(JSON.stringify(report, null, 2));
