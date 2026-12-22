/* Reconciles validated partial-batch evidence into the central SC-200 route ledger.
 * It intentionally never changes a route to covered/complete.
 */
const fs = require('fs');
const path = require('path');
const root = path.resolve(__dirname, '..');
const batchesDir = path.join(root, 'curriculum', 'batches');
const ledgerPath = path.join(root, 'curriculum', 'sc200-2027-coverage-manifest.json');
const ledger = JSON.parse(fs.readFileSync(ledgerPath, 'utf8'));
const ref = (sourceId, locator) => ({ sourceId, locator });
let reconciled = 0;
// Rebuild mutable evidence from the batch directory on every run. This makes
// reconciliation idempotent and avoids retaining evidence from deleted or
// superseded batches.
for (const objective of ledger.objectives) {
  for (const route of objective.requiredRoutes) {
    route.state = 'uncovered';
    route.conceptIds = [];
    route.activityIds = [];
    route.assessmentTargetIds = [];
    route.sourceRefs = [];
    route.gap = 'No reconciled source-grounded batch yet.';
  }
}
for (const filename of fs.readdirSync(batchesDir).filter((name) => name.endsWith('.json')).sort()) {
  const batch = JSON.parse(fs.readFileSync(path.join(batchesDir, filename), 'utf8'));
  for (const claim of batch.coverage || []) {
    const objective = ledger.objectives.find((item) => item.objectiveId === claim.id);
    if (!objective) throw new Error(`${filename}: unknown objective ${claim.id}`);
    const sourceRef = claim.sourceRef || ref('A01', claim.id);
    const concepts = claim.conceptIds || [];
    const activities = (batch.activities || []);
    for (const route of objective.requiredRoutes) {
      const routeActivities = activities.filter((activity) => activity.architecture === route.architecture && activity.conceptIds.some((id) => concepts.includes(id))).map((activity) => activity.id);
      if (!routeActivities.length) throw new Error(`${filename}: no ${route.architecture} activity for ${claim.id}`);
      // Multiple batches can legitimately deepen the same objective. Preserve
      // their evidence instead of allowing alphabetical file order to erase it.
      route.state = 'partial_source_grounded_batch';
      route.conceptIds = [...new Set([...(route.conceptIds || []), ...concepts])];
      route.activityIds = [...new Set([...(route.activityIds || []), ...routeActivities])];
      const assessmentIds = activities
        .filter((activity) => routeActivities.includes(activity.id) && activity.assessment)
        .map((activity) => activity.id);
      route.assessmentTargetIds = [...new Set([...(route.assessmentTargetIds || []), ...assessmentIds])];
      const refs = [...(route.sourceRefs || []), ref('A01', claim.id), sourceRef];
      route.sourceRefs = refs.filter((item, index) => refs.findIndex((other) => other.sourceId === item.sourceId && other.locator === item.locator) === index);
      route.gap = claim.notes || route.gap || 'Partial source-grounded batch only; complete semantic scope, product constraints, and authorized hands-on validation remain.';
      reconciled += 1;
    }
  }
}
ledger.reconciliation = { generatedAt: '2026-12-22', batchDirectory: 'curriculum/batches', reconciledRouteMappings: reconciled, rule: 'Batch evidence may set only partial_source_grounded_batch; no complete status is granted.' };
fs.writeFileSync(ledgerPath, `${JSON.stringify(ledger, null, 2)}\n`);
console.log(`Reconciled ${reconciled} partial route mappings from ${batchesDir}.`);
