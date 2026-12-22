/* Builds an original, authorization-gated validation plan from the objective
 * reviews. It is a plan only: it does not authorize or simulate tenant work. */
const fs = require('fs');
const path = require('path');
const root = path.resolve(__dirname, '..');
const reviewsDir = path.join(root, 'curriculum', 'reviews');
const objectives = JSON.parse(fs.readFileSync(path.join(root, 'curriculum', 'sc200-2027-objectives.json'), 'utf8'));
const objectiveNames = new Map();
for (const domain of objectives.domains || []) for (const group of domain.groups || []) for (const [id, name] of group.objectives || []) objectiveNames.set(id, name);
const reviews = fs.readdirSync(reviewsDir).filter((name) => name.endsWith('.json')).sort().flatMap((filename) => JSON.parse(fs.readFileSync(path.join(reviewsDir, filename), 'utf8')).objectives || []);
const byId = new Map(reviews.map((review) => [review.objectiveId, review]));
const entries = [...objectiveNames.entries()].map(([objectiveId, objective]) => {
  const review = byId.get(objectiveId);
  return {
    objectiveId,
    objective,
    status: 'planned_authorized_validation',
    authorizationRequired: true,
    executionBoundary: 'Use only an approved lab or sandbox. Do not use production identities, tenant data, or unapproved response actions.',
    evidenceToCapture: [
      'Authorized scope and identity/role used',
      'Synthetic trigger or bounded configuration input',
      'Observed product result and timestamp',
      'Validation artifact or query/result reference',
      'Cleanup, rollback, or closure record when applicable'
    ],
    sourceInputs: {
      exactCourseUnits: review?.exactCourseUnits || [],
      productLocators: review?.productLocators || []
    },
    objectiveSpecificChecks: review?.remainingGates || ['Review the objective against current official documentation and validate only in an authorized environment.'],
    completionPolicy: 'This entry cannot promote an objective. Completion requires reviewed evidence captured in an authorized environment.'
  };
});
const plan = {
  planVersion: '1.0', curriculumRevision: 'SC200-2027-01', generatedAt: '2026-12-22',
  purpose: 'Original authorization-gated plan for capturing objective-level hands-on evidence after content and semantic review.',
  executionPolicy: 'No automatic execution. Obtain environment, role, data-handling, and action authorization before every validation.',
  entries
};
fs.writeFileSync(path.join(root, 'curriculum', 'sc200-2027-authorized-validation-plan.json'), `${JSON.stringify(plan, null, 2)}\n`);
console.log(`Wrote ${entries.length} authorized-validation plan entries.`);
