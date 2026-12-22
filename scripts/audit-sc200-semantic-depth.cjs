/* Reports why a partial route cannot yet be promoted to covered.
 * This deliberately applies conservative thresholds; it never updates curriculum state.
 */
const fs = require('fs');
const path = require('path');
const root = path.resolve(__dirname, '..');
const ledger = JSON.parse(fs.readFileSync(path.join(root, 'curriculum', 'sc200-2027-coverage-manifest.json'), 'utf8'));
const batchesDir = path.join(root, 'curriculum', 'batches');
const activityIndex = new Map();
const conceptIndex = new Map();
for (const filename of fs.readdirSync(batchesDir).filter((name) => name.endsWith('.json'))) {
  const batch = JSON.parse(fs.readFileSync(path.join(batchesDir, filename), 'utf8'));
  for (const concept of batch.concepts || []) conceptIndex.set(concept.id, concept);
  for (const activity of batch.activities || []) activityIndex.set(activity.id, activity);
}
const audit = ledger.objectives.map((objective) => {
  const routes = objective.requiredRoutes.map((route) => {
    const concepts = route.conceptIds.map((id) => conceptIndex.get(id)).filter(Boolean);
    const activities = route.activityIds.map((id) => activityIndex.get(id)).filter(Boolean);
    const problems = [];
    if (route.state !== 'partial_source_grounded_batch') problems.push('no reconciled source-grounded batch');
    // Partial-batch evidence is never sufficient for a completion claim. A
    // separate validation record is required after semantic review and any
    // relevant authorized hands-on check; this audit only reports readiness.
    if (route.state === 'partial_source_grounded_batch') problems.push('pending independent semantic and authorized hands-on validation');
    if (!concepts.length) problems.push('no canonical concept evidence');
    if (!activities.length) problems.push('no activity evidence');
    if (!activities.every((activity) => (activity.sourceRefs || []).length)) problems.push('activity missing source locator');
    if (route.architecture === 'acquisition' && activities.length < 2) problems.push('fewer than two ordered Glance units');
    if (!route.assessmentTargetIds.length) problems.push('no objective-specific assessment/rubric target');
    return { architecture: route.architecture, state: route.state, concepts: concepts.length, activities: activities.length, problems };
  });
  return { objectiveId: objective.objectiveId, objective: objective.objective, routes, readyForComplete: routes.every((route) => !route.problems.length) };
});
const summary = { generatedAt: '2026-12-22', totalObjectives: audit.length, routesAudited: audit.reduce((n, item) => n + item.routes.length, 0), readyForComplete: audit.filter((item) => item.readyForComplete).length, commonGaps: {} };
for (const item of audit) for (const route of item.routes) for (const problem of route.problems) summary.commonGaps[problem] = (summary.commonGaps[problem] || 0) + 1;
const report = { summary, objectives: audit };
fs.writeFileSync(path.join(root, 'curriculum', 'sc200-2027-semantic-depth-audit.json'), `${JSON.stringify(report, null, 2)}\n`);
console.log(JSON.stringify(summary, null, 2));
