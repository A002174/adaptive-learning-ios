/* Verifies that every current objective has a conservative, non-promoting
 * semantic-review record. This audit does not claim completion. */
const fs = require('fs');
const path = require('path');

const root = path.resolve(__dirname, '..');
const objectives = JSON.parse(fs.readFileSync(path.join(root, 'curriculum', 'sc200-2027-objectives.json'), 'utf8'));
const expected = [];
for (const domain of objectives.domains || []) {
  for (const group of domain.groups || []) {
    for (const [objectiveId, objective] of group.objectives || []) expected.push({ objectiveId, objective });
  }
}

const byObjective = new Map();
const errors = [];
const reviewFiles = fs.readdirSync(path.join(root, 'curriculum', 'reviews')).filter((name) => name.endsWith('.json')).sort();
for (const filename of reviewFiles) {
  const review = JSON.parse(fs.readFileSync(path.join(root, 'curriculum', 'reviews', filename), 'utf8'));
  for (const entry of review.objectives || []) {
    if (!entry.objectiveId || !entry.status) errors.push(`${filename} has an invalid review entry.`);
    if (byObjective.has(entry.objectiveId)) errors.push(`${entry.objectiveId} is reviewed more than once.`);
    byObjective.set(entry.objectiveId, { filename, ...entry });
  }
}

const audit = expected.map((objective) => {
  const review = byObjective.get(objective.objectiveId);
  const problems = [];
  if (!review) problems.push('no semantic review record');
  else {
    if (review.status !== 'partial_semantically_reviewed') problems.push('review does not retain partial status');
    if (!Array.isArray(review.generatedConcepts) || !review.generatedConcepts.length) problems.push('no generated concept evidence');
    if (!Array.isArray(review.remainingGates) || !review.remainingGates.length) problems.push('no explicit validation gates');
    const hasCourseUnit = Array.isArray(review.exactCourseUnits) && review.exactCourseUnits.length;
    const hasProductLocator = Array.isArray(review.productLocators) && review.productLocators.length;
    if (!hasCourseUnit && !hasProductLocator) problems.push('no official semantic locator');
  }
  return { ...objective, reviewFile: review?.filename || null, status: review?.status || 'unreviewed', problems };
});

const summary = {
  generatedAt: '2026-12-22',
  curriculumRevision: 'SC200-2027-01',
  totalObjectives: expected.length,
  semanticReviewsPresent: audit.filter((item) => !item.problems.includes('no semantic review record')).length,
  reviewsWithExactCourseUnits: audit.filter((item) => {
    const review = byObjective.get(item.objectiveId);
    return Array.isArray(review?.exactCourseUnits) && review.exactCourseUnits.length > 0;
  }).length,
  reviewsWithOfficialSemanticLocator: audit.filter((item) => !item.problems.includes('no official semantic locator')).length,
  errors,
  completionEligible: 0,
  rule: 'Semantic review coverage documents traceability and remaining work. It never promotes a route or objective to complete.'
};

const report = { summary, objectives: audit };
fs.writeFileSync(path.join(root, 'curriculum', 'sc200-2027-semantic-review-coverage-audit.json'), `${JSON.stringify(report, null, 2)}\n`);
if (errors.length || audit.some((item) => item.problems.length)) {
  console.log(JSON.stringify(summary, null, 2));
  process.exitCode = 1;
} else console.log(JSON.stringify(summary, null, 2));
