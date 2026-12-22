/* Promote only dossiers whose source-semantic review is explicitly complete.
 * This runs after batch reconciliation and before package generation, so the
 * coverage manifest—not raw activity count—remains the completion authority. */
const fs = require('fs');
const path = require('path');
const root = path.resolve(__dirname, '..');
const manifestPath = path.join(root, 'curriculum', 'sc200-2027-coverage-manifest.json');
const reviewDir = path.join(root, 'curriculum', 'reviews');
const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
const latestDossiers = new Map();
for (const file of fs.readdirSync(reviewDir).filter((name) => /atomic-fact-dossier.*\.json$/.test(name)).sort()) {
  const dossier = JSON.parse(fs.readFileSync(path.join(reviewDir, file), 'utf8'));
  // Versioned dossiers are immutable evidence. Only the latest revision for
  // an objective controls current promotion; superseded history remains.
  latestDossiers.set(dossier.objectiveId, dossier);
}
const dossiers = [...latestDossiers.values()];
let promoted = 0;
// A later partial dossier is a deliberate reopening of an earlier review.
// Preserve history, but make the current manifest truthful rather than
// allowing an old completion state to survive a newly discovered gap.
for (const dossier of dossiers.filter((item) => item.status === 'partial_source_semantic_review')) {
  const objective = manifest.objectives.find((item) => item.objectiveId === dossier.objectiveId);
  if (!objective) throw new Error(`Unknown reviewed objective ${dossier.objectiveId}`);
  for (const route of objective.requiredRoutes) {
    route.state = 'partial_source_grounded_decomposition';
    route.gap = `Reopened by the latest source-semantic dossier: ${(dossier.explicitGaps || []).join(' ')}`;
  }
}
for (const dossier of dossiers.filter((item) => item.status === 'source_semantic_review_complete')) {
  if ((dossier.explicitGaps || []).length) throw new Error(`${dossier.objectiveId}: a complete dossier cannot retain explicit gaps.`);
  const objective = manifest.objectives.find((item) => item.objectiveId === dossier.objectiveId);
  if (!objective) throw new Error(`Unknown reviewed objective ${dossier.objectiveId}`);
  const requiredConcepts = new Set(dossier.atomicFacts.map((fact) => fact.id));
  for (const route of objective.requiredRoutes) {
    const missing = [...requiredConcepts].filter((conceptId) => !route.conceptIds.includes(conceptId));
    if (missing.length) throw new Error(`${dossier.objectiveId}/${route.architecture}: missing reviewed concepts ${missing.join(', ')}`);
    route.state = 'complete';
    route.gap = 'Source-semantic in-app review complete. Optional external practice is tracked separately and is not an exam-readiness claim.';
  }
  promoted += 1;
}
manifest.summary = manifest.summary || {};
manifest.summary.objectivesSourceSemanticComplete = promoted;
const routes = manifest.objectives.flatMap((objective) => objective.requiredRoutes);
manifest.summary.requiredRouteMappings = routes.length;
manifest.summary.coveredRouteMappings = routes.filter((route) => route.state === 'complete').length;
manifest.summary.partialRouteMappings = routes.filter((route) => route.state.startsWith('partial_')).length;
manifest.summary.pendingRouteMappings = routes.filter((route) => route.state !== 'complete' && !route.state.startsWith('partial_')).length;
fs.writeFileSync(manifestPath, `${JSON.stringify(manifest, null, 2)}\n`);
console.log(`Promoted ${promoted} objectively reviewed source-semantic dossier(s).`);
