/* The v0.10 review found feature- and rule-level gaps. Preserve prior
 * dossiers as historical evidence while making the latest status partial. */
const fs = require('fs');
const path = require('path');
const root = path.resolve(__dirname, '..');
const reviewDir = path.join(root, 'curriculum', 'reviews');
const batchPath = path.join(root, 'curriculum', 'batches', 'sc200-2027-ops-auto-02-06-depth.v0.1.0.json');
const gaps = {
  'OPS-AUTO-03': [
    'Complete the current advanced-features inventory, including EDR in block mode, automatic alert resolution, tamper protection, custom network indicators, authenticated telemetry, and remaining documented features.',
    'Deduplicate authored and generated Glance facts and calibrate duration estimates without treating retention repetition as new knowledge.'
  ],
  'OPS-AUTO-06': [
    'Add individual ASR-rule behaviors, prerequisites, mode-specific effects, management-method exceptions, and Controlled Configuration.',
    'Complete source-linked rule-level configuration and troubleshooting scenarios before promotion.'
  ]
};
for (const [objectiveId, explicitGaps] of Object.entries(gaps)) {
  const prior = JSON.parse(fs.readFileSync(path.join(reviewDir, `sc200-2027-${objectiveId}-atomic-fact-dossier.v0.2.0.json`), 'utf8'));
  const next = {
    ...prior,
    status: 'partial_source_semantic_review',
    explicitGaps,
    completionBoundary: `Reopened source-semantic dossier for ${objectiveId}. Prior facts remain instructional coverage, but the objective is not complete until the documented feature- or rule-level gaps are closed.`
  };
  fs.writeFileSync(path.join(reviewDir, `sc200-2027-${objectiveId}-atomic-fact-dossier.v0.3.0.json`), `${JSON.stringify(next, null, 2)}\n`);
}
const batch = JSON.parse(fs.readFileSync(batchPath, 'utf8'));
for (const coverage of batch.coverage.filter((item) => Object.hasOwn(gaps, item.id))) {
  coverage.status = 'partial';
  coverage.notes = 'Reopened by current source review. Existing facts remain instructional, but feature- or rule-level source gaps prevent source-semantic promotion.';
}
fs.writeFileSync(batchPath, `${JSON.stringify(batch, null, 2)}\n`);
console.log('Reopened OPS-AUTO-03 and OPS-AUTO-06 with current official-source gaps.');
